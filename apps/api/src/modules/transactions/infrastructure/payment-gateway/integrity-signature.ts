import { createHash } from 'node:crypto';

// The payment gateway expects the fields concatenated with no separator, in this exact order.
export const integritySignature = (
  reference: string,
  amountInCents: number,
  currency: string,
  integritySecret: string,
): string =>
  createHash('sha256')
    .update(`${reference}${amountInCents}${currency}${integritySecret}`)
    .digest('hex');
