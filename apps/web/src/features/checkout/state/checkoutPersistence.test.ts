import { configureStore } from '@reduxjs/toolkit';
import {
  CHECKOUT_STORAGE_KEY,
  createCheckoutPersistenceMiddleware,
  loadCheckout,
  restoreCheckout,
  saveCheckout,
  toPersistedCheckout,
} from './checkoutPersistence';
import {
  checkoutSlice,
  checkoutStarted,
  initialCheckoutState,
  paymentDetailsSubmitted,
  type CheckoutState,
} from './checkoutSlice';

const delivery = {
  fullName: 'Ana Pérez',
  email: 'ana@example.com',
  phone: '3001234567',
  address: 'Calle 10 # 5-20',
  city: 'Medellín',
  department: 'Antioquia',
};

const paymentSession = {
  cardToken: 'card-token',
  termsToken: 'terms-token',
  personalDataToken: 'personal-data-token',
};

const summaryState: CheckoutState = {
  step: 'summary',
  productId: 'product-1',
  quantity: 1,
  delivery,
  installments: 6,
  card: { brand: 'mastercard', lastFour: '4444' },
  paymentSession,
};

const { paymentSession: _omitted, ...persistedSummary } = summaryState;

const paymentState: CheckoutState = {
  ...summaryState,
  step: 'payment',
  card: null,
  paymentSession: null,
};

function serialized(value: unknown): string {
  return JSON.stringify(value);
}

function storedCheckout(): string {
  return window.localStorage.getItem(CHECKOUT_STORAGE_KEY) ?? '';
}

describe('toPersistedCheckout', () => {
  it('keeps only the allowed fields', () => {
    expect(toPersistedCheckout(summaryState)).toEqual(persistedSummary);
  });

  it('never includes the payment session', () => {
    const persisted = toPersistedCheckout(summaryState);

    expect(persisted).not.toHaveProperty('paymentSession');
    const json = serialized(persisted);
    for (const token of Object.values(paymentSession)) expect(json).not.toContain(token);
  });

  it('drops fields that are not on the allow list, even nested ones', () => {
    const stateWithExtras = {
      ...summaryState,
      cardNumber: '4242424242424242',
      delivery: { ...delivery, cvc: '987' },
      card: { brand: 'visa' as const, lastFour: '4242', cardToken: 'card-token' },
    };

    const json = serialized(toPersistedCheckout(stateWithExtras));

    expect(json).not.toContain('4242424242424242');
    expect(json).not.toContain('987');
    expect(json).not.toContain('card-token');
  });
});

describe('restoreCheckout', () => {
  it('starts clean when nothing is stored', () => {
    expect(restoreCheckout(null)).toBeUndefined();
  });

  it('restores a payment step with its delivery', () => {
    expect(restoreCheckout(serialized(toPersistedCheckout(paymentState)))).toEqual(paymentState);
  });

  it('goes back to the payment step when the summary has no payment session', () => {
    expect(restoreCheckout(serialized(persistedSummary))).toEqual({
      ...summaryState,
      step: 'payment',
      card: null,
      paymentSession: null,
    });
  });

  it('ignores a payment session someone wrote into the storage', () => {
    const restored = restoreCheckout(serialized({ ...paymentState, paymentSession }));

    expect(restored?.paymentSession).toBeNull();
  });

  it.each(['{not json', '', 'null', '42', '"text"', '[]'])('ignores corrupt data: %s', (data) => {
    expect(restoreCheckout(data)).toBeUndefined();
  });

  it.each([
    ['an unknown step', { ...persistedSummary, step: 'paid' }],
    ['a payment step without product', { ...persistedSummary, step: 'payment', productId: null }],
    ['an empty product id', { ...persistedSummary, productId: '' }],
    ['a numeric product id', { ...persistedSummary, step: 'idle', productId: 1 }],
    ['more than one unit', { ...persistedSummary, quantity: 2 }],
    ['an installment that is not offered', { ...persistedSummary, installments: 5 }],
    ['a delivery without fields', { ...persistedSummary, delivery: {} }],
    ['a delivery with a number', { ...persistedSummary, delivery: { ...delivery, phone: 300 } }],
    ['a missing delivery', { ...persistedSummary, delivery: undefined }],
    ['an unknown card brand', { ...persistedSummary, card: { brand: 'amex', lastFour: '0005' } }],
    [
      'a card with a bad last four',
      { ...persistedSummary, card: { brand: 'visa', lastFour: '42' } },
    ],
    ['a card that is not an object', { ...persistedSummary, card: 'visa' }],
  ])('ignores data with %s', (_description, data) => {
    expect(restoreCheckout(serialized(data))).toBeUndefined();
  });

  it('accepts an idle checkout without product', () => {
    const idle = toPersistedCheckout(initialCheckoutState);

    expect(restoreCheckout(serialized(idle))).toEqual(initialCheckoutState);
  });
});

describe('loadCheckout and saveCheckout', () => {
  afterEach(() => jest.restoreAllMocks());

  it('saves the checkout without the payment session and loads it back', () => {
    saveCheckout(summaryState);

    expect(storedCheckout()).not.toContain('card-token');
    expect(loadCheckout()).toMatchObject({ step: 'payment', delivery });
  });

  it('starts clean when the storage cannot be read', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });

    expect(loadCheckout()).toBeUndefined();
  });

  it('keeps working when the storage cannot be written', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });

    expect(() => saveCheckout(summaryState)).not.toThrow();
  });
});

describe('createCheckoutPersistenceMiddleware', () => {
  function makeCheckoutStore() {
    return configureStore({
      reducer: { checkout: checkoutSlice.reducer },
      middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware().prepend(createCheckoutPersistenceMiddleware()),
    });
  }

  it('saves the checkout every time it changes', () => {
    const store = makeCheckoutStore();

    store.dispatch(checkoutStarted('product-1'));
    expect(JSON.parse(storedCheckout())).toMatchObject({ step: 'payment', productId: 'product-1' });

    store.dispatch(
      paymentDetailsSubmitted({
        delivery,
        installments: 6,
        card: { brand: 'mastercard', lastFour: '4444' },
        paymentSession,
      }),
    );
    expect(JSON.parse(storedCheckout())).toEqual(persistedSummary);
  });

  it('does not write when the checkout did not change', () => {
    const setItem = jest.spyOn(Storage.prototype, 'setItem');
    const store = makeCheckoutStore();

    store.dispatch({ type: 'unrelated/action' });

    expect(setItem).not.toHaveBeenCalled();
    setItem.mockRestore();
  });
});
