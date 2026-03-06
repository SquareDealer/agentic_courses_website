import type { InputHTMLAttributes } from 'react';

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
};

export default function Input({
  label,
  error,
  className = '',
  id,
  ...rest
}: InputProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-text-secondary"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`rounded-lg border px-3 py-2.5 text-sm bg-surface-alt text-text-primary
          placeholder:text-text-tertiary
          focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none
          disabled:opacity-40 disabled:cursor-not-allowed
          transition-colors
          ${error ? 'border-error' : 'border-border-light'}
          ${className}`}
        {...rest}
      />
      {error && <p className="text-xs text-error mt-0.5">{error}</p>}
    </div>
  );
}
