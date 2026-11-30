import { Injectable } from '@nestjs/common';
import { fromNullable, Result } from '../../../shared/result';
import { Stock } from '../domain/stock';
import { stockNotFound, StockNotFound } from '../domain/stock.errors';
import { StockRepository } from '../domain/stock.repository';

@Injectable()
export class GetStockUseCase {
  constructor(private readonly stock: StockRepository) {}

  async execute(productId: string): Promise<Result<Stock, StockNotFound>> {
    const stock = await this.stock.findByProductId(productId);

    return fromNullable(stock, stockNotFound(productId));
  }
}
