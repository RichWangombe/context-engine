import Link from "next/link";
import type { ReactNode } from "react";

export const AppShell = ({
  title,
  eyebrow,
  children
}: {
  title: string;
  eyebrow: string;
  children: ReactNode;
}) => (
  <main className="min-h-screen px-6 py-8 md:px-10">
    <div className="mx-auto max-w-7xl">
      <header className="panel grid-lines mb-8 overflow-hidden rounded-[28px] px-6 py-6 md:px-8">
        <div className="mb-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl">
            <p className="mb-3 font-mono text-xs uppercase tracking-[0.35em] text-ink/55">{eyebrow}</p>
            <h1 className="text-4xl font-semibold tracking-[-0.04em] md:text-6xl">{title}</h1>
          </div>
          <nav className="flex flex-wrap gap-3 font-mono text-xs uppercase tracking-[0.24em] text-ink/70">
            <Link className="pill transition hover:border-surge hover:text-surge" href="/">
              Overview
            </Link>
            <Link className="pill transition hover:border-surge hover:text-surge" href="/transactions">
              Ledger
            </Link>
          </nav>
        </div>
        {children}
      </header>
    </div>
  </main>
);
