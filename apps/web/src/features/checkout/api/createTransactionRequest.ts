import type { Delivery } from '../domain/delivery';
import type { Installments } from '../domain/installments';
import type { CardSummary, PaymentSession } from '../state/checkoutSlice';
import type { CreateTransactionRequest } from './types';

export type PaymentToSubmit = {
  productId: string;
  quantity: number;
  delivery: Delivery;
  installments: Installments;
  card: CardSummary;
  paymentSession: PaymentSession;
};

export function toCreateTransactionRequest(payment: PaymentToSubmit): CreateTransactionRequest {
  const { delivery, card, paymentSession } = payment;
  return {
    productId: payment.productId,
    quantity: payment.quantity,
    customer: { fullName: delivery.fullName, email: delivery.email, phone: delivery.phone },
    delivery: { address: delivery.address, city: delivery.city, department: delivery.department },
    payment: {
      cardToken: paymentSession.cardToken,
      installments: payment.installments,
      cardBrand: card.brand,
      cardLastFour: card.lastFour,
      acceptanceToken: paymentSession.termsToken,
      acceptPersonalAuth: paymentSession.personalDataToken,
    },
  };
}
