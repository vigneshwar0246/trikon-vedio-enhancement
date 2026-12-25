import React from 'react';
import clsx from 'clsx';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'error' | 'warning' | 'info';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'default',
  size = 'md',
}) => {
  const variantClasses = {
    default: 'bg-studio-bg-secondary border-studio-border text-studio-text-primary',
    success: 'bg-studio-bg-secondary border-studio-border text-studio-text-primary',
    error: 'bg-studio-bg-secondary border-studio-border text-studio-text-primary',
    warning: 'bg-studio-bg-secondary border-studio-border text-studio-text-primary',
    info: 'bg-studio-bg-secondary border-studio-border text-studio-text-primary',
  };

  const sizeClasses = {
    sm: 'px-2 py-1 text-caption',
    md: 'px-3 py-1.5 text-body',
  };

  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 border-3 rounded-sm font-medium',
        variantClasses[variant],
        sizeClasses[size]
      )}
    >
      {children}
    </span>
  );
};
