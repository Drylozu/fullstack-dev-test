import { validateEnvironment } from './environment';

const DATABASE_URL = 'postgres://user:password@localhost:5432/database';

describe('validateEnvironment', () => {
  it('should return the parsed variables when they are valid', () => {
    const environment = validateEnvironment({ PORT: '4000', DATABASE_URL });

    expect(environment).toEqual({ PORT: 4000, DATABASE_URL });
  });

  it('should default PORT to 3000 when it is not set', () => {
    const environment = validateEnvironment({ DATABASE_URL });

    expect(environment.PORT).toBe(3000);
  });

  it('should default PORT to 3000 when it is empty', () => {
    const environment = validateEnvironment({ PORT: '', DATABASE_URL });

    expect(environment.PORT).toBe(3000);
  });

  it('should not return variables it does not validate', () => {
    const environment = validateEnvironment({ DATABASE_URL, UNRELATED: 'value' });

    expect(environment).not.toHaveProperty('UNRELATED');
  });

  it('should fail when DATABASE_URL is missing', () => {
    expect(() => validateEnvironment({})).toThrow('DATABASE_URL is required');
  });

  it('should fail when DATABASE_URL is blank', () => {
    expect(() => validateEnvironment({ DATABASE_URL: '  ' })).toThrow('DATABASE_URL is required');
  });

  it.each(['abc', '3000.5', '0', '70000'])('should fail when PORT is %p', (port) => {
    expect(() => validateEnvironment({ PORT: port, DATABASE_URL })).toThrow(
      `PORT must be an integer between 1 and 65535, got "${port}"`,
    );
  });

  it('should report every invalid variable at once', () => {
    expect(() => validateEnvironment({ PORT: 'abc' })).toThrow(
      'Invalid environment: DATABASE_URL is required; PORT must be an integer between 1 and 65535, got "abc"',
    );
  });
});
