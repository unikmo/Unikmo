import type { DeliveryType, Quantity } from './code-generator';

export interface CodesToGenerateItem {
  quantity: Quantity;
  deliveryType: DeliveryType;
  orderQuantity: number;
}

export function fulfillmentPlan(items: CodesToGenerateItem[]): CodesToGenerateItem[] {
  const expected = items.flatMap(item => {
    if (![1, 4, 7].includes(item.quantity) || !['digital', 'physical', 'split'].includes(item.deliveryType)
      || !Number.isSafeInteger(item.orderQuantity) || item.orderQuantity < 1 || item.orderQuantity > 50) {
      throw new Error('Invalid fulfillment quantities');
    }
    return Array.from({ length: item.orderQuantity * item.quantity }, () => item);
  });
  if (!expected.length || expected.length > 350) throw new Error('Invalid fulfillment size');
  return expected;
}
