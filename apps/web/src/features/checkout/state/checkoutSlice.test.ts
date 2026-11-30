import {
  checkoutClosed,
  checkoutCompleted,
  checkoutReset,
  checkoutSlice,
  checkoutStarted,
  initialCheckoutState,
  paymentDetailsSubmitted,
  paymentEditRequested,
  paymentSubmitted,
  selectOpenCheckoutDialog,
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

  it('goes back to the payment step without the card when the shopper edits the data', () => {
    expect(reducer(summaryState, paymentEditRequested())).toEqual({
      ...summaryState,
      step: 'payment',
      card: null,
      paymentSession: null,
    });
  });

  it('forgets the payment session once the payment is sent', () => {
    expect(reducer(summaryState, paymentSubmitted())).toEqual({
      ...summaryState,
      step: 'idle',
      paymentSession: null,
    });
  });

  it('completes the checkout, drops the card and keeps the delivery', () => {
    const submittedState = reducer(summaryState, paymentSubmitted());

    expect(reducer(submittedState, checkoutCompleted())).toEqual({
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

describe('selectOpenCheckoutDialog', () => {
  const rootState = (checkout: CheckoutState) => ({ checkout });

  it.each<[string, CheckoutState, string | null]>([
    ['the payment modal', { ...summaryState, step: 'payment' }, 'payment'],
    ['the summary', summaryState, 'summary'],
    ['nothing for a summary without session', { ...summaryState, paymentSession: null }, null],
    ['nothing when idle', { ...summaryState, step: 'idle' }, null],
    ['nothing for another product', { ...summaryState, productId: 'product-2' }, null],
  ])('opens %s', (_description, checkout, dialog) => {
    expect(selectOpenCheckoutDialog(rootState(checkout), 'product-1')).toBe(dialog);
  });
});
