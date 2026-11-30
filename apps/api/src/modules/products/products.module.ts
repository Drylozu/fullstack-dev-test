import { Module } from '@nestjs/common';
import { GetProductUseCase } from './application/get-product.use-case';
import { ListProductsUseCase } from './application/list-products.use-case';
import { ProductRepository } from './domain/product.repository';
import { ProductsController } from './infrastructure/http/products.controller';
import { DrizzleProductRepository } from './infrastructure/persistence/drizzle-product.repository';

@Module({
  controllers: [ProductsController],
  providers: [
    { provide: ProductRepository, useClass: DrizzleProductRepository },
    GetProductUseCase,
    ListProductsUseCase,
  ],
  // The transactions module reads the product it charges for.
  exports: [ProductRepository],
})
export class ProductsModule {}
