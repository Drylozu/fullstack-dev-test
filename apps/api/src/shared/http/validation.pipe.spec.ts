import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import { createValidationPipe, formatIssues } from './validation.pipe';

describe('createValidationPipe', () => {
  const schema = z.strictObject({ name: z.string().trim().min(1) });
  const pipe = createValidationPipe();

  it('should return the parsed value', async () => {
    expect(await pipe.transform({ name: ' Ana ' }, { type: 'body', schema })).toEqual({
      name: 'Ana',
    });
  });

  it('should throw a VALIDATION_ERROR that names the failing fields', async () => {
    const transform = pipe.transform({ name: '', extra: true }, { type: 'body', schema });

    await expect(transform).rejects.toThrow(BadRequestException);
    await expect(transform).rejects.toMatchObject({
      response: {
        code: 'VALIDATION_ERROR',
        message: expect.stringMatching(/^name: .+; Unrecognized key: "extra"$/),
      },
    });
  });
});

describe('formatIssues', () => {
  it('should report at most 10 issues', () => {
    const issues = Array.from({ length: 12 }, (_, index) => ({
      message: `problem ${index}`,
      path: [{ key: 'items' }, index],
    }));

    const message = formatIssues(issues);

    expect(message.split('; ')).toHaveLength(10);
    expect(message.startsWith('items.0: problem 0')).toBe(true);
  });

  it('should leave out the path of an issue about the whole value', () => {
    expect(formatIssues([{ message: 'Expected an object' }])).toBe('Expected an object');
  });
});
