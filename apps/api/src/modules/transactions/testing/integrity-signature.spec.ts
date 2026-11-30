import { integritySignature } from '../infrastructure/payment-gateway/integrity-signature';

describe('integritySignature', () => {
  it('should match the reference vector of the payment gateway', () => {
    const signature = integritySignature(
      'sk8-438k4-xmxm392-sn2m',
      2_490_000,
      'COP',
      'prod_integrity_Z5mMke9x0k8gpErbDqwrJXMqsI6SFli6',
    );

    expect(signature).toBe('37c8407747e595535433ef8f6a811d853cd943046624a0ec04662b17bbf33bf5');
  });

  it('should change when the amount changes', () => {
    const original = integritySignature('ref', 100, 'COP', 'secret');

    expect(integritySignature('ref', 101, 'COP', 'secret')).not.toBe(original);
  });
});
