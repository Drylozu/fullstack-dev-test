import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { seedProducts } from '../src/database/seed-data';

const toResponseBody = ({
  availableUnits: _availableUnits,
  ...product
}: (typeof seedProducts)[number]) => product;

describe('Products (e2e)', () => {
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

  it('GET /api/v1/products lists the seeded products', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/products').expect(200);

    const expectedProducts = [...seedProducts]
      .sort((first, second) => first.name.localeCompare(second.name))
      .map(toResponseBody);
    expect(response.body).toEqual(expectedProducts);
  });

  it('GET /api/v1/products/:id returns the product', async () => {
    const product = seedProducts[0];

    const response = await request(app.getHttpServer())
      .get(`/api/v1/products/${product.id}`)
      .expect(200);

    expect(response.body).toEqual(toResponseBody(product));
  });

  it('GET /api/v1/products/:id returns 404 when the product does not exist', async () => {
    const missingId = '00000000-0000-4000-8000-000000000000';

    const response = await request(app.getHttpServer())
      .get(`/api/v1/products/${missingId}`)
      .expect(404);

    expect(response.body.message).toBe(`Product ${missingId} not found`);
  });

  it('GET /api/v1/products/:id returns 400 when the id is not a UUID', async () => {
    await request(app.getHttpServer()).get('/api/v1/products/not-a-uuid').expect(400);
  });
});
