import { err, ok, Result } from '../../../../shared/result';
import { ChargeOutcome, ChargeRequest, PaymentGateway } from '../../domain/payment-gateway';
import { TransactionStatus } from '../../domain/transaction';
import {
  paymentGatewayRejected,
  PaymentGatewayRejected,
  paymentGatewayUnavailable,
  PaymentGatewayUnavailable,
} from '../../domain/transaction.errors';

// Card tokens the fake understands. Any other token is rejected, as the real gateway would.
export const FAKE_CARD_TOKENS = {
  approved: 'tok_fake_approved',
  declined: 'tok_fake_declined',
  error: 'tok_fake_error',
  // Charged as PENDING; findStatus answers APPROVED, like a payment the gateway settles later.
  pending: 'tok_fake_pending',
  rejected: 'tok_fake_rejected',
} as const;

type FakeCharge = Readonly<{ chargeStatus: TransactionStatus; laterStatus: TransactionStatus }>;

const CHARGES_BY_TOKEN: Readonly<Record<string, FakeCharge>> = {
  [FAKE_CARD_TOKENS.approved]: { chargeStatus: 'APPROVED', laterStatus: 'APPROVED' },
  [FAKE_CARD_TOKENS.declined]: { chargeStatus: 'DECLINED', laterStatus: 'DECLINED' },
  [FAKE_CARD_TOKENS.error]: { chargeStatus: 'ERROR', laterStatus: 'ERROR' },
  [FAKE_CARD_TOKENS.pending]: { chargeStatus: 'PENDING', laterStatus: 'APPROVED' },
};

// Stands in for the payment gateway in unit and e2e tests, so they never call the network.
export class FakePaymentGateway extends PaymentGateway {
  readonly charges: ChargeRequest[] = [];
  private readonly statusByGatewayId = new Map<string, TransactionStatus>();
  private available = true;

  async charge(request: ChargeRequest): Promise<Result<ChargeOutcome, PaymentGatewayRejected>> {
    this.charges.push(request);
    const fakeCharge = CHARGES_BY_TOKEN[request.cardToken];
    if (!fakeCharge) {
      return err(paymentGatewayRejected('HTTP 422 INPUT_VALIDATION_ERROR'));
    }

    const gatewayTransactionId = `fake-${this.charges.length}-${request.reference}`;
    this.statusByGatewayId.set(gatewayTransactionId, fakeCharge.laterStatus);
    return ok({ gatewayTransactionId, status: fakeCharge.chargeStatus });
  }

  async findStatus(
    gatewayTransactionId: string,
  ): Promise<Result<TransactionStatus, PaymentGatewayUnavailable>> {
    const status = this.statusByGatewayId.get(gatewayTransactionId);
    if (!this.available || !status) {
      return err(paymentGatewayUnavailable('fake gateway unavailable'));
    }

    return ok(status);
  }

  completeLater(gatewayTransactionId: string, status: TransactionStatus): void {
    this.statusByGatewayId.set(gatewayTransactionId, status);
  }

  goOffline(): void {
    this.available = false;
  }
}
