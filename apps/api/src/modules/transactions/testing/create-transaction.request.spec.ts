import { createTransactionRequestSchema } from '../infrastructure/http/create-transaction.request';
import { aCreateTransactionInput } from './transaction.builder';

const aBody = () => JSON.parse(JSON.stringify(aCreateTransactionInput())) as Record<string, any>;

const issuesOf = (body: unknown) => {
  const result = createTransactionRequestSchema.safeParse(body);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join('.'));
};

describe('createTransactionRequestSchema', () => {
  it('should accept a valid body', () => {
    expect(createTransactionRequestSchema.parse(aBody())).toEqual(aCreateTransactionInput());
  });

  it('should trim the strings and lowercase the email', () => {
    const body = aBody();
    body.customer.fullName = '  Ana Gómez  ';
    body.customer.email = ' ANA@Example.com ';
    body.delivery.city = ' Medellín ';

    const parsed = createTransactionRequestSchema.parse(body);

    expect(parsed.customer).toMatchObject({ fullName: 'Ana Gómez', email: 'ana@example.com' });
    expect(parsed.delivery.city).toBe('Medellín');
  });

  it.each(['300123456', '30012345678', '6011234567', '300 123 4567', 'abcdefghij'])(
    'should reject the phone %p',
    (phone) => {
      const body = aBody();
      body.customer.phone = phone;

      expect(issuesOf(body)).toEqual(['customer.phone']);
    },
  );

  it.each([0, 4, 5, 48, 1.5, '1'])('should reject %p installments', (installments) => {
    const body = aBody();
    body.payment.installments = installments;

    expect(issuesOf(body)).toEqual(['payment.installments']);
  });

  it.each(['amex', 'VISA', ''])('should reject the card brand %p', (cardBrand) => {
    const body = aBody();
    body.payment.cardBrand = cardBrand;

    expect(issuesOf(body)).toEqual(['payment.cardBrand']);
  });

  it.each(['424', '42424', 'abcd'])('should reject %p as the last four digits', (cardLastFour) => {
    const body = aBody();
    body.payment.cardLastFour = cardLastFour;

    expect(issuesOf(body)).toEqual(['payment.cardLastFour']);
  });

  it('should reject blank and too long strings', () => {
    const body = aBody();
    body.customer.fullName = '   ';
    body.delivery.address = 'a'.repeat(201);

    expect(issuesOf(body)).toEqual(['customer.fullName', 'delivery.address']);
  });

  it('should reject an invalid email and product id', () => {
    const body = aBody();
    body.customer.email = 'not-an-email';
    body.productId = 'not-a-uuid';

    expect(issuesOf(body)).toEqual(['productId', 'customer.email']);
  });

  it('should reject fields it does not know, at any level', () => {
    const body = aBody();
    body.status = 'APPROVED';
    body.payment.cardNumber = '4242424242424242';

    expect(issuesOf(body)).toEqual(['payment', '']);
  });

  it('should leave the quantity range to the domain', () => {
    const body = aBody();
    body.quantity = 50;

    expect(issuesOf(body)).toEqual([]);
  });
});
