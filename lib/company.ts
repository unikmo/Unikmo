/**
 * Operating entity behind UNIKMO. Used across the legal pages and structured data
 * so the details stay consistent. Update here if the entity or address changes.
 */
export const COMPANY = {
  legalName: 'PlanetHike OÜ',
  product: 'UNIKMO',
  formationState: 'Tallinn',
  formationCountry: 'Estonia',
  filingId: '17233027',
  address: {
    line1: 'Järvevana tee 9',
    city: 'Tallinn',
    region: 'Harju',
    postalCode: '11314',
    country: 'Estonia',
  },
  addressOneLine: 'Järvevana tee 9, 11314 Tallinn, Estonia',
  email: 'hello@unikmo.com',
} as const;
