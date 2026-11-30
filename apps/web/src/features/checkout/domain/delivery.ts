export type Delivery = {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  department: string;
};

export type RequiredError = 'REQUIRED';
export type EmailError = RequiredError | 'INVALID_EMAIL';
export type PhoneError = RequiredError | 'INVALID_PHONE';

const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const COLOMBIAN_MOBILE_FORMAT = /^3\d{9}$/;
const PHONE_SEPARATORS = /[\s-]/g;

export const emptyDelivery: Delivery = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  department: '',
};

export function validateRequired(value: string): RequiredError | null {
  return value.trim() ? null : 'REQUIRED';
}

export function validateEmail(email: string): EmailError | null {
  const trimmedEmail = email.trim();
  if (!trimmedEmail) return 'REQUIRED';
  return EMAIL_FORMAT.test(trimmedEmail) ? null : 'INVALID_EMAIL';
}

export function normalizePhone(phone: string): string {
  return phone.replace(PHONE_SEPARATORS, '');
}

export function validatePhone(phone: string): PhoneError | null {
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone) return 'REQUIRED';
  return COLOMBIAN_MOBILE_FORMAT.test(normalizedPhone) ? null : 'INVALID_PHONE';
}

export function normalizeDelivery(delivery: Delivery): Delivery {
  return {
    fullName: delivery.fullName.trim(),
    email: delivery.email.trim(),
    phone: normalizePhone(delivery.phone),
    address: delivery.address.trim(),
    city: delivery.city.trim(),
    department: delivery.department,
  };
}
