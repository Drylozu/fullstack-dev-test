import { http, HttpResponse } from 'msw';
import type { Product, Stock } from '../features/products/api/types';
import { env } from '../shared/config/env';
import {
  acceptanceContractsFixture,
  cardTokenFixture,
  productFixtures,
  stockFixtures,
} from './fixtures';

export const productsUrl = `${env.apiBaseUrl}/products`;
export const productUrl = `${env.apiBaseUrl}/products/:productId`;
export const stockUrl = `${env.apiBaseUrl}/stock/:productId`;
export const merchantUrl = `${env.paymentGatewayBaseUrl}/merchants/:publicKey`;
export const tokenizeCardUrl = `${env.paymentGatewayBaseUrl}/tokens/cards`;

type TokenizeCardBody = { number: string };

const notFound = () =>
  HttpResponse.json({ message: 'Not Found', statusCode: 404 }, { status: 404 });

const unauthorized = () => HttpResponse.json({ error: 'Unauthorized' }, { status: 401 });

export const serverError = () =>
  HttpResponse.json({ message: 'Internal Server Error', statusCode: 500 }, { status: 500 });

export const unprocessableCard = () =>
  HttpResponse.json({ error: { type: 'INPUT_VALIDATION_ERROR' } }, { status: 422 });

function hasPublicKey(request: Request): boolean {
  return request.headers.get('Authorization') === `Bearer ${env.paymentGatewayPublicKey}`;
}

export const handlers = [
  http.get(productsUrl, () => HttpResponse.json<Product[]>(productFixtures)),
  http.get(productUrl, ({ params }) => {
    const product = productFixtures.find(({ id }) => id === params.productId);
    return product ? HttpResponse.json<Product>(product) : notFound();
  }),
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
