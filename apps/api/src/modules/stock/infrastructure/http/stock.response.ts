import { ApiProperty } from '@nestjs/swagger';
import { Stock } from '../../domain/stock';

export class StockResponse {
  @ApiProperty({ format: 'uuid', example: 'e631d6e4-920c-4291-a7dd-4ba83b84e6e4' })
  readonly productId: string;

  @ApiProperty({ minimum: 0, example: 12 })
  readonly availableUnits: number;

  constructor(stock: Stock) {
    this.productId = stock.productId;
    this.availableUnits = stock.availableUnits;
  }
}
