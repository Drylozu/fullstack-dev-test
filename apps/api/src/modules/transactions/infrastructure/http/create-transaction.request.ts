import { z } from 'zod';
import { CARD_BRANDS, INSTALLMENT_OPTIONS } from '../../domain/transaction';

const trimmedText = (maxLength: number) => z.string().trim().min(1).max(maxLength);

// Quantity is only checked to be a number here: validateQuantity owns the range and answers
// INVALID_QUANTITY, the same code the quote endpoint uses.
export const createTransactionRequestSchema = z.strictObject({
  productId: z.uuid().meta({ example: 'e631d6e4-920c-4291-a7dd-4ba83b84e6e4' }),
  quantity: z.number().meta({ example: 1 }),
  customer: z.strictObject({
    fullName: trimmedText(120).meta({ example: 'Ana Gómez' }),
    email: z.string().trim().toLowerCase().max(254).pipe(z.email()).meta({
      example: 'ana@example.com',
    }),
    phone: z
      .string()
      .trim()
      .regex(/^3\d{9}$/, 'Must be a 10-digit Colombian mobile number that starts with 3')
      .meta({ example: '3001234567' }),
  }),
  delivery: z.strictObject({
    address: trimmedText(200).meta({ example: 'Calle 10 # 20-30, apto 501' }),
    city: trimmedText(100).meta({ example: 'Medellín' }),
    department: trimmedText(100).meta({ example: 'Antioquia' }),
  }),
  payment: z.strictObject({
    cardToken: trimmedText(200).meta({
      description: 'Card token the web app got from the payment gateway',
      example: 'tok_test_12345_abcdef',
    }),
    installments: z.literal(INSTALLMENT_OPTIONS).meta({ example: 1 }),
    cardBrand: z.enum(CARD_BRANDS).meta({ example: 'visa' }),
    cardLastFour: z
      .string()
      .regex(/^\d{4}$/, 'Must be 4 digits')
      .meta({ example: '4242' }),
    acceptanceToken: trimmedText(2000).meta({
      description: 'Token of the terms the customer accepted in the payment gateway',
      example: 'eyJhbGciOiJIUzI1NiJ9.terms',
    }),
    acceptPersonalAuth: trimmedText(2000).meta({
      description: 'Token of the personal data authorization the customer accepted',
      example: 'eyJhbGciOiJIUzI1NiJ9.personal-data',
    }),
  }),
});

export type CreateTransactionRequest = z.output<typeof createTransactionRequestSchema>;
