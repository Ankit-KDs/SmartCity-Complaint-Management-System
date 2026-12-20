import { useId } from 'react';

export function Select({
  label,
  error,
  id,
  icon: Icon,
  options = [],
  placeholder = 'Select an option',
  className = '',
  children,
  ...props
}) {
  const generatedId = useId();
  const selectId = id || generatedId;

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={selectId} className="block text-sm font-medium text-slate-700">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </span>
        )}
        <select
          id={selectId}
          className={`w-full rounded-lg border bg-white py-2 pr-3.5 text-sm text-slate-900 transition-colors duration-150 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/10 disabled:bg-slate-50 disabled:text-slate-500 ${
            Icon ? 'pl-10' : 'pl-3.5'
          } ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-500/10' : 'border-bordergray'} ${className}`}
          {...props}
        >
          {children ? (
            children
          ) : (
            <>
              <option value="">{placeholder}</option>
              {options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </>
          )}
        </select>
      </div>
      {error && <p className="text-[13px] text-red-600">{error}</p>}
    </div>
  );
}
