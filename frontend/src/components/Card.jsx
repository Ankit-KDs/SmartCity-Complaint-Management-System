export function Card({ title, subtitle, action, actions, className = '', bodyClassName = 'p-6', children }) {
  const headerAction = action || actions;

  return (
    <div className={`rounded-lg border border-bordergray bg-white shadow-sm ${className}`}>
      {(title || subtitle || headerAction) && (
        <div className="flex items-center justify-between gap-4 border-b border-bordergray px-6 py-4">
          <div>
            {title && <h2 className="text-base font-semibold text-slate-900">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-[13px] text-slate-500">{subtitle}</p>}
          </div>
          {headerAction && <div className="flex items-center gap-2">{headerAction}</div>}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </div>
  );
}
