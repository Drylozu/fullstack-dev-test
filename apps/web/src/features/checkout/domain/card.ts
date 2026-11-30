export const CARD_BRANDS = ['visa', 'mastercard', 'unknown'] as const;

export type CardBrand = (typeof CARD_BRANDS)[number];

export type CardNumberError = 'INVALID_CARD_NUMBER' | 'UNSUPPORTED_CARD_BRAND';
export type ExpiryError = 'INVALID_EXPIRY';
export type CvcError = 'INVALID_CVC';
export type CardHolderError = 'MISSING_CARD_HOLDER';

const MAX_CARD_NUMBER_DIGITS = 19;
const CVC_DIGITS = 3;
const CARD_NUMBER_GROUP_SIZE = 4;
const EXPIRY_DIGITS = 4;
const MONTH_DIGITS = 2;
const FIRST_YEAR_OF_CENTURY = 2000;
const MONTHS_PER_YEAR = 12;

const VALID_LENGTHS_BY_BRAND: Record<Exclude<CardBrand, 'unknown'>, readonly number[]> = {
  visa: [13, 16, 19],
  mastercard: [16],
};

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

function startsWithinRange(digits: string, prefixLength: number, min: number, max: number) {
  if (digits.length < prefixLength) return false;
  const prefix = Number(digits.slice(0, prefixLength));
  return prefix >= min && prefix <= max;
}

export function detectCardBrand(digits: string): CardBrand {
  if (digits.startsWith('4')) return 'visa';
  if (startsWithinRange(digits, 2, 51, 55) || startsWithinRange(digits, 4, 2221, 2720)) {
    return 'mastercard';
  }
  return 'unknown';
}

export function isValidLuhn(digits: string): boolean {
  if (!/^\d+$/.test(digits)) return false;
  let sum = 0;
  for (let index = 0; index < digits.length; index++) {
    const digit = Number(digits[digits.length - 1 - index]);
    const shouldDouble = index % 2 === 1;
    const value = shouldDouble ? digit * 2 : digit;
    sum += value > 9 ? value - 9 : value;
  }
  return sum % 10 === 0;
}

export function validateCardNumber(digits: string): CardNumberError | null {
  if (!/^\d+$/.test(digits)) return 'INVALID_CARD_NUMBER';
  const brand = detectCardBrand(digits);
  if (brand === 'unknown') return 'UNSUPPORTED_CARD_BRAND';
  if (!VALID_LENGTHS_BY_BRAND[brand].includes(digits.length)) return 'INVALID_CARD_NUMBER';
  return isValidLuhn(digits) ? null : 'INVALID_CARD_NUMBER';
}

export type ExpiryParts = { month: string; year: string };

export function parseExpiry(mmYY: string): ExpiryParts | null {
  const digits = onlyDigits(mmYY);
  if (digits.length !== EXPIRY_DIGITS) return null;
  return { month: digits.slice(0, MONTH_DIGITS), year: digits.slice(MONTH_DIGITS) };
}

function monthIndex(year: number, month: number): number {
  return year * MONTHS_PER_YEAR + month;
}

export function validateExpiry(mmYY: string, now: Date): ExpiryError | null {
  const expiry = parseExpiry(mmYY);
  if (!expiry) return 'INVALID_EXPIRY';
  const month = Number(expiry.month);
  if (month < 1 || month > MONTHS_PER_YEAR) return 'INVALID_EXPIRY';
  const year = FIRST_YEAR_OF_CENTURY + Number(expiry.year);
  // The card works until the last day of its month, so the current month is still valid.
  const isExpired = monthIndex(year, month) < monthIndex(now.getFullYear(), now.getMonth() + 1);
  return isExpired ? 'INVALID_EXPIRY' : null;
}

export function validateCvc(cvc: string): CvcError | null {
  return /^\d{3}$/.test(cvc) ? null : 'INVALID_CVC';
}

export function validateCardHolder(cardHolder: string): CardHolderError | null {
  return cardHolder.trim() ? null : 'MISSING_CARD_HOLDER';
}

export function formatCardNumber(value: string): string {
  const digits = onlyDigits(value).slice(0, MAX_CARD_NUMBER_DIGITS);
  const groups = digits.match(new RegExp(`.{1,${CARD_NUMBER_GROUP_SIZE}}`, 'g')) ?? [];
  return groups.join(' ');
}

export function formatCvc(value: string): string {
  return onlyDigits(value).slice(0, CVC_DIGITS);
}

// Autofill can send a four digit year, such as 07/2031.
const EXPIRY_WITH_FULL_YEAR = /^\s*(\d{1,2})\s*\/\s*\d{2}(\d{2})\s*$/;

// Adds the slash only while typing forward, so deleting it with backspace doesn't bring it back.
export function formatExpiry(value: string, previousValue = ''): string {
  const fullYearMatch = EXPIRY_WITH_FULL_YEAR.exec(value);
  if (fullYearMatch) return `${fullYearMatch[1].padStart(MONTH_DIGITS, '0')}/${fullYearMatch[2]}`;
  const digits = onlyDigits(value).slice(0, EXPIRY_DIGITS);
  const isDeleting = value.length < previousValue.length;
  if (digits.length > MONTH_DIGITS) {
    return `${digits.slice(0, MONTH_DIGITS)}/${digits.slice(MONTH_DIGITS)}`;
  }
  if (digits.length === MONTH_DIGITS && !isDeleting) return `${digits}/`;
  return digits;
}
