FROM node:20-alpine AS builder

RUN corepack enable
WORKDIR /app

COPY package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/api/package.json apps/api/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY packages/routing/package.json packages/routing/package.json
COPY packages/compression/package.json packages/compression/package.json
COPY packages/policy/package.json packages/policy/package.json
COPY packages/observability/package.json packages/observability/package.json
COPY packages/core/package.json packages/core/package.json
COPY prisma/schema.prisma prisma/schema.prisma

RUN pnpm install --no-frozen-lockfile

COPY . .

RUN pnpm --filter @context-engine/shared build
RUN pnpm --filter @context-engine/routing build
RUN pnpm --filter @context-engine/compression build
RUN pnpm --filter @context-engine/policy build
RUN pnpm --filter @context-engine/observability build
RUN pnpm --filter @context-engine/core build
RUN pnpm --filter @context-engine/api prisma:generate
RUN pnpm --filter @context-engine/api build

FROM node:20-alpine AS runner

RUN corepack enable
WORKDIR /app

COPY --from=builder /app /app

EXPOSE 4000

CMD ["pnpm", "--filter", "@context-engine/api", "dev"]
