export type Environment = {
  PORT: number;
  DATABASE_URL: string;
};

const DEFAULT_PORT = 3000;

export function validateEnvironment(variables: Record<string, unknown>): Environment {
  const problems: string[] = [];

  const databaseUrl = variables.DATABASE_URL;
  if (typeof databaseUrl !== 'string' || databaseUrl.trim() === '') {
    problems.push('DATABASE_URL is required');
  }

  const port = parsePort(variables.PORT);
  if (port === null) {
    problems.push(`PORT must be an integer between 1 and 65535, got "${String(variables.PORT)}"`);
  }

  if (problems.length > 0) {
    throw new Error(`Invalid environment: ${problems.join('; ')}`);
  }

  return { PORT: port as number, DATABASE_URL: databaseUrl as string };
}

function parsePort(rawPort: unknown): number | null {
  if (rawPort === undefined || rawPort === '') {
    return DEFAULT_PORT;
  }

  const port = Number(rawPort);
  const isValidPort = Number.isInteger(port) && port >= 1 && port <= 65535;

  return isValidPort ? port : null;
}
