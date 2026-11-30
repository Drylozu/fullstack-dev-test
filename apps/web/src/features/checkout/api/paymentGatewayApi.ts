import { isAnyOf, type UnknownAction } from '@reduxjs/toolkit';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { env } from '../../../shared/config/env';
import { CARD_BRANDS, type CardBrand } from '../domain/card';

export type AcceptanceContracts = {
  termsToken: string;
  termsUrl: string;
  personalDataToken: string;
  personalDataUrl: string;
};

export type CardToTokenize = {
  number: string;
  cvc: string;
  expMonth: string;
  expYear: string;
  cardHolder: string;
};

export type TokenizedCard = {
  cardToken: string;
  brand: CardBrand;
  lastFour: string;
};

type GatewayPresignedDocument = {
  acceptance_token: string;
  permalink: string;
};

type GatewayMerchantResponse = {
  data: {
    presigned_acceptance: GatewayPresignedDocument;
    presigned_personal_data_auth: GatewayPresignedDocument;
  };
};

type GatewayTokenizeCardRequest = {
  number: string;
  cvc: string;
  exp_month: string;
  exp_year: string;
  card_holder: string;
};

type GatewayTokenizeCardResponse = {
  data: {
    id: string;
    brand: string;
    last_four: string;
  };
};

function toCardBrand(gatewayBrand: string): CardBrand {
  const brand = gatewayBrand.toLowerCase();
  return CARD_BRANDS.find((knownBrand) => knownBrand === brand) ?? 'unknown';
}

export const paymentGatewayApi = createApi({
  reducerPath: 'paymentGatewayApi',
  baseQuery: fetchBaseQuery({
    baseUrl: env.paymentGatewayBaseUrl,
    prepareHeaders: (headers) => {
      headers.set('Authorization', `Bearer ${env.paymentGatewayPublicKey}`);
      return headers;
    },
  }),
  endpoints: (build) => ({
    getAcceptanceContracts: build.query<AcceptanceContracts, void>({
      query: () => `/merchants/${encodeURIComponent(env.paymentGatewayPublicKey)}`,
      transformResponse: ({ data }: GatewayMerchantResponse): AcceptanceContracts => ({
        termsToken: data.presigned_acceptance.acceptance_token,
        termsUrl: data.presigned_acceptance.permalink,
        personalDataToken: data.presigned_personal_data_auth.acceptance_token,
        personalDataUrl: data.presigned_personal_data_auth.permalink,
      }),
    }),
    tokenizeCard: build.mutation<TokenizedCard, CardToTokenize>({
      query: (card) => ({
        url: '/tokens/cards',
        method: 'POST',
        body: {
          number: card.number,
          cvc: card.cvc,
          exp_month: card.expMonth,
          exp_year: card.expYear,
          card_holder: card.cardHolder,
        } satisfies GatewayTokenizeCardRequest,
      }),
      transformResponse: ({ data }: GatewayTokenizeCardResponse): TokenizedCard => ({
        cardToken: data.id,
        brand: toCardBrand(data.brand),
        lastFour: data.last_four,
      }),
    }),
  }),
});

export const { useGetAcceptanceContractsQuery, useTokenizeCardMutation } = paymentGatewayApi;

const { matchPending, matchFulfilled, matchRejected } = paymentGatewayApi.endpoints.tokenizeCard;
const isTokenizeCardAction = isAnyOf(matchPending, matchFulfilled, matchRejected);

// RTK Query keeps the mutation arguments in the action meta, so the card would show up in Redux DevTools.
export function redactCardDetails<A extends UnknownAction>(action: A): A {
  if (!isTokenizeCardAction(action)) return action;
  return {
    ...action,
    meta: { ...action.meta, arg: { ...action.meta.arg, originalArgs: '[redacted]' } },
  };
}
