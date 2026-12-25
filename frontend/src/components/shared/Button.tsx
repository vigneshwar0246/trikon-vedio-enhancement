import React from 'react';
import clsx from 'clsx';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'minimal';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  children: React.ReactNode;
  as?: string;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  children,
  className,
  ...props
}) => {
  const baseClasses = 'font-medium transition-all duration-150 inline-flex items-center justify-center gap-2 font-body';

  const variantClasses = {
    primary: 'neo-button',
    secondary: 'neo-button-outline',
    outline: 'bg-transparent border-3 border-studio-text-primary text-studio-text-primary hover:shadow-brutal',
    minimal: 'bg-transparent text-studio-text-primary hover:bg-studio-bg-primary',
  };

  const sizeClasses = {
    sm: 'px-3 py-2 text-caption',
    md: 'px-4 py-3 text-body',
    lg: 'px-6 py-4 text-body-lg',
  };

  return (
    <button
      disabled={disabled || loading}
      className={clsx(
        baseClasses,
        variantClasses[variant],
        sizeClasses[size],
        disabled && 'opacity-50 cursor-not-allowed',
        className
      )}
      {...props}
    >
      {loading && (
        <span
          className="w-4 h-4 border-2 border-current border-t-transparent rounded-full"
        />
      )}
      {children}
    </button>
  );
};
