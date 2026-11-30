import { minutes, ThrottlerModuleOptions } from '@nestjs/throttler';

// Polling a pending transaction every 2 s takes 30 of these, so a buyer never gets near the limit.
export const DEFAULT_RATE_LIMIT = { name: 'default', ttl: minutes(1), limit: 120 } as const;

// Each attempt charges a card, so a client gets a few retries but can't test stolen cards in bulk.
export const CHECKOUT_RATE_LIMIT = { default: { ttl: minutes(1), limit: 10 } } as const;

export const rateLimitOptions: ThrottlerModuleOptions = {
  throttlers: [DEFAULT_RATE_LIMIT],
  errorMessage: 'Too many requests, try again in a minute',
};
