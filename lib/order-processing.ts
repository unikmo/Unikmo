import User from '@/models/User';
import Order from '@/models/Order';
import MomentCode from '@/models/MomentCode';
import { generateMomentCode, type DeliveryType, type Quantity } from '@/lib/code-generator';
import { sendMomentCodesEmail } from '@/lib/email';
import { fulfillmentPlan, type CodesToGenerateItem } from '@/lib/fulfillment-plan';

export interface OrderLineItem {
  id?: string | number;
  product_id?: string | number;
  variant_id?: string | number;
  quantity?: number;
}

export interface ProcessOrderInput {
  orderReference: string;
  orderNumber: string;
  email: string;
  totalPrice: number;
  currency: string;
  lineItems: OrderLineItem[];
  codesToGenerate: CodesToGenerateItem[];
  source?: 'webhook' | 'admin' | 'stripe';
  paymentProvider?: 'stripe' | 'manual';
  tags?: string[];
  orderName?: string;
  customerName?: string;
  shippingCountry?: string;
}

const normalizeId = (id: string | number | undefined) => id == null ? '' : String(id);
const isDuplicate = (error: unknown) => !!error && typeof error === 'object' && 'code' in error && error.code === 11000;

/**
 * Persists a paid order and issues the purchased Moment Codes.
 */
export async function processPaidOrderAndGenerateCodes(input: ProcessOrderInput): Promise<{
  created: boolean;
  orderId: string;
  generatedCodes: string[];
}> {
  const email = input.email.toLowerCase().trim();
  const expected = fulfillmentPlan(input.codesToGenerate);

  // Fulfilment depends on these unique indexes; never issue keys if MongoDB
  // cannot create or verify them (for example, when legacy duplicates exist).
  await Promise.all([User.init(), Order.init(), MomentCode.init()]);

  let user = await User.findOne({ email });
  if (!user) {
    try { user = await User.create({ email, roles: ['buyer'] }); }
    catch (error) {
      if (!isDuplicate(error)) throw error;
      user = await User.findOne({ email });
    }
  }
  if (!user) throw new Error('Unable to resolve buyer');

  const provider = input.paymentProvider || (input.source === 'admin' ? 'manual' : 'stripe');
  let order = await Order.findOne({ orderReference: input.orderReference });
  let created = false;
  if (!order) {
    try {
      order = await Order.create({
        orderReference: input.orderReference,
        orderName: input.orderName || input.orderNumber,
        productReference: normalizeId(input.lineItems[0]?.product_id),
        orderQuantity: input.lineItems.reduce((sum, item) => sum + (item.quantity || 0), 0),
        user: user._id, email, customerName: input.customerName || '', shippingCountry: input.shippingCountry,
        totalPrice: input.totalPrice, currency: input.currency || 'USD',
        paymentStatus: 'paid', source: input.source || 'webhook', paymentProvider: provider,
        tags: input.tags || [], fulfillmentEmailStatus: 'pending',
        lineItems: input.lineItems.map(item => ({
          productId: normalizeId(item.product_id), variantId: normalizeId(item.variant_id), quantity: item.quantity || 0,
        })),
      });
      created = true;
    } catch (error) {
      if (!isDuplicate(error)) throw error;
      order = await Order.findOne({ orderReference: input.orderReference });
    }
  }
  if (!order) throw new Error('Unable to resolve paid order');
  if (order.email !== email || order.paymentProvider !== provider) throw new Error('Conflicting order reference');

  // Give every expected code a deterministic, unique slot. This is safe across
  // Stripe retries and lets a partially completed order continue on the next attempt.
  const legacyCodes = await MomentCode.find({ order: order._id, fulfillmentSlot: null }).sort({ _id: 1 });
  if (legacyCodes.length) {
    const slottedCount = await MomentCode.countDocuments({ order: order._id, fulfillmentSlot: { $ne: null } });
    if (slottedCount || legacyCodes.length !== expected.length || legacyCodes.some((code, index) =>
      code.quantity !== expected[index].quantity || code.deliveryType !== expected[index].deliveryType)) {
      throw new Error('Legacy fulfillment requires review before issuing more keys');
    }
    for (let slot = 0; slot < legacyCodes.length; slot++) {
      await MomentCode.updateOne({ _id: legacyCodes[slot]._id, fulfillmentSlot: null }, { $set: { fulfillmentSlot: slot } });
    }
  }

  for (let slot = 0; slot < expected.length; slot++) {
    const item = expected[slot];
    let existing = await MomentCode.findOne({ order: order._id, fulfillmentSlot: slot });
    if (existing) {
      if (existing.quantity !== item.quantity || existing.deliveryType !== item.deliveryType) throw new Error('Conflicting fulfillment slot');
      continue;
    }
    let inserted = false;
    for (let attempt = 0; attempt < 10 && !inserted; attempt++) {
      try {
        await MomentCode.create({
          code: generateMomentCode(item.quantity, item.deliveryType), user: user._id, order: order._id,
          fulfillmentSlot: slot, quantity: item.quantity, deliveryType: item.deliveryType, status: 'new',
        });
        inserted = true;
      } catch (error) {
        if (!isDuplicate(error)) throw error;
        existing = await MomentCode.findOne({ order: order._id, fulfillmentSlot: slot });
        if (existing) inserted = true;
      }
    }
    if (!inserted) throw new Error('Could not issue unique code');
  }

  const issued = await MomentCode.find({ order: order._id, fulfillmentSlot: { $gte: 0, $lt: expected.length } }).sort({ fulfillmentSlot: 1 });
  if (issued.length !== expected.length || issued.some((item, index) => item.fulfillmentSlot !== index)) {
    throw new Error('Fulfillment incomplete; retry required');
  }
  const codes = issued.map(item => item.code);

  // A short lease prevents duplicate delivery under parallel webhook retries.
  const leaseCutoff = new Date(Date.now() - 5 * 60 * 1000);
  const leased = await Order.findOneAndUpdate({
    _id: order._id,
    $or: [
      { fulfillmentEmailStatus: { $exists: false } },
      { fulfillmentEmailStatus: 'pending' },
      { fulfillmentEmailStatus: 'sending', fulfillmentEmailLeaseAt: { $lt: leaseCutoff } },
    ],
  }, { $set: { fulfillmentEmailStatus: 'sending', fulfillmentEmailLeaseAt: new Date() } }, { new: true });

  if (leased) {
    try {
      const deliveryTypes = new Set(expected.map(item => item.deliveryType));
      await sendMomentCodesEmail(email, codes, input.orderNumber, deliveryTypes.size === 1 ? expected[0].deliveryType : 'split');
      await Order.updateOne({ _id: order._id, fulfillmentEmailStatus: 'sending', fulfillmentEmailLeaseAt: leased.fulfillmentEmailLeaseAt },
        { $set: { fulfillmentEmailStatus: 'sent' }, $unset: { fulfillmentEmailLeaseAt: '' } });
    } catch (error) {
      await Order.updateOne({ _id: order._id, fulfillmentEmailStatus: 'sending', fulfillmentEmailLeaseAt: leased.fulfillmentEmailLeaseAt },
        { $set: { fulfillmentEmailStatus: 'pending' }, $unset: { fulfillmentEmailLeaseAt: '' } });
      throw error;
    }
  }
  if (!leased && (await Order.findById(order._id).select('fulfillmentEmailStatus'))?.fulfillmentEmailStatus !== 'sent') {
    throw new Error('Fulfillment email is still in progress; retry required');
  }
  return { created, orderId: order._id.toString(), generatedCodes: codes };
}
