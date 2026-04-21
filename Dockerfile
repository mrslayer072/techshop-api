# syntax=docker/dockerfile:1.6
#
# Multi-stage build: the final image contains only the compiled JS, the
# generated Prisma client, and pruned production node_modules. No source,
# no dev deps, no TypeScript compiler.
#
# Runs as a non-root user in the final stage — required for most hardened
# container runtimes (k8s Pod Security Standards, Fly.io, etc).

# -------- base image shared by all stages --------
FROM node:20-alpine AS base
WORKDIR /app
# OpenSSL is needed by Prisma's query engine at runtime.
RUN apk add --no-cache openssl libc6-compat

# -------- deps: install ALL deps (including dev) for the build stage --------
FROM base AS deps
COPY package.json package-lock.json* ./
# Use npm ci when lockfile is committed; fall back to install for first-run dev.
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

# -------- build: compile TS + generate Prisma client --------
FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Prisma generate reads schema.prisma; runs before tsc so generated types
# are available to the TypeScript build.
RUN npx prisma generate
RUN npm run build

# -------- production deps only --------
FROM base AS prod-deps
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi
# Re-generate the Prisma client against the pruned tree so the query engine
# binary lands in production node_modules.
COPY prisma ./prisma
RUN npx prisma generate

# -------- runner: final minimal image --------
FROM node:20-alpine AS runner
WORKDIR /app
RUN apk add --no-cache openssl libc6-compat

# Drop root. node:alpine already has a `node` user we can reuse.
USER node

ENV NODE_ENV=production

COPY --chown=node:node --from=prod-deps /app/node_modules ./node_modules
COPY --chown=node:node --from=build /app/dist ./dist
COPY --chown=node:node --from=build /app/prisma ./prisma
COPY --chown=node:node package.json ./

EXPOSE 4000

# Hit /health from inside the container — no curl dependency; use wget
# which is in BusyBox by default on Alpine.
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q -O - http://localhost:4000/health || exit 1

CMD ["node", "dist/index.js"]
