import { DatabaseProbe } from '../../domain/database-probe';

export class InMemoryDatabaseProbe extends DatabaseProbe {
  constructor(private readonly reachable: boolean) {
    super();
  }

  isReachable(): Promise<boolean> {
    return Promise.resolve(this.reachable);
  }
}
