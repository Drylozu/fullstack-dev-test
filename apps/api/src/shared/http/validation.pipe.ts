import {
  BadRequestException,
  StandardSchemaValidationPipe,
  StandardSchemaValidationPipeOptions,
} from '@nestjs/common';

type ValidationIssues = Parameters<
  NonNullable<StandardSchemaValidationPipeOptions['exceptionFactory']>
>[0];

const MAX_REPORTED_ISSUES = 10;

export function formatIssues(issues: ValidationIssues): string {
  return issues
    .slice(0, MAX_REPORTED_ISSUES)
    .map((issue) => {
      const path = (issue.path ?? [])
        .map((segment) => String(typeof segment === 'object' ? segment.key : segment))
        .join('.');
      return path ? `${path}: ${issue.message}` : issue.message;
    })
    .join('; ');
}

export const createValidationPipe = (): StandardSchemaValidationPipe =>
  new StandardSchemaValidationPipe({
    exceptionFactory: (issues) =>
      new BadRequestException({ code: 'VALIDATION_ERROR', message: formatIssues(issues) }),
  });
