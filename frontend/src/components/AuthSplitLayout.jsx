import { CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { LogoMark } from './LogoMark';

const BENEFITS = [
  {
    icon: ShieldCheck,
    text: 'State-scoped routing directly to the responsible municipal department.',
  },
  {
    icon: Clock,
    text: 'Priority-based SLA deadlines with automated escalation tracking.',
  },
  {
    icon: CheckCircle2,
    text: 'Transparent status timeline from submission through verified resolution.',
  },
];

export function AuthSplitLayout({ title, subtitle, children, footer }) {
  return (
    <div className="mx-auto max-w-4xl">
      <div className="grid overflow-hidden rounded-lg border border-bordergray bg-white shadow-sm md:grid-cols-5">
        <div className="flex flex-col justify-between bg-navy p-7 text-white md:col-span-2">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <LogoMark className="h-9 w-9 shrink-0" />
              <div>
                <div className="text-base font-semibold leading-tight">Smart City</div>
                <div className="text-xs text-slate-300">Complaint Portal</div>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-lg font-semibold leading-snug text-white">
                Civic Grievance Redressal
              </h2>
              <p className="text-[13px] text-slate-300">
                Unified portal for citizens, field officers, and municipal administrators.
              </p>
            </div>

            <ul className="space-y-3.5 pt-2">
              {BENEFITS.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.text} className="flex items-start gap-3 text-[13px] text-slate-200">
                    <Icon className="mt-0.5 h-[18px] w-[18px] shrink-0 text-accent" strokeWidth={1.75} />
                    <span>{item.text}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          <p className="mt-8 border-t border-navy-light pt-4 text-xs text-slate-400">
            Municipal Public Service Desk
          </p>
        </div>

        <div className="p-6 sm:p-8 md:col-span-3">
          <div className="mb-6">
            <h1 className="text-[22px] font-semibold tracking-tight text-slate-900">{title}</h1>
            {subtitle && <p className="mt-1 text-[13px] text-slate-500">{subtitle}</p>}
          </div>

          {children}

          {footer && <div className="mt-6 border-t border-bordergray pt-4">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
