import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { env } from '../../../shared/config/env';
import { invalidateStock } from '../../products/api/productsApi';
import { isFinalStatus } from '../domain/transactionStatus';
import type { CheckoutQuote, CreateTransactionRequest, QuoteRequest, Transaction } from './types';

export const checkoutApi = createApi({
  reducerPath: 'checkoutApi',
  baseQuery: fetchBaseQuery({ baseUrl: env.apiBaseUrl }),
  tagTypes: ['Transaction'],
  endpoints: (build) => ({
    getQuote: build.query<CheckoutQuote, QuoteRequest>({
      query: ({ productId, quantity }) => ({
        url: '/checkout/quote',
        params: { productId, quantity },
      }),
    }),
    createTransaction: build.mutation<Transaction, CreateTransactionRequest>({
      query: (body) => ({ url: '/transactions', method: 'POST', body }),
      async onQueryStarted(_request, { dispatch, queryFulfilled }) {
        try {
          const { data: transaction } = await queryFulfilled;
          // The result page shows the new transaction right away instead of waiting for its first request.
          dispatch(checkoutApi.util.upsertQueryData('getTransaction', transaction.id, transaction));
          if (isFinalStatus(transaction.status)) dispatch(invalidateStock(transaction.productId));
        } catch {
          // The component shows the error from the mutation state.
        }
      },
    }),
    getTransaction: build.query<Transaction, string>({
      query: (transactionId) => `/transactions/${encodeURIComponent(transactionId)}`,
      providesTags: (_transaction, _error, transactionId) => [
        { type: 'Transaction', id: transactionId },
      ],
      // A settled transaction keeps or releases units, so the cached stock is out of date.
      async onQueryStarted(_transactionId, { dispatch, queryFulfilled }) {
        try {
          const { data: transaction } = await queryFulfilled;
          if (isFinalStatus(transaction.status)) dispatch(invalidateStock(transaction.productId));
        } catch {
          // The page shows the error from the query state.
        }
      },
    }),
  }),
});

export const { useGetQuoteQuery, useCreateTransactionMutation, useGetTransactionQuery } =
  checkoutApi;
