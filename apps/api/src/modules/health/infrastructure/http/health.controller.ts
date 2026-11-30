import { Controller, Get, HttpException, ServiceUnavailableException } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrorResponse } from '../../../../shared/http/api-error';
import { CheckHealthUseCase } from '../../application/check-health.use-case';
import { DatabaseUnreachable } from '../../domain/health.errors';
import { HealthResponse } from './health.response';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly checkHealth: CheckHealthUseCase) {}

  @Get()
  @ApiOperation({ summary: 'Liveness and database check used by the load balancer' })
  @ApiOkResponse({ type: HealthResponse })
  @ApiServiceUnavailableResponse({ type: ApiErrorResponse, description: 'DATABASE_UNREACHABLE' })
  async check(): Promise<HealthResponse> {
    const result = await this.checkHealth.execute();
    if (!result.ok) {
      throw toHttpException(result.error);
    }

    return new HealthResponse(result.value);
  }
}

function toHttpException(error: DatabaseUnreachable): HttpException {
  switch (error.type) {
    case 'DATABASE_UNREACHABLE':
      return new ServiceUnavailableException({
        code: error.type,
        message: 'The database is not reachable',
      });
    default: {
      // Fails to compile when an error type has no case above.
      const unhandledType: never = error.type;
      throw new Error(`Unhandled health error: ${String(unhandledType)}`);
    }
  }
}
