import { formatInstallments, INSTALLMENT_OPTIONS, isInstallments } from '../../domain/installments';
import { SelectField } from './FormFields';
import styles from './PaymentModal.module.css';
import type { PaymentForm } from './paymentFieldProps';

export function InstallmentsField({ form }: { form: PaymentForm }) {
  return (
    <div className={styles.section}>
      <SelectField
        label="Cuotas"
        labelClassName={styles.fieldSectionTitle}
        name="installments"
        value={form.values.installments}
        onChange={(event) => {
          const installments = Number(event.target.value);
          if (isInstallments(installments)) form.setFieldValue('installments', installments);
        }}
      >
        {INSTALLMENT_OPTIONS.map((installments) => (
          <option key={installments} value={installments}>
            {formatInstallments(installments)}
          </option>
        ))}
      </SelectField>
    </div>
  );
}
