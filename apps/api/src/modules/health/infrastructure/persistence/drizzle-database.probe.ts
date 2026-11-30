import { Inject, Injectable, Logger } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { DATABASE } from '../../../../database/database';
import type { Database } from '../../../../database/database';
import { DatabaseProbe } from '../../domain/database-probe';

@Injectable()
export class DrizzleDatabaseProbe extends DatabaseProbe {
  private readonly logger = new Logger(DrizzleDatabaseProbe.name);

  constructor(@Inject(DATABASE) private readonly database: Database) {
    super();
  }

  async isReachable(): Promise<boolean> {
    try {
      await this.database.execute(sql`select 1`);
      return true;
    } catch (error) {
      this.logger.warn(
        `Database health check failed: ${error instanceof Error ? error.message : String(error)}`,
      );
      return false;
    }
  }
}
