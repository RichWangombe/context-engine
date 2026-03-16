import Link from "next/link";

import { AppShell } from "../../components/app-shell";
import { getTransactions } from "../../lib/api";

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short"
});

export default async function TransactionsPage() {
  const transactions = await getTransactions();

  return (
    <AppShell eyebrow="Ledger" title="Context Transaction ledger.">
      <section className="rounded-[28px] border border-ink/8 bg-white/72 p-4 md:p-6">
        <div className="mb-6 max-w-2xl">
          <p className="text-sm leading-6 text-ink/68">
            This is the canonical transaction view for routing decisions, policy outcomes, token
            savings, and completion telemetry.
          </p>
        </div>
        <div className="grid gap-4">
          {transactions.map((transaction) => (
            <article key={transaction.id} className="panel rounded-[24px] p-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="max-w-3xl">
                  <p className="font-mono text-xs uppercase tracking-[0.22em] text-ink/48">
                    {transaction.id}
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
                    <Link href={`/transactions/${transaction.id}`} className="transition hover:text-surge">
                      {transaction.task.query}
                    </Link>
                  </h2>
                  <p className="mt-2 text-sm text-ink/68">
                    {transaction.projectId} / {transaction.agentId}
                  </p>
                </div>
                <div className="grid gap-2 text-right">
                  <span className="pill">{transaction.status}</span>
                  <span className="pill">{transaction.policyStatus}</span>
                </div>
              </div>
              <div className="mt-5 grid gap-3 md:grid-cols-4">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.18em] text-ink/45">
                    Selected
                  </p>
                  <p className="mt-2 text-xl font-semibold">
                    {transaction.selectedCount} / {transaction.candidateCount}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.18em] text-ink/45">
                    Token savings
                  </p>
                  <p className="mt-2 text-xl font-semibold">
                    {transaction.observability.tokenSavings}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.18em] text-ink/45">
                    Compression
                  </p>
                  <p className="mt-2 text-xl font-semibold">
                    {transaction.observability.compressionRatio}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.18em] text-ink/45">
                    Created
                  </p>
                  <p className="mt-2 text-sm font-medium text-ink/72">
                    {dateFormatter.format(new Date(transaction.createdAt))}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
