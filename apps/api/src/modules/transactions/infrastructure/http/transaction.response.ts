import { ApiProperty } from '@nestjs/swagger';
import { CARD_BRANDS, INSTALLMENT_OPTIONS, TRANSACTION_STATUSES } from '../../domain/transaction';
import type {
  CardBrand,
  Installments,
  Transaction,
  TransactionStatus,
} from '../../domain/transaction';

// Leaves out the phone on purpose: the API has no authentication and anyone with the id sees this.
export class TransactionDeliveryResponse {
  @ApiProperty({ example: 'Ana Gómez' })
  readonly fullName: string;

  @ApiProperty({ example: 'Calle 10 # 20-30, apto 501' })
  readonly address: string;

  @ApiProperty({ example: 'Medellín' })
  readonly city: string;

  @ApiProperty({ example: 'Antioquia' })
  readonly department: string;

  constructor(transaction: Transaction) {
    this.fullName = transaction.deliveryAddress.fullName;
    this.address = transaction.deliveryAddress.address;
    this.city = transaction.deliveryAddress.city;
    this.department = transaction.deliveryAddress.department;
  }
}

export class TransactionResponse {
  @ApiProperty({ format: 'uuid', example: '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a' })
  readonly id: string;

  @ApiProperty({ example: 'ORBY-9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a' })
  readonly reference: string;

  @ApiProperty({ enum: TRANSACTION_STATUSES, example: 'APPROVED' })
  readonly status: TransactionStatus;

  @ApiProperty({ format: 'uuid', example: 'e631d6e4-920c-4291-a7dd-4ba83b84e6e4' })
  readonly productId: string;

  @ApiProperty({
    description: 'Product name when it was bought',
    example: 'Portátil ultraligero 14" Intel Core Ultra 7',
  })
  readonly productName: string;

  @ApiProperty({ minimum: 1, example: 1 })
  readonly quantity: number;

  @ApiProperty({ example: 329_990_000 })
  readonly productAmountInCents: number;

  @ApiProperty({ example: 300_000 })
  readonly baseFeeInCents: number;

  @ApiProperty({ example: 1_000_000 })
  readonly deliveryFeeInCents: number;

  @ApiProperty({ example: 331_290_000 })
  readonly totalInCents: number;

  @ApiProperty({ enum: ['COP'], example: 'COP' })
  readonly currency: 'COP';

  @ApiProperty({ enum: INSTALLMENT_OPTIONS, example: 1 })
  readonly installments: Installments;

  @ApiProperty({ enum: CARD_BRANDS, example: 'visa' })
  readonly cardBrand: CardBrand;

  @ApiProperty({ example: '4242' })
  readonly cardLastFour: string;

  @ApiProperty({ type: TransactionDeliveryResponse })
  readonly delivery: TransactionDeliveryResponse;

  @ApiProperty({ example: '2026-11-30T15:04:05.000Z' })
  readonly createdAt: string;

  constructor(transaction: Transaction) {
    this.id = transaction.id;
    this.reference = transaction.reference;
    this.status = transaction.status;
    this.productId = transaction.productId;
    this.productName = transaction.productName;
    this.quantity = transaction.quantity;
    this.productAmountInCents = transaction.productAmountInCents;
    this.baseFeeInCents = transaction.baseFeeInCents;
    this.deliveryFeeInCents = transaction.deliveryFeeInCents;
    this.totalInCents = transaction.totalInCents;
    this.currency = transaction.currency;
    this.installments = transaction.installments;
    this.cardBrand = transaction.cardBrand;
    this.cardLastFour = transaction.cardLastFour;
    this.delivery = new TransactionDeliveryResponse(transaction);
    this.createdAt = transaction.createdAt.toISOString();
  }
}
