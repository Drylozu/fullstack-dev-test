import { InMemoryStockRepository } from '../infrastructure/persistence/in-memory-stock.repository';
import { aQuantity } from './quantity.helper';
import { aStock } from './stock.builder';

describe('InMemoryStockRepository', () => {
  describe('reserve', () => {
    it('should take every unit when the quantity matches what is left', async () => {
      const stock = aStock({ availableUnits: 3 });
      const repository = new InMemoryStockRepository([stock]);

      const reserved = await repository.reserve(stock.productId, aQuantity(3));

      expect(reserved).toBe(true);
      expect(await repository.findByProductId(stock.productId)).toEqual(
        aStock({ productId: stock.productId, availableUnits: 0 }),
      );
    });

    it('should leave the stock untouched when not enough units are left', async () => {
      const stock = aStock({ availableUnits: 2 });
      const repository = new InMemoryStockRepository([stock]);

      const reserved = await repository.reserve(stock.productId, aQuantity(3));

      expect(reserved).toBe(false);
      expect(await repository.findByProductId(stock.productId)).toEqual(stock);
    });

    it('should return false when the product has no stock', async () => {
      const repository = new InMemoryStockRepository();

      const reserved = await repository.reserve('non-existent-id', aQuantity(1));

      expect(reserved).toBe(false);
      expect(await repository.findByProductId('non-existent-id')).toBeNull();
    });
  });

  describe('release', () => {
    it('should give the units back to the stock', async () => {
      const stock = aStock({ availableUnits: 4 });
      const repository = new InMemoryStockRepository([stock]);

      await repository.release(stock.productId, aQuantity(2));

      expect(await repository.findByProductId(stock.productId)).toEqual(
        aStock({ productId: stock.productId, availableUnits: 6 }),
      );
    });

    it('should do nothing when the product has no stock', async () => {
      const repository = new InMemoryStockRepository();

      await repository.release('non-existent-id', aQuantity(2));

      expect(await repository.findByProductId('non-existent-id')).toBeNull();
    });
  });
});
