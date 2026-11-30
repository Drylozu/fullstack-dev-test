import { aProduct } from '../../products/testing/product.builder';
import { aQuantity } from '../../stock/testing/quantity.helper';
import { BASE_FEE_IN_CENTS, DELIVERY_FEE_IN_CENTS, quote } from '../domain/pricing';

describe('quote', () => {
  it('should add the base fee and the delivery fee to the product amount', () => {
    const product = aProduct({ priceInCents: 15_000_000 });

    expect(quote(product, aQuantity(1))).toEqual({
      productAmountInCents: 15_000_000,
      baseFeeInCents: 300_000,
      deliveryFeeInCents: 1_000_000,
      totalInCents: 16_300_000,
      currency: 'COP',
    });
  });

  it('should multiply the price by the quantity and charge the fees once', () => {
    const product = aProduct({ priceInCents: 38_990_000 });

    const result = quote(product, aQuantity(3));

    expect(result.productAmountInCents).toBe(116_970_000);
    expect(result.totalInCents).toBe(116_970_000 + BASE_FEE_IN_CENTS + DELIVERY_FEE_IN_CENTS);
  });

  it('should name the fees in COP cents', () => {
    expect(BASE_FEE_IN_CENTS).toBe(300_000);
    expect(DELIVERY_FEE_IN_CENTS).toBe(1_000_000);
  });
});
