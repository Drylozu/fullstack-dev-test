import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ApiErrorResponse } from '../../../../shared/http/api-error';
import { CHECKOUT_RATE_LIMIT } from '../../../../shared/http/rate-limit';
import { CreateTransactionUseCase } from '../../application/create-transaction.use-case';
import { GetTransactionUseCase } from '../../application/get-transaction.use-case';
import { createTransactionRequestSchema } from './create-transaction.request';
import type { CreateTransactionRequest } from './create-transaction.request';
import { TransactionResponse } from './transaction.response';
import { toHttpException } from './transactions-http-error';

@ApiTags('transactions')
@Controller('transactions')
export class TransactionsController {
  constructor(
    private readonly createTransaction: CreateTransactionUseCase,
    private readonly getTransaction: GetTransactionUseCase,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Throttle(CHECKOUT_RATE_LIMIT)
  @ApiOperation({
    summary: 'Reserve the units and charge the card',
    description:
      'Answers with the transaction in its current status. PENDING means the payment gateway ' +
      'has not decided yet: poll GET /transactions/{id} until the status is final.',
  })
  @ApiCreatedResponse({ type: TransactionResponse })
  @ApiBadRequestResponse({
    type: ApiErrorResponse,
    description: 'VALIDATION_ERROR for a bad body, INVALID_QUANTITY for a quantity out of range',
  })
  @ApiNotFoundResponse({ type: ApiErrorResponse, description: 'PRODUCT_NOT_FOUND' })
  @ApiConflictResponse({ type: ApiErrorResponse, description: 'OUT_OF_STOCK' })
  @ApiTooManyRequestsResponse({
    type: ApiErrorResponse,
    description: `TOO_MANY_REQUESTS: more than ${CHECKOUT_RATE_LIMIT.default.limit} attempts in a minute from the same client`,
  })
  async create(
    @Body({ schema: createTransactionRequestSchema }) body: CreateTransactionRequest,
  ): Promise<TransactionResponse> {
    const result = await this.createTransaction.execute(body);
    if (!result.ok) {
      throw toHttpException(result.error);
    }

    return new TransactionResponse(result.value);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Read a transaction',
    description: 'While it is PENDING, asks the payment gateway for news before answering.',
  })
  @ApiOkResponse({ type: TransactionResponse })
  @ApiBadRequestResponse({ type: ApiErrorResponse, description: 'The id is not a UUID' })
  @ApiNotFoundResponse({ type: ApiErrorResponse, description: 'TRANSACTION_NOT_FOUND' })
  async findOne(@Param('id', ParseUUIDPipe) id: string): Promise<TransactionResponse> {
    const result = await this.getTransaction.execute(id);
    if (!result.ok) {
      throw toHttpException(result.error);
    }

    return new TransactionResponse(result.value);
  }
}
