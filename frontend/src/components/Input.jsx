import { useId } from 'react';

export function Input({
  label,
  error,
  id,
  icon: Icon,
  rightElement,
  className = '',
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-slate-700">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </span>
        )}
        <input
          id={inputId}
          className={`w-full rounded-lg border bg-white py-2 text-sm text-slate-900 transition-colors duration-150 placeholder:text-slate-400 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/10 ${
            Icon ? 'pl-10' : 'pl-3.5'
          } ${rightElement ? 'pr-10' : 'pr-3.5'} ${
            error ? 'border-red-500 focus:border-red-500 focus:ring-red-500/10' : 'border-bordergray'
          } ${className}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-2.5">{rightElement}</div>
        )}
      </div>
      {error && <p className="text-[13px] text-red-600">{error}</p>}
    </div>
  );
}
