import {
  BadRequestException,
  ConflictException,
  HttpException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Err } from '../../../../shared/result';
import { CreateTransactionUseCase } from '../../application/create-transaction.use-case';
import { GetTransactionUseCase } from '../../application/get-transaction.use-case';
import { HandlePaymentEventUseCase } from '../../application/handle-payment-event.use-case';
import { QuoteCheckoutUseCase } from '../../application/quote-checkout.use-case';

type ExposedUseCase =
  | QuoteCheckoutUseCase
  | CreateTransactionUseCase
  | GetTransactionUseCase
  | HandlePaymentEventUseCase;

// Derived from the use cases, so a new error type they return reaches the switch below.
export type TransactionsError = ErrorOf<Awaited<ReturnType<ExposedUseCase['execute']>>>;

type ErrorOf<Outcome> = Outcome extends Err<infer Error> ? Error : never;

export function toHttpException(error: TransactionsError): HttpException {
  switch (error.type) {
    case 'INVALID_QUANTITY':
      return new BadRequestException({
        code: error.type,
        message: `Quantity ${error.requestedQuantity} is not allowed for product ${error.productId}`,
      });
    case 'PRODUCT_NOT_FOUND':
      return new NotFoundException({
        code: error.type,
        message: `Product ${error.productId} not found`,
      });
    case 'OUT_OF_STOCK':
      return new ConflictException({
        code: error.type,
        message: `Product ${error.productId} does not have enough units`,
      });
    case 'TRANSACTION_NOT_FOUND':
      return new NotFoundException({
        code: error.type,
        message: `Transaction ${error.transactionId} not found`,
      });
    case 'INVALID_EVENT_SIGNATURE':
      return new UnauthorizedException({
        code: error.type,
        message: 'The event signature is not valid',
      });
    default: {
      // Fails to compile when an error type has no case above.
      const unhandledError: never = error;
      throw new Error(`Unhandled transactions error: ${JSON.stringify(unhandledError)}`);
    }
  }
}
