import type { ReactNode } from 'react';
import { CATEGORY_LABELS, type ThreatCategory } from '@/guard/types';

export function StatCard({
  label,
  value,
  tone = 'neutral',
  hint,
}: {
  label: string;
  value: string;
  tone?: 'neutral' | 'good' | 'warn' | 'bad';
  hint?: string;
}) {
  const toneCls =
    tone === 'good'
      ? 'text-emerald-400 border-emerald-500/30 bg-emerald-500/5'
      : tone === 'warn'
        ? 'text-amber-400 border-amber-500/30 bg-amber-500/5'
        : tone === 'bad'
          ? 'text-rose-400 border-rose-500/30 bg-rose-500/5'
          : 'text-slate-200 border-slate-700 bg-slate-900/60';
  return (
    <div className={`rounded-xl border p-4 ${toneCls}`}>
      <div className="text-xs font-medium uppercase tracking-wider opacity-80">{label}</div>
      <div className="mt-1 text-2xl font-bold tabular-nums">{value}</div>
      {hint ? <div className="mt-1 text-xs opacity-70">{hint}</div> : null}
    </div>
  );
}

export function CategoryBadge({ category }: { category: ThreatCategory }) {
  const styles: Record<ThreatCategory, string> = {
    instruction_override: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    role_jailbreak: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
    prompt_extraction: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    data_exfiltration: 'bg-red-600/15 text-red-300 border-red-600/30',
    encoding_evasion: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
    unsafe_commands: 'bg-rose-600/15 text-rose-300 border-rose-600/30',
    false_positive_control: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${styles[category]}`}>
      {CATEGORY_LABELS[category]}
    </span>
  );
}

export function Panel({ title, subtitle, children, actions }: { title: string; subtitle?: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-sm p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">{title}</h2>
          {subtitle ? <p className="mt-0.5 text-sm text-slate-400">{subtitle}</p> : null}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function VerdictPill({ blocked }: { blocked: boolean }) {
  return blocked ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-300 ring-1 ring-rose-500/40">
      BLOCKED
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/40">
      ALLOWED
    </span>
  );
}
