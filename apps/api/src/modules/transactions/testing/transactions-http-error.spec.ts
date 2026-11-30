import { HttpStatus } from '@nestjs/common';
import { productNotFound } from '../../products/domain/product.errors';
import { invalidQuantity, outOfStock } from '../../stock/domain/stock.errors';
import { invalidEventSignature, transactionNotFound } from '../domain/transaction.errors';
import { toHttpException, TransactionsError } from '../infrastructure/http/transactions-http-error';

describe('toHttpException', () => {
  it.each<[TransactionsError, HttpStatus]>([
    [invalidQuantity('p-1', 9), HttpStatus.BAD_REQUEST],
    [productNotFound('p-1'), HttpStatus.NOT_FOUND],
    [outOfStock('p-1'), HttpStatus.CONFLICT],
    [transactionNotFound('t-1'), HttpStatus.NOT_FOUND],
    [invalidEventSignature(), HttpStatus.UNAUTHORIZED],
  ])('should map %p to its status and code', (error, status) => {
    const exception = toHttpException(error);

    expect(exception.getStatus()).toBe(status);
    expect(exception.getResponse()).toMatchObject({ code: error.type });
  });

  it('should fail loudly on an error type it does not know', () => {
    const unknownError = { type: 'NEW_ERROR' } as unknown as TransactionsError;

    expect(() => toHttpException(unknownError)).toThrow('Unhandled transactions error');
  });
});
