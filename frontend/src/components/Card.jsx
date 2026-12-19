export function Card({ title, actions, className = '', children }) {
  return (
    <div className={`rounded-md border border-bordergray bg-white ${className}`}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-4 border-b border-bordergray px-5 py-3.5">
          {title && <h2 className="text-base font-semibold text-slate-900">{title}</h2>}
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  );
}
