export type DatabaseEnvironment = {
  DATABASE_URL: string;
};

export type Environment = DatabaseEnvironment & {
  PORT: number;
  PAYMENT_GATEWAY_BASE_URL: string;
  PAYMENT_GATEWAY_PRIVATE_KEY: string;
  PAYMENT_GATEWAY_INTEGRITY_SECRET: string;
  PAYMENT_GATEWAY_EVENTS_SECRET: string;
};

const DEFAULT_PORT = 3000;

const PAYMENT_GATEWAY_SECRETS = [
  'PAYMENT_GATEWAY_PRIVATE_KEY',
  'PAYMENT_GATEWAY_INTEGRITY_SECRET',
  'PAYMENT_GATEWAY_EVENTS_SECRET',
] as const;

// Messages name the variables but never echo their values, because three of them are secrets.
export function validateEnvironment(variables: Record<string, unknown>): Environment {
  const problems: string[] = [];

  const databaseUrl = requiredText(variables, 'DATABASE_URL', problems);

  const port = parsePort(variables.PORT);
  if (port === null) {
    problems.push(`PORT must be an integer between 1 and 65535, got "${String(variables.PORT)}"`);
  }

  const gatewayBaseUrl = parseBaseUrl(variables.PAYMENT_GATEWAY_BASE_URL);
  if (gatewayBaseUrl === null) {
    problems.push('PAYMENT_GATEWAY_BASE_URL must be an http or https URL');
  }

  const [privateKey, integritySecret, eventsSecret] = PAYMENT_GATEWAY_SECRETS.map((name) =>
    requiredText(variables, name, problems),
  );

  throwIfAny(problems);

  return {
    PORT: port as number,
    DATABASE_URL: databaseUrl,
    PAYMENT_GATEWAY_BASE_URL: gatewayBaseUrl as string,
    PAYMENT_GATEWAY_PRIVATE_KEY: privateKey,
    PAYMENT_GATEWAY_INTEGRITY_SECRET: integritySecret,
    PAYMENT_GATEWAY_EVENTS_SECRET: eventsSecret,
  };
}

// The seed script only talks to Postgres, so it doesn't need the payment gateway settings.
export function validateDatabaseEnvironment(
  variables: Record<string, unknown>,
): DatabaseEnvironment {
  const problems: string[] = [];
  const databaseUrl = requiredText(variables, 'DATABASE_URL', problems);
  throwIfAny(problems);

  return { DATABASE_URL: databaseUrl };
}

function requiredText(
  variables: Record<string, unknown>,
  name: string,
  problems: string[],
): string {
  const value = variables[name];
  if (typeof value !== 'string' || value.trim() === '') {
    problems.push(`${name} is required`);
    return '';
  }

  return value;
}

function throwIfAny(problems: string[]): void {
  if (problems.length > 0) {
    throw new Error(`Invalid environment: ${problems.join('; ')}`);
  }
}

function parsePort(rawPort: unknown): number | null {
  if (rawPort === undefined || rawPort === '') {
    return DEFAULT_PORT;
  }

  const port = Number(rawPort);
  const isValidPort = Number.isInteger(port) && port >= 1 && port <= 65535;

  return isValidPort ? port : null;
}

function parseBaseUrl(rawUrl: unknown): string | null {
  if (typeof rawUrl !== 'string' || !URL.canParse(rawUrl)) {
    return null;
  }

  const { protocol } = new URL(rawUrl);
  if (protocol !== 'http:' && protocol !== 'https:') {
    return null;
  }

  return rawUrl.replace(/\/+$/, '');
}
