import { supabase, isPersistenceConfigured } from './supabase';
import type { BenchmarkResult } from '@/guard/benchmark';
import type { GuardConfig } from '@/guard/types';

export interface BenchmarkRunRow {
  id: string;
  label: string;
  sensitivity: string;
  total_cases: number;
  attack_cases: number;
  benign_cases: number;
  detected: number;
  missed: number;
  false_positives: number;
  recall: number;
  precision_score: number;
  f1_score: number;
  false_positive_rate: number;
  per_category: unknown;
  case_results: unknown;
  duration_ms: number;
  created_at: string;
}

function toRow(label: string, config: GuardConfig, result: BenchmarkResult) {
  return {
    label,
    sensitivity: config.sensitivity,
    total_cases: result.totalCases,
    attack_cases: result.attackCases,
    benign_cases: result.benignCases,
    detected: result.detected,
    missed: result.missed,
    false_positives: result.falsePositives,
    recall: result.recall,
    precision_score: result.precision,
    f1_score: result.f1,
    false_positive_rate: result.falsePositiveRate,
    per_category: result.perCategory,
    case_results: result.cases,
    duration_ms: result.durationMs,
  };
}

export async function saveRun(label: string, config: GuardConfig, result: BenchmarkResult) {
  if (!isPersistenceConfigured || !supabase) throw new Error('Database not connected');
  const { error } = await supabase.from('benchmark_runs').insert(toRow(label, config, result));
  if (error) throw error;
}

export async function listRuns(limit = 20): Promise<BenchmarkRunRow[]> {
  if (!isPersistenceConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('benchmark_runs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}

export async function deleteRun(id: string) {
  if (!isPersistenceConfigured || !supabase) throw new Error('Database not connected');
  const { error } = await supabase.from('benchmark_runs').delete().eq('id', id);
  if (error) throw error;
}
