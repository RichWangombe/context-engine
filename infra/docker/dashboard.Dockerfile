FROM node:20-alpine AS builder

RUN corepack enable
WORKDIR /app

COPY package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/dashboard/package.json apps/dashboard/package.json
COPY packages/shared/package.json packages/shared/package.json

RUN pnpm install --no-frozen-lockfile

COPY . .

RUN pnpm --filter @context-engine/shared build
RUN pnpm --filter @context-engine/dashboard build

FROM node:20-alpine AS runner

RUN corepack enable
WORKDIR /app

COPY --from=builder /app /app

EXPOSE 3000

CMD ["pnpm", "--filter", "@context-engine/dashboard", "dev"]
