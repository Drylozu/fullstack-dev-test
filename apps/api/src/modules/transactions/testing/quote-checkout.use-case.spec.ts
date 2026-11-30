import { err, ok } from '../../../shared/result';
import { productNotFound } from '../../products/domain/product.errors';
import { aProduct } from '../../products/testing/product.builder';
import { invalidQuantity } from '../../stock/domain/stock.errors';
import { aCheckoutHarness } from './checkout.harness';

describe('QuoteCheckoutUseCase', () => {
  it('should price the product with the fees', async () => {
    const product = aProduct({ priceInCents: 15_000_000 });
    const { quoteCheckout } = aCheckoutHarness({ products: [product] });

    const result = await quoteCheckout.execute(product.id, 2);

    expect(result).toEqual(
      ok({
        productId: product.id,
        quantity: 2,
        productAmountInCents: 30_000_000,
        baseFeeInCents: 300_000,
        deliveryFeeInCents: 1_000_000,
        totalInCents: 31_300_000,
        currency: 'COP',
      }),
    );
  });

  it('should reject a quantity out of range before looking up the product', async () => {
    const { quoteCheckout } = aCheckoutHarness({ products: [] });

    const result = await quoteCheckout.execute('missing-product', 0);

    expect(result).toEqual(err(invalidQuantity('missing-product', 0)));
  });

  it('should fail when the product does not exist', async () => {
    const { quoteCheckout } = aCheckoutHarness({ products: [] });

    const result = await quoteCheckout.execute('missing-product', 1);

    expect(result).toEqual(err(productNotFound('missing-product')));
  });
});
