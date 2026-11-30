import { err, ok } from '../../../shared/result';
import { paymentGatewayUnavailable } from '../domain/transaction.errors';
import {
  FAKE_CARD_TOKENS,
  FakePaymentGateway,
} from '../infrastructure/payment-gateway/fake-payment-gateway';
import { aCreateTransactionInput } from './transaction.builder';

const aCharge = (cardToken: string) => ({
  ...aCreateTransactionInput().payment,
  cardToken,
  reference: 'ORBY-1',
  amountInCents: 100,
  currency: 'COP' as const,
  customerEmail: 'ana@example.com',
});

describe('FakePaymentGateway', () => {
  it.each([
    [FAKE_CARD_TOKENS.approved, 'APPROVED'],
    [FAKE_CARD_TOKENS.declined, 'DECLINED'],
    [FAKE_CARD_TOKENS.error, 'ERROR'],
    [FAKE_CARD_TOKENS.pending, 'PENDING'],
  ])('should answer the token %s with %s', async (token, status) => {
    const result = await new FakePaymentGateway().charge(aCharge(token));

    expect(result).toEqual(ok({ gatewayTransactionId: expect.any(String), status }));
  });

  it('should reject an unknown token', async () => {
    const result = await new FakePaymentGateway().charge(aCharge('tok_unknown'));

    expect(result.ok).toBe(false);
  });

  it('should approve a pending charge later', async () => {
    const gateway = new FakePaymentGateway();
    const charge = await gateway.charge(aCharge(FAKE_CARD_TOKENS.pending));
    if (!charge.ok) throw new Error('Expected a charge');

    expect(await gateway.findStatus(charge.value.gatewayTransactionId)).toEqual(ok('APPROVED'));
  });

  it('should not know a transaction it never charged', async () => {
    expect(await new FakePaymentGateway().findStatus('missing')).toEqual(
      err(paymentGatewayUnavailable('fake gateway unavailable')),
    );
  });
});
