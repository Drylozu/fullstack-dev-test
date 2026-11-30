import { ArgumentsHost, Logger, NotFoundException } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { HttpErrorFilter } from './http-error.filter';

const aFilter = () => {
  const reply = jest.fn();
  const adapterHost = { httpAdapter: { reply } } as unknown as HttpAdapterHost;
  const response = {};
  const host = {
    switchToHttp: () => ({ getResponse: () => response }),
  } as unknown as ArgumentsHost;
  return { filter: new HttpErrorFilter(adapterHost), reply, host, response };
};

describe('HttpErrorFilter', () => {
  afterEach(() => jest.restoreAllMocks());

  it('should reply with the error body and its status', () => {
    const { filter, reply, host, response } = aFilter();

    filter.catch(new NotFoundException({ code: 'PRODUCT_NOT_FOUND', message: 'Missing' }), host);

    expect(reply).toHaveBeenCalledWith(
      response,
      { statusCode: 404, code: 'PRODUCT_NOT_FOUND', message: 'Missing' },
      404,
    );
  });

  it('should log an unexpected error and reply 500', () => {
    const { filter, reply, host } = aFilter();
    const logError = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    filter.catch(new Error('boom'), host);
    filter.catch('not an error', host);

    expect(logError).toHaveBeenCalledWith(expect.stringContaining('boom'));
    expect(logError).toHaveBeenCalledWith('not an error');
    expect(reply).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ statusCode: 500 }),
      500,
    );
  });
});
