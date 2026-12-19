import { Spinner } from './Spinner';

const VARIANT_CLASSES = {
  primary: 'bg-navy text-white border-navy hover:bg-navy-dark',
  secondary: 'bg-white text-slate-800 border-bordergray hover:bg-canvas',
  danger: 'bg-red-700 text-white border-red-700 hover:bg-red-800',
};

export function Button({
  type = 'button',
  variant = 'primary',
  loading = false,
  disabled = false,
  className = '',
  children,
  ...props
}) {
  const variantClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary;

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded border px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${variantClass} ${className}`}
      {...props}
    >
      {loading && <Spinner size="sm" />}
      <span>{children}</span>
    </button>
  );
}
