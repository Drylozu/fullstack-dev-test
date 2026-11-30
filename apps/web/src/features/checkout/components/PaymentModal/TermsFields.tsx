import { ErrorMessage } from '../../../../shared/ui/ErrorMessage';
import { Skeleton } from '../../../../shared/ui/Skeleton';
import type { AcceptanceContracts } from '../../api/paymentGatewayApi';
import { CheckboxField } from './FormFields';
import styles from './PaymentModal.module.css';
import { errorMessageFor, type PaymentForm } from './paymentFieldProps';

type TermsFieldsProps = {
  form: PaymentForm;
  contracts: AcceptanceContracts | undefined;
  hasContractsError: boolean;
  onRetryContracts: () => void;
};

function TermsContent({ form, contracts, hasContractsError, onRetryContracts }: TermsFieldsProps) {
  if (hasContractsError) {
    return (
      <ErrorMessage
        message="No pudimos cargar los términos. Vuelve a intentarlo."
        onRetry={onRetryContracts}
      />
    );
  }
  if (!contracts) {
    return (
      <div role="status" aria-label="Cargando términos" className={styles.termsSkeleton}>
        <Skeleton shape="line" />
        <Skeleton shape="line" />
      </div>
    );
  }
  return (
    <>
      <CheckboxField
        label="Acepto los términos y condiciones de uso"
        name="acceptsTerms"
        documentUrl={contracts.termsUrl}
        checked={form.values.acceptsTerms}
        onChange={(event) => form.setFieldValue('acceptsTerms', event.target.checked)}
        error={errorMessageFor(form, 'acceptsTerms')}
      />
      <CheckboxField
        label="Autorizo el tratamiento de mis datos personales"
        name="acceptsPersonalData"
        documentUrl={contracts.personalDataUrl}
        checked={form.values.acceptsPersonalData}
        onChange={(event) => form.setFieldValue('acceptsPersonalData', event.target.checked)}
        error={errorMessageFor(form, 'acceptsPersonalData')}
      />
    </>
  );
}

export function TermsFields(props: TermsFieldsProps) {
  return (
    <fieldset className={styles.section}>
      <legend className={styles.sectionTitle}>Términos</legend>
      <TermsContent {...props} />
    </fieldset>
  );
}
