import { http, HttpResponse } from 'msw';
import type { Product, Stock } from '../features/products/api/types';
import { env } from '../shared/config/env';
import { productFixtures, stockFixtures } from './fixtures';

export const productsUrl = `${env.apiBaseUrl}/products`;
export const productUrl = `${env.apiBaseUrl}/products/:productId`;
export const stockUrl = `${env.apiBaseUrl}/stock/:productId`;

const notFound = () =>
  HttpResponse.json({ message: 'Not Found', statusCode: 404 }, { status: 404 });

export const serverError = () =>
  HttpResponse.json({ message: 'Internal Server Error', statusCode: 500 }, { status: 500 });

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
];
