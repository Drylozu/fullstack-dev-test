import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';

export const API_PREFIX = 'api/v1';
export const JSON_BODY_LIMIT = '100kb';

// CloudFront appends the client address to X-Forwarded-For and the load balancer appends CloudFront's.
export const TRUSTED_PROXY_HOPS = 2;

// Shared by main.ts and the e2e tests, so they run the same HTTP pipeline as production.
export function configureApp(app: NestExpressApplication): void {
  app.setGlobalPrefix(API_PREFIX);
  app.set('trust proxy', TRUSTED_PROXY_HOPS);
  app.use(helmet());
  app.useBodyParser('json', { limit: JSON_BODY_LIMIT });
}
