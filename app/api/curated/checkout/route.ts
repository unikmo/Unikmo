import { termsConsent } from '@/lib/checkout-consent';
import { NextRequest, NextResponse } from 'next/server';
import { getCommerceProduct } from '@/lib/commerce-products';
import { getStripe } from '@/lib/stripe';
import type { CuratedDeliveryKey, CuratedExperienceKey } from '@/lib/curated-products';
import { normalizeShippingCountry, shippingRateFor } from '@/lib/shipping';

export const runtime = 'nodejs';

interface CheckoutRequest {
  experience?: string;
  delivery?: string;
  extraKeepsakes?: number;
  shippingCountry?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as CheckoutRequest;
    const experience: CuratedExperienceKey = /times square|show it/i.test(body.experience ?? '') ? 'SHOW_IT' : 'KEEP_IT';
    if (experience === 'SHOW_IT') return NextResponse.json({ error: 'Times Square Edition is coming soon' }, { status: 400 });
    const delivery: CuratedDeliveryKey = /digital/i.test(body.delivery ?? '') ? 'digital' : 'physical';
    const extraKeepsakes = Math.max(0, Math.min(25, Math.floor(Number(body.extraKeepsakes) || 0)));
    const product = getCommerceProduct('curated-keep');
    if (!product) return NextResponse.json({ error: 'Unknown product' }, { status: 400 });
    if (extraKeepsakes > 0 && delivery === 'digital') {
      return NextResponse.json({ error: 'Extra physical cards require physical delivery.' }, { status: 400 });
    }
    const shippingCountry = delivery === 'digital' ? null : normalizeShippingCountry(body.shippingCountry);
    if (delivery !== 'digital' && !shippingCountry) {
      return NextResponse.json({ error: 'Physical delivery is available only in the EU, US, UK, and Canada. Select a delivery country.' }, { status: 400 });
    }
    const origin = process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : process.env.BASE_URL?.replace(/\/$/, '') || request.nextUrl.origin;
    const session = await getStripe().checkout.sessions.create({
      mode: 'payment',
      adaptive_pricing: { enabled: false },
      ...termsConsent(),
      customer_creation: 'always',
      shipping_address_collection: shippingCountry ? { allowed_countries: [shippingCountry] } : undefined,
      shipping_options: shippingCountry ? [shippingRateFor(shippingCountry)] : undefined,
      line_items: [
        { quantity: 1, price_data: { currency: product.currency, unit_amount: product.unitAmount, product_data: { name: product.name, description: product.description } } },
        ...(extraKeepsakes > 0 ? [{ quantity: extraKeepsakes, price_data: { currency: 'usd', unit_amount: 1200, product_data: { name: 'Extra Keepsake Card' } } }] : []),
      ],
      metadata: { productKey: product.key, momentQuantity: String(product.momentQuantity), deliveryType: delivery, purchaseQuantity: '1', extraKeepsakes: String(extraKeepsakes), ...(shippingCountry ? { shippingCountry } : {}) },
      success_url: `${origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/curated`,
    });
    return NextResponse.json({ success: true, checkoutUrl: session.url, experience, delivery, extraKeepsakes });
  } catch (error) {
    console.error('Curated checkout error:', error);
    return NextResponse.json({ error: 'Unable to start checkout' }, { status: 500 });
  }
}
