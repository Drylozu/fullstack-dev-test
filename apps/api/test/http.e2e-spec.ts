import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { CHECKOUT_RATE_LIMIT } from '../src/shared/http/rate-limit';

describe('HTTP hardening (e2e)', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleFixture.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  it('GET /api/v1/health answers ok after reaching the database', async () => {
    const response = await http().get('/api/v1/health').expect(200);

    expect(response.body).toEqual({ status: 'ok' });
  });

  it('sends the helmet security headers', async () => {
    const response = await http().get('/api/v1/health').expect(200);

    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['strict-transport-security']).toContain('max-age=');
  });

  it('answers 429 TOO_MANY_REQUESTS once a client goes over the checkout limit', async () => {
    const { limit } = CHECKOUT_RATE_LIMIT.default;
    // An empty body fails validation after the guard counted it, so no card is charged.
    const attempt = () => http().post('/api/v1/transactions').send({});

    for (let attemptNumber = 1; attemptNumber <= limit; attemptNumber++) {
      await attempt().expect(400);
    }
    const response = await attempt().expect(429);

    expect(response.body).toEqual({
      statusCode: 429,
      code: 'TOO_MANY_REQUESTS',
      message: 'Too many requests, try again in a minute',
    });
  });

  it('counts the checkout limit per client address', async () => {
    await http()
      .post('/api/v1/transactions')
      .set('X-Forwarded-For', '203.0.113.10, 198.51.100.20, 10.0.1.30')
      .send({})
      .expect(400);
  });
});
