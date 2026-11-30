import { http, HttpResponse } from 'msw';
import type { ApiErrorCode, Transaction } from '../features/checkout/api/types';
import type { Product, Stock } from '../features/products/api/types';
import { env } from '../shared/config/env';
import {
  acceptanceContractsFixture,
  aTransaction,
  cardTokenFixture,
  productFixtures,
  quoteFor,
  stockFixtures,
  transactionId,
} from './fixtures';

export const productsUrl = `${env.apiBaseUrl}/products`;
export const productUrl = `${env.apiBaseUrl}/products/:productId`;
export const stockUrl = `${env.apiBaseUrl}/stock/:productId`;
export const allStockUrl = `${env.apiBaseUrl}/stock`;
export const merchantUrl = `${env.paymentGatewayBaseUrl}/merchants/:publicKey`;
export const tokenizeCardUrl = `${env.paymentGatewayBaseUrl}/tokens/cards`;
export const quoteUrl = `${env.apiBaseUrl}/checkout/quote`;
export const transactionsUrl = `${env.apiBaseUrl}/transactions`;
export const transactionUrl = `${env.apiBaseUrl}/transactions/:transactionId`;

type TokenizeCardBody = { number: string };

const notFound = () =>
  HttpResponse.json({ message: 'Not Found', statusCode: 404 }, { status: 404 });

const unauthorized = () => HttpResponse.json({ error: 'Unauthorized' }, { status: 401 });

export const serverError = () =>
  HttpResponse.json({ message: 'Internal Server Error', statusCode: 500 }, { status: 500 });

export const unprocessableCard = () =>
  HttpResponse.json({ error: { type: 'INPUT_VALIDATION_ERROR' } }, { status: 422 });

export const apiError = (statusCode: number, code: ApiErrorCode) =>
  HttpResponse.json({ statusCode, code, message: code }, { status: statusCode });

function hasPublicKey(request: Request): boolean {
  return request.headers.get('Authorization') === `Bearer ${env.paymentGatewayPublicKey}`;
}

export const handlers = [
  http.get(quoteUrl, ({ request }) => {
    const productId = new URL(request.url).searchParams.get('productId');
    const product = productFixtures.find(({ id }) => id === productId);
    return product ? HttpResponse.json(quoteFor(product)) : apiError(404, 'PRODUCT_NOT_FOUND');
  }),
  http.post(transactionsUrl, () => HttpResponse.json<Transaction>(aTransaction(), { status: 201 })),
  http.get(transactionUrl, ({ params }) =>
    params.transactionId === transactionId
      ? HttpResponse.json<Transaction>(aTransaction())
      : apiError(404, 'TRANSACTION_NOT_FOUND'),
  ),
  http.get(productsUrl, () => HttpResponse.json<Product[]>(productFixtures)),
  http.get(productUrl, ({ params }) => {
    const product = productFixtures.find(({ id }) => id === params.productId);
    return product ? HttpResponse.json<Product>(product) : notFound();
  }),
  http.get(allStockUrl, () => HttpResponse.json<Stock[]>(stockFixtures)),
  http.get(stockUrl, ({ params }) => {
    const stock = stockFixtures.find(({ productId }) => productId === params.productId);
    return stock ? HttpResponse.json<Stock>(stock) : notFound();
  }),
  http.get(merchantUrl, ({ request, params }) => {
    if (!hasPublicKey(request) || params.publicKey !== env.paymentGatewayPublicKey) {
      return unauthorized();
    }
    return HttpResponse.json({
      data: {
        presigned_acceptance: {
          acceptance_token: acceptanceContractsFixture.termsToken,
          permalink: acceptanceContractsFixture.termsUrl,
        },
        presigned_personal_data_auth: {
          acceptance_token: acceptanceContractsFixture.personalDataToken,
          permalink: acceptanceContractsFixture.personalDataUrl,
        },
      },
    });
  }),
  http.post(tokenizeCardUrl, async ({ request }) => {
    if (!hasPublicKey(request)) return unauthorized();
    const { number } = (await request.json()) as TokenizeCardBody;
    return HttpResponse.json({
      data: {
        id: cardTokenFixture,
        brand: number.startsWith('4') ? 'VISA' : 'MASTERCARD',
        last_four: number.slice(-4),
      },
    });
  }),
];
