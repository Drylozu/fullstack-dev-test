import { HttpStatus, ServiceUnavailableException } from '@nestjs/common';
import { CheckHealthUseCase } from '../application/check-health.use-case';
import { HealthController } from '../infrastructure/http/health.controller';
import { InMemoryDatabaseProbe } from '../infrastructure/persistence/in-memory-database.probe';

const aControllerWith = (isDatabaseReachable: boolean): HealthController =>
  new HealthController(new CheckHealthUseCase(new InMemoryDatabaseProbe(isDatabaseReachable)));

describe('HealthController', () => {
  it('should answer { status: "ok" } when the database is reachable', async () => {
    const response = await aControllerWith(true).check();

    expect(response).toEqual({ status: 'ok' });
  });

  it('should throw a 503 DATABASE_UNREACHABLE when the database is not reachable', async () => {
    const check = aControllerWith(false).check();

    await expect(check).rejects.toThrow(ServiceUnavailableException);
    await expect(check).rejects.toMatchObject({
      status: HttpStatus.SERVICE_UNAVAILABLE,
      response: { code: 'DATABASE_UNREACHABLE', message: 'The database is not reachable' },
    });
  });
});
