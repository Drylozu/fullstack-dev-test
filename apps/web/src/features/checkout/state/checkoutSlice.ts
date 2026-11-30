import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { CardBrand } from '../domain/card';
import { emptyDelivery, type Delivery } from '../domain/delivery';
import { DEFAULT_INSTALLMENTS, type Installments } from '../domain/installments';

export const CHECKOUT_STEPS = ['idle', 'payment', 'summary'] as const;

export type CheckoutStep = (typeof CHECKOUT_STEPS)[number];

export const PURCHASE_QUANTITY = 1;

export type CardSummary = {
  brand: CardBrand;
  lastFour: string;
};

export type PaymentSession = {
  cardToken: string;
  termsToken: string;
  personalDataToken: string;
};

export type CheckoutState = {
  step: CheckoutStep;
  productId: string | null;
  quantity: typeof PURCHASE_QUANTITY;
  delivery: Delivery;
  installments: Installments;
  card: CardSummary | null;
  paymentSession: PaymentSession | null;
};

export type PaymentDetails = {
  delivery: Delivery;
  installments: Installments;
  card: CardSummary;
  paymentSession: PaymentSession;
};

export type CheckoutDialog = 'payment' | 'summary';

export const initialCheckoutState: CheckoutState = {
  step: 'idle',
  productId: null,
  quantity: PURCHASE_QUANTITY,
  delivery: emptyDelivery,
  installments: DEFAULT_INSTALLMENTS,
  card: null,
  paymentSession: null,
};

function leaveCheckout(state: CheckoutState) {
  state.step = 'idle';
  state.card = null;
  state.paymentSession = null;
}

export const checkoutSlice = createSlice({
  name: 'checkout',
  initialState: initialCheckoutState,
  reducers: {
    checkoutStarted(state, { payload: productId }: PayloadAction<string>) {
      if (state.productId !== productId) {
        return { ...initialCheckoutState, delivery: state.delivery, productId, step: 'payment' };
      }
      state.step = 'payment';
    },
    paymentDetailsSubmitted(state, { payload }: PayloadAction<PaymentDetails>) {
      state.step = 'summary';
      state.delivery = payload.delivery;
      state.installments = payload.installments;
      state.card = payload.card;
      state.paymentSession = payload.paymentSession;
    },
    paymentEditRequested(state) {
      state.step = 'payment';
      state.card = null;
      state.paymentSession = null;
    },
    // The step leaves 'summary' so a reload during the result never reopens the payment modal.
    paymentSubmitted(state) {
      state.step = 'idle';
      state.paymentSession = null;
    },
    checkoutClosed: leaveCheckout,
    checkoutCompleted: leaveCheckout,
    checkoutReset() {
      return initialCheckoutState;
    },
  },
  selectors: {
    selectCheckoutStep: (checkout) => checkout.step,
    selectCheckoutProductId: (checkout) => checkout.productId,
    selectCheckoutDelivery: (checkout) => checkout.delivery,
    selectCheckoutInstallments: (checkout) => checkout.installments,
    selectCheckoutCard: (checkout) => checkout.card,
    selectPaymentSession: (checkout) => checkout.paymentSession,
    selectOpenCheckoutDialog: (checkout, productId: string): CheckoutDialog | null => {
      if (checkout.productId !== productId) return null;
      if (checkout.step === 'payment') return 'payment';
      if (checkout.step === 'summary' && checkout.paymentSession) return 'summary';
      return null;
    },
  },
});

export const {
  checkoutStarted,
  paymentDetailsSubmitted,
  paymentEditRequested,
  paymentSubmitted,
  checkoutClosed,
  checkoutCompleted,
  checkoutReset,
} = checkoutSlice.actions;

export const {
  selectCheckoutStep,
  selectCheckoutProductId,
  selectCheckoutDelivery,
  selectCheckoutInstallments,
  selectCheckoutCard,
  selectPaymentSession,
  selectOpenCheckoutDialog,
} = checkoutSlice.selectors;
