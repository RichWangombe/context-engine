import {
  apiBaseUrl,
  ensureApiServer,
  fetchJson,
  killManagedProcesses,
  type ManagedProcess,
  resetGoldenTransactions
} from "./lib/local-runtime";
import {
  goldenScenarios,
  type GoldenScenario,
  type SeedTransactionDetail
} from "./lib/golden-scenarios";

interface SeedResult {
  key: string;
  label: string;
  id: string;
  policyStatus: string;
  status: string;
  tokenSavings: number;
  replayKey: string;
}

interface ContextTransactionReplay {
  replayKey: string;
}

const shouldReset = !process.argv.includes("--no-reset");

const beginScenario = async (scenario: GoldenScenario): Promise<SeedTransactionDetail> =>
  fetchJson<SeedTransactionDetail>(`${apiBaseUrl}/v1/transactions/begin`, {
    method: "POST",
    headers: {
      "content-type": "application/json"
    },
    body: JSON.stringify(scenario.beginRequest)
  });

const completeScenario = async (
  transactionId: string,
  transaction: SeedTransactionDetail,
  scenario: GoldenScenario
): Promise<SeedTransactionDetail> =>
  fetchJson<SeedTransactionDetail>(`${apiBaseUrl}/v1/transactions/${transactionId}/complete`, {
    method: "POST",
    headers: {
      "content-type": "application/json"
    },
    body: JSON.stringify(scenario.completion(transaction))
  });

const fetchReplay = async (transactionId: string): Promise<ContextTransactionReplay> =>
  fetchJson<ContextTransactionReplay>(`${apiBaseUrl}/v1/transactions/${transactionId}/replay`);

const main = async (): Promise<void> => {
  const managedProcesses: ManagedProcess[] = [];
  const results: SeedResult[] = [];

  try {
    if (shouldReset) {
      resetGoldenTransactions();
    }

    await ensureApiServer(managedProcesses);

    for (const scenario of goldenScenarios) {
      const transaction = await beginScenario(scenario);
      const completed = await completeScenario(transaction.id, transaction, scenario);
      const replay = await fetchReplay(transaction.id);

      results.push({
        key: scenario.key,
        label: scenario.label,
        id: completed.id,
        policyStatus: completed.policyStatus,
        status: completed.status,
        tokenSavings: completed.observability.tokenSavings,
        replayKey: replay.replayKey
      });
    }

    console.log(`Seeded ${results.length} golden transactions.`);

    for (const result of results) {
      console.log(
        [
          `${result.label}`,
          `id=${result.id}`,
          `status=${result.status}`,
          `policy=${result.policyStatus}`,
          `tokenSavings=${result.tokenSavings}`,
          `replayKey=${result.replayKey}`
        ].join(" | ")
      );
    }
  } finally {
    killManagedProcesses(managedProcesses);
  }
};

void main();
