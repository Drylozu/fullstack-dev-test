import { configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { checkoutApi } from '../features/checkout/api/checkoutApi';
import { paymentGatewayApi, redactCardDetails } from '../features/checkout/api/paymentGatewayApi';
import {
  createCheckoutPersistenceMiddleware,
  loadCheckout,
} from '../features/checkout/state/checkoutPersistence';
import { checkoutSlice } from '../features/checkout/state/checkoutSlice';
import { productsApi } from '../features/products/api/productsApi';

export function makeStore() {
  const restoredCheckout = loadCheckout();
  return configureStore({
    reducer: {
      [checkoutSlice.reducerPath]: checkoutSlice.reducer,
      [productsApi.reducerPath]: productsApi.reducer,
      [paymentGatewayApi.reducerPath]: paymentGatewayApi.reducer,
      [checkoutApi.reducerPath]: checkoutApi.reducer,
    },
    preloadedState: restoredCheckout && { checkout: restoredCheckout },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware()
        .prepend(createCheckoutPersistenceMiddleware())
        .concat(productsApi.middleware, paymentGatewayApi.middleware, checkoutApi.middleware),
    devTools: { actionSanitizer: redactCardDetails },
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
