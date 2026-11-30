import { z } from 'zod';

// Query values arrive as strings; validateQuantity owns the quantity range.
export const quoteQuerySchema = z.strictObject({
  productId: z.uuid().meta({ example: 'e631d6e4-920c-4291-a7dd-4ba83b84e6e4' }),
  quantity: z.coerce.number().meta({ example: 1 }),
});

export type QuoteQuery = z.output<typeof quoteQuerySchema>;
