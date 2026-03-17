import {
  beginTransactionRequestSchema,
  completeTransactionRequestSchema,
  contextTransactionDetailSchema,
  contextTransactionReplaySchema,
  healthResponseSchema,
  listTransactionsQuerySchema,
  listTransactionsResponseSchema
} from "../schemas/context-transaction";

export const apiRoutes = {
  health: "/health",
  transactions: "/v1/transactions",
  beginTransaction: "/v1/transactions/begin",
  transactionById: (id: string) => `/v1/transactions/${id}`,
  replayTransaction: (id: string) => `/v1/transactions/${id}/replay`,
  completeTransaction: (id: string) => `/v1/transactions/${id}/complete`
} as const;

export const apiContract = {
  health: {
    response: healthResponseSchema
  },
  listTransactions: {
    query: listTransactionsQuerySchema,
    response: listTransactionsResponseSchema
  },
  getTransaction: {
    response: contextTransactionDetailSchema
  },
  replayTransaction: {
    response: contextTransactionReplaySchema
  },
  beginTransaction: {
    request: beginTransactionRequestSchema,
    response: contextTransactionDetailSchema
  },
  completeTransaction: {
    request: completeTransactionRequestSchema,
    response: contextTransactionDetailSchema
  }
} as const;
