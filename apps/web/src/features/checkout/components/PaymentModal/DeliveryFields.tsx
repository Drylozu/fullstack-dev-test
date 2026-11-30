import { COLOMBIAN_DEPARTMENTS } from '../../domain/departments';
import { SelectField, TextField } from './FormFields';
import styles from './PaymentModal.module.css';
import { stringFieldProps, type PaymentForm } from './paymentFieldProps';

export function DeliveryFields({ form }: { form: PaymentForm }) {
  return (
    <fieldset className={styles.section}>
      <legend className={styles.sectionTitle}>Datos de entrega</legend>
      <TextField
        label="Nombre completo"
        autoComplete="shipping name"
        {...stringFieldProps(form, 'fullName')}
      />
      <TextField
        label="Correo electrónico"
        type="email"
        inputMode="email"
        autoComplete="shipping email"
        spellCheck={false}
        {...stringFieldProps(form, 'email')}
      />
      <TextField
        label="Celular"
        type="tel"
        inputMode="tel"
        autoComplete="shipping tel-national"
        {...stringFieldProps(form, 'phone')}
      />
      <TextField
        label="Dirección"
        autoComplete="shipping address-line1"
        {...stringFieldProps(form, 'address')}
      />
      <TextField
        label="Ciudad"
        autoComplete="shipping address-level2"
        {...stringFieldProps(form, 'city')}
      />
      <SelectField
        label="Departamento"
        autoComplete="shipping address-level1"
        {...stringFieldProps(form, 'department')}
      >
        <option value="" disabled>
          Selecciona un departamento
        </option>
        {COLOMBIAN_DEPARTMENTS.map((department) => (
          <option key={department} value={department}>
            {department}
          </option>
        ))}
      </SelectField>
    </fieldset>
  );
}
