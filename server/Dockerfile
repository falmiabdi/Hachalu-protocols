# syntax=docker/dockerfile:1
# StarGebeya backend — Node 20 on Alpine.
# Entry: server.js, listens on port 5000.

FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=5000

# Run as a non-root user — the node:alpine image ships with a `node` user.
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node . .

USER node
EXPOSE 5000
CMD ["node", "server/server.js"]
