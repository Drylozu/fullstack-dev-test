import {
  Controller,
  Get,
  HttpException,
  NotFoundException,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrorResponse } from '../../../../shared/http/api-error';
import { GetStockUseCase } from '../../application/get-stock.use-case';
import { ListStockUseCase } from '../../application/list-stock.use-case';
import { Err } from '../../../../shared/result';
import { StockResponse } from './stock.response';

@ApiTags('stock')
@Controller('stock')
export class StockController {
  constructor(
    private readonly listStock: ListStockUseCase,
    private readonly getStock: GetStockUseCase,
  ) {}

  // The product list shows every product's units with one request instead of one per card.
  @Get()
  @ApiOkResponse({ type: StockResponse, isArray: true })
  async list(): Promise<StockResponse[]> {
    const result = await this.listStock.execute();
    if (!result.ok) {
      throw toHttpException(result.error);
    }

    return result.value.map((stock) => new StockResponse(stock));
  }

  @Get(':productId')
  @ApiOkResponse({ type: StockResponse })
  @ApiBadRequestResponse({ type: ApiErrorResponse, description: 'The product id is not a UUID' })
  @ApiNotFoundResponse({
    type: ApiErrorResponse,
    description: 'No stock exists for this product',
  })
  async findOne(@Param('productId', ParseUUIDPipe) productId: string): Promise<StockResponse> {
    const result = await this.getStock.execute(productId);
    if (!result.ok) {
      throw toHttpException(result.error);
    }

    return new StockResponse(result.value);
  }
}

// Derived from the use case, so a new error type it returns reaches the switch below.
type StockError = ErrorOf<Awaited<ReturnType<GetStockUseCase['execute']>>>;

type ErrorOf<Outcome> = Outcome extends Err<infer Error> ? Error : never;

function toHttpException(error: StockError): HttpException {
  switch (error.type) {
    case 'STOCK_NOT_FOUND':
      return new NotFoundException({
        code: error.type,
        message: `Stock for product ${error.productId} not found`,
      });
    default: {
      // Fails to compile when an error type has no case above.
      const unhandledType: never = error.type;
      throw new Error(`Unhandled stock error: ${String(unhandledType)}`);
    }
  }
}
