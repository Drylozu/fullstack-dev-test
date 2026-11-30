import { useState } from 'react';
import {
  validatePaymentForm,
  type PaymentFieldName,
  type PaymentFormErrors,
  type PaymentFormValues,
} from '../../domain/paymentForm';

export function usePaymentForm(initialValues: PaymentFormValues) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<PaymentFormErrors>({});

  const validateField = (field: PaymentFieldName, valuesToCheck: PaymentFormValues) => {
    const fieldError = validatePaymentForm(valuesToCheck, new Date())[field];
    setErrors((currentErrors) => ({ ...currentErrors, [field]: fieldError }));
  };

  const setFieldValue = <Field extends PaymentFieldName>(
    field: Field,
    value: PaymentFormValues[Field],
  ) => {
    const nextValues = { ...values, [field]: value };
    setValues(nextValues);
    // Once a field shows an error, it updates while typing so the message goes away as soon as it's fixed.
    if (errors[field]) validateField(field, nextValues);
  };

  const touchField = (field: PaymentFieldName) => validateField(field, values);

  const validateAll = () => {
    const allErrors = validatePaymentForm(values, new Date());
    setErrors(allErrors);
    return allErrors;
  };

  return { values, errors, setFieldValue, touchField, validateAll };
}
