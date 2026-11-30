import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { env } from '../../../shared/config/env';
import type { Product, Stock } from './types';

export const productsApi = createApi({
  reducerPath: 'productsApi',
  baseQuery: fetchBaseQuery({ baseUrl: env.apiBaseUrl }),
  tagTypes: ['Stock'],
  endpoints: (build) => ({
    getProducts: build.query<Product[], void>({
      query: () => '/products',
    }),
    getProduct: build.query<Product, string>({
      query: (productId) => `/products/${encodeURIComponent(productId)}`,
    }),
    getStock: build.query<Stock, string>({
      query: (productId) => `/stock/${encodeURIComponent(productId)}`,
      providesTags: (_stock, _error, productId) => [{ type: 'Stock', id: productId }],
    }),
  }),
});

export const { useGetProductsQuery, useGetProductQuery, useGetStockQuery } = productsApi;

export function invalidateStock(productId: string) {
  return productsApi.util.invalidateTags([{ type: 'Stock', id: productId }]);
}
