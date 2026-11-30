import type { Config } from 'jest';
import { pathsToModuleNameMapper } from 'ts-jest';
import ts from 'typescript';

// Path aliases (e.g. the ones added by `nest g library`) live in tsconfig.json,
// so they are read from there instead of being duplicated here.
const { config: tsconfig } = ts.readConfigFile('./tsconfig.json', ts.sys.readFile);
const paths = tsconfig?.compilerOptions?.paths ?? {};

const config: Config = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    // Full compile: transpile-only emits a typeof guard per injected dependency that counts as an uncovered branch.
    '^.+\\.(t|j)s$': ['ts-jest', { tsconfig: { isolatedModules: false } }],
  },
  moduleNameMapper: pathsToModuleNameMapper(paths, { prefix: '<rootDir>/' }),
  collectCoverageFrom: [
    'src/**/*.(t|j)s',
    'libs/**/*.(t|j)s',
    'apps/**/*.(t|j)s',
    // Bootstrap scripts and module wiring hold no logic and only run in e2e tests or by hand.
    '!src/main.ts',
    '!src/openapi-export*.ts',
    '!**/*.module.ts',
    // Table definitions only run against Postgres, so the e2e tests cover them.
    '!src/modules/*/infrastructure/persistence/*.schema.ts',
    // Drizzle repositories run their queries (the atomic reserve and settle among them) against
    // Postgres, so the e2e tests cover them.
    '!src/modules/*/infrastructure/persistence/drizzle-*.repository.ts',
    // Pool wiring and the seed script need a real database, covered by the e2e tests.
    '!src/database/**',
    // Builders and helpers that only support tests.
    '!**/testing/**',
  ],
  coverageDirectory: './coverage',
  coverageThreshold: {
    global: { branches: 80, functions: 80, lines: 80, statements: 80 },
  },
  testEnvironment: 'node',
};

export default config;
