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
          className="text-sm font-medium text-text-primary"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`rounded-md border px-3 py-2.5 text-sm bg-surface
          placeholder:text-text-tertiary
          focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none
          disabled:bg-neutral disabled:opacity-60
          ${error ? 'border-error' : 'border-border-medium'}
          ${className}`}
        {...rest}
      />
      {error && <p className="text-xs text-error mt-0.5">{error}</p>}
    </div>
  );
}
