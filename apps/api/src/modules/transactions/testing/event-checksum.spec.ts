import { createHash } from 'node:crypto';
import {
  eventChecksum,
  hasValidChecksum,
  SignedEvent,
} from '../infrastructure/payment-gateway/event-checksum';

const SECRET = 'events_secret';

const anEvent = (checksum = ''): SignedEvent => ({
  data: {
    transaction: { id: '1234-1610641025-49201', status: 'APPROVED', amount_in_cents: 4_490_000 },
  },
  signature: {
    properties: ['transaction.id', 'transaction.status', 'transaction.amount_in_cents'],
    checksum,
  },
  timestamp: 1_530_291_411,
});

const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');

describe('eventChecksum', () => {
  it('should hash the listed values in order, then the timestamp, then the secret', () => {
    const expected = sha256(`1234-1610641025-49201APPROVED44900001530291411${SECRET}`);

    expect(eventChecksum(anEvent(), SECRET)).toBe(expected);
  });

  it('should follow the order of signature.properties', () => {
    const event = anEvent();
    const reordered = {
      ...event,
      signature: { ...event.signature, properties: ['transaction.status', 'transaction.id'] },
    };

    expect(eventChecksum(reordered, SECRET)).toBe(
      sha256(`APPROVED1234-1610641025-492011530291411${SECRET}`),
    );
  });

  it.each([['transaction.missing'], ['transaction'], ['transaction.id.deeper']])(
    'should return null when the property %p cannot be signed',
    (property) => {
      const event = anEvent();

      expect(
        eventChecksum(
          { ...event, signature: { ...event.signature, properties: [property] } },
          SECRET,
        ),
      ).toBeNull();
    },
  );
});

describe('hasValidChecksum', () => {
  const validChecksum = eventChecksum(anEvent(), SECRET) ?? '';

  it('should accept the checksum of the event', () => {
    expect(hasValidChecksum(anEvent(validChecksum), SECRET)).toBe(true);
  });

  it('should accept the checksum in uppercase', () => {
    expect(hasValidChecksum(anEvent(validChecksum.toUpperCase()), SECRET)).toBe(true);
  });

  it('should reject a checksum made with another secret', () => {
    expect(hasValidChecksum(anEvent(validChecksum), 'another_secret')).toBe(false);
  });

  it('should reject a checksum of another length', () => {
    expect(hasValidChecksum(anEvent('abc'), SECRET)).toBe(false);
  });

  it('should reject an event whose properties cannot be read', () => {
    const event = anEvent(validChecksum);

    expect(
      hasValidChecksum(
        { ...event, signature: { ...event.signature, properties: ['nope'] } },
        SECRET,
      ),
    ).toBe(false);
  });
});
