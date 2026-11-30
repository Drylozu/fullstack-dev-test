import { HttpException, HttpStatus } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';

export type ApiErrorBody = { statusCode: number; code: string; message: string };

export class ApiErrorResponse implements ApiErrorBody {
  @ApiProperty({ example: 404 })
  readonly statusCode: number;

  @ApiProperty({ description: 'Stable error code clients can branch on', example: 'NOT_FOUND' })
  readonly code: string;

  @ApiProperty({ example: 'Product e631d6e4-920c-4291-a7dd-4ba83b84e6e4 not found' })
  readonly message: string;
}

const INTERNAL_ERROR: ApiErrorBody = {
  statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
  code: 'INTERNAL_ERROR',
  message: 'Internal server error',
};

export function toApiErrorBody(exception: unknown): ApiErrorBody {
  if (!(exception instanceof HttpException)) {
    return INTERNAL_ERROR;
  }

  const statusCode = exception.getStatus();
  const response = exception.getResponse();
  const details: { code?: unknown; message?: unknown } =
    typeof response === 'object' && response !== null ? response : {};

  return {
    statusCode,
    code: typeof details.code === 'string' ? details.code : defaultCodeFor(statusCode),
    message: Array.isArray(details.message) ? details.message.join('; ') : exception.message,
  };
}

function defaultCodeFor(statusCode: number): string {
  // Pipes such as ParseUUIDPipe and the JSON body parser reject bad input with a bare 400.
  if (statusCode === Number(HttpStatus.BAD_REQUEST)) {
    return 'VALIDATION_ERROR';
  }

  const statusName: unknown = HttpStatus[statusCode];
  return typeof statusName === 'string' ? statusName : 'HTTP_ERROR';
}
