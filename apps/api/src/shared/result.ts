export type Ok<T> = { readonly ok: true; readonly value: T };
export type Err<E> = { readonly ok: false; readonly error: E };
export type Result<T, E> = Ok<T> | Err<E>;

export const ok = <T>(value: T): Ok<T> => ({ ok: true, value });
export const err = <E>(error: E): Err<E> => ({ ok: false, error });

export function map<T, U, E>(result: Result<T, E>, transform: (value: T) => U): Result<U, E> {
  if (!result.ok) {
    return result;
  }

  return ok(transform(result.value));
}

export function mapError<T, E, F>(result: Result<T, E>, transform: (error: E) => F): Result<T, F> {
  if (result.ok) {
    return result;
  }

  return err(transform(result.error));
}

export function andThen<T, U, E, F>(
  result: Result<T, E>,
  next: (value: T) => Result<U, F>,
): Result<U, E | F> {
  if (!result.ok) {
    return result;
  }

  return next(result.value);
}

export function andThenAsync<T, U, E, F>(
  result: Result<T, E>,
  next: (value: T) => Promise<Result<U, F>>,
): Promise<Result<U, E | F>> {
  if (!result.ok) {
    return Promise.resolve(result);
  }

  return next(result.value);
}

export function fromNullable<T, E>(value: T | null | undefined, errorIfMissing: E): Result<T, E> {
  if (value === null || value === undefined) {
    return err(errorIfMissing);
  }

  return ok(value);
}
