import { err, ok } from '../../../shared/result';
import { ChargeRequest } from '../domain/payment-gateway';
import { paymentGatewayRejected, paymentGatewayUnavailable } from '../domain/transaction.errors';
import {
  HttpPaymentGateway,
  REQUEST_TIMEOUT_MS,
} from '../infrastructure/payment-gateway/http-payment-gateway';
import { integritySignature } from '../infrastructure/payment-gateway/integrity-signature';

const settings = {
  baseUrl: 'https://gateway.test/v1',
  privateKey: 'prv_test_key',
  integritySecret: 'test_integrity_secret',
};

const aChargeRequest = (): ChargeRequest => ({
  reference: 'ORBY-9d8c7b6a',
  amountInCents: 16_300_000,
  currency: 'COP',
  customerEmail: 'ana@example.com',
  cardToken: 'tok_test_card',
  installments: 3,
  acceptanceToken: 'acceptance-token',
  acceptPersonalAuth: 'personal-auth-token',
});

const jsonResponse = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('HttpPaymentGateway', () => {
  let fetchMock: jest.SpiedFunction<typeof fetch>;
  let warn: jest.SpyInstance;
  const gateway = new HttpPaymentGateway(settings);

  beforeEach(() => {
    fetchMock = jest.spyOn(globalThis, 'fetch');
    warn = jest.spyOn(gateway['logger'], 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const lastRequest = () => {
    const [url, init] = fetchMock.mock.calls[0];
    return { url, init: init as RequestInit };
  };

  describe('charge', () => {
    it('should create a card transaction signed with the integrity secret', async () => {
      fetchMock.mockResolvedValue(jsonResponse(201, { data: { id: 'gw-1', status: 'PENDING' } }));
      const request = aChargeRequest();

      const result = await gateway.charge(request);

      expect(result).toEqual(ok({ gatewayTransactionId: 'gw-1', status: 'PENDING' }));
      const { url, init } = lastRequest();
      expect(url).toBe('https://gateway.test/v1/transactions');
      expect(init.method).toBe('POST');
      expect(init.headers).toEqual({
        Authorization: 'Bearer prv_test_key',
        'Content-Type': 'application/json',
      });
      expect(init.signal).toBeInstanceOf(AbortSignal);
      expect(JSON.parse(init.body as string)).toEqual({
        amount_in_cents: 16_300_000,
        currency: 'COP',
        customer_email: 'ana@example.com',
        reference: 'ORBY-9d8c7b6a',
        signature: integritySignature('ORBY-9d8c7b6a', 16_300_000, 'COP', 'test_integrity_secret'),
        acceptance_token: 'acceptance-token',
        accept_personal_auth: 'personal-auth-token',
        payment_method: { type: 'CARD', token: 'tok_test_card', installments: 3 },
      });
    });

    it('should report the status and the error type of a 4xx answer', async () => {
      fetchMock.mockResolvedValue(
        jsonResponse(422, { error: { type: 'INPUT_VALIDATION_ERROR', messages: {} } }),
      );

      const result = await gateway.charge(aChargeRequest());

      expect(result).toEqual(err(paymentGatewayRejected('HTTP 422 INPUT_VALIDATION_ERROR')));
    });

    it('should report a 5xx answer without a JSON body', async () => {
      fetchMock.mockResolvedValue(new Response('Bad gateway', { status: 502 }));

      expect(await gateway.charge(aChargeRequest())).toEqual(
        err(paymentGatewayRejected('HTTP 502')),
      );
    });

    it('should report a network error', async () => {
      fetchMock.mockRejectedValue(new TypeError('fetch failed'));

      expect(await gateway.charge(aChargeRequest())).toEqual(
        err(paymentGatewayRejected('network error')),
      );
    });

    it('should report a timeout', async () => {
      fetchMock.mockRejectedValue(new DOMException('The operation timed out', 'TimeoutError'));

      expect(await gateway.charge(aChargeRequest())).toEqual(
        err(paymentGatewayRejected('timed out')),
      );
    });

    it('should report an answer it does not understand', async () => {
      fetchMock.mockResolvedValue(jsonResponse(201, { data: { id: 'gw-1', status: 'UNKNOWN' } }));

      expect(await gateway.charge(aChargeRequest())).toEqual(
        err(paymentGatewayRejected('unexpected response')),
      );
    });

    it('should never log the card token or the keys', async () => {
      fetchMock.mockResolvedValue(jsonResponse(401, { error: { type: 'INVALID_ACCESS_TOKEN' } }));

      await gateway.charge(aChargeRequest());

      const logged = JSON.stringify(warn.mock.calls);
      expect(logged).not.toContain('tok_test_card');
      expect(logged).not.toContain(settings.privateKey);
      expect(logged).not.toContain(settings.integritySecret);
    });
  });

  describe('findStatus', () => {
    it('should read the status of the transaction with the private key', async () => {
      fetchMock.mockResolvedValue(jsonResponse(200, { data: { id: 'gw/1', status: 'APPROVED' } }));

      const result = await gateway.findStatus('gw/1');

      expect(result).toEqual(ok('APPROVED'));
      const { url, init } = lastRequest();
      expect(url).toBe('https://gateway.test/v1/transactions/gw%2F1');
      expect(init.method).toBe('GET');
      expect(init.headers).toMatchObject({ Authorization: 'Bearer prv_test_key' });
    });

    it('should report the payment gateway as unavailable when it fails', async () => {
      fetchMock.mockResolvedValue(jsonResponse(503, {}));

      expect(await gateway.findStatus('gw-1')).toEqual(err(paymentGatewayUnavailable('HTTP 503')));
    });
  });

  it('should give up after 10 seconds', () => {
    expect(REQUEST_TIMEOUT_MS).toBe(10_000);
  });
});
