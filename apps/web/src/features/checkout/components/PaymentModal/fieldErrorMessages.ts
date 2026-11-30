import type { PaymentFieldError } from '../../domain/paymentForm';

export const FIELD_ERROR_MESSAGES: Record<PaymentFieldError, string> = {
  INVALID_CARD_NUMBER: 'Revisa el número de la tarjeta.',
  UNSUPPORTED_CARD_BRAND: 'Solo aceptamos Visa y Mastercard.',
  INVALID_EXPIRY: 'Fecha inválida.',
  INVALID_CVC: 'El CVC tiene 3 dígitos.',
  MISSING_CARD_HOLDER: 'Escribe el nombre del titular.',
  INVALID_EMAIL: 'Revisa el correo electrónico.',
  INVALID_PHONE: 'Escribe un celular de 10 dígitos.',
  REQUIRED: 'Este campo es obligatorio.',
  TERMS_NOT_ACCEPTED: 'Debes aceptar este documento para continuar.',
};
