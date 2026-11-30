import { Controller, Get, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { createOpenApiDocument } from './openapi';

@Controller('ping')
class PingController {
  @Get()
  ping(): string {
    return 'pong';
  }
}

describe('createOpenApiDocument', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      controllers: [PingController],
    }).compile();
    app = moduleFixture.createNestApplication();
  });

  afterAll(async () => {
    await app.close();
  });

  it('describes the API with its title, version and routes', () => {
    const document = createOpenApiDocument(app);

    expect(document.info).toMatchObject({ title: 'Checkout API', version: '1' });
    expect(Object.keys(document.paths)).toEqual(['/ping']);
  });
});
