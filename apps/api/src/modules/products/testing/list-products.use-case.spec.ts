import { ok } from '../../../shared/result';
import { InMemoryProductRepository } from '../infrastructure/persistence/in-memory-product.repository';
import { ListProductsUseCase } from '../application/list-products.use-case';
import { aProduct } from './product.builder';

describe('ListProductsUseCase', () => {
  it('should return all products when they exist', async () => {
    const product1 = aProduct({ id: '1' });
    const product2 = aProduct({ id: '2' });
    const useCase = new ListProductsUseCase(new InMemoryProductRepository([product1, product2]));

    const result = await useCase.execute();

    expect(result).toEqual(ok([product1, product2]));
  });

  it('should return an empty array when no products exist', async () => {
    const useCase = new ListProductsUseCase(new InMemoryProductRepository());

    const result = await useCase.execute();

    expect(result).toEqual(ok([]));
  });
});
