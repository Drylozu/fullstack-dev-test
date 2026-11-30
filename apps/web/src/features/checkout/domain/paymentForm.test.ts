import { firstInvalidField, validatePaymentForm, type PaymentFormValues } from './paymentForm';

const now = new Date(2026, 10, 30);

const validValues: PaymentFormValues = {
  cardNumber: '4242 4242 4242 4242',
  cardHolder: 'Ana Pérez',
  expiry: '12/30',
  cvc: '123',
  installments: 1,
  fullName: 'Ana Pérez',
  email: 'ana@example.com',
  phone: '3001234567',
  address: 'Calle 10 # 5-20',
  city: 'Medellín',
  department: 'Antioquia',
  acceptsTerms: true,
  acceptsPersonalData: true,
};

const emptyValues: PaymentFormValues = {
  cardNumber: '',
  cardHolder: '',
  expiry: '',
  cvc: '',
  installments: 1,
  fullName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  department: '',
  acceptsTerms: false,
  acceptsPersonalData: false,
};

describe('validatePaymentForm', () => {
  it('returns no errors for a complete form', () => {
    expect(validatePaymentForm(validValues, now)).toEqual({});
  });

  it('returns an error for each empty field', () => {
    expect(validatePaymentForm(emptyValues, now)).toEqual({
      cardNumber: 'INVALID_CARD_NUMBER',
      cardHolder: 'MISSING_CARD_HOLDER',
      expiry: 'INVALID_EXPIRY',
      cvc: 'INVALID_CVC',
      fullName: 'REQUIRED',
      email: 'REQUIRED',
      phone: 'REQUIRED',
      address: 'REQUIRED',
      city: 'REQUIRED',
      department: 'REQUIRED',
      acceptsTerms: 'TERMS_NOT_ACCEPTED',
      acceptsPersonalData: 'TERMS_NOT_ACCEPTED',
    });
  });

  it('reads the card number without the spaces the formatter adds', () => {
    expect(validatePaymentForm({ ...validValues, cardNumber: '6011 1111 1111 1117' }, now)).toEqual(
      { cardNumber: 'UNSUPPORTED_CARD_BRAND' },
    );
  });

  it('rejects a department that is not on the list', () => {
    expect(validatePaymentForm({ ...validValues, department: 'Texas' }, now)).toEqual({
      department: 'REQUIRED',
    });
  });
});

describe('firstInvalidField', () => {
  it('returns the first invalid field in screen order', () => {
    expect(firstInvalidField({ city: 'REQUIRED', cvc: 'INVALID_CVC' })).toBe('cvc');
  });

  it('returns undefined when there are no errors', () => {
    expect(firstInvalidField({})).toBeUndefined();
  });
});
