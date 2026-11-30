import { Injectable } from '@nestjs/common';
import { andThenAsync, fromNullable, map, Result } from '../../../shared/result';
import { productNotFound, ProductNotFound } from '../../products/domain/product.errors';
import { ProductRepository } from '../../products/domain/product.repository';
import { Quantity, validateQuantity } from '../../stock/domain/quantity';
import { InvalidQuantity } from '../../stock/domain/stock.errors';
import { quote, Quote } from '../domain/pricing';

export type CheckoutQuote = Quote & Readonly<{ productId: string; quantity: Quantity }>;

@Injectable()
export class QuoteCheckoutUseCase {
  constructor(private readonly products: ProductRepository) {}

  async execute(
    productId: string,
    quantity: number,
  ): Promise<Result<CheckoutQuote, InvalidQuantity | ProductNotFound>> {
    return andThenAsync(validateQuantity(productId, quantity), async (validQuantity) => {
      const product = fromNullable(
        await this.products.findById(productId),
        productNotFound(productId),
      );

      return map(product, (found) => ({
        productId,
        quantity: validQuantity,
        ...quote(found, validQuantity),
      }));
    });
  }
}
