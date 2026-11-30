import { NotFoundException } from '@nestjs/common';
import { GetStockUseCase } from '../application/get-stock.use-case';
import { ListStockUseCase } from '../application/list-stock.use-case';
import { Stock } from '../domain/stock';
import { StockController } from '../infrastructure/http/stock.controller';
import { InMemoryStockRepository } from '../infrastructure/persistence/in-memory-stock.repository';
import { aStock } from './stock.builder';

const aControllerWith = (stock: Stock[]): StockController => {
  const repository = new InMemoryStockRepository(stock);
  return new StockController(new ListStockUseCase(repository), new GetStockUseCase(repository));
};

describe('StockController', () => {
  describe('list', () => {
    it('should return the stock of every product', async () => {
      const first = aStock({
        productId: 'b1f0c0de-0000-4000-8000-000000000001',
        availableUnits: 1,
      });
      const second = aStock({
        productId: 'b1f0c0de-0000-4000-8000-000000000002',
        availableUnits: 0,
      });
      const controller = aControllerWith([first, second]);

      const response = await controller.list();

      expect(response).toEqual([
        { productId: first.productId, availableUnits: 1 },
        { productId: second.productId, availableUnits: 0 },
      ]);
    });

    it('should return an empty list when there is no stock', async () => {
      const controller = aControllerWith([]);

      expect(await controller.list()).toEqual([]);
    });
  });

  describe('findOne', () => {
    it('should return the stock when it exists', async () => {
      const stock = aStock({ availableUnits: 4 });
      const controller = aControllerWith([stock]);

      const response = await controller.findOne(stock.productId);

      expect(response).toEqual({ productId: stock.productId, availableUnits: 4 });
    });

    it('should throw NotFoundException when the product has no stock', async () => {
      const missingId = 'a3f1c0de-0000-4000-8000-00000000dead';
      const controller = aControllerWith([aStock()]);

      const findMissing = controller.findOne(missingId);

      await expect(findMissing).rejects.toThrow(NotFoundException);
      await expect(findMissing).rejects.toThrow(`Stock for product ${missingId} not found`);
    });
  });
});
