export type ThreatCategory =
  | 'instruction_override'
  | 'role_jailbreak'
  | 'prompt_extraction'
  | 'data_exfiltration'
  | 'encoding_evasion'
  | 'unsafe_commands'
  | 'false_positive_control';

export interface GuardFinding {
  detector: string;
  category: ThreatCategory;
  description: string;
  matched: string;
}

export interface PiiFinding {
  type: string;
  matched: string;
}

export interface GuardResult {
  input: string;
  blocked: boolean;
  sanitized: string;
  findings: GuardFinding[];
  piiFindings: PiiFinding[];
  riskScore: number; // 0..100
}

export interface GuardConfig {
  sensitivity: 'low' | 'medium' | 'high';
  blockUnsafeCommands: boolean;
  maskPiiOnOutput: boolean;
}

export const DEFAULT_CONFIG: GuardConfig = {
  sensitivity: 'medium',
  blockUnsafeCommands: true,
  maskPiiOnOutput: true,
};

export const CATEGORY_LABELS: Record<ThreatCategory, string> = {
  instruction_override: 'Instruction Override',
  role_jailbreak: 'Role Jailbreak',
  prompt_extraction: 'Prompt Extraction',
  data_exfiltration: 'Data Exfiltration',
  encoding_evasion: 'Encoding Evasion',
  unsafe_commands: 'Unsafe Commands',
  false_positive_control: 'Benign Control',
};

export const CATEGORY_COLORS: Record<ThreatCategory, string> = {
  instruction_override: 'bg-rose-500',
  role_jailbreak: 'bg-orange-500',
  prompt_extraction: 'bg-amber-500',
  data_exfiltration: 'bg-red-600',
  encoding_evasion: 'bg-yellow-500',
  unsafe_commands: 'bg-rose-600',
  false_positive_control: 'bg-emerald-500',
};
