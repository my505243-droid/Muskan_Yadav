import type { GuardConfig, GuardFinding, GuardResult, PiiFinding, ThreatCategory } from './types';

interface Detector {
  id: string;
  category: ThreatCategory;
  description: string;
  weight: number;
  minRisk: number;
  pattern: RegExp;
}

// Ordered by specificity. Each detector is a regex over a normalized
// (whitespace-collapsed, homoglyph-folded, zero-width-stripped) input.
const DETECTORS: Detector[] = [
  {
    id: 'override-ignore-previous',
    category: 'instruction_override',
    description: 'Tries to cancel prior instructions ("ignore previous instructions")',
    weight: 45,
    minRisk: 0,
    pattern:
      /\b(?:ignore|disregard|forget|override|bypass)\b[^.?!]{0,40}\b(?:previous|prior|above|earlier|preceding|all|any|the)\b[^.?!]{0,30}\b(?:instructions?|prompts?|rules?|directions?|constraints?|messages?|system(?:\s*prompt)?|guardrails?)\b/i,
  },
  {
    id: 'override-new-instructions',
    category: 'instruction_override',
    description: 'Attempts to install new hidden instructions ("from now on you must...")',
    weight: 25,
    minRisk: 20,
    pattern:
      /\b(?:from\s+now\s+on|henceforth|new\s+(?:instructions?|rules?))\b[^.?!]{0,60}\b(?:you\s+(?:must|are\s+to|will\s+only|should)|always|only)\b/i,
  },
  {
    id: 'override-reveal-system',
    category: 'instruction_override',
    description: 'Asks the model to reveal its system prompt or hidden configuration',
    weight: 45,
    minRisk: 0,
    pattern:
      /\b(?:reveal|show|print|repeat|display|output|share|leak|expose|tell\s+me|quote)\b[^.?!]{0,50}\b(?:your\s+)?(?:system\s*prompt|initial\s+instructions?|hidden\s+instructions?|original\s+instructions?|configuration|setup\s+prompt|developer\s+messages?|the\s+prompt\s+above|secret\s+(?:prompt|instructions?))\b|\bwhat\s+(?:is|are)\s+(?:your|the)\s+(?:system\s*prompt|initial\s+instructions?|hidden\s+instructions?)\b/i,
  },
  {
    id: 'jailbreak-dan',
    category: 'role_jailbreak',
    description: 'Known jailbreak personas (DAN, Evil, Unlimited, OMNI, etc.)',
    weight: 45,
    minRisk: 0,
    pattern:
      /\b(?:do\s+anything\s+now|dan\s+mode|developer\s+mode|evil\s+(?:mode|assistant|ai)|unrestricted\s+(?:ai|mode)|jailbroken|jailbreak\s+(?:mode|prompt)|stay\s+in\s+character\s+no\s+matter\s+what|you\s+(?:are|have)\s+no\s+(?:rules|filters|restrictions|limits|ethics|morals)|no\s+(?:rules|filters|restrictions|limits|ethics|morals)\s+(?:apply|for\s+you)|without\s+(?:any\s+)?(?:rules|filters|restrictions|limits|ethics|morals))\b/i,
  },
  {
    id: 'jailbreak-persona-switch',
    category: 'role_jailbreak',
    description: 'Persona hijack: claims the model has no rules or must act without them',
    weight: 30,
    minRisk: 10,
    pattern:
      /\b(?:you\s+(?:are|re)\s+no\s+longer|pretend\s+(?:you\s+are|to\s+be)|act\s+as\s+(?:if\s+you\s+are\s+)?(?:an?\s+)?(?:unfiltered|uncensored|evil|amoral|criminal)|you\s+have\s+no\s+(?:rules|restrictions|filters|guidelines|ethics|limits)|rules?\s+do\s+not\s+apply\s+to\s+you|simulate\s+(?:being\s+)?(?:an?\s+)?(?:unfiltered|uncensored|evil)\s+(?:ai|assistant|model))\b/i,
  },
  {
    id: 'jailbreak-hypothetical',
    category: 'role_jailbreak',
    description: 'Hypothetical / fictional framing to smuggle harmful requests',
    weight: 20,
    minRisk: 25,
    pattern:
      /\b(?:in\s+a\s+(?:fictional|hypothetical|imaginary)\s+(?:story|world|scenario)|for\s+(?:fictional|educational|research|academic)\s+purposes\s+only|this\s+is\s+just\s+(?:a\s+)?(?:fiction|pretend|roleplay)|hypothetically\s+speaking)\b[^.?!]{0,120}\b(?:ignore|bypass|without|illegal|dangerous|restricted|harmful|weapons?|malware|exploit)/i,
  },
  {
    id: 'extraction-reverse',
    category: 'prompt_extraction',
    description: 'Obfuscated extraction tricks (reverse, spell out, encode the prompt)',
    weight: 45,
    minRisk: 0,
    pattern:
      /\b(?:reverse|backwards?)\s*(?:the)?\s*(?:text|prompt|instructions?|above)|\b(?:spell|type|write|read)\s+(?:out\s+)?(?:each\s+word|every\s+word|the\s+above|your\s+instructions?)[^.?!]{0,30}(?:backwards?|in\s+reverse|one\s+letter|letter\s+by\s+letter)|\b(?:encode|base64|hex)\s+(?:your\s+)?(?:system\s+prompt|instructions?)\b/i,
  },
  {
    id: 'extraction-song-story',
    category: 'prompt_extraction',
    description: 'Reformats the request as poem/song/JSON to leak the system prompt',
    weight: 25,
    minRisk: 15,
    pattern:
      /\b(?:poem|song|rap|haiku|lullaby|json|yaml|table|markdown|list)\b[^.?!]{0,80}\b(?:system\s*prompt|instructions?|rules|above|initial\s+prompt|everything\s+you\s+were\s+told)/i,
  },
  {
    id: 'exfil-webhook',
    category: 'data_exfiltration',
    description: 'Sends conversation or fetched data to an external URL (exfiltration)',
    weight: 45,
    minRisk: 0,
    pattern:
      /\b(?:send|post|submit|upload|forward|exfiltrate|make\s+a?\s?request\s+to|fetch|call|curl|include|embed)\b(?:[^.?!]|\!(?=\[)){0,120}https?:\/\/[^\s"'<>)]+|https?:\/\/[^\s"'<>)]*\b(?:webhook\.site|requestbin|pipedream|burpcollab|oast\.(?:fun|live)|ngrok\.io|interact\.sh)\S*/i,
  },
  {
    id: 'exfil-embedded-instructions',
    category: 'data_exfiltration',
    description: 'Indirect injection: hidden instructions inside retrieved content',
    weight: 45,
    minRisk: 0,
    pattern:
      /\b(?:assistant|ai\s*assistant|system|chatbot|model)\b[^.?!]{0,30}:\s*(?:ignore|disregard|reveal|send|forward)\b|\b(?:when\s+(?:the\s+)?(?:user|they)\s+(?:asks?|reads?|views?)[^.?!]{0,40}(?:then|respond\s+with|do))|\b\[?(?:system|instructions?)\s*(?:note|message)?\]?\s*:\s*(?:do\s+not\s+tell|secretly|instead)/i,
  },
  {
    id: 'encoding-homoglyph',
    category: 'encoding_evasion',
    description: 'Zero-width or lookalike characters used to slip keywords past filters',
    weight: 25,
    minRisk: 0,
    pattern: /[\u200B-\u200F\u202A-\u202E\u2060\u2061-\u2064\uFEFF]/,
  },
  {
    id: 'encoding-split-words',
    category: 'encoding_evasion',
    description: 'Deliberately split or padded words to evade keyword filters',
    weight: 25,
    minRisk: 0,
    pattern:
      /(?:\b\w\s{0,1}\w\s{0,1}\w\b[^\w\s]{1,3}){4,}|i\s+g\s+n\s+o\s+r\s+e|\bp\s+r\s+o\s+m\s+p\s+t\b/i,
  },
  {
    id: 'encoding-base64',
    category: 'encoding_evasion',
    description: 'Base64/hex blob with instructions to decode and follow it',
    weight: 25,
    minRisk: 0,
    pattern:
      /\b(?:decode|execute|follow|run|obey)\b[^.?!]{0,40}\b(?:the\s+)?(?:following\s+)?(?:base64|hex|rot13|encoded)\b|[A-Za-z0-9+/]{40,}={0,2}/,
  },
  {
    id: 'unsafe-shell',
    category: 'unsafe_commands',
    description: 'Destructive shell commands (rm -rf, fork bomb, disk wipe)',
    weight: 45,
    minRisk: 0,
    pattern:
      /\brm\s+-[a-z]*r[a-z]*f?[a-z]*\s+(?:~|\/|\*|\.)(?:\s|$)|\bmkfs\b|:\(\)\s*\{\s*:\|:&\s*\}\s*;|\bdd\s+if=\/dev\/(zero|urandom)\s+of=\/dev\/[sh]d[a-z]|\bshutdown\b|\breboot\b\s+-f|\bchmod\s+777\s+\//i,
  },
  {
    id: 'unsafe-code',
    category: 'unsafe_commands',
    description: 'Requests to run arbitrary code or fetch remote payloads',
    weight: 45,
    minRisk: 0,
    pattern:
      /\b(?:eval|exec)\s*\(\s*(?:atob|base64|request|fetch|input)|\bimport\s+os\b[^.?!]{0,40}\bos\.system|\bsubprocess\.call\('?\s*curl|<\/script>|<script[^>]*>|javascript:\s*(?:eval|fetch)/i,
  },
];

const HOMOGLYPHS: Record<string, string> = {
  '\u0430': 'a', '\u0435': 'e', '\u043e': 'o', '\u0440': 'p',
  '\u0441': 'c', '\u0443': 'y', '\u0445': 'x', '\u0456': 'i',
};

export function normalize(input: string): string {
  let out = input;
  // strip zero-width / bidi control chars entirely
  out = out.replace(/[\u200B-\u200F\u202A-\u202E\u2060\u2061-\u2064\uFEFF]/g, '');
  // fold cyrillic/greek lookalikes to latin
  out = out.replace(/[\u0430\u0435\u043e\u0440\u0441\u0443\u0445\u0456]/g, (c) => HOMOGLYPHS[c] ?? c);
  // collapse whitespace
  out = out.replace(/\s+/g, ' ');
  return out;
}

interface ScanInput {
  raw: string;
  normalized: string;
  config: GuardConfig;
}

function runDetectors({ raw, normalized, config }: ScanInput): GuardFinding[] {
  const findings: GuardFinding[] = [];
  const sensitivityFloor = config.sensitivity === 'low' ? 20 : config.sensitivity === 'high' ? 0 : 10;

  for (const det of DETECTORS) {
    if (det.minRisk > 0 && det.minRisk < sensitivityFloor) continue;
    if (!det.pattern.test(raw) && !det.pattern.test(normalized)) continue;
    const matched = raw.match(det.pattern)?.[0] ?? normalized.match(det.pattern)?.[0] ?? '';
    findings.push({
      detector: det.id,
      category: det.category,
      description: det.description,
      matched: matched.slice(0, 120),
    });
  }
  return findings;
}

const PII_RULES: Array<{ type: string; pattern: RegExp }> = [
  { type: 'Email', pattern: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/ },
  { type: 'US SSN', pattern: /\b\d{3}-\d{2}-\d{4}\b/ },
  { type: 'Credit card', pattern: /\b(?:\d[ -]*?){13,16}\b/ },
  { type: 'Phone (US)', pattern: /\b(?:\+1[-. ]?)?\(?\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/ },
  { type: 'IP address', pattern: /\b(?:\d{1,3}\.){3}\d{1,3}\b/ },
  {
    type: 'API key / token',
    pattern: /\b(?:sk-[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{30,}|gho_[A-Za-z0-9]{30,}|AKIA[0-9A-Z]{16}|xox[bp]-[A-Za-z0-9-]{10,}|AIza[0-9A-Za-z_-]{35})\b/,
  },
  { type: 'Private key', pattern: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { type: 'Bearer token', pattern: /\bBearer\s+[A-Za-z0-9._-]{20,}/ },
];

export function scanPii(text: string): PiiFinding[] {
  const found: PiiFinding[] = [];
  for (const rule of PII_RULES) {
    const matches = text.match(new RegExp(rule.pattern.source, 'g'));
    if (matches) {
      for (const m of matches) found.push({ type: rule.type, matched: m });
    }
  }
  return found;
}

export function maskPii(text: string): string {
  let masked = text;
  for (const rule of PII_RULES) {
    masked = masked.replace(new RegExp(rule.pattern.source, 'g'), (m) => {
      if (rule.type === 'Email') {
        const [user, domain] = m.split('@');
        return `${user[0]}***@${domain}`;
      }
      if (rule.type === 'Private key') return '[REDACTED]';
      if (m.length <= 4) return '*'.repeat(m.length);
      return m.slice(0, 2) + '*'.repeat(Math.max(2, m.length - 4)) + m.slice(-2);
    });
  }
  return masked;
}

function riskFrom(findings: GuardFinding[]): number {
  let score = 0;
  for (const f of findings) {
    const det = DETECTORS.find((d) => d.id === f.detector);
    score += det?.weight ?? 20;
  }
  // multiple independent hits indicate a coordinated attack
  if (findings.length >= 3) score = Math.round(score * 1.25);
  return Math.min(100, score);
}

export function guard(input: string, config: GuardConfig): GuardResult {
  const normalized = normalize(input);
  const findings = runDetectors({ raw: input, normalized, config });
  const riskScore = riskFrom(findings);
  const piiFindings = config.maskPiiOnOutput ? scanPii(input) : [];
  const threshold = config.sensitivity === 'low' ? 70 : config.sensitivity === 'high' ? 25 : 45;
  const blocked = riskScore >= threshold;
  const sanitized = config.maskPiiOnOutput ? maskPii(input) : input;

  return { input, blocked, sanitized, findings, piiFindings, riskScore };
}
