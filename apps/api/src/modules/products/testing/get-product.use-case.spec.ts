import { InMemoryProductRepository } from '../infrastructure/persistence/in-memory-product.repository';
import { GetProductUseCase } from '../application/get-product.use-case';
import { aProduct } from './product.builder';
import { ok } from '../../../shared/result';
import { productNotFound } from '../domain/product.errors';

describe('GetProductUseCase', () => {
  it('should return a product when it exists', async () => {
    const product = aProduct();
    const useCase = new GetProductUseCase(new InMemoryProductRepository([product]));

    const result = await useCase.execute(product.id);

    expect(result).toEqual(ok(product));
  });

  it('should return an error when the product does not exist', async () => {
    const useCase = new GetProductUseCase(new InMemoryProductRepository());

    const result = await useCase.execute('non-existent-id');

    expect(result).toEqual(productNotFound('non-existent-id'));
  });

  it('should return all products when they exist', async () => {
    const product1 = aProduct({ id: '1' });
    const product2 = aProduct({ id: '2' });
    const useCase = new GetProductUseCase(new InMemoryProductRepository([product1, product2]));

    const result1 = await useCase.execute('1');
    const result2 = await useCase.execute('2');

    expect(result1).toEqual(ok(product1));
    expect(result2).toEqual(ok(product2));
  });
});
