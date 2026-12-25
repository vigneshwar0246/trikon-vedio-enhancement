import React from 'react';
import clsx from 'clsx';
import { motion } from 'framer-motion';

interface PanelProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'dark' | 'bordered';
  children: React.ReactNode;
  animate?: boolean;
}

export const Panel: React.FC<PanelProps> = ({
  variant = 'default',
  children,
  animate = false,
  className,
  ...props
}) => {
  const variantClasses = {
    default: 'glass-panel',
    dark: 'bg-studio-workspace text-studio-bg-primary border-3 border-studio-border',
    bordered: 'border-3 border-studio-border bg-studio-bg-secondary',
  };

  const content = (
    <div
      className={clsx(
        variantClasses[variant],
        'p-4',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );

  if (animate) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {content}
      </motion.div>
    );
  }

  return content;
};
