import '@testing-library/jest-dom';
import { server } from './server';

// fetchBaseQuery builds a Request, which in Node only accepts absolute URLs.
jest.mock('../shared/config/env', () => ({
  env: { apiBaseUrl: 'http://localhost/api/v1' },
}));

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
