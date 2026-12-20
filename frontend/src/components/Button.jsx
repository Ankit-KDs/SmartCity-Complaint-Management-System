import { Spinner } from './Spinner';

const VARIANT_CLASSES = {
  primary: 'bg-navy text-white border-navy hover:bg-navy-dark focus:ring-navy/20',
  accent: 'bg-accent text-white border-accent hover:bg-accent-dark focus:ring-accent/25',
  secondary: 'bg-white text-slate-800 border-bordergray hover:bg-slate-50 focus:ring-slate-300/40',
  ghost: 'bg-transparent text-slate-700 border-transparent hover:bg-slate-100 focus:ring-slate-300/40',
  danger: 'bg-red-600 text-white border-red-600 hover:bg-red-700 focus:ring-red-600/20',
};

const SIZE_CLASSES = {
  sm: 'px-3 py-1.5 text-[13px]',
  md: 'px-4 py-2 text-sm',
  lg: 'px-5 py-2.5 text-sm',
};

export function Button({
  type = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  children,
  ...props
}) {
  const variantClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary;
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-md border font-medium transition-all duration-150 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${variantClass} ${sizeClass} ${className}`}
      {...props}
    >
      {loading && <Spinner size="sm" />}
      {children}
    </button>
  );
}
