import type { ReactNode } from 'react';

type CardProps = {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
  onClick?: () => void;
};

export default function Card({
  children,
  className = '',
  interactive = false,
  onClick,
}: CardProps) {
  const interactiveStyles = interactive
    ? 'hover:border-border-medium hover:bg-surface-alt cursor-pointer transition-all'
    : '';

  return (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`bg-surface border border-border-light rounded-xl p-4 shadow-subtle ${interactiveStyles} ${className}`}
    >
      {children}
    </div>
  );
}
