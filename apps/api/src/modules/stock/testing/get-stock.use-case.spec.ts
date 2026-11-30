import { err, ok } from '../../../shared/result';
import { GetStockUseCase } from '../application/get-stock.use-case';
import { stockNotFound } from '../domain/stock.errors';
import { InMemoryStockRepository } from '../infrastructure/persistence/in-memory-stock.repository';
import { aStock } from './stock.builder';

describe('GetStockUseCase', () => {
  it('should return the stock when it exists', async () => {
    const stock = aStock();
    const useCase = new GetStockUseCase(new InMemoryStockRepository([stock]));

    const result = await useCase.execute(stock.productId);

    expect(result).toEqual(ok(stock));
  });

  it('should return an error when the product has no stock', async () => {
    const useCase = new GetStockUseCase(new InMemoryStockRepository());

    const result = await useCase.execute('non-existent-id');

    expect(result).toEqual(err(stockNotFound('non-existent-id')));
  });
});
