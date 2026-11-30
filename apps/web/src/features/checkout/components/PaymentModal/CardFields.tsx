import mastercardLogo from '../../assets/mastercard.svg';
import visaLogo from '../../assets/visa.svg';
import {
  detectCardBrand,
  formatCardNumber,
  formatCvc,
  formatExpiry,
  onlyDigits,
  type CardBrand,
} from '../../domain/card';
import { TextField } from './FormFields';
import styles from './PaymentModal.module.css';
import { stringFieldProps, type PaymentForm } from './paymentFieldProps';

const BRAND_LOGOS: Record<Exclude<CardBrand, 'unknown'>, { src: string; name: string }> = {
  visa: { src: visaLogo, name: 'Visa' },
  mastercard: { src: mastercardLogo, name: 'Mastercard' },
};

export function CardFields({ form }: { form: PaymentForm }) {
  const brand = detectCardBrand(onlyDigits(form.values.cardNumber));
  const brandLogo = brand === 'unknown' ? undefined : BRAND_LOGOS[brand];

  return (
    <fieldset className={styles.section}>
      <legend className={styles.sectionTitle}>Datos de la tarjeta</legend>
      <TextField
        label="Número de la tarjeta"
        inputMode="numeric"
        autoComplete="cc-number"
        trailing={
          brandLogo && <img src={brandLogo.src} alt={brandLogo.name} className={styles.brandLogo} />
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
