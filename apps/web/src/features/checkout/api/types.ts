import type { CardBrand } from '../domain/card';
import type { Installments } from '../domain/installments';
import type { TransactionStatus } from '../domain/transactionStatus';

export type QuoteRequest = {
  productId: string;
  quantity: number;
};

export type CheckoutQuote = {
  productId: string;
  quantity: number;
  productAmountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
  currency: 'COP';
};

export type CreateTransactionRequest = {
  productId: string;
  quantity: number;
  customer: {
    fullName: string;
    email: string;
    phone: string;
  };
  delivery: {
    address: string;
    city: string;
    department: string;
  };
  payment: {
    cardToken: string;
    installments: Installments;
    cardBrand: CardBrand;
    cardLastFour: string;
    acceptanceToken: string;
    acceptPersonalAuth: string;
  };
};

export type Transaction = {
  id: string;
  reference: string;
  status: TransactionStatus;
  productId: string;
  productName: string;
  quantity: number;
  productAmountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
  currency: 'COP';
  installments: Installments;
  cardBrand: CardBrand;
  cardLastFour: string;
  delivery: {
    fullName: string;
    address: string;
    city: string;
    department: string;
  };
  createdAt: string;
};

export type ApiErrorCode =
  | 'PRODUCT_NOT_FOUND'
  | 'OUT_OF_STOCK'
  | 'INVALID_QUANTITY'
  | 'VALIDATION_ERROR'
  | 'TRANSACTION_NOT_FOUND';
