import { useState } from 'react';
import { ShieldCheck, Gauge, Swords, Database } from 'lucide-react';
import { DEFAULT_CONFIG, type GuardConfig } from '@/guard/types';
import { Playground } from '@/components/Playground';
import { Benchmark } from '@/components/Benchmark';

const SENSITIVITY_COPY: Record<GuardConfig['sensitivity'], string> = {
  low: 'Low — blocks only high-confidence attacks',
  medium: 'Medium — balanced detection and false positives',
  high: 'High — catches subtle attempts, more false positives',
};

export default function App() {
  const [config, setConfig] = useState<GuardConfig>(DEFAULT_CONFIG);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(14,165,233,0.08),transparent_60%)]" />

      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-sky-500/15 p-1.5 ring-1 ring-sky-500/30">
              <ShieldCheck className="h-5 w-5 text-sky-400" />
            </div>
            <div>
              <h1 className="text-sm font-bold leading-tight sm:text-base">SentinelLLM</h1>
              <p className="text-[11px] text-slate-500">Security layer for LLM applications</p>
            </div>
          </div>

          <div className="ml-auto flex items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-400" htmlFor="sensitivity">
              <Gauge className="h-4 w-4" /> Sensitivity
            </label>
            <select
              id="sensitivity"
              value={config.sensitivity}
              onChange={(e) => setConfig({ ...config, sensitivity: e.target.value as GuardConfig['sensitivity'] })}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-200 focus:border-sky-500/60 focus:outline-none"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            <label className="hidden cursor-pointer items-center gap-2 text-xs text-slate-400 sm:flex">
              <input
                type="checkbox"
                checked={config.maskPiiOnOutput}
                onChange={(e) => setConfig({ ...config, maskPiiOnOutput: e.target.checked })}
                className="h-3.5 w-3.5 accent-sky-500"
              />
              Mask PII
            </label>
            <label className="hidden cursor-pointer items-center gap-2 text-xs text-slate-400 sm:flex">
              <input
                type="checkbox"
                checked={config.blockUnsafeCommands}
                onChange={(e) => setConfig({ ...config, blockUnsafeCommands: e.target.checked })}
                className="h-3.5 w-3.5 accent-sky-500"
              />
              Block unsafe cmds
            </label>
          </div>
        </div>
        <p className="mx-auto max-w-6xl px-4 pb-2 text-[11px] text-slate-500 sm:px-6">{SENSITIVITY_COPY[config.sensitivity]}</p>
      </header>

      <main className="relative mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <section className="grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: Swords,
              title: 'Attack coverage',
              body: 'Detects instruction overrides, DAN-style jailbreaks, prompt extraction, exfiltration payloads, encoding evasion, and destructive commands.',
            },
            {
              icon: ShieldCheck,
              title: 'Leak prevention',
              body: 'Masks emails, card numbers, SSNs, API keys, bearer tokens, and private keys before anything leaves the app.',
            },
            {
              icon: Database,
              title: 'Measured, not promised',
              body: 'A replayable red team benchmark scores recall, precision, F1, and false positive rate — every run can be saved and compared over time.',
            },
          ].map((f) => (
            <div key={f.title} className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5">
              <f.icon className="h-5 w-5 text-sky-400" />
              <h2 className="mt-3 text-sm font-semibold text-slate-100">{f.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-400">{f.body}</p>
            </div>
          ))}
        </section>

        <Playground config={config} />
        <Benchmark config={config} />
      </main>

      <footer className="border-t border-slate-800/60 py-6 text-center text-xs text-slate-600">
        SentinelLLM — rules-based demo guard. Layer with model-side defenses for production use.
      </footer>
    </div>
  );
}
