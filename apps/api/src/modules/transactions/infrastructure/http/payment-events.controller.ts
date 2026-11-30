import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ApiErrorResponse } from '../../../../shared/http/api-error';
import { HandlePaymentEventUseCase } from '../../application/handle-payment-event.use-case';
import { toHttpException } from './transactions-http-error';

@ApiTags('payment gateway')
@Controller('payment-gateway')
export class PaymentEventsController {
  constructor(private readonly handlePaymentEvent: HandlePaymentEventUseCase) {}

  @Post('events')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Webhook the payment gateway calls when a transaction changes',
    description:
      'Idempotent: an event for a transaction that is already final, or for an unknown ' +
      'reference, is acknowledged with 200 and changes nothing.',
  })
  // The body is the payment gateway's own format; ChecksumPaymentEventVerifier parses it.
  @ApiBody({
    schema: {
      type: 'object',
      example: {
        event: 'transaction.updated',
        data: {
          transaction: {
            id: '15113-1732978800-12345',
            reference: 'ORBY-9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a',
            status: 'APPROVED',
            amount_in_cents: 331_290_000,
          },
        },
        signature: {
          properties: ['transaction.id', 'transaction.status', 'transaction.amount_in_cents'],
          checksum: '3476dda50f64cd7cbd160689640506fea4b8d5c6fb3b3a0d0c3b1b8f1e9f7a10',
        },
        timestamp: 1_732_978_800,
      },
    },
  })
  @ApiOkResponse({ description: 'The event was verified and acknowledged' })
  @ApiUnauthorizedResponse({
    type: ApiErrorResponse,
    description: 'INVALID_EVENT_SIGNATURE: the checksum is wrong or the body cannot be checked',
  })
  async receive(@Body() payload: unknown): Promise<void> {
    const result = await this.handlePaymentEvent.execute(payload);
    if (!result.ok) {
      throw toHttpException(result.error);
    }
  }
}
