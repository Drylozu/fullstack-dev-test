import { Body, Controller, Get, Ip, Post } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { configureApp } from './app.setup';
import { HttpErrorFilter } from './shared/http/http-error.filter';

@Controller('echo')
class EchoController {
  @Get('ip')
  ip(@Ip() ip: string): { ip: string } {
    return { ip };
  }

  @Post()
  echo(@Body() body: unknown): unknown {
    return body;
  }
}

const ONE_KILOBYTE = 1024;
const aJsonBodyOf = (kilobytes: number) => ({ text: 'a'.repeat(kilobytes * ONE_KILOBYTE) });

describe('configureApp', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      controllers: [EchoController],
      providers: [{ provide: APP_FILTER, useClass: HttpErrorFilter }],
    }).compile();

    app = moduleFixture.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  it('should serve the routes under /api/v1', async () => {
    await http().get('/api/v1/echo/ip').expect(200);
    await http().get('/echo/ip').expect(404);
  });

  it('should send the security headers', async () => {
    const response = await http().get('/api/v1/echo/ip').expect(200);

    expect(response.headers).toMatchObject({
      'x-content-type-options': 'nosniff',
      'strict-transport-security': expect.stringContaining('max-age='),
      'content-security-policy': expect.stringContaining("default-src 'self'"),
    });
    expect(response.headers).not.toHaveProperty('x-powered-by');
  });

  it('should not allow cross-origin requests', async () => {
    const response = await http()
      .options('/api/v1/echo')
      .set('Origin', 'https://evil.example.com')
      .set('Access-Control-Request-Method', 'POST');

    expect(response.headers).not.toHaveProperty('access-control-allow-origin');
  });

  it('should take the client address from the proxies in front of the app', async () => {
    const response = await http()
      .get('/api/v1/echo/ip')
      .set('X-Forwarded-For', '203.0.113.99, 198.51.100.7, 10.0.1.25')
      .expect(200);

    expect(response.body).toEqual({ ip: '198.51.100.7' });
  });

  it('should accept a JSON body up to 100 kb', async () => {
    const body = aJsonBodyOf(90);

    const response = await http().post('/api/v1/echo').send(body).expect(201);

    expect(response.body).toEqual(body);
  });

  it('should reject a JSON body over 100 kb with 413 PAYLOAD_TOO_LARGE', async () => {
    const response = await http().post('/api/v1/echo').send(aJsonBodyOf(101)).expect(413);

    expect(response.body).toEqual({
      statusCode: 413,
      code: 'PAYLOAD_TOO_LARGE',
      message: 'request entity too large',
    });
  });
});
