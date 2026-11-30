import { validateDatabaseEnvironment, validateEnvironment } from './environment';

const DATABASE_URL = 'postgres://user:password@localhost:5432/database';

const gatewayVariables = {
  PAYMENT_GATEWAY_BASE_URL: 'https://gateway.example.com/v1',
  PAYMENT_GATEWAY_PRIVATE_KEY: 'private-key-value',
  PAYMENT_GATEWAY_INTEGRITY_SECRET: 'integrity-secret-value',
  PAYMENT_GATEWAY_EVENTS_SECRET: 'events-secret-value',
};

const validVariables = { DATABASE_URL, ...gatewayVariables };

describe('validateEnvironment', () => {
  it('should return the parsed variables when they are valid', () => {
    const environment = validateEnvironment({ PORT: '4000', ...validVariables });

    expect(environment).toEqual({ PORT: 4000, ...validVariables });
  });

  it('should default PORT to 3000 when it is not set', () => {
    const environment = validateEnvironment(validVariables);

    expect(environment.PORT).toBe(3000);
  });

  it('should default PORT to 3000 when it is empty', () => {
    const environment = validateEnvironment({ PORT: '', ...validVariables });

    expect(environment.PORT).toBe(3000);
  });

  it('should not return variables it does not validate', () => {
    const environment = validateEnvironment({ ...validVariables, UNRELATED: 'value' });

    expect(environment).not.toHaveProperty('UNRELATED');
  });

  it('should fail when DATABASE_URL is missing', () => {
    expect(() => validateEnvironment(gatewayVariables)).toThrow('DATABASE_URL is required');
  });

  it('should fail when DATABASE_URL is blank', () => {
    expect(() => validateEnvironment({ ...validVariables, DATABASE_URL: '  ' })).toThrow(
      'DATABASE_URL is required',
    );
  });

  it.each(['abc', '3000.5', '0', '70000'])('should fail when PORT is %p', (port) => {
    expect(() => validateEnvironment({ PORT: port, ...validVariables })).toThrow(
      `PORT must be an integer between 1 and 65535, got "${port}"`,
    );
  });

  it('should drop the trailing slash of the payment gateway base URL', () => {
    const environment = validateEnvironment({
      ...validVariables,
      PAYMENT_GATEWAY_BASE_URL: 'https://gateway.example.com/v1/',
    });

    expect(environment.PAYMENT_GATEWAY_BASE_URL).toBe('https://gateway.example.com/v1');
  });

  it.each([undefined, '', 'not a url', 'ftp://gateway.example.com'])(
    'should fail when PAYMENT_GATEWAY_BASE_URL is %p',
    (baseUrl) => {
      expect(() =>
        validateEnvironment({ ...validVariables, PAYMENT_GATEWAY_BASE_URL: baseUrl }),
      ).toThrow('PAYMENT_GATEWAY_BASE_URL must be an http or https URL');
    },
  );

  it.each([
    'PAYMENT_GATEWAY_PRIVATE_KEY',
    'PAYMENT_GATEWAY_INTEGRITY_SECRET',
    'PAYMENT_GATEWAY_EVENTS_SECRET',
  ])('should fail when %s is blank', (name) => {
    expect(() => validateEnvironment({ ...validVariables, [name]: ' ' })).toThrow(
      `${name} is required`,
    );
  });

  it('should never echo a secret in the error message', () => {
    const leakedSecret = 'super-secret-value';

    const validate = () =>
      validateEnvironment({
        PAYMENT_GATEWAY_PRIVATE_KEY: leakedSecret,
        PAYMENT_GATEWAY_BASE_URL: leakedSecret,
      });

    expect(validate).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining(leakedSecret) }),
    );
  });

  it('should report every invalid variable at once', () => {
    expect(() => validateEnvironment({ PORT: 'abc' })).toThrow(
      'Invalid environment: DATABASE_URL is required; PORT must be an integer between 1 and 65535, got "abc"; ' +
        'PAYMENT_GATEWAY_BASE_URL must be an http or https URL; PAYMENT_GATEWAY_PRIVATE_KEY is required; ' +
        'PAYMENT_GATEWAY_INTEGRITY_SECRET is required; PAYMENT_GATEWAY_EVENTS_SECRET is required',
    );
  });
});

describe('validateDatabaseEnvironment', () => {
  it('should return only DATABASE_URL', () => {
    expect(validateDatabaseEnvironment({ ...validVariables, PORT: '4000' })).toEqual({
      DATABASE_URL,
    });
  });

  it('should fail when DATABASE_URL is missing', () => {
    expect(() => validateDatabaseEnvironment({})).toThrow(
      'Invalid environment: DATABASE_URL is required',
    );
  });
});
