import { Module } from '@nestjs/common';
import { CheckHealthUseCase } from './application/check-health.use-case';
import { DatabaseProbe } from './domain/database-probe';
import { HealthController } from './infrastructure/http/health.controller';
import { DrizzleDatabaseProbe } from './infrastructure/persistence/drizzle-database.probe';

@Module({
  controllers: [HealthController],
  providers: [{ provide: DatabaseProbe, useClass: DrizzleDatabaseProbe }, CheckHealthUseCase],
})
export class HealthModule {}
