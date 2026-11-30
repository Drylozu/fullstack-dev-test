import { runInNewContext } from 'node:vm';
import { SPA_ROUTING_FUNCTION_CODE } from '../lib/frontend';

type ViewerRequestEvent = { request: { uri: string } };

// A fresh context, like the CloudFront Functions runtime, with nothing from Node or Jest.
const handler = runInNewContext(`${SPA_ROUTING_FUNCTION_CODE}; handler`) as (
  event: ViewerRequestEvent,
) => { uri: string };

const routedUri = (uri: string): string => handler({ request: { uri } }).uri;

describe('SPA routing function', () => {
  it.each(['/', '/products/e631d6e4-920c-4291-a7dd-4ba83b84e6e4', '/checkout/result/abc'])(
    'should send the route %p to index.html',
    (uri) => {
      expect(routedUri(uri)).toBe('/index.html');
    },
  );

  it.each(['/assets/index-DFjnFRpg.js', '/favicon.svg', '/images/products/monitor-27-qhd.webp'])(
    'should leave the file %p alone',
    (uri) => {
      expect(routedUri(uri)).toBe(uri);
    },
  );
});
