import {
  checkoutClosed,
  checkoutReset,
  checkoutSlice,
  checkoutStarted,
  initialCheckoutState,
  paymentDetailsSubmitted,
  type CheckoutState,
  type PaymentDetails,
} from './checkoutSlice';

const reducer = checkoutSlice.reducer;

const delivery = {
  fullName: 'Ana Pérez',
  email: 'ana@example.com',
  phone: '3001234567',
  address: 'Calle 10 # 5-20',
  city: 'Medellín',
  department: 'Antioquia',
};

const paymentDetails: PaymentDetails = {
  delivery,
  installments: 12,
  card: { brand: 'visa', lastFour: '4242' },
  paymentSession: {
    cardToken: 'card-token',
    termsToken: 'terms-token',
    personalDataToken: 'personal-data-token',
  },
};

const summaryState: CheckoutState = {
  ...initialCheckoutState,
  step: 'summary',
  productId: 'product-1',
  ...paymentDetails,
};

describe('checkoutSlice', () => {
  it('starts idle with one unit, one installment and no card', () => {
    expect(reducer(undefined, { type: 'unknown' })).toEqual(initialCheckoutState);
    expect(initialCheckoutState).toMatchObject({
      step: 'idle',
      productId: null,
      quantity: 1,
      installments: 1,
      card: null,
      paymentSession: null,
    });
  });

  it('opens the payment step for the product', () => {
    expect(reducer(initialCheckoutState, checkoutStarted('product-1'))).toMatchObject({
      step: 'payment',
      productId: 'product-1',
    });
  });

  it('keeps the checkout when the same product starts again', () => {
    expect(reducer(summaryState, checkoutStarted('product-1'))).toEqual({
      ...summaryState,
      step: 'payment',
    });
  });

  it('restarts the checkout for another product but keeps the delivery', () => {
    expect(reducer(summaryState, checkoutStarted('product-2'))).toEqual({
      ...initialCheckoutState,
      step: 'payment',
      productId: 'product-2',
      delivery,
    });
  });

  it('saves the payment details and moves to the summary', () => {
    const paymentState = reducer(initialCheckoutState, checkoutStarted('product-1'));

    expect(reducer(paymentState, paymentDetailsSubmitted(paymentDetails))).toEqual(summaryState);
  });

  it('closes the checkout, drops the card and keeps the delivery', () => {
    expect(reducer(summaryState, checkoutClosed())).toEqual({
      ...summaryState,
      step: 'idle',
      card: null,
      paymentSession: null,
    });
  });

  it('resets everything', () => {
    expect(reducer(summaryState, checkoutReset())).toEqual(initialCheckoutState);
  });
});
