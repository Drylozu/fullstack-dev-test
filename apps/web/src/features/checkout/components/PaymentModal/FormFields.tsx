import { useId, type ComponentProps, type ReactNode } from 'react';
import { classNames } from '../../../../shared/lib/classNames';
import styles from './FormFields.module.css';

type FieldShellProps = {
  inputId: string;
  errorId: string;
  label: string;
  labelClassName?: string;
  error: string | undefined;
  children: ReactNode;
};

function FieldShell({ inputId, errorId, label, labelClassName, error, children }: FieldShellProps) {
  return (
    <div className={styles.field}>
      <label htmlFor={inputId} className={classNames(styles.label, labelClassName)}>
        {label}
      </label>
      {children}
      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}

function useFieldIds(error: string | undefined) {
  const inputId = useId();
  const errorId = `${inputId}-error`;
  const ariaProps = {
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
  };
  return { inputId, errorId, ariaProps };
}

type TextFieldProps = Omit<ComponentProps<'input'>, 'id'> & {
  label: string;
  error?: string;
  trailing?: ReactNode;
};

export function TextField({ label, error, trailing, className, ...inputProps }: TextFieldProps) {
  const { inputId, errorId, ariaProps } = useFieldIds(error);
  return (
    <FieldShell inputId={inputId} errorId={errorId} label={label} error={error}>
      <div className={styles.control}>
        <input
          id={inputId}
          className={classNames(
            styles.input,
            trailing ? styles.inputWithTrailing : null,
            className,
          )}
          {...ariaProps}
          {...inputProps}
        />
        {trailing && <span className={styles.trailing}>{trailing}</span>}
      </div>
    </FieldShell>
  );
}

type SelectFieldProps = Omit<ComponentProps<'select'>, 'id'> & {
  label: string;
  labelClassName?: string;
  error?: string;
};

export function SelectField({
  label,
  labelClassName,
  error,
  className,
  ...selectProps
}: SelectFieldProps) {
  const { inputId, errorId, ariaProps } = useFieldIds(error);
  return (
    <FieldShell
      inputId={inputId}
      errorId={errorId}
      label={label}
      labelClassName={labelClassName}
      error={error}
    >
      <select
        id={inputId}
        className={classNames(styles.input, className)}
        {...ariaProps}
        {...selectProps}
      />
    </FieldShell>
  );
}

type CheckboxFieldProps = Omit<ComponentProps<'input'>, 'id' | 'type'> & {
  label: string;
  error?: string;
  documentUrl: string;
};

export function CheckboxField({ label, error, documentUrl, ...inputProps }: CheckboxFieldProps) {
  const { inputId, errorId, ariaProps } = useFieldIds(error);
  const labelId = `${inputId}-label`;
  return (
    <div className={styles.checkboxField}>
      <input
        id={inputId}
        type="checkbox"
        className={styles.checkbox}
        {...ariaProps}
        {...inputProps}
      />
      <div className={styles.checkboxText}>
        <label id={labelId} htmlFor={inputId}>
          {label}
        </label>
        {/* Kept outside the label so following the link doesn't toggle the checkbox. */}
        <a
          href={documentUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-describedby={labelId}
          className={styles.documentLink}
        >
          Leer documento
        </a>
        {error && (
          <p id={errorId} className={styles.error}>
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
