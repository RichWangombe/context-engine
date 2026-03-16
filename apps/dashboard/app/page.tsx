import Link from "next/link";

import { AppShell } from "../components/app-shell";
import { getTransactions } from "../lib/api";

const number = new Intl.NumberFormat("en-US");
const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 0
});

export default async function HomePage() {
  const transactions = await getTransactions();
  const totalSavings = transactions.reduce(
    (sum, transaction) => sum + transaction.observability.tokenSavings,
    0
  );
  const completed = transactions.filter((transaction) => transaction.status === "completed").length;
  const pending = transactions.filter((transaction) => transaction.status === "pending").length;
  const avgCompression =
    transactions.length === 0
      ? 0
      : transactions.reduce(
          (sum, transaction) => sum + transaction.observability.compressionRatio,
          0
        ) / transactions.length;

  return (
    <AppShell eyebrow="Context Engine" title="Reasoning control plane for Context Transactions.">
      <section className="grid gap-4 md:grid-cols-[2fr_1fr]">
        <div className="rounded-[24px] bg-ink p-6 text-canvas md:p-8">
          <p className="mb-4 max-w-2xl text-sm leading-6 text-canvas/76">
            Every model call becomes a ledgered unit of context selection, compression, governance,
            and outcome telemetry.
          </p>
          <div className="grid gap-4 md:grid-cols-3">
            <article className="rounded-[20px] bg-white/8 p-4">
              <p className="mb-2 font-mono text-xs uppercase tracking-[0.25em] text-canvas/55">
                Transactions
              </p>
              <p className="text-3xl font-semibold">{number.format(transactions.length)}</p>
            </article>
            <article className="rounded-[20px] bg-white/8 p-4">
              <p className="mb-2 font-mono text-xs uppercase tracking-[0.25em] text-canvas/55">
                Tokens Saved
              </p>
              <p className="text-3xl font-semibold">{number.format(totalSavings)}</p>
            </article>
            <article className="rounded-[20px] bg-white/8 p-4">
              <p className="mb-2 font-mono text-xs uppercase tracking-[0.25em] text-canvas/55">
                Avg Compression
              </p>
              <p className="text-3xl font-semibold">{percent.format(avgCompression)}</p>
            </article>
          </div>
        </div>
        <div className="grid gap-4">
          <article className="panel rounded-[24px] p-5">
            <p className="mb-2 font-mono text-xs uppercase tracking-[0.24em] text-ink/55">Completed</p>
            <p className="text-4xl font-semibold text-moss">{number.format(completed)}</p>
          </article>
          <article className="panel rounded-[24px] p-5">
            <p className="mb-2 font-mono text-xs uppercase tracking-[0.24em] text-ink/55">Pending</p>
            <p className="text-4xl font-semibold text-ember">{number.format(pending)}</p>
          </article>
        </div>
      </section>

      <section className="mt-6 rounded-[28px] border border-ink/8 bg-white/70 p-4 md:p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.24em] text-ink/55">Recent Ledger</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.03em]">Latest transactions</h2>
          </div>
          <Link
            href="/transactions"
            className="pill border-ink/12 transition hover:border-surge hover:text-surge"
          >
            View all
          </Link>
        </div>
        <div className="overflow-hidden rounded-[20px] border border-ink/8">
          <table className="min-w-full border-collapse">
            <thead className="bg-ink text-left text-canvas">
              <tr className="font-mono text-xs uppercase tracking-[0.22em]">
                <th className="px-4 py-3">Transaction</th>
                <th className="px-4 py-3">Agent</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Savings</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/8 bg-white/80">
              {transactions.slice(0, 8).map((transaction) => (
                <tr key={transaction.id}>
                  <td className="px-4 py-4">
                    <Link
                      href={`/transactions/${transaction.id}`}
                      className="font-medium transition hover:text-surge"
                    >
                      {transaction.task.query}
                    </Link>
                    <p className="mt-1 font-mono text-xs uppercase tracking-[0.18em] text-ink/48">
                      {transaction.id}
                    </p>
                  </td>
                  <td className="px-4 py-4 text-sm text-ink/72">{transaction.agentId}</td>
                  <td className="px-4 py-4">
                    <span className="pill border-ink/10">
                      {transaction.status} / {transaction.policyStatus}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-sm text-ink/72">
                    {number.format(transaction.observability.tokenSavings)} tokens
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AppShell>
  );
}
