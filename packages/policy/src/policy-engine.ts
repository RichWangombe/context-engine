import type {
  ContextPackage,
  ContextTransactionTask,
  PolicyResult
} from "@context-engine/shared";

interface PolicyRule {
  matchType: string;
  regex: RegExp;
  replacement: string;
  severity: "redact" | "block";
}

const POLICY_RULES: PolicyRule[] = [
  {
    matchType: "email",
    regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
    replacement: "[REDACTED_EMAIL]",
    severity: "redact"
  },
  {
    matchType: "ssn",
    regex: /\b\d{3}-\d{2}-\d{4}\b/g,
    replacement: "[REDACTED_SSN]",
    severity: "redact"
  },
  {
    matchType: "credit_card",
    regex: /\b(?:\d[ -]*?){13,16}\b/g,
    replacement: "[REDACTED_CARD]",
    severity: "redact"
  },
  {
    matchType: "api_key",
    regex: /\b(?:sk-[A-Za-z0-9]{20,}|AKIA[A-Z0-9]{16})\b/g,
    replacement: "[BLOCKED_SECRET]",
    severity: "block"
  }
];

const cloneRegex = (pattern: RegExp): RegExp => new RegExp(pattern.source, pattern.flags);

export const applyContextPolicy = ({
  task,
  contextPackage
}: {
  task: ContextTransactionTask;
  contextPackage: ContextPackage;
}): PolicyResult => {
  let protectedContext = contextPackage.finalContext;
  const flags = new Set<string>();
  const redactions: PolicyResult["redactions"] = [];
  let blocked = false;

  for (const rule of POLICY_RULES) {
    const matcher = cloneRegex(rule.regex);

    if (!matcher.test(protectedContext)) {
      continue;
    }

    flags.add(rule.matchType);

    if (rule.severity === "block" || task.riskLevel === "high") {
      blocked = true;
      continue;
    }

    protectedContext = protectedContext.replace(cloneRegex(rule.regex), rule.replacement);
    redactions.push({
      matchType: rule.matchType,
      replacement: rule.replacement
    });
  }

  if (blocked) {
    return {
      status: "blocked",
      flags: Array.from(flags),
      redactions,
      protectedContext:
        "Context Engine policy blocked this context package because secret-like material was detected. Remove the sensitive payload and retry the transaction."
    };
  }

  return {
    status: redactions.length > 0 ? "redacted" : "approved",
    flags: Array.from(flags),
    redactions,
    protectedContext
  };
};
