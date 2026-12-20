import { useId } from 'react';

export function Textarea({ label, error, id, rows = 4, className = '', ...props }) {
  const generatedId = useId();
  const textareaId = id || generatedId;

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={textareaId} className="block text-sm font-medium text-slate-700">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        rows={rows}
        className={`w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 transition-colors duration-150 placeholder:text-slate-400 focus:border-navy focus:outline-none focus:ring-2 focus:ring-navy/10 ${
          error ? 'border-red-500 focus:border-red-500 focus:ring-red-500/10' : 'border-bordergray'
        } ${className}`}
        {...props}
      />
      {error && <p className="text-[13px] text-red-600">{error}</p>}
    </div>
  );
}
