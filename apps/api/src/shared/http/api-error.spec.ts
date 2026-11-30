import {
  BadRequestException,
  ConflictException,
  HttpException,
  NotFoundException,
} from '@nestjs/common';
import { toApiErrorBody } from './api-error';

describe('toApiErrorBody', () => {
  it('should keep the code and message an exception carries', () => {
    const exception = new ConflictException({ code: 'OUT_OF_STOCK', message: 'No units left' });

    expect(toApiErrorBody(exception)).toEqual({
      statusCode: 409,
      code: 'OUT_OF_STOCK',
      message: 'No units left',
    });
  });

  it('should call a bare 400 a validation error', () => {
    const exception = new BadRequestException('Validation failed (uuid is expected)');

    expect(toApiErrorBody(exception)).toEqual({
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed (uuid is expected)',
    });
  });

  it('should join a list of messages', () => {
    const exception = new BadRequestException(['first problem', 'second problem']);

    expect(toApiErrorBody(exception).message).toBe('first problem; second problem');
  });

  it('should name the code after the status when there is none', () => {
    expect(toApiErrorBody(new NotFoundException('Cannot GET /nowhere'))).toEqual({
      statusCode: 404,
      code: 'NOT_FOUND',
      message: 'Cannot GET /nowhere',
    });
  });

  it('should fall back to a generic code for a status without a name', () => {
    expect(toApiErrorBody(new HttpException('Odd', 499)).code).toBe('HTTP_ERROR');
  });

  it('should hide the details of an unexpected error', () => {
    expect(toApiErrorBody(new Error('connection string leaked'))).toEqual({
      statusCode: 500,
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
    });
  });
});
