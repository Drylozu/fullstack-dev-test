import { map, mapError, andThen, andThenAsync, fromNullable, ok, err } from './result';

describe('Result', () => {
  it('should map a successful result', () => {
    const result = ok(5);
    const mappedResult = map(result, (value) => value * 2);
    expect(mappedResult).toEqual(ok(10));
  });

  it('should not map an error result', () => {
    const result = err('error');
    const mappedResult = map(result, (value: number) => value * 2);
    expect(mappedResult).toEqual(result);
  });

  it('should map an error result', () => {
    const result = err('error');
    const mappedErrorResult = mapError(result, (error) => `Mapped: ${error}`);
    expect(mappedErrorResult).toEqual(err('Mapped: error'));
  });

  it('should not map a successful result with mapError', () => {
    const result = ok(5);
    const mappedErrorResult = mapError(result, (error: string) => `Mapped: ${error}`);
    expect(mappedErrorResult).toEqual(result);
  });

  it('should chain successful results', () => {
    const result = ok(5);
    const chainedResult = andThen(result, (value) => ok(value * 2));
    expect(chainedResult).toEqual(ok(10));
  });

  it('should switch to the error track when the next step fails', () => {
    const result = ok(5);
    const chainedResult = andThen(result, (_value) => err('error'));
    expect(chainedResult).toEqual(err('error'));
  });

  it('should not chain an error result', () => {
    const result = err('error');
    const chainedResult = andThen(result, (value: number) => ok(value * 2));
    expect(chainedResult).toEqual(result);
  });

  it('should chain asynchronous successful results', async () => {
    const result = ok(5);
    const chainedResult = await andThenAsync(result, async (value) => ok(value * 2));
    expect(chainedResult).toEqual(ok(10));
  });

  it('should not chain an asynchronous error result', async () => {
    const result = err('error');
    const chainedResult = await andThenAsync(result, async (value: number) => ok(value * 2));
    expect(chainedResult).toEqual(result);
  });

  it('should handle nullable values', () => {
    const result = fromNullable(null, 'Value is missing');
    expect(result).toEqual(err('Value is missing'));
  });

  it('should handle non-nullable values', () => {
    const result = fromNullable(5, 'Value is missing');
    expect(result).toEqual(ok(5));
  });

  it('should not run the next step on the error track', () => {
    const next = jest.fn();
    andThen(err('error'), next);
    expect(next).not.toHaveBeenCalled();
  });
});
