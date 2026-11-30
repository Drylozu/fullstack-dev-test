import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

export const SWAGGER_UI_PATH = 'api/docs';

// Shared by main.ts and the export script, so docs/openapi.json matches what Swagger UI serves.
export function createOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder().setTitle('Checkout API').setVersion('1').build();
  return SwaggerModule.createDocument(app, config);
}
