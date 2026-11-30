import { ApiProperty } from '@nestjs/swagger';
import { Health } from '../../domain/health';

export class HealthResponse {
  @ApiProperty({ enum: ['ok'], example: 'ok' })
  readonly status: 'ok';

  constructor(health: Health) {
    this.status = health.status;
  }
}
