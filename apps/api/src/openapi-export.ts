// First, because ConfigModule validates the environment as soon as AppModule loads.
import './openapi-export.environment';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
import { createOpenApiDocument } from './openapi';

const OUTPUT_PATH = resolve(__dirname, '../../../docs/openapi.json');

async function exportOpenApi() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    preview: true,
    logger: ['error'],
  });
  configureApp(app);
  const document = createOpenApiDocument(app);
  await app.close();

  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, `${JSON.stringify(document, null, 2)}\n`);
  console.log(`OpenAPI document written to ${OUTPUT_PATH}`);
}
void exportOpenApi();
