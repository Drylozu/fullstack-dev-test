import { aQuantity } from '../../stock/testing/quantity.helper';
import { CreateTransactionInput } from '../application/create-transaction.use-case';
import { FAKE_CARD_TOKENS } from '../infrastructure/payment-gateway/fake-payment-gateway';
import { Transaction } from '../domain/transaction';

const TRANSACTION_ID = '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a';

export const aTransaction = (overrides: Partial<Transaction> = {}): Transaction => ({
  id: TRANSACTION_ID,
  reference: `ORBY-${overrides.id ?? TRANSACTION_ID}`,
  productId: '0f8c3a52-5d0e-4b8a-9a3e-1f2bcccd4e10',
  productName: 'Test product',
  quantity: aQuantity(1),
  productAmountInCents: 15_000_000,
  baseFeeInCents: 300_000,
  deliveryFeeInCents: 1_000_000,
  totalInCents: 16_300_000,
  currency: 'COP',
  installments: 1,
  cardBrand: 'visa',
  cardLastFour: '4242',
  customerId: '7b1d3c9e-2f4a-4c1b-9d8e-3a5f6b7c8d90',
  deliveryAddress: {
    fullName: 'Ana Gómez',
    phone: '3001234567',
    address: 'Calle 10 # 20-30',
    city: 'Medellín',
    department: 'Antioquia',
  },
  status: 'PENDING',
  gatewayTransactionId: null,
  createdAt: new Date('2026-11-30T15:00:00Z'),
  updatedAt: new Date('2026-11-30T15:00:00Z'),
  ...overrides,
});

type InputOverrides = Partial<Omit<CreateTransactionInput, 'payment'>> & {
  payment?: Partial<CreateTransactionInput['payment']>;
};

export const aCreateTransactionInput = (overrides: InputOverrides = {}): CreateTransactionInput => {
  const { payment, ...rest } = overrides;
  return {
    productId: '0f8c3a52-5d0e-4b8a-9a3e-1f2bcccd4e10',
    quantity: 1,
    customer: { fullName: 'Ana Gómez', email: 'ana@example.com', phone: '3001234567' },
    delivery: { address: 'Calle 10 # 20-30', city: 'Medellín', department: 'Antioquia' },
    ...rest,
    payment: {
      cardToken: FAKE_CARD_TOKENS.approved,
      installments: 1,
      cardBrand: 'visa',
      cardLastFour: '4242',
      acceptanceToken: 'acceptance-token',
      acceptPersonalAuth: 'personal-auth-token',
      ...payment,
    },
  };
};
