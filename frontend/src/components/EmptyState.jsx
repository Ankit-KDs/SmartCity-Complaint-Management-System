import { Inbox } from 'lucide-react';

export function EmptyState({ icon: Icon = Inbox, title, text, description, action }) {
  const message = text || description;

  return (
    <div className="rounded-lg border border-bordergray bg-white px-6 py-12 text-center shadow-sm">
      <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-bordergray bg-canvas text-slate-500">
        <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
      </div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      {message && <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
