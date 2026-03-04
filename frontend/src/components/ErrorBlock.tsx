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
      className={`rounded-lg border border-red-200 bg-red-50 p-4 ${className}`}
      role="alert"
    >
      <p className="text-sm text-error mb-0">{message}</p>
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
