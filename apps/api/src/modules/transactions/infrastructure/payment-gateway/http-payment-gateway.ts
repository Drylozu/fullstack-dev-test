import { Logger } from '@nestjs/common';
import { z } from 'zod';
import { err, map, mapError, ok, Result } from '../../../../shared/result';
import { ChargeOutcome, ChargeRequest, PaymentGateway } from '../../domain/payment-gateway';
import { TRANSACTION_STATUSES, TransactionStatus } from '../../domain/transaction';
import {
  paymentGatewayRejected,
  PaymentGatewayRejected,
  paymentGatewayUnavailable,
  PaymentGatewayUnavailable,
} from '../../domain/transaction.errors';
import { integritySignature } from './integrity-signature';

export const REQUEST_TIMEOUT_MS = 10_000;

export type HttpPaymentGatewaySettings = Readonly<{
  baseUrl: string;
  privateKey: string;
  integritySecret: string;
}>;

type GatewayCreateTransactionBody = {
  amount_in_cents: number;
  currency: string;
  customer_email: string;
  reference: string;
  signature: string;
  acceptance_token: string;
  accept_personal_auth: string;
  payment_method: { type: 'CARD'; token: string; installments: number };
};

const gatewayTransactionResponseSchema = z.object({
  data: z.object({ id: z.string().min(1), status: z.enum(TRANSACTION_STATUSES) }),
});

const gatewayErrorResponseSchema = z.object({ error: z.object({ type: z.string() }) });

type GatewayTransaction = Readonly<{ id: string; status: TransactionStatus }>;

// Reasons only carry the HTTP status and the gateway's error type, never the token or the keys.
export class HttpPaymentGateway extends PaymentGateway {
  private readonly logger = new Logger(HttpPaymentGateway.name);

  constructor(private readonly settings: HttpPaymentGatewaySettings) {
    super();
  }

  async charge(request: ChargeRequest): Promise<Result<ChargeOutcome, PaymentGatewayRejected>> {
    const body: GatewayCreateTransactionBody = {
      amount_in_cents: request.amountInCents,
      currency: request.currency,
      customer_email: request.customerEmail,
      reference: request.reference,
      signature: integritySignature(
        request.reference,
        request.amountInCents,
        request.currency,
        this.settings.integritySecret,
      ),
      acceptance_token: request.acceptanceToken,
      accept_personal_auth: request.acceptPersonalAuth,
      payment_method: {
        type: 'CARD',
        token: request.cardToken,
        installments: request.installments,
      },
    };

    const transaction = await this.send('/transactions', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    const outcome = map(transaction, ({ id, status }) => ({ gatewayTransactionId: id, status }));

    return mapError(outcome, (reason) => {
      this.logger.warn(`Charge for ${request.reference} failed: ${reason}`);
      return paymentGatewayRejected(reason);
    });
  }

  async findStatus(
    gatewayTransactionId: string,
  ): Promise<Result<TransactionStatus, PaymentGatewayUnavailable>> {
    const transaction = await this.send(
      `/transactions/${encodeURIComponent(gatewayTransactionId)}`,
      {
        method: 'GET',
      },
    );
    const status = map(transaction, ({ status }) => status);

    return mapError(status, (reason) => {
      this.logger.warn(`Status of ${gatewayTransactionId} unavailable: ${reason}`);
      return paymentGatewayUnavailable(reason);
    });
  }

  private async send(
    path: string,
    init: Pick<RequestInit, 'method' | 'body'>,
  ): Promise<Result<GatewayTransaction, string>> {
    let response: Response;
    try {
      response = await fetch(`${this.settings.baseUrl}${path}`, {
        ...init,
        headers: {
          Authorization: `Bearer ${this.settings.privateKey}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (error) {
      // AbortSignal.timeout rejects with a DOMException, which isn't an Error in every realm.
      const timedOut = (error as { name?: unknown } | null)?.name === 'TimeoutError';
      return err(timedOut ? 'timed out' : 'network error');
    }

    const responseBody = await readJson(response);
    if (!response.ok) {
      const gatewayError = gatewayErrorResponseSchema.safeParse(responseBody);
      const errorType = gatewayError.success ? ` ${gatewayError.data.error.type}` : '';
      return err(`HTTP ${response.status}${errorType}`);
    }

    const transaction = gatewayTransactionResponseSchema.safeParse(responseBody);
    if (!transaction.success) {
      return err('unexpected response');
    }

    return ok(transaction.data.data);
  }
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}
