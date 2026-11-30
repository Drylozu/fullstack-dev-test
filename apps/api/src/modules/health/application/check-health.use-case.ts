import { Injectable } from '@nestjs/common';
import { err, ok, Result } from '../../../shared/result';
import { DatabaseProbe } from '../domain/database-probe';
import { Health } from '../domain/health';
import { databaseUnreachable, DatabaseUnreachable } from '../domain/health.errors';

@Injectable()
export class CheckHealthUseCase {
  constructor(private readonly database: DatabaseProbe) {}

  async execute(): Promise<Result<Health, DatabaseUnreachable>> {
    const isDatabaseReachable = await this.database.isReachable();

    return isDatabaseReachable ? ok({ status: 'ok' }) : err(databaseUnreachable());
  }
}
