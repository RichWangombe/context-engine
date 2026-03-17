import { notFound } from "next/navigation";

import { AppShell } from "../../../components/app-shell";
import { getTransaction, getTransactionReplay } from "../../../lib/api";

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short"
});

export default async function TransactionDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  try {
    const { id } = await params;
    const [transaction, replay] = await Promise.all([getTransaction(id), getTransactionReplay(id)]);

    return (
      <AppShell eyebrow="Transaction Detail" title={transaction.task.query}>
        <section className="grid gap-4 md:grid-cols-[1.15fr_0.85fr]">
          <article className="panel rounded-[24px] p-5">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-ink/48">Context Package</p>
            <pre className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-[20px] bg-ink p-4 font-[var(--font-mono)] text-xs leading-6 text-canvas">
              {transaction.contextPackage.finalContext}
            </pre>
          </article>
          <article className="panel rounded-[24px] p-5">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-ink/48">Outcome</p>
            <div className="mt-4 grid gap-4">
              <div>
                <p className="text-sm text-ink/55">Status</p>
                <p className="mt-1 text-xl font-semibold">
                  {transaction.status} / {transaction.policyStatus}
                </p>
              </div>
              <div>
                <p className="text-sm text-ink/55">Execution</p>
                <p className="mt-1 text-sm text-ink/72">
                  {transaction.execution
                    ? `${transaction.execution.provider} / ${transaction.execution.model}`
                    : "Pending completion"}
                </p>
              </div>
              <div>
                <p className="text-sm text-ink/55">Summary</p>
                <p className="mt-1 text-sm leading-6 text-ink/72">
                  {transaction.outcome?.summary ?? "No outcome recorded yet."}
                </p>
              </div>
              <div>
                <p className="text-sm text-ink/55">Created</p>
                <p className="mt-1 text-sm text-ink/72">
                  {dateFormatter.format(new Date(transaction.createdAt))}
                </p>
              </div>
            </div>
          </article>
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-3">
          <article className="panel rounded-[24px] p-5">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-ink/48">Routing</p>
            <p className="mt-3 text-3xl font-semibold">{transaction.routingDecision.strategy}</p>
            <p className="mt-2 text-sm text-ink/68">
              {transaction.selectedCount} selected, {transaction.routingDecision.budgetUsed} /
              {transaction.routingDecision.budgetLimit} tokens routed.
            </p>
          </article>
          <article className="panel rounded-[24px] p-5">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-ink/48">Compression</p>
            <p className="mt-3 text-3xl font-semibold">
              {transaction.compressionResult.compressedTokenCount}
            </p>
            <p className="mt-2 text-sm text-ink/68">
              Ratio {transaction.compressionResult.compressionRatio} after structured compression.
            </p>
          </article>
          <article className="panel rounded-[24px] p-5">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-ink/48">Policy</p>
            <p className="mt-3 text-3xl font-semibold">{transaction.policyResult.status}</p>
            <p className="mt-2 text-sm text-ink/68">
              Flags: {transaction.policyResult.flags.join(", ") || "none"}
            </p>
          </article>
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-[0.75fr_1.25fr]">
          <article className="panel rounded-[24px] p-5">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-ink/48">Replay</p>
            <div className="mt-4 grid gap-4">
              <div>
                <p className="text-sm text-ink/55">Replay key</p>
                <p className="mt-2 break-all font-[var(--font-mono)] text-xs leading-6 text-ink/72">
                  {replay.replayKey}
                </p>
              </div>
              <div>
                <p className="text-sm text-ink/55">System instructions</p>
                <div className="mt-2 grid gap-2">
                  {replay.modelInput.systemInstructions.map((instruction) => (
                    <p
                      key={instruction}
                      className="rounded-[16px] border border-ink/8 bg-white/70 px-3 py-2 text-sm text-ink/72"
                    >
                      {instruction}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </article>
          <article className="panel rounded-[24px] p-5">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-ink/48">
              Deterministic Model Input
            </p>
            <pre className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-[20px] bg-ink p-4 font-[var(--font-mono)] text-xs leading-6 text-canvas">
              {JSON.stringify(replay.modelInput, null, 2)}
            </pre>
          </article>
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-[1fr_1fr]">
          <article className="panel rounded-[24px] p-5">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-ink/48">Selected Chunks</p>
            <div className="mt-4 grid gap-3">
              {transaction.candidateChunks
                .filter((candidate) => candidate.selected)
                .sort((left, right) => (left.position ?? 0) - (right.position ?? 0))
                .map((candidate) => (
                  <div
                    key={candidate.chunkId}
                    className="rounded-[20px] border border-ink/8 bg-white/70 p-4"
                  >
                    <p className="font-mono text-xs uppercase tracking-[0.18em] text-ink/45">
                      {candidate.chunkId}
                    </p>
                    <p className="mt-2 font-medium">{candidate.title ?? candidate.sourceId}</p>
                    <p className="mt-2 text-sm leading-6 text-ink/72">
                      {candidate.compressedContent ?? candidate.content}
                    </p>
                  </div>
                ))}
            </div>
          </article>
          <article className="panel rounded-[24px] p-5">
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-ink/48">Timeline</p>
            <div className="mt-4 grid gap-3">
              {transaction.timeline.map((event) => (
                <div
                  key={`${event.createdAt}-${event.type}`}
                  className="rounded-[20px] border border-ink/8 bg-white/70 p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-mono text-xs uppercase tracking-[0.18em] text-ink/48">
                      {event.type}
                    </p>
                    <p className="text-xs text-ink/48">
                      {dateFormatter.format(new Date(event.createdAt))}
                    </p>
                  </div>
                  <p className="mt-2 font-medium">{event.message}</p>
                  <pre className="mt-3 overflow-x-auto whitespace-pre-wrap rounded-[16px] bg-ink/5 p-3 font-[var(--font-mono)] text-xs text-ink/72">
                    {JSON.stringify(event.payload, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          </article>
        </section>
      </AppShell>
    );
  } catch (_error) {
    notFound();
  }
}
