import { Module } from '@nestjs/common';
import { GetStockUseCase } from './application/get-stock.use-case';
import { StockRepository } from './domain/stock.repository';
import { StockController } from './infrastructure/http/stock.controller';
import { DrizzleStockRepository } from './infrastructure/persistence/drizzle-stock.repository';

@Module({
  controllers: [StockController],
  providers: [{ provide: StockRepository, useClass: DrizzleStockRepository }, GetStockUseCase],
  // The future transactions module reserves and releases units during checkout.
  exports: [StockRepository],
})
export class StockModule {}
