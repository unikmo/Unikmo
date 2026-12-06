import type Stripe from 'stripe';

export type ShippingCountry = (typeof PHYSICAL_DELIVERY_COUNTRIES)[number];

// These are the only destinations to which UNIKMO currently ships physical cards.
// Keeping the rates here prevents the storefront and the Stripe session from drifting.
export const PHYSICAL_DELIVERY_COUNTRIES = [
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU',
  'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES',
  'SE', 'US', 'GB', 'CA',
] as const;

const EU_COUNTRIES = new Set<string>([
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU',
  'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
]);

export function normalizeShippingCountry(value: unknown): ShippingCountry | null {
  const country = typeof value === 'string' ? value.trim().toUpperCase() : '';
  return (PHYSICAL_DELIVERY_COUNTRIES as readonly string[]).includes(country)
    ? country as ShippingCountry
    : null;
}

export function shippingRateFor(country: ShippingCountry): Stripe.Checkout.SessionCreateParams.ShippingOption {
  const unitAmount = country === 'US' ? 689 : country === 'GB' || country === 'CA' ? 989 : 589;
  const displayName = country === 'US'
    ? 'Shipping — United States'
    : country === 'GB'
      ? 'Shipping — United Kingdom'
      : country === 'CA'
        ? 'Shipping — Canada'
        : 'Shipping — European Union';

  return {
    shipping_rate_data: {
      type: 'fixed_amount',
      fixed_amount: { amount: unitAmount, currency: 'usd' },
      display_name: displayName,
    },
  };
}

export function isEuShippingCountry(country: ShippingCountry): boolean {
  return EU_COUNTRIES.has(country);
}
