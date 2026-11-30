import { configureStore, isAction, type Middleware } from '@reduxjs/toolkit';
import { http, HttpResponse } from 'msw';
import { acceptanceContractsFixture, cardTokenFixture } from '../../../test/fixtures';
import { tokenizeCardUrl } from '../../../test/handlers';
import { server } from '../../../test/server';
import { paymentGatewayApi, redactCardDetails, type CardToTokenize } from './paymentGatewayApi';

const card: CardToTokenize = {
  number: '4242424242424242',
  cvc: '123',
  expMonth: '12',
  expYear: '30',
  cardHolder: 'Ana Pérez',
};

function makeGatewayStore() {
  return configureStore({
    reducer: { [paymentGatewayApi.reducerPath]: paymentGatewayApi.reducer },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(paymentGatewayApi.middleware),
  });
}

describe('paymentGatewayApi', () => {
  it('maps the acceptance contracts', async () => {
    const store = makeGatewayStore();

    const contracts = await store
      .dispatch(paymentGatewayApi.endpoints.getAcceptanceContracts.initiate())
      .unwrap();

    expect(contracts).toEqual(acceptanceContractsFixture);
  });

  it('sends the card in the gateway format and maps the token', async () => {
    let requestBody: unknown;
    server.use(
      http.post(tokenizeCardUrl, async ({ request }) => {
        requestBody = await request.json();
        return HttpResponse.json({
          data: { id: cardTokenFixture, brand: 'VISA', last_four: '4242', extra: 'ignored' },
        });
      }),
    );
    const store = makeGatewayStore();

    const tokenizedCard = await store
      .dispatch(paymentGatewayApi.endpoints.tokenizeCard.initiate(card))
      .unwrap();

    expect(requestBody).toEqual({
      number: '4242424242424242',
      cvc: '123',
      exp_month: '12',
      exp_year: '30',
      card_holder: 'Ana Pérez',
    });
    expect(tokenizedCard).toEqual({ cardToken: cardTokenFixture, brand: 'visa', lastFour: '4242' });
  });

  it('maps a brand it does not know to unknown', async () => {
    server.use(
      http.post(tokenizeCardUrl, () =>
        HttpResponse.json({ data: { id: cardTokenFixture, brand: 'AMEX', last_four: '0005' } }),
      ),
    );
    const store = makeGatewayStore();

    const tokenizedCard = await store
      .dispatch(paymentGatewayApi.endpoints.tokenizeCard.initiate(card))
      .unwrap();

    expect(tokenizedCard.brand).toBe('unknown');
  });

  it('keeps the card out of the store', async () => {
    const store = makeGatewayStore();

    await store.dispatch(paymentGatewayApi.endpoints.tokenizeCard.initiate(card)).unwrap();

    const state = JSON.stringify(store.getState());
    expect(state).not.toContain(card.number);
    expect(state).not.toContain('"123"');
  });
});

describe('redactCardDetails', () => {
  it('hides the card in the tokenization actions', async () => {
    const dispatchedActions: unknown[] = [];
    const recordActions: Middleware = () => (next) => (action) => {
      dispatchedActions.push(action);
      return next(action);
    };
    const store = configureStore({
      reducer: { [paymentGatewayApi.reducerPath]: paymentGatewayApi.reducer },
      middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware().prepend(recordActions).concat(paymentGatewayApi.middleware),
    });

    await store.dispatch(paymentGatewayApi.endpoints.tokenizeCard.initiate(card)).unwrap();

    const tokenizationActions = dispatchedActions.filter(
      (action) => isAction(action) && JSON.stringify(action).includes(card.number),
    );
    expect(tokenizationActions.length).toBeGreaterThan(0);
    for (const action of tokenizationActions) {
      expect(JSON.stringify(redactCardDetails(action as never))).not.toContain(card.number);
    }
  });

  it('leaves other actions untouched', () => {
    const action = { type: 'checkout/checkoutStarted', payload: 'product-1' };

    expect(redactCardDetails(action)).toBe(action);
  });
});
