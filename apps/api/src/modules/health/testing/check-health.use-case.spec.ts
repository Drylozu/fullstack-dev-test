import { CheckHealthUseCase } from '../application/check-health.use-case';
import { InMemoryDatabaseProbe } from '../infrastructure/persistence/in-memory-database.probe';

describe('CheckHealthUseCase', () => {
  it('should report ok when the database answers', async () => {
    const checkHealth = new CheckHealthUseCase(new InMemoryDatabaseProbe(true));

    const result = await checkHealth.execute();

    expect(result).toEqual({ ok: true, value: { status: 'ok' } });
  });

  it('should fail with DATABASE_UNREACHABLE when the database does not answer', async () => {
    const checkHealth = new CheckHealthUseCase(new InMemoryDatabaseProbe(false));

    const result = await checkHealth.execute();

    expect(result).toEqual({ ok: false, error: { type: 'DATABASE_UNREACHABLE' } });
  });
});
