import {
  detectCardBrand,
  formatCardNumber,
  formatCvc,
  formatExpiry,
  onlyDigits,
} from '../../domain/card';
import { CardBrandLogo } from '../MaskedCard/MaskedCard';
import { TextField } from './FormFields';
import styles from './PaymentModal.module.css';
import { stringFieldProps, type PaymentForm } from './paymentFieldProps';

export function CardFields({ form }: { form: PaymentForm }) {
  const brand = detectCardBrand(onlyDigits(form.values.cardNumber));

  return (
    <fieldset className={styles.section}>
      <legend className={styles.sectionTitle}>Datos de la tarjeta</legend>
      <TextField
        label="Número de la tarjeta"
        inputMode="numeric"
        autoComplete="cc-number"
        trailing={
          brand !== 'unknown' && <CardBrandLogo brand={brand} className={styles.brandLogo} />
        }
        {...stringFieldProps(form, 'cardNumber', formatCardNumber)}
      />
      <TextField
        label="Nombre del titular"
        autoComplete="cc-name"
        autoCapitalize="words"
        spellCheck={false}
        {...stringFieldProps(form, 'cardHolder')}
      />
      <div className={styles.row}>
        <TextField
          label="Vencimiento (MM/AA)"
          inputMode="numeric"
          autoComplete="cc-exp"
          placeholder="MM/AA"
          {...stringFieldProps(form, 'expiry', formatExpiry)}
        />
        <TextField
          label="CVC"
          inputMode="numeric"
          autoComplete="cc-csc"
          {...stringFieldProps(form, 'cvc', formatCvc)}
        />
      </div>
    </fieldset>
  );
}
