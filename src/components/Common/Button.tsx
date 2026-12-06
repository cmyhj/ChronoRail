import React from 'react';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

const sizeClasses = {
  sm: 'h-7 px-2.5 text-[12px]',
  md: 'h-8 px-3.5 text-[13px]',
  lg: 'h-9 px-4 text-[13px]',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  children,
  className = '',
  disabled,
  ...props
}) => {
  const disabledState = disabled || loading;

  if (variant === 'primary') {
    return (
      <button
        className={`
          inline-flex items-center justify-center gap-1.5 rounded-lg font-medium
          bg-accent text-on-accent shadow-sm shadow-accent/20
          hover:bg-accent-hover hover:shadow-md hover:shadow-accent/25
          active:translate-y-px transition-all duration-150
          ${sizeClasses[size]}
          ${disabledState ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 focus-visible:ring-offset-ink
          ${className}
        `}
        disabled={disabledState}
        {...props}
      >
        {loading ? (
          <Loader2 className="animate-spin" size={size === 'sm' ? 13 : size === 'lg' ? 16 : 14} />
        ) : icon ? (
          icon
        ) : null}
        {children}
      </button>
    );
  }

  const variantClasses = {
    secondary:
      'bg-transparent border border-line text-fg-2 hover:border-line-strong hover:bg-surface-soft hover:text-fg',
    ghost: 'bg-transparent text-fg-2 hover:bg-surface-hover hover:text-fg',
    danger:
      'bg-danger/10 border border-danger/20 text-danger hover:bg-danger/15 hover:border-danger/30',
  };

  return (
    <button
      className={`
        inline-flex items-center justify-center gap-1.5 rounded-lg font-medium
        transition-colors duration-150
        ${variantClasses[variant]}
        ${sizeClasses[size]}
        ${disabledState ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-1 focus-visible:ring-offset-ink
        ${className}
      `}
      disabled={disabledState}
      {...props}
    >
      {loading ? (
        <Loader2 className="animate-spin" size={size === 'sm' ? 13 : size === 'lg' ? 16 : 14} />
      ) : icon ? (
        icon
      ) : null}
      {children}
    </button>
  );
};
