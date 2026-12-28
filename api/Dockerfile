# Built from the repository root, so shared packages can be added later:
#   docker build -f api/Dockerfile -t prop-api .

FROM node:24-alpine AS base
WORKDIR /repo/api
COPY api/package.json api/package-lock.json ./

FROM base AS build
RUN npm ci
COPY api/tsconfig.json ./
COPY api/src ./src
RUN npm run build

FROM base AS production-deps
RUN npm ci --omit=dev

FROM node:24-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /repo/api
COPY api/package.json ./
COPY --from=production-deps /repo/api/node_modules ./node_modules
COPY --from=build /repo/api/dist ./dist
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --start-interval=1s \
  CMD ["node", "-e", "fetch(`http://127.0.0.1:${process.env.PORT || 3000}/health`).then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
# Configuration comes from environment variables: the image has no .env file
CMD ["node", "dist/index.js"]
