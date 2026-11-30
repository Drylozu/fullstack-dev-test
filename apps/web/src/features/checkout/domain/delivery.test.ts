import { COLOMBIAN_DEPARTMENTS, isColombianDepartment } from './departments';
import {
  normalizeDelivery,
  normalizePhone,
  validateEmail,
  validatePhone,
  validateRequired,
} from './delivery';
import { DEFAULT_INSTALLMENTS, INSTALLMENT_OPTIONS, isInstallments } from './installments';

describe('validateRequired', () => {
  it('accepts a value with text', () => {
    expect(validateRequired('Calle 10 # 5-20')).toBeNull();
  });

  it.each(['', '  '])('rejects "%s"', (value) => {
    expect(validateRequired(value)).toBe('REQUIRED');
  });
});

describe('validateEmail', () => {
  it.each(['ana@example.com', ' ana.perez+orby@correo.com.co '])('accepts "%s"', (email) => {
    expect(validateEmail(email)).toBeNull();
  });

  it.each(['ana', 'ana@', 'ana@example', 'ana @example.com', '@example.com'])(
    'rejects "%s"',
    (email) => {
      expect(validateEmail(email)).toBe('INVALID_EMAIL');
    },
  );

  it('asks for the email when it is empty', () => {
    expect(validateEmail('   ')).toBe('REQUIRED');
  });
});

describe('validatePhone', () => {
  it.each(['3001234567', '300 123 4567', '300-123-4567'])('accepts "%s"', (phone) => {
    expect(validatePhone(phone)).toBeNull();
  });

  it.each(['300123456', '30012345678', '6011234567', '+573001234567', '300123456a'])(
    'rejects "%s"',
    (phone) => {
      expect(validatePhone(phone)).toBe('INVALID_PHONE');
    },
  );

  it('asks for the phone when it is empty', () => {
    expect(validatePhone('')).toBe('REQUIRED');
  });
});

describe('normalizePhone', () => {
  it('removes spaces and dashes', () => {
    expect(normalizePhone('300 123-4567')).toBe('3001234567');
  });
});

describe('normalizeDelivery', () => {
  it('trims the text fields and keeps only the phone digits', () => {
    expect(
      normalizeDelivery({
        fullName: ' Ana Pérez ',
        email: ' ana@example.com ',
        phone: '300 123 4567',
        address: ' Calle 10 # 5-20 ',
        city: ' Medellín ',
        department: 'Antioquia',
      }),
    ).toEqual({
      fullName: 'Ana Pérez',
      email: 'ana@example.com',
      phone: '3001234567',
      address: 'Calle 10 # 5-20',
      city: 'Medellín',
      department: 'Antioquia',
    });
  });
});

describe('COLOMBIAN_DEPARTMENTS', () => {
  it('lists the 32 departments plus Bogotá D.C. once each', () => {
    expect(COLOMBIAN_DEPARTMENTS).toHaveLength(33);
    expect(new Set(COLOMBIAN_DEPARTMENTS).size).toBe(33);
    expect(COLOMBIAN_DEPARTMENTS).toContain('Bogotá D.C.');
  });

  it('recognizes only the listed departments', () => {
    expect(isColombianDepartment('Antioquia')).toBe(true);
    expect(isColombianDepartment('Texas')).toBe(false);
    expect(isColombianDepartment('')).toBe(false);
  });
});

describe('installments', () => {
  it('offers 1, 2, 3, 6, 12, 24 and 36 with 1 by default', () => {
    expect(INSTALLMENT_OPTIONS).toEqual([1, 2, 3, 6, 12, 24, 36]);
    expect(DEFAULT_INSTALLMENTS).toBe(1);
  });

  it('recognizes only the offered options', () => {
    expect(isInstallments(12)).toBe(true);
    expect(isInstallments(5)).toBe(false);
    expect(isInstallments('12')).toBe(false);
  });
});
