import { NotFoundException } from '@nestjs/common';
import { GetProductUseCase } from '../application/get-product.use-case';
import { ListProductsUseCase } from '../application/list-products.use-case';
import { Product } from '../domain/product';
import { ProductResponse } from '../infrastructure/http/product.response';
import { ProductsController } from '../infrastructure/http/products.controller';
import { InMemoryProductRepository } from '../infrastructure/persistence/in-memory-product.repository';
import { aProduct } from './product.builder';

const aControllerWith = (products: Product[]): ProductsController => {
  const repository = new InMemoryProductRepository(products);
  return new ProductsController(
    new ListProductsUseCase(repository),
    new GetProductUseCase(repository),
  );
};

describe('ProductsController', () => {
  describe('list', () => {
    it('should return every product as a response', async () => {
      const laptop = aProduct({ id: 'a3f1c0de-0000-4000-8000-000000000001', name: 'Laptop' });
      const monitor = aProduct({ id: 'a3f1c0de-0000-4000-8000-000000000002', name: 'Monitor' });
      const controller = aControllerWith([laptop, monitor]);

      const response = await controller.list();

      expect(response).toEqual([new ProductResponse(laptop), new ProductResponse(monitor)]);
    });

    it('should return an empty list when there are no products', async () => {
      const controller = aControllerWith([]);

      const response = await controller.list();

      expect(response).toEqual([]);
    });
  });

  describe('findOne', () => {
    it('should return the product when it exists', async () => {
      const product = aProduct();
      const controller = aControllerWith([product]);

      const response = await controller.findOne(product.id);

      expect(response).toEqual({
        id: product.id,
        name: product.name,
        description: product.description,
        imageUrl: product.imageUrl,
        priceInCents: product.priceInCents,
        currency: product.currency,
      });
    });

    it('should throw NotFoundException when the product does not exist', async () => {
      const missingId = 'a3f1c0de-0000-4000-8000-00000000dead';
      const controller = aControllerWith([aProduct()]);

      const findMissing = controller.findOne(missingId);

      await expect(findMissing).rejects.toThrow(NotFoundException);
      await expect(findMissing).rejects.toThrow(`Product ${missingId} not found`);
    });
  });
});
