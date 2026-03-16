import type { ObservabilityMetrics, RoutedCandidateChunk } from "@context-engine/shared";

export const calculateObservability = ({
  candidates,
  compressedTokenEstimate,
  lifecycleLatencyMs,
  modelLatencyMs
}: {
  candidates: RoutedCandidateChunk[];
  compressedTokenEstimate: number;
  lifecycleLatencyMs?: number;
  modelLatencyMs?: number;
}): ObservabilityMetrics => {
  const inputTokenEstimate = candidates.reduce(
    (sum, candidate) => sum + candidate.estimatedTokenCount,
    0
  );
  const selectedTokenEstimate = candidates
    .filter((candidate) => candidate.selected)
    .reduce((sum, candidate) => sum + candidate.estimatedTokenCount, 0);
  const tokenSavings = inputTokenEstimate - compressedTokenEstimate;
  const compressionRatio =
    selectedTokenEstimate === 0
      ? 0
      : Number((compressedTokenEstimate / selectedTokenEstimate).toFixed(4));
  const selectionRatio =
    inputTokenEstimate === 0
      ? 0
      : Number((selectedTokenEstimate / inputTokenEstimate).toFixed(4));

  return {
    inputTokenEstimate,
    selectedTokenEstimate,
    compressedTokenEstimate,
    tokenSavings,
    compressionRatio,
    selectionRatio,
    lifecycleLatencyMs,
    modelLatencyMs
  };
};
