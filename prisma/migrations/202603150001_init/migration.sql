-- Create enums
CREATE TYPE "ContextTransactionStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED');
CREATE TYPE "RiskLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH');
CREATE TYPE "ContextMode" AS ENUM ('ECONOMY', 'BALANCED', 'PRECISION');
CREATE TYPE "PolicyStatus" AS ENUM ('APPROVED', 'REDACTED', 'BLOCKED');
CREATE TYPE "TransactionEventType" AS ENUM ('BEGIN', 'ROUTED', 'COMPRESSED', 'POLICY_APPLIED', 'COMPLETED', 'FAILED');

-- Create tables
CREATE TABLE "ContextTransaction" (
  "id" TEXT NOT NULL,
  "orgId" TEXT NOT NULL,
  "projectId" TEXT NOT NULL,
  "agentId" TEXT NOT NULL,
  "status" "ContextTransactionStatus" NOT NULL DEFAULT 'PENDING',
  "taskType" TEXT NOT NULL,
  "taskQuery" TEXT NOT NULL,
  "taskMetadata" JSONB,
  "riskLevel" "RiskLevel" NOT NULL,
  "mode" "ContextMode" NOT NULL,
  "tokenBudget" INTEGER NOT NULL,
  "candidateCount" INTEGER NOT NULL,
  "selectedCount" INTEGER NOT NULL DEFAULT 0,
  "inputTokenEstimate" INTEGER NOT NULL DEFAULT 0,
  "selectedTokenEstimate" INTEGER NOT NULL DEFAULT 0,
  "compressedTokenEstimate" INTEGER NOT NULL DEFAULT 0,
  "tokenSavings" INTEGER NOT NULL DEFAULT 0,
  "routingStrategy" TEXT NOT NULL,
  "compressionStrategy" TEXT NOT NULL,
  "policyStatus" "PolicyStatus" NOT NULL DEFAULT 'APPROVED',
  "routingDecision" JSONB NOT NULL,
  "compressionResult" JSONB NOT NULL,
  "policyResult" JSONB NOT NULL,
  "contextPackage" JSONB NOT NULL,
  "observability" JSONB NOT NULL,
  "execution" JSONB,
  "outcome" JSONB,
  "tags" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "completedAt" TIMESTAMP(3),
  CONSTRAINT "ContextTransaction_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ContextCandidate" (
  "id" TEXT NOT NULL,
  "transactionId" TEXT NOT NULL,
  "chunkId" TEXT NOT NULL,
  "sourceId" TEXT NOT NULL,
  "sourceType" TEXT NOT NULL,
  "title" TEXT,
  "content" TEXT NOT NULL,
  "tokenCount" INTEGER NOT NULL,
  "metadata" JSONB,
  "routingScore" DOUBLE PRECISION NOT NULL,
  "selected" BOOLEAN NOT NULL DEFAULT false,
  "selectedReason" TEXT NOT NULL,
  "position" INTEGER,
  "compressedContent" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ContextCandidate_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ContextTransactionEvent" (
  "id" TEXT NOT NULL,
  "transactionId" TEXT NOT NULL,
  "type" "TransactionEventType" NOT NULL,
  "phase" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ContextTransactionEvent_pkey" PRIMARY KEY ("id")
);

-- Create indexes
CREATE INDEX "ContextTransaction_orgId_createdAt_idx" ON "ContextTransaction"("orgId", "createdAt");
CREATE INDEX "ContextTransaction_projectId_createdAt_idx" ON "ContextTransaction"("projectId", "createdAt");
CREATE INDEX "ContextTransaction_status_createdAt_idx" ON "ContextTransaction"("status", "createdAt");
CREATE UNIQUE INDEX "ContextCandidate_transactionId_chunkId_key" ON "ContextCandidate"("transactionId", "chunkId");
CREATE INDEX "ContextCandidate_transactionId_selected_idx" ON "ContextCandidate"("transactionId", "selected");
CREATE INDEX "ContextTransactionEvent_transactionId_createdAt_idx" ON "ContextTransactionEvent"("transactionId", "createdAt");

-- Add foreign keys
ALTER TABLE "ContextCandidate"
  ADD CONSTRAINT "ContextCandidate_transactionId_fkey"
  FOREIGN KEY ("transactionId") REFERENCES "ContextTransaction"("id")
  ON DELETE CASCADE
  ON UPDATE CASCADE;

ALTER TABLE "ContextTransactionEvent"
  ADD CONSTRAINT "ContextTransactionEvent_transactionId_fkey"
  FOREIGN KEY ("transactionId") REFERENCES "ContextTransaction"("id")
  ON DELETE CASCADE
  ON UPDATE CASCADE;
