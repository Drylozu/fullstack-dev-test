import {
  detectCardBrand,
  formatCardNumber,
  formatCvc,
  formatExpiry,
  isValidLuhn,
  onlyDigits,
  parseExpiry,
  validateCardHolder,
  validateCardNumber,
  validateCvc,
  validateExpiry,
} from './card';

describe('detectCardBrand', () => {
  it.each([
    ['4242424242424242', 'visa'],
    ['4', 'visa'],
    ['5105105105105100', 'mastercard'],
    ['5555555555554444', 'mastercard'],
    ['2221000000000009', 'mastercard'],
    ['2720999999999996', 'mastercard'],
    ['50', 'unknown'],
    ['56', 'unknown'],
    ['2220999999999999', 'unknown'],
    ['2721000000000000', 'unknown'],
    ['6011111111111117', 'unknown'],
    ['5', 'unknown'],
    ['222', 'unknown'],
    ['', 'unknown'],
  ])('detects %s as %s', (digits, brand) => {
    expect(detectCardBrand(digits)).toBe(brand);
  });
});

describe('isValidLuhn', () => {
  it.each(['4242424242424242', '4111111111111111', '5555555555554444', '2223003122003222'])(
    'accepts %s',
    (digits) => {
      expect(isValidLuhn(digits)).toBe(true);
    },
  );

  it.each(['4242424242424241', '4111111111111112', '', '4242 4242 4242 4242'])(
    'rejects "%s"',
    (digits) => {
      expect(isValidLuhn(digits)).toBe(false);
    },
  );
});

describe('validateCardNumber', () => {
  it.each([
    ['a 16 digit Visa', '4242424242424242'],
    ['another 16 digit Visa', '4111111111111111'],
    ['a 13 digit Visa', '4222222222222'],
    ['a 19 digit Visa', '4111111111111111110'],
    ['a Mastercard from the 51-55 range', '5555555555554444'],
    ['a Mastercard from the 2221-2720 range', '2223003122003222'],
  ])('accepts %s', (_description, digits) => {
    expect(validateCardNumber(digits)).toBeNull();
  });

  it('rejects a number that fails the Luhn check', () => {
    expect(validateCardNumber('4242424242424241')).toBe('INVALID_CARD_NUMBER');
  });

  it.each([
    ['a 15 digit Visa', '424242424242424'],
    ['a 17 digit Visa', '42424242424242424'],
    ['a 15 digit Mastercard', '555555555555444'],
    ['a 19 digit Mastercard', '5555555555554444000'],
  ])('rejects %s', (_description, digits) => {
    expect(validateCardNumber(digits)).toBe('INVALID_CARD_NUMBER');
  });

  it('rejects an empty number or one with other characters', () => {
    expect(validateCardNumber('')).toBe('INVALID_CARD_NUMBER');
    expect(validateCardNumber('4242 4242 4242 4242')).toBe('INVALID_CARD_NUMBER');
  });

  it('rejects a brand other than Visa or Mastercard', () => {
    expect(validateCardNumber('6011111111111117')).toBe('UNSUPPORTED_CARD_BRAND');
    expect(validateCardNumber('378282246310005')).toBe('UNSUPPORTED_CARD_BRAND');
  });
});

describe('validateExpiry', () => {
  const now = new Date(2026, 10, 30);

  it('accepts the current month, because the card works until its last day', () => {
    expect(validateExpiry('11/26', now)).toBeNull();
    expect(validateExpiry('11/26', new Date(2026, 10, 1))).toBeNull();
  });

  it('accepts a future month', () => {
    expect(validateExpiry('12/26', now)).toBeNull();
    expect(validateExpiry('01/27', now)).toBeNull();
  });

  it('rejects the previous month', () => {
    expect(validateExpiry('10/26', now)).toBe('INVALID_EXPIRY');
  });

  it('rejects a past year', () => {
    expect(validateExpiry('12/25', now)).toBe('INVALID_EXPIRY');
  });

  it.each(['13/27', '00/27'])('rejects month %s', (expiry) => {
    expect(validateExpiry(expiry, now)).toBe('INVALID_EXPIRY');
  });

  it.each(['', '1', '12/', '12/2', '12/2027'])('rejects the incomplete date "%s"', (expiry) => {
    expect(validateExpiry(expiry, now)).toBe('INVALID_EXPIRY');
  });
});

describe('parseExpiry', () => {
  it('splits a full date into month and two digit year', () => {
    expect(parseExpiry('07/31')).toEqual({ month: '07', year: '31' });
  });

  it('returns null for an incomplete date', () => {
    expect(parseExpiry('07/3')).toBeNull();
  });
});

describe('validateCvc', () => {
  it('accepts exactly three digits', () => {
    expect(validateCvc('123')).toBeNull();
  });

  it.each(['', '12', '1234', '12a'])('rejects "%s"', (cvc) => {
    expect(validateCvc(cvc)).toBe('INVALID_CVC');
  });
});

describe('validateCardHolder', () => {
  it('accepts a name', () => {
    expect(validateCardHolder('Ana Pérez')).toBeNull();
  });

  it.each(['', '   '])('rejects "%s"', (cardHolder) => {
    expect(validateCardHolder(cardHolder)).toBe('MISSING_CARD_HOLDER');
  });
});

describe('onlyDigits', () => {
  it('drops everything that is not a digit', () => {
    expect(onlyDigits('4242 4242-42a')).toBe('4242424242');
  });
});

describe('formatCardNumber', () => {
  it('groups the digits in blocks of four', () => {
    expect(formatCardNumber('4242424242424242')).toBe('4242 4242 4242 4242');
    expect(formatCardNumber('42424')).toBe('4242 4');
  });

  it('ignores characters that are not digits', () => {
    expect(formatCardNumber('4242-4242 abc')).toBe('4242 4242');
  });

  it('keeps at most 19 digits', () => {
    expect(formatCardNumber('41111111111111111109999')).toBe('4111 1111 1111 1111 110');
  });

  it('returns an empty string for an empty value', () => {
    expect(formatCardNumber('')).toBe('');
  });
});

describe('formatCvc', () => {
  it('keeps at most three digits', () => {
    expect(formatCvc('12a34')).toBe('123');
  });
});

describe('formatExpiry', () => {
  it('adds the slash after the month while typing', () => {
    expect(formatExpiry('1', '')).toBe('1');
    expect(formatExpiry('12', '1')).toBe('12/');
    expect(formatExpiry('12/3', '12/')).toBe('12/3');
    expect(formatExpiry('12/34', '12/3')).toBe('12/34');
  });

  it('lets backspace remove the slash', () => {
    expect(formatExpiry('12', '12/')).toBe('12');
  });

  it('formats a pasted date', () => {
    expect(formatExpiry('1234')).toBe('12/34');
    expect(formatExpiry('12/345')).toBe('12/34');
  });

  it('shortens a four digit year from autofill', () => {
    expect(formatExpiry('07/2031')).toBe('07/31');
    expect(formatExpiry('7/2031')).toBe('07/31');
  });

  it('ignores characters that are not digits', () => {
    expect(formatExpiry('ab')).toBe('');
  });
});
