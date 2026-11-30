import { Injectable } from '@nestjs/common';
import { fromNullable, Result } from '../../../shared/result';
import { productNotFound, ProductNotFound } from '../domain/product.errors';
import { ProductRepository } from '../domain/product.repository';
import { Product } from '../domain/product';

@Injectable()
export class GetProductUseCase {
  constructor(private readonly products: ProductRepository) {}

  async execute(productId: string): Promise<Result<Product, ProductNotFound>> {
    const product = await this.products.findById(productId);

    return fromNullable(product, productNotFound(productId));
  }
}
