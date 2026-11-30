import { Product } from '../../products/domain/product';
import { Quantity } from '../../stock/domain/quantity';

export const BASE_FEE_IN_CENTS = 300_000;
export const DELIVERY_FEE_IN_CENTS = 1_000_000;

export type Currency = Product['currency'];

export type Quote = Readonly<{
  productAmountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
  currency: Currency;
}>;

// Both fees are charged once per order, whatever the quantity.
export function quote(
  product: Pick<Product, 'priceInCents' | 'currency'>,
  quantity: Quantity,
): Quote {
  const productAmountInCents = product.priceInCents * quantity;

  return {
    productAmountInCents,
    baseFeeInCents: BASE_FEE_IN_CENTS,
    deliveryFeeInCents: DELIVERY_FEE_IN_CENTS,
    totalInCents: productAmountInCents + BASE_FEE_IN_CENTS + DELIVERY_FEE_IN_CENTS,
    currency: product.currency,
  };
}
