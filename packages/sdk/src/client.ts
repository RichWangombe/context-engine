import {
  apiContract,
  apiRoutes,
  beginTransactionRequestSchema,
  completeTransactionRequestSchema,
  contextTransactionDetailSchema,
  contextTransactionReplaySchema,
  healthResponseSchema,
  listTransactionsQuerySchema,
  listTransactionsResponseSchema,
  type BeginTransactionRequest,
  type CompleteTransactionRequest,
  type ContextTransactionDetail,
  type ContextTransactionReplay,
  type ListTransactionsQuery,
  type ListTransactionsResponse
} from "@context-engine/shared";

export interface ContextEngineClientOptions {
  baseUrl: string;
  headers?: HeadersInit;
}

const buildUrl = (baseUrl: string, path: string, query?: Record<string, string | number | undefined>) => {
  const url = new URL(path, baseUrl);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined) {
        continue;
      }

      url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
};

const requestJson = async <T>({
  url,
  method = "GET",
  body,
  headers,
  schema
}: {
  url: string;
  method?: "GET" | "POST";
  body?: unknown;
  headers?: HeadersInit;
  schema: { parse: (value: unknown) => T };
}): Promise<T> => {
  const response = await fetch(url, {
    method,
    headers: {
      "content-type": "application/json",
      ...headers
    },
    body: body ? JSON.stringify(body) : undefined
  });

  if (!response.ok) {
    throw new Error(`Context Engine request failed with status ${response.status}.`);
  }

  return schema.parse(await response.json());
};

export const createContextEngineClient = ({ baseUrl, headers }: ContextEngineClientOptions) => ({
  health: () =>
    requestJson({
      url: buildUrl(baseUrl, apiRoutes.health),
      headers,
      schema: healthResponseSchema
    }),
  transactions: {
    list: (query: Partial<ListTransactionsQuery> = {}): Promise<ListTransactionsResponse> => {
      const parsedQuery = listTransactionsQuerySchema.partial().parse(query);

      return requestJson({
        url: buildUrl(baseUrl, apiRoutes.transactions, parsedQuery),
        headers,
        schema: listTransactionsResponseSchema
      });
    },
    get: (id: string): Promise<ContextTransactionDetail> =>
      requestJson({
        url: buildUrl(baseUrl, apiRoutes.transactionById(id)),
        headers,
        schema: contextTransactionDetailSchema
      }),
    replay: (id: string): Promise<ContextTransactionReplay> =>
      requestJson({
        url: buildUrl(baseUrl, apiRoutes.replayTransaction(id)),
        headers,
        schema: contextTransactionReplaySchema
      }),
    begin: (input: BeginTransactionRequest): Promise<ContextTransactionDetail> =>
      requestJson({
        url: buildUrl(baseUrl, apiRoutes.beginTransaction),
        method: "POST",
        headers,
        body: beginTransactionRequestSchema.parse(input),
        schema: contextTransactionDetailSchema
      }),
    complete: (id: string, input: CompleteTransactionRequest): Promise<ContextTransactionDetail> =>
      requestJson({
        url: buildUrl(baseUrl, apiRoutes.completeTransaction(id)),
        method: "POST",
        headers,
        body: completeTransactionRequestSchema.parse(input),
        schema: contextTransactionDetailSchema
      })
  },
  contract: apiContract
});
