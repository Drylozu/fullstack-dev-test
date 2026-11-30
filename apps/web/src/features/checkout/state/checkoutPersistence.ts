import { createListenerMiddleware } from '@reduxjs/toolkit';
import { CARD_BRANDS } from '../domain/card';
import { emptyDelivery, type Delivery } from '../domain/delivery';
import { isInstallments } from '../domain/installments';
import {
  CHECKOUT_STEPS,
  PURCHASE_QUANTITY,
  type CardSummary,
  type CheckoutState,
} from './checkoutSlice';

export const CHECKOUT_STORAGE_KEY = 'orby:checkout:v1';

export type PersistedCheckout = Omit<CheckoutState, 'paymentSession'>;

const DELIVERY_FIELDS = Object.keys(emptyDelivery) as (keyof Delivery)[];

export function toPersistedCheckout(state: PersistedCheckout): PersistedCheckout {
  return {
    step: state.step,
    productId: state.productId,
    quantity: state.quantity,
    delivery: {
      fullName: state.delivery.fullName,
      email: state.delivery.email,
      phone: state.delivery.phone,
      address: state.delivery.address,
      city: state.delivery.city,
      department: state.delivery.department,
    },
    installments: state.installments,
    card: state.card && { brand: state.card.brand, lastFour: state.card.lastFour },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isDelivery(value: unknown): value is Delivery {
  return isRecord(value) && DELIVERY_FIELDS.every((field) => typeof value[field] === 'string');
}

function isCardSummary(value: unknown): value is CardSummary {
  return (
    isRecord(value) &&
    CARD_BRANDS.some((brand) => brand === value.brand) &&
    typeof value.lastFour === 'string' &&
    /^\d{4}$/.test(value.lastFour)
  );
}

function isPersistedCheckout(value: unknown): value is PersistedCheckout {
  if (!isRecord(value)) return false;
  const hasValidStep = CHECKOUT_STEPS.some((step) => step === value.step);
  const hasValidProductId =
    value.step === 'idle'
      ? value.productId === null || typeof value.productId === 'string'
      : typeof value.productId === 'string' && value.productId.length > 0;
  return (
    hasValidStep &&
    hasValidProductId &&
    value.quantity === PURCHASE_QUANTITY &&
    isDelivery(value.delivery) &&
    isInstallments(value.installments) &&
    (value.card === null || isCardSummary(value.card))
  );
}

function parseJson(serialized: string): unknown {
  try {
    return JSON.parse(serialized);
  } catch {
    return undefined;
  }
}

export function restoreCheckout(serialized: string | null): CheckoutState | undefined {
  if (serialized === null) return undefined;
  const stored = parseJson(serialized);
  if (!isPersistedCheckout(stored)) return undefined;
  const checkout = toPersistedCheckout(stored);
  // The payment session lives only in memory, so after a reload the shopper types the card again.
  if (checkout.step === 'summary') {
    return { ...checkout, step: 'payment', card: null, paymentSession: null };
  }
  return { ...checkout, paymentSession: null };
}

export function loadCheckout(): CheckoutState | undefined {
  try {
    return restoreCheckout(window.localStorage.getItem(CHECKOUT_STORAGE_KEY));
  } catch {
    return undefined;
  }
}

export function saveCheckout(state: CheckoutState): void {
  try {
    window.localStorage.setItem(CHECKOUT_STORAGE_KEY, JSON.stringify(toPersistedCheckout(state)));
  } catch {
    // Private mode or a full storage only costs the prefilled form after a reload.
  }
}

export function createCheckoutPersistenceMiddleware() {
  const listenerMiddleware = createListenerMiddleware();
  listenerMiddleware.startListening.withTypes<{ checkout: CheckoutState }>()({
    predicate: (_action, currentState, previousState) =>
      currentState.checkout !== previousState.checkout,
    effect: (_action, listenerApi) => saveCheckout(listenerApi.getState().checkout),
  });
  return listenerMiddleware.middleware;
}
