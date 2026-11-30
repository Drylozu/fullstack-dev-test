import { InMemoryProductRepository } from '../infrastructure/persistence/in-memory-product.repository';
import { GetProductUseCase } from '../application/get-product.use-case';
import { productNotFound } from '../domain/product.errors';
import { err, ok } from '../../../shared/result';
import { aProduct } from './product.builder';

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

    expect(result).toEqual(err(productNotFound('non-existent-id')));
  });

  it('should return the matching product when several exist', async () => {
    const exampleProduct = aProduct({ id: '1' });
    const target = aProduct({ id: '2' });
    const useCase = new GetProductUseCase(new InMemoryProductRepository([exampleProduct, target]));

    const result = await useCase.execute('2');

    expect(result).toEqual(ok(target));
  });
});
