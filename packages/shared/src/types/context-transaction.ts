export const taskTypes = ["research", "analysis", "support", "workflow"] as const;
export const riskLevels = ["low", "medium", "high"] as const;
export const contextModes = ["economy", "balanced", "precision"] as const;
export const sourceTypes = [
  "document",
  "memory",
  "web",
  "ticket",
  "code",
  "user",
  "system",
  "other"
] as const;
export const transactionStatuses = ["pending", "completed", "failed"] as const;
export const policyStatuses = ["approved", "redacted", "blocked"] as const;
export const outcomeStatuses = ["success", "partial", "failed"] as const;
export const transactionEventTypes = [
  "begin",
  "routed",
  "compressed",
  "policy_applied",
  "completed",
  "failed"
] as const;

export type TaskType = (typeof taskTypes)[number];
export type RiskLevel = (typeof riskLevels)[number];
export type ContextMode = (typeof contextModes)[number];
export type SourceType = (typeof sourceTypes)[number];
export type TransactionStatus = (typeof transactionStatuses)[number];
export type PolicyStatus = (typeof policyStatuses)[number];
export type OutcomeStatus = (typeof outcomeStatuses)[number];
export type TransactionEventType = (typeof transactionEventTypes)[number];
