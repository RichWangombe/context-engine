import type {
  BeginTransactionRequest,
  CandidateChunk,
  RoutedCandidateChunk,
  RoutingDecision
} from "@context-engine/shared";

const WORD_PATTERN = /[a-z0-9]+/gi;

export const estimateTokenCount = (content: string): number =>
  Math.max(1, Math.ceil(content.length / 4));

const tokenize = (value: string): string[] => {
  const matches = value.toLowerCase().match(WORD_PATTERN);
  return matches ?? [];
};

const scoreCandidate = (candidate: CandidateChunk, queryTerms: string[]): number => {
  const estimatedTokenCount = candidate.tokenCount ?? estimateTokenCount(candidate.content);
  const contentTerms = new Set(tokenize(`${candidate.title ?? ""} ${candidate.content}`));
  const overlapMatches = queryTerms.filter((term) => contentTerms.has(term)).length;
  const overlapScore = queryTerms.length > 0 ? overlapMatches / queryTerms.length : 0;
  const providedScore = candidate.relevanceScore ?? overlapScore;
  const densityBoost = 1 / Math.max(1, Math.log2(estimatedTokenCount + 4));

  return Number((providedScore * 0.75 + overlapScore * 0.2 + densityBoost * 0.05).toFixed(4));
};

export interface RouteContextResult {
  candidates: RoutedCandidateChunk[];
  routingDecision: RoutingDecision;
}

export const routeContext = (input: BeginTransactionRequest): RouteContextResult => {
  const queryTerms = tokenize(input.task.query);

  const ranked = input.candidateChunks.map((candidate) => {
    const estimatedTokenCount = candidate.tokenCount ?? estimateTokenCount(candidate.content);

    return {
      ...candidate,
      estimatedTokenCount,
      routingScore: scoreCandidate(candidate, queryTerms)
    };
  });

  const rankedByPriority = [...ranked].sort((left, right) => {
    if (right.routingScore !== left.routingScore) {
      return right.routingScore - left.routingScore;
    }

    return left.estimatedTokenCount - right.estimatedTokenCount;
  });

  let budgetUsed = 0;
  let selectedPosition = 0;
  const selectedChunkIds = new Set<string>();
  const selectedMetadata = new Map<
    string,
    { position: number; reason: string }
  >();
  const dropped: RoutingDecision["dropped"] = [];

  for (const candidate of rankedByPriority) {
    const nextBudgetUsed = budgetUsed + candidate.estimatedTokenCount;

    if (nextBudgetUsed <= input.task.tokenBudget || selectedChunkIds.size === 0) {
      selectedChunkIds.add(candidate.chunkId);
      selectedMetadata.set(candidate.chunkId, {
        position: selectedPosition,
        reason:
          selectedChunkIds.size === 1 && candidate.estimatedTokenCount > input.task.tokenBudget
            ? "Forced in as the single highest-priority chunk despite budget overflow."
            : "Selected for relevance under the available token budget."
      });
      selectedPosition += 1;
      budgetUsed = nextBudgetUsed;
      continue;
    }

    dropped.push({
      chunkId: candidate.chunkId,
      reason: "Dropped because including this chunk would exceed the context token budget."
    });
  }

  const candidates: RoutedCandidateChunk[] = ranked.map((candidate) => {
    const selection = selectedMetadata.get(candidate.chunkId);

    return {
      ...candidate,
      selected: Boolean(selection),
      selectedReason: selection?.reason ?? "Not selected by the routing strategy.",
      position: selection?.position
    };
  });

  return {
    candidates,
    routingDecision: {
      strategy: "budgeted-relevance-v1",
      budgetLimit: input.task.tokenBudget,
      budgetUsed,
      selectedChunkIds: candidates
        .filter((candidate) => candidate.selected)
        .sort((left, right) => (left.position ?? 0) - (right.position ?? 0))
        .map((candidate) => candidate.chunkId),
      dropped
    }
  };
};
