import { useId } from 'react';

export function Textarea({ label, error, id, rows = 4, className = '', ...props }) {
  const generatedId = useId();
  const textareaId = id || generatedId;

  return (
    <div className="space-y-1">
      {label && (
        <label htmlFor={textareaId} className="block text-sm font-medium text-slate-800">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        rows={rows}
        className={`w-full rounded border bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-navy focus:outline-none ${
          error ? 'border-red-600' : 'border-bordergray'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-red-700">{error}</p>}
    </div>
  );
}
