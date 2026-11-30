import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrorResponse } from '../../../../shared/http/api-error';
import { QuoteCheckoutUseCase } from '../../application/quote-checkout.use-case';
import { quoteQuerySchema } from './quote.request';
import type { QuoteQuery } from './quote.request';
import { QuoteResponse } from './quote.response';
import { toHttpException } from './transactions-http-error';

@ApiTags('checkout')
@Controller('checkout')
export class CheckoutController {
  constructor(private readonly quoteCheckout: QuoteCheckoutUseCase) {}

  @Get('quote')
  @ApiOperation({ summary: 'Price a purchase before paying: product amount, fees and total' })
  @ApiOkResponse({ type: QuoteResponse })
  @ApiBadRequestResponse({
    type: ApiErrorResponse,
    description: 'VALIDATION_ERROR for a bad query, INVALID_QUANTITY for a quantity out of range',
  })
  @ApiNotFoundResponse({ type: ApiErrorResponse, description: 'PRODUCT_NOT_FOUND' })
  async quote(@Query({ schema: quoteQuerySchema }) query: QuoteQuery): Promise<QuoteResponse> {
    const result = await this.quoteCheckout.execute(query.productId, query.quantity);
    if (!result.ok) {
      throw toHttpException(result.error);
    }

    return new QuoteResponse(result.value);
  }
}
