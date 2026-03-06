import Button from './Button';

type ErrorBlockProps = {
  message: string;
  onRetry?: () => void;
  className?: string;
};

export default function ErrorBlock({
  message,
  onRetry,
  className = '',
}: ErrorBlockProps) {
  return (
    <div
      className={`rounded-xl border border-error/30 bg-error/10 p-4 ${className}`}
      role="alert"
    >
      <p className="text-sm text-error/90 mb-0">{message}</p>
      {onRetry && (
        <Button
          variant="secondary"
          onClick={onRetry}
          className="mt-3 text-xs"
        >
          Retry
        </Button>
      )}
    </div>
  );
}
