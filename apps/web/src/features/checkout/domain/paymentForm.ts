import {
  onlyDigits,
  validateCardHolder,
  validateCardNumber,
  validateCvc,
  validateExpiry,
  type CardHolderError,
  type CardNumberError,
  type CvcError,
  type ExpiryError,
} from './card';
import { isColombianDepartment } from './departments';
import {
  validateEmail,
  validatePhone,
  validateRequired,
  type Delivery,
  type EmailError,
  type PhoneError,
  type RequiredError,
} from './delivery';
import type { Installments } from './installments';

export type PaymentFormValues = Delivery & {
  cardNumber: string;
  cardHolder: string;
  expiry: string;
  cvc: string;
  installments: Installments;
  acceptsTerms: boolean;
  acceptsPersonalData: boolean;
};

export type PaymentFieldName = keyof PaymentFormValues;

export type TermsError = 'TERMS_NOT_ACCEPTED';

export type PaymentFieldError =
  | CardNumberError
  | ExpiryError
  | CvcError
  | CardHolderError
  | RequiredError
  | EmailError
  | PhoneError
  | TermsError;

export type PaymentFormErrors = Partial<Record<PaymentFieldName, PaymentFieldError>>;

// Matches the order of the fields on screen, so the first error found is the first one the shopper sees.
export const PAYMENT_FIELD_ORDER: readonly PaymentFieldName[] = [
  'cardNumber',
  'cardHolder',
  'expiry',
  'cvc',
  'installments',
  'fullName',
  'email',
  'phone',
  'address',
  'city',
  'department',
  'acceptsTerms',
  'acceptsPersonalData',
];

function validateAcceptance(isAccepted: boolean): TermsError | null {
  return isAccepted ? null : 'TERMS_NOT_ACCEPTED';
}

export function validatePaymentForm(values: PaymentFormValues, now: Date): PaymentFormErrors {
  const errorsByField: Record<PaymentFieldName, PaymentFieldError | null> = {
    cardNumber: validateCardNumber(onlyDigits(values.cardNumber)),
    cardHolder: validateCardHolder(values.cardHolder),
    expiry: validateExpiry(values.expiry, now),
    cvc: validateCvc(values.cvc),
    installments: null,
    fullName: validateRequired(values.fullName),
    email: validateEmail(values.email),
    phone: validatePhone(values.phone),
    address: validateRequired(values.address),
    city: validateRequired(values.city),
    department: isColombianDepartment(values.department) ? null : 'REQUIRED',
    acceptsTerms: validateAcceptance(values.acceptsTerms),
    acceptsPersonalData: validateAcceptance(values.acceptsPersonalData),
  };
  const errors: PaymentFormErrors = {};
  for (const field of PAYMENT_FIELD_ORDER) {
    const error = errorsByField[field];
    if (error) errors[field] = error;
  }
  return errors;
}

export function firstInvalidField(errors: PaymentFormErrors): PaymentFieldName | undefined {
  return PAYMENT_FIELD_ORDER.find((field) => errors[field]);
}
