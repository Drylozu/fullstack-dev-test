import { ok } from '../../../shared/result';
import { ListStockUseCase } from '../application/list-stock.use-case';
import { InMemoryStockRepository } from '../infrastructure/persistence/in-memory-stock.repository';
import { aStock } from './stock.builder';

describe('ListStockUseCase', () => {
  it('should return the stock of every product', async () => {
    const stock = [
      aStock({ productId: 'b1f0c0de-0000-4000-8000-000000000001', availableUnits: 3 }),
      aStock({ productId: 'b1f0c0de-0000-4000-8000-000000000002', availableUnits: 0 }),
    ];
    const useCase = new ListStockUseCase(new InMemoryStockRepository(stock));

    const result = await useCase.execute();

    expect(result).toEqual(ok(stock));
  });

  it('should return an empty list when there is no stock', async () => {
    const useCase = new ListStockUseCase(new InMemoryStockRepository());

    expect(await useCase.execute()).toEqual(ok([]));
  });
});
