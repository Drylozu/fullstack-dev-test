import { NotFoundException } from '@nestjs/common';
import { GetStockUseCase } from '../application/get-stock.use-case';
import { Stock } from '../domain/stock';
import { StockController } from '../infrastructure/http/stock.controller';
import { InMemoryStockRepository } from '../infrastructure/persistence/in-memory-stock.repository';
import { aStock } from './stock.builder';

const aControllerWith = (stock: Stock[]): StockController =>
  new StockController(new GetStockUseCase(new InMemoryStockRepository(stock)));

describe('StockController', () => {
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
