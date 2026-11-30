import { Injectable } from '@nestjs/common';
import { ok, Result } from '../../../shared/result';
import { ProductRepository } from '../domain/product.repository';
import { Product } from '../domain/product';

@Injectable()
export class ListProductsUseCase {
  constructor(private readonly products: ProductRepository) {}

  async execute(): Promise<Result<Product[], never>> {
    const products = await this.products.findAll();

    return ok(products);
  }
}
