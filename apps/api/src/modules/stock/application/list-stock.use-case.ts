import { Injectable } from '@nestjs/common';
import { ok, Result } from '../../../shared/result';
import { Stock } from '../domain/stock';
import { StockRepository } from '../domain/stock.repository';

@Injectable()
export class ListStockUseCase {
  constructor(private readonly stock: StockRepository) {}

  async execute(): Promise<Result<Stock[], never>> {
    const stock = await this.stock.findAll();

    return ok(stock);
  }
}
