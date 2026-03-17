import type {
  CompressionResult,
  ContextPackage,
  ContextTransactionTask,
  RoutedCandidateChunk
} from "@context-engine/shared";

const WORD_PATTERN = /[a-z0-9]+/gi;

const tokenize = (value: string): string[] => value.toLowerCase().match(WORD_PATTERN) ?? [];

const estimateTokenCount = (value: string): number => Math.max(1, Math.ceil(value.length / 4));

const splitSentences = (value: string): string[] =>
  value
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

const truncateToWords = (value: string, maxWords: number): string => {
  const words = value.split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) {
    return value.trim();
  }

  return `${words.slice(0, maxWords).join(" ")}...`;
};

const compressChunkContent = (
  candidate: RoutedCandidateChunk,
  queryTerms: string[],
  perChunkBudget: number
): string => {
  const sentences = splitSentences(candidate.content);

  if (sentences.length === 0) {
    return truncateToWords(candidate.content, Math.max(30, perChunkBudget));
  }

  const rankedSentences = sentences
    .map((sentence, index) => {
      const terms = new Set(tokenize(sentence));
      const overlap = queryTerms.filter((term) => terms.has(term)).length;
      const positionBoost = 1 / (index + 1);
      const score = overlap * 2 + positionBoost;

      return {
        sentence,
        index,
        score
      };
    })
    .sort((left, right) => right.score - left.score);

  const selected: Array<{ sentence: string; index: number }> = [];
  let usedBudget = 0;

  for (const sentence of rankedSentences) {
    const sentenceTokens = estimateTokenCount(sentence.sentence);

    if (usedBudget + sentenceTokens > perChunkBudget && selected.length > 0) {
      continue;
    }

    selected.push({
      sentence: sentence.sentence,
      index: sentence.index
    });
    usedBudget += sentenceTokens;

    if (usedBudget >= perChunkBudget) {
      break;
    }
  }

  const compressed = selected
    .sort((left, right) => left.index - right.index)
    .map((entry) => entry.sentence)
    .join(" ");

  return truncateToWords(compressed || candidate.content, Math.max(30, perChunkBudget));
};

const buildSystemInstructions = (task: ContextTransactionTask): string[] => [
  "Use only the supplied context package when generating the answer.",
  "Cite the most relevant chunks by chunk identifier when making claims.",
  task.mode === "precision"
    ? "Favor precision and caveat uncertainty instead of filling gaps."
    : "Prefer concise synthesis that stays anchored to the selected context.",
  task.riskLevel === "high"
    ? "Avoid unsupported claims and surface any risk-sensitive gaps explicitly."
    : "Return a direct answer grounded in the context package."
];

const targetCompressionRatioByMode: Record<ContextTransactionTask["mode"], number> = {
  economy: 0.4,
  balanced: 0.55,
  precision: 0.72
};

export interface CompressContextResult {
  candidates: RoutedCandidateChunk[];
  compressionResult: CompressionResult;
  contextPackage: ContextPackage;
}

export const compressContext = ({
  task,
  candidates
}: {
  task: ContextTransactionTask;
  candidates: RoutedCandidateChunk[];
}): CompressContextResult => {
  const selectedChunks = candidates
    .filter((candidate) => candidate.selected)
    .sort((left, right) => (left.position ?? 0) - (right.position ?? 0));
  const queryTerms = tokenize(task.query);
  const selectedTokenCount = selectedChunks.reduce(
    (sum, candidate) => sum + candidate.estimatedTokenCount,
    0
  );
  const perChunkBudget = Math.max(
    24,
    Math.floor(
      (selectedTokenCount * targetCompressionRatioByMode[task.mode]) /
        Math.max(1, selectedChunks.length)
    )
  );

  const compressedSelectedChunks = selectedChunks.map((candidate) => {
    const compressedContent = compressChunkContent(candidate, queryTerms, perChunkBudget);

    return {
      ...candidate,
      compressedContent
    };
  });

  const compressedContext = compressedSelectedChunks
    .map((candidate) => {
      return [`chunkId=${candidate.chunkId}`, candidate.compressedContent ?? candidate.content]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n\n");

  const finalContext = [
    `Task Query: ${task.query}`,
    "",
    "Context Package:",
    compressedContext
  ].join("\n");

  const originalTokenCount = selectedChunks.reduce(
    (sum, candidate) => sum + candidate.estimatedTokenCount,
    0
  );
  const compressedTokenCount = estimateTokenCount(compressedContext);
  const compressionRatio =
    originalTokenCount === 0 ? 0 : Number((compressedTokenCount / originalTokenCount).toFixed(4));

  const candidatesWithCompression = candidates.map((candidate) => {
    const compressed = compressedSelectedChunks.find((selected) => selected.chunkId === candidate.chunkId);
    return compressed ?? candidate;
  });

  return {
    candidates: candidatesWithCompression,
    compressionResult: {
      strategy: "structured-salience-v1",
      originalTokenCount,
      compressedTokenCount,
      compressionRatio,
      compressedContext
    },
    contextPackage: {
      finalContext,
      systemInstructions: buildSystemInstructions(task),
      selectedChunks: compressedSelectedChunks,
      tokenBudget: task.tokenBudget
    }
  };
};
