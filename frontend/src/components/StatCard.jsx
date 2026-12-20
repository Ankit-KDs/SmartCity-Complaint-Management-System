export function StatCard({ icon: Icon, label, value, helper, tone = 'navy' }) {
  const iconWrapClass =
    tone === 'amber'
      ? 'bg-amber-50 text-amber-700 border-amber-200'
      : tone === 'red'
      ? 'bg-red-50 text-red-700 border-red-200'
      : tone === 'emerald'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : 'bg-slate-100 text-navy border-slate-200';

  return (
    <div className="rounded-lg border border-bordergray bg-white p-5 shadow-sm transition-colors duration-150">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-[13px] font-medium text-slate-500">{label}</p>
          <p className="text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
        </div>
        {Icon && (
          <div className={`flex h-9 w-9 items-center justify-center rounded-lg border ${iconWrapClass}`}>
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </div>
        )}
      </div>
      {helper && <p className="mt-3 text-[13px] text-slate-500">{helper}</p>}
    </div>
  );
}
