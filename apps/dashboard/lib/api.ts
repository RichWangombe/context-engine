import {
  apiRoutes,
  contextTransactionDetailSchema,
  contextTransactionReplaySchema,
  listTransactionsResponseSchema,
  type ContextTransactionDetail,
  type ContextTransactionReplay,
  type ListTransactionsResponse
} from "@context-engine/shared";

const apiBaseUrl =
  process.env.CONTEXT_ENGINE_API_URL ??
  process.env.NEXT_PUBLIC_CONTEXT_ENGINE_API_URL ??
  "http://localhost:4000";

const fetchFromApi = async <T>(
  path: string,
  schema: { parse: (value: unknown) => T }
): Promise<T> => {
  const response = await fetch(new URL(path, apiBaseUrl), {
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error(`Dashboard API request failed with status ${response.status}.`);
  }

  return schema.parse(await response.json());
};

export const getTransactions = async (): Promise<ListTransactionsResponse["transactions"]> => {
  const result = await fetchFromApi(apiRoutes.transactions, listTransactionsResponseSchema);
  return result.transactions;
};

export const getTransaction = async (id: string): Promise<ContextTransactionDetail> =>
  fetchFromApi(apiRoutes.transactionById(id), contextTransactionDetailSchema);

export const getTransactionReplay = async (id: string): Promise<ContextTransactionReplay> =>
  fetchFromApi(apiRoutes.replayTransaction(id), contextTransactionReplaySchema);
