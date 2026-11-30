import { BadRequestException, NotFoundException } from '@nestjs/common';
import { aProduct } from '../../products/testing/product.builder';
import { CheckoutController } from '../infrastructure/http/checkout.controller';
import { aCheckoutHarness } from './checkout.harness';

describe('CheckoutController', () => {
  const product = aProduct({ priceInCents: 15_000_000 });
  const controller = new CheckoutController(
    aCheckoutHarness({ products: [product] }).quoteCheckout,
  );

  it('should answer the quote', async () => {
    const response = await controller.quote({ productId: product.id, quantity: 1 });

    expect(response).toEqual({
      productId: product.id,
      quantity: 1,
      productAmountInCents: 15_000_000,
      baseFeeInCents: 300_000,
      deliveryFeeInCents: 1_000_000,
      totalInCents: 16_300_000,
      currency: 'COP',
    });
  });

  it('should answer 400 INVALID_QUANTITY for a quantity out of range', async () => {
    const quote = controller.quote({ productId: product.id, quantity: 9 });

    await expect(quote).rejects.toThrow(BadRequestException);
    await expect(quote).rejects.toMatchObject({ response: { code: 'INVALID_QUANTITY' } });
  });

  it('should answer 404 PRODUCT_NOT_FOUND for an unknown product', async () => {
    const missingId = 'a3f1c0de-0000-4000-8000-00000000dead';

    const quote = controller.quote({ productId: missingId, quantity: 1 });

    await expect(quote).rejects.toThrow(NotFoundException);
    await expect(quote).rejects.toMatchObject({
      response: { code: 'PRODUCT_NOT_FOUND', message: `Product ${missingId} not found` },
    });
  });
});
