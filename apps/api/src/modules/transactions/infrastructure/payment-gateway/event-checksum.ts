import { createHash, timingSafeEqual } from 'node:crypto';

export type SignedEvent = Readonly<{
  data: Readonly<Record<string, unknown>>;
  signature: Readonly<{ properties: readonly string[]; checksum: string }>;
  timestamp: number;
}>;

// Values of data in the order signature.properties lists them, then the timestamp, then the
// secret. Null when a listed property is missing, because then the event can't be checked.
export function eventChecksum(event: SignedEvent, eventsSecret: string): string | null {
  const values: string[] = [];
  for (const property of event.signature.properties) {
    const value = valueAt(event.data, property);
    if (value === null) {
      return null;
    }
    values.push(value);
  }

  return createHash('sha256')
    .update(`${values.join('')}${event.timestamp}${eventsSecret}`)
    .digest('hex');
}

export function hasValidChecksum(event: SignedEvent, eventsSecret: string): boolean {
  const expected = eventChecksum(event, eventsSecret);
  if (expected === null) {
    return false;
  }

  const expectedBytes = Buffer.from(expected, 'utf8');
  const receivedBytes = Buffer.from(event.signature.checksum.toLowerCase(), 'utf8');
  // timingSafeEqual throws on different lengths, and the length of a SHA-256 hex isn't secret.
  return (
    expectedBytes.length === receivedBytes.length && timingSafeEqual(expectedBytes, receivedBytes)
  );
}

// Reads a dotted path such as "transaction.id". Only strings, numbers and booleans are signed.
function valueAt(data: Readonly<Record<string, unknown>>, path: string): string | null {
  let current: unknown = data;
  for (const key of path.split('.')) {
    if (typeof current !== 'object' || current === null || !Object.hasOwn(current, key)) {
      return null;
    }
    current = (current as Record<string, unknown>)[key];
  }

  const isSignable =
    typeof current === 'string' || typeof current === 'number' || typeof current === 'boolean';
  return isSignable ? String(current) : null;
}
