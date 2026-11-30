import { Database } from '../../../database/database';
import { DrizzleDatabaseProbe } from '../infrastructure/persistence/drizzle-database.probe';

const aDatabaseWhoseQuery = (execute: () => Promise<unknown>): Database =>
  ({ execute }) as unknown as Database;

describe('DrizzleDatabaseProbe', () => {
  it('should be reachable when the query succeeds', async () => {
    const probe = new DrizzleDatabaseProbe(
      aDatabaseWhoseQuery(() => Promise.resolve({ rows: [] })),
    );

    expect(await probe.isReachable()).toBe(true);
  });

  it.each([new Error('connect ECONNREFUSED'), 'socket closed'])(
    'should not be reachable when the query fails with %p',
    async (failure) => {
      const probe = new DrizzleDatabaseProbe(aDatabaseWhoseQuery(() => Promise.reject(failure)));

      expect(await probe.isReachable()).toBe(false);
    },
  );
});
