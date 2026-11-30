import { formatPrice } from './formatPrice';

const normalizeSpaces = (text: string) => text.replace(/\s/g, ' ');

describe('formatPrice', () => {
  it('formats cents as Colombian pesos with thousands separators', () => {
    expect(normalizeSpaces(formatPrice(329_990_000))).toBe('$ 3.299.900');
  });

  it('formats zero', () => {
    expect(normalizeSpaces(formatPrice(0))).toBe('$ 0');
  });

  it('rounds leftover cents to whole pesos', () => {
    expect(normalizeSpaces(formatPrice(149))).toBe('$ 1');
    expect(normalizeSpaces(formatPrice(150))).toBe('$ 2');
  });

  it('formats amounts below one peso', () => {
    expect(normalizeSpaces(formatPrice(40))).toBe('$ 0');
  });
});
