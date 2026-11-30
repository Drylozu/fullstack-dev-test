import type { Transaction } from '../features/checkout/api/types';
import type { Product, Stock } from '../features/products/api/types';

export const laptop: Product = {
  id: 'e631d6e4-920c-4291-a7dd-4ba83b84e6e4',
  name: 'Portátil ultraligero 14" Intel Core Ultra 7',
  description:
    'Pantalla IPS de 14" Full HD, procesador Intel Core Ultra 7, 16 GB de RAM y SSD de 512 GB.',
  imageUrl: '/images/products/portatil-ultraligero-14.webp',
  priceInCents: 329_990_000,
  currency: 'COP',
};

export const headphones: Product = {
  id: '19b7a734-6d30-4b7a-98de-6bb19ea60840',
  name: 'Audífonos inalámbricos con cancelación de ruido',
  description: 'Audífonos over-ear Bluetooth 5.3 con cancelación activa de ruido.',
  imageUrl: '/images/products/audifonos-cancelacion-ruido.webp',
  priceInCents: 89_990_000,
  currency: 'COP',
};

export const monitor: Product = {
  id: '4557ed2e-106d-4755-b46f-5903a2e77bff',
  name: 'Monitor 27" QHD 165 Hz',
  description: 'Monitor IPS de 27" con resolución 2560 x 1440 y 165 Hz.',
  imageUrl: '/images/products/monitor-27-qhd.webp',
  priceInCents: 124_990_000,
  currency: 'COP',
};

export const keyboard: Product = {
  id: '4290ed47-71b0-4904-9550-c4e38b5e49ba',
  name: 'Teclado mecánico inalámbrico TKL',
  description:
    'Teclado mecánico en formato TKL (sin pad numérico) con switches lineales y conexión Bluetooth.',
  imageUrl: '/images/products/teclado-mecanico-75.webp',
  priceInCents: 38_990_000,
  currency: 'COP',
};

export const productFixtures: Product[] = [laptop, headphones, monitor, keyboard];

export const stockFixtures: Stock[] = [
  { productId: laptop.id, availableUnits: 12 },
  { productId: headphones.id, availableUnits: 0 },
  { productId: monitor.id, availableUnits: 1 },
  { productId: keyboard.id, availableUnits: 25 },
];

export const missingProductId = '00000000-0000-4000-8000-000000000000';

export const acceptanceContractsFixture = {
  termsToken: 'terms-acceptance-token',
  termsUrl: 'https://payment-gateway.test/documents/terms.pdf',
  personalDataToken: 'personal-data-acceptance-token',
  personalDataUrl: 'https://payment-gateway.test/documents/personal-data.pdf',
};

export const cardTokenFixture = 'tok_test_card';

export const BASE_FEE_IN_CENTS = 300_000;
export const DELIVERY_FEE_IN_CENTS = 1_000_000;

export function quoteFor(product: Product) {
  return {
    productId: product.id,
    quantity: 1,
    productAmountInCents: product.priceInCents,
    baseFeeInCents: BASE_FEE_IN_CENTS,
    deliveryFeeInCents: DELIVERY_FEE_IN_CENTS,
    totalInCents: product.priceInCents + BASE_FEE_IN_CENTS + DELIVERY_FEE_IN_CENTS,
    currency: 'COP' as const,
  };
}

export const transactionId = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

export function aTransaction(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: transactionId,
    reference: `ORBY-${transactionId}`,
    status: 'PENDING',
    ...quoteFor(keyboard),
    productName: keyboard.name,
    installments: 12,
    cardBrand: 'visa',
    cardLastFour: '4242',
    delivery: {
      fullName: 'Ana Pérez',
      address: 'Calle 10 # 5-20',
      city: 'Medellín',
      department: 'Antioquia',
    },
    createdAt: '2026-11-30T15:04:05.000Z',
    ...overrides,
  };
}
