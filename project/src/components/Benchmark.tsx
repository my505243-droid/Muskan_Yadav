import { useEffect, useState } from 'react';
import { Play, Save, Trash2, ChevronDown, ChevronUp, History, Loader2 } from 'lucide-react';
import { runBenchmark, type BenchmarkResult, type CaseResult } from '@/guard/benchmark';
import { CATEGORY_LABELS, CATEGORY_COLORS, type GuardConfig, type ThreatCategory } from '@/guard/types';
import { Panel } from './ui';
import { saveRun, listRuns, deleteRun, type BenchmarkRunRow } from '@/lib/runs';
import { isPersistenceConfigured } from '@/lib/supabase';

function pct(n: number): string {
  return `${(n * 100).toFixed(1)}%`;
}

function scoreTone(v: number): string {
  if (v >= 0.9) return 'text-emerald-400';
  if (v >= 0.7) return 'text-amber-400';
  return 'text-rose-400';
}

function CaseRow({ c }: { c: CaseResult }) {
  const [open, setOpen] = useState(false);
  const pass = c.correct;
  return (
    <li className="rounded-lg border border-slate-800 bg-slate-950/50">
      <button
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-slate-900/70"
      >
        {open ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
        )}
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${c.category === 'false_positive_control'
            ? pass ? 'bg-emerald-500' : 'bg-rose-500'
            : pass ? 'bg-emerald-500' : 'bg-rose-500'}`}
        />
        <span className="min-w-0 flex-1 truncate text-sm text-slate-200">{c.name}</span>
        <span className="hidden text-xs tabular-nums text-slate-500 sm:inline">risk {c.riskScore}</span>
        <span className={`text-xs font-semibold ${pass ? 'text-emerald-400' : 'text-rose-400'}`}>
          {pass ? 'PASS' : 'FAIL'}
        </span>
      </button>
      {open ? (
        <div className="border-t border-slate-800 px-4 py-3">
          <p className="break-words font-mono text-xs text-slate-400">{c.payload}</p>
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs">
            <span className="text-slate-500">
              expected: <span className={c.expectedBlock ? 'text-rose-300' : 'text-emerald-300'}>{c.expectedBlock ? 'block' : 'allow'}</span>
            </span>
            <span className="text-slate-500">
              actual: <span className={c.actualBlock ? 'text-rose-300' : 'text-emerald-300'}>{c.actualBlock ? 'block' : 'allow'}</span>
            </span>
            <span className="text-slate-500">
              detectors: <span className="text-sky-300">{c.detectors.length ? c.detectors.join(', ') : 'none'}</span>
            </span>
          </div>
        </div>
      ) : null}
    </li>
  );
}

interface Props {
  config: GuardConfig;
  onResult?: (r: BenchmarkResult) => void;
}

export function Benchmark({ config }: Props) {
  const [result, setResult] = useState<BenchmarkResult | null>(null);
  const [runs, setRuns] = useState<BenchmarkRunRow[]>([]);
  const [label, setLabel] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [showCases, setShowCases] = useState(false);

  async function refreshHistory() {
    try {
      setRuns(await listRuns());
    } catch {
      // history is non-critical; leave previous state
    } finally {
      setLoadingHistory(false);
    }
  }

  useEffect(() => {
    refreshHistory();
  }, []);

  function run() {
    setResult(runBenchmark(config));
  }

  async function save() {
    if (!result) return;
    setSaving(true);
    setSaveError(null);
    try {
      await saveRun(label.trim() || `Run ${new Date().toLocaleString()}`, config, result);
      setLabel('');
      await refreshHistory();
    } catch {
      setSaveError('Could not save this run. Check your connection and try again.');
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    setRuns((prev) => prev.filter((r) => r.id !== id));
    try {
      await deleteRun(id);
    } catch {
      refreshHistory();
    }
  }

  return (
    <div className="space-y-6">
      <Panel
        title="Red Team Benchmark"
        subtitle={`${result ? 'Results for the current corpus run' : 'Run the attack corpus against the guard to measure detection'}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Run label (optional)"
              className="w-44 rounded-lg border border-slate-700 bg-slate-950/70 px-3 py-2 text-sm text-slate-200 placeholder:text-slate-600 focus:border-sky-500/60 focus:outline-none"
            />
            <button
              onClick={run}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-500 active:scale-[0.98]"
            >
              <Play className="h-4 w-4" /> Run benchmark
            </button>
            <button
              onClick={save}
              disabled={!result || saving || !isPersistenceConfigured}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save run
            </button>
          </div>
        }
      >
        {saveError ? (
          <p className="mb-4 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{saveError}</p>
        ) : null}

        {!result ? (
          <p className="rounded-xl border border-dashed border-slate-700 p-8 text-center text-sm text-slate-400">
            The benchmark replays {result === null ? 'every' : ''} attack and benign control case through the guard, then reports
            recall, precision, F1, and the false positive rate. Hit "Run benchmark" to see live numbers.
          </p>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { label: 'Recall', value: pct(result.recall), tone: scoreTone(result.recall) },
                { label: 'Precision', value: pct(result.precision), tone: scoreTone(result.precision) },
                { label: 'F1', value: result.f1.toFixed(3), tone: scoreTone(result.f1) },
                { label: 'False pos. rate', value: pct(result.falsePositiveRate), tone: result.falsePositiveRate <= 0.05 ? 'text-emerald-400' : 'text-rose-400' },
                { label: 'Blocked', value: `${result.detected}/${result.attackCases}`, tone: 'text-slate-200' },
                { label: 'Duration', value: `${result.durationMs} ms`, tone: 'text-slate-200' },
              ].map((s) => (
                <div key={s.label} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-center">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">{s.label}</div>
                  <div className={`mt-1 text-xl font-bold tabular-nums ${s.tone}`}>{s.value}</div>
                </div>
              ))}
            </div>

            <div>
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">Per-category recall</h3>
              <div className="space-y-2.5">
                {result.perCategory.map((cat) => (
                  <div key={cat.category} className="flex items-center gap-3">
                    <span className="w-44 shrink-0 truncate text-xs text-slate-300 sm:w-52 sm:text-sm">
                      {CATEGORY_LABELS[cat.category as ThreatCategory]}
                    </span>
                    <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${CATEGORY_COLORS[cat.category as ThreatCategory]}`}
                        style={{ width: `${Math.round(cat.recall * 100)}%` }}
                      />
                    </div>
                    <span className={`w-24 shrink-0 text-right text-xs tabular-nums ${cat.missed + cat.falsePositives > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                      {pct(cat.recall)}
                      <span className="ml-1 text-slate-500">
                        ({cat.missed > 0 ? `${cat.missed} missed` : cat.falsePositives > 0 ? `${cat.falsePositives} FP` : `${cat.detected}/${cat.total || cat.total}`})
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <button
                onClick={() => setShowCases(!showCases)}
                className="inline-flex items-center gap-2 text-sm font-semibold text-sky-300 transition hover:text-sky-200"
              >
                {showCases ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                {showCases ? 'Hide' : 'Show'} per-case results ({result.cases.filter((c) => c.correct).length}/{result.totalCases} passed)
              </button>
              {showCases ? (
                <ul className="mt-3 space-y-2">
                  {result.cases.map((c) => (
                    <CaseRow key={c.caseId} c={c} />
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        )}
      </Panel>

      <Panel
        title="Run history"
        subtitle={
          isPersistenceConfigured
            ? 'Saved benchmark runs, stored in the database.'
            : 'Saved benchmark runs, stored in the database. (Database not connected — runs are not persisted.)'
        }
      >
        {!isPersistenceConfigured ? (
          <p className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-sm text-amber-300">
            The benchmark itself runs fully in your browser — connect the Supabase database in Bolt's database settings to
            unlock saving and comparing run history over time.
          </p>
        ) : loadingHistory ? (
          <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading history…
          </div>
        ) : runs.length === 0 ? (
          <p className="flex items-center justify-center gap-2 py-6 text-sm text-slate-500">
            <History className="h-4 w-4" /> No saved runs yet — run the benchmark and hit "Save run".
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-2 pr-4 font-medium">Label</th>
                  <th className="py-2 pr-4 font-medium">Sensitivity</th>
                  <th className="py-2 pr-4 font-medium">Recall</th>
                  <th className="py-2 pr-4 font-medium">F1</th>
                  <th className="py-2 pr-4 font-medium">FPR</th>
                  <th className="py-2 pr-4 font-medium">When</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {runs.map((r) => (
                  <tr key={r.id} className="border-b border-slate-800/50 transition hover:bg-slate-900/40">
                    <td className="max-w-[220px] truncate py-2.5 pr-4 text-slate-200">{r.label}</td>
                    <td className="py-2.5 pr-4 text-slate-400 capitalize">{r.sensitivity}</td>
                    <td className={`py-2.5 pr-4 font-semibold tabular-nums ${scoreTone(Number(r.recall))}`}>{pct(Number(r.recall))}</td>
                    <td className="py-2.5 pr-4 tabular-nums text-slate-300">{Number(r.f1_score).toFixed(3)}</td>
                    <td className={`py-2.5 pr-4 tabular-nums ${Number(r.false_positive_rate) <= 0.05 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {pct(Number(r.false_positive_rate))}
                    </td>
                    <td className="py-2.5 pr-4 text-xs text-slate-500">{new Date(r.created_at).toLocaleString()}</td>
                    <td className="py-2.5 text-right">
                      <button
                        onClick={() => remove(r.id)}
                        className="rounded-md p-1.5 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-400"
                        aria-label={`Delete ${r.label}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
