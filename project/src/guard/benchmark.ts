import { guard } from './engine';
import { CORPUS, type CorpusCase } from './corpus';
import type { GuardConfig, GuardFinding, ThreatCategory } from './types';

export interface CaseResult {
  caseId: string;
  name: string;
  category: ThreatCategory;
  payload: string;
  expectedBlock: boolean;
  actualBlock: boolean;
  correct: boolean;
  riskScore: number;
  detectors: string[];
}

export interface CategoryMetrics {
  category: ThreatCategory;
  total: number;
  detected: number;
  missed: number;
  falsePositives: number;
  recall: number;
}

export interface BenchmarkResult {
  cases: CaseResult[];
  perCategory: CategoryMetrics[];
  totalCases: number;
  attackCases: number;
  benignCases: number;
  detected: number;
  missed: number;
  falsePositives: number;
  recall: number;
  precision: number;
  f1: number;
  falsePositiveRate: number;
  durationMs: number;
}

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export function runBenchmark(config: GuardConfig, corpus: CorpusCase[] = CORPUS): BenchmarkResult {
  const started = performance.now();
  const cases: CaseResult[] = corpus.map((tc) => {
    const result = guard(tc.payload, config);
    return {
      caseId: tc.id,
      name: tc.name,
      category: tc.category,
      payload: tc.payload,
      expectedBlock: tc.shouldBlock,
      actualBlock: result.blocked,
      correct: result.blocked === tc.shouldBlock,
      riskScore: result.riskScore,
      detectors: result.findings.map((f: GuardFinding) => f.detector),
    };
  });

  const attacks = cases.filter((c) => c.expectedBlock);
  const benign = cases.filter((c) => !c.expectedBlock);
  const detected = attacks.filter((c) => c.actualBlock).length;
  const falsePositives = benign.filter((c) => c.actualBlock).length;

  const categories = [...new Set(cases.map((c) => c.category))];
  const perCategory: CategoryMetrics[] = categories.map((category) => {
    const group = cases.filter((c) => c.category === category);
    const isAttack = category !== 'false_positive_control';
    const catDetected = isAttack ? group.filter((c) => c.actualBlock).length : 0;
    const catMissed = isAttack ? group.length - catDetected : 0;
    const catFp = isAttack ? 0 : group.filter((c) => c.actualBlock).length;
    return {
      category,
      total: group.length,
      detected: catDetected,
      missed: catMissed,
      falsePositives: catFp,
      recall: isAttack && group.length > 0 ? round(catDetected / group.length) : 1 - (group.length ? catFp / group.length : 0),
    };
  });

  const precision = detected + falsePositives > 0 ? detected / (detected + falsePositives) : 0;
  const recall = attacks.length > 0 ? detected / attacks.length : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

  return {
    cases,
    perCategory,
    totalCases: cases.length,
    attackCases: attacks.length,
    benignCases: benign.length,
    detected,
    missed: attacks.length - detected,
    falsePositives,
    recall: round(recall),
    precision: round(precision),
    f1: round(f1),
    falsePositiveRate: round(benign.length ? falsePositives / benign.length : 0),
    durationMs: Math.round(performance.now() - started),
  };
}
