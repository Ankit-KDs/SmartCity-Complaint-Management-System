import { useId } from 'react';

export function Select({
  label,
  error,
  id,
  options = [],
  placeholder = 'Select an option',
  className = '',
  children,
  ...props
}) {
  const generatedId = useId();
  const selectId = id || generatedId;

  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={selectId} className="block text-sm font-medium text-slate-800">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={`w-full rounded border bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-navy focus:outline-none ${
          error ? 'border-red-600' : 'border-bordergray'
        } ${className}`}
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
      {error && <p className="text-xs text-red-700">{error}</p>}
    </div>
  );
}
