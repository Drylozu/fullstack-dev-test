import type { ChangeEvent } from 'react';
import type { PaymentFieldName, PaymentFormValues } from '../../domain/paymentForm';
import { FIELD_ERROR_MESSAGES } from './fieldErrorMessages';
import type { usePaymentForm } from './usePaymentForm';

export type PaymentForm = ReturnType<typeof usePaymentForm>;

type StringFieldName = {
  [Field in PaymentFieldName]: PaymentFormValues[Field] extends string ? Field : never;
}[PaymentFieldName];

type FormatValue = (nextValue: string, previousValue: string) => string;

export function errorMessageFor(form: PaymentForm, field: PaymentFieldName): string | undefined {
  const error = form.errors[field];
  return error && FIELD_ERROR_MESSAGES[error];
}

export function stringFieldProps(
  form: PaymentForm,
  field: StringFieldName,
  formatValue?: FormatValue,
) {
  const value = form.values[field];
  return {
    name: field,
    value,
    error: errorMessageFor(form, field),
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      const nextValue = event.target.value;
      form.setFieldValue(field, formatValue ? formatValue(nextValue, value) : nextValue);
    },
    onBlur: () => form.touchField(field),
  };
}
