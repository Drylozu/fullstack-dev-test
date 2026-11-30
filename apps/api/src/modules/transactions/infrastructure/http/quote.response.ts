import { ApiProperty } from '@nestjs/swagger';
import { CheckoutQuote } from '../../application/quote-checkout.use-case';

export class QuoteResponse {
  @ApiProperty({ format: 'uuid', example: 'e631d6e4-920c-4291-a7dd-4ba83b84e6e4' })
  readonly productId: string;

  @ApiProperty({ minimum: 1, example: 1 })
  readonly quantity: number;

  @ApiProperty({ description: 'Unit price times quantity, in cents', example: 329_990_000 })
  readonly productAmountInCents: number;

  @ApiProperty({ description: 'Fixed fee per order, in cents', example: 300_000 })
  readonly baseFeeInCents: number;

  @ApiProperty({ description: 'Fixed delivery fee per order, in cents', example: 1_000_000 })
  readonly deliveryFeeInCents: number;

  @ApiProperty({ example: 331_290_000 })
  readonly totalInCents: number;

  @ApiProperty({ enum: ['COP'], example: 'COP' })
  readonly currency: 'COP';

  constructor(quote: CheckoutQuote) {
    this.productId = quote.productId;
    this.quantity = quote.quantity;
    this.productAmountInCents = quote.productAmountInCents;
    this.baseFeeInCents = quote.baseFeeInCents;
    this.deliveryFeeInCents = quote.deliveryFeeInCents;
    this.totalInCents = quote.totalInCents;
    this.currency = quote.currency;
  }
}
