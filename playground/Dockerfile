# The playground, built with adapter-node and served by node. Apps get the CLI's (`tiny generate docker`) instead.

ARG NODE_VERSION=26

FROM node:${NODE_VERSION}-slim AS build
WORKDIR /app

COPY package*.json ./

# The playground has no lockfile of its own (it's the repo's): npm installs tiny's packages at the ranges in its
# package.json, which each release's version commit moves, rebuilding this layer
RUN npm install

COPY . .

# Where the build uploads its source maps, if all three are set. The final image doesn't have them
ARG SENTRY_URL
ARG SENTRY_PROJECT
ARG SENTRY_AUTH_TOKEN
RUN npm run build && npm prune --omit=dev

FROM node:${NODE_VERSION}-slim
WORKDIR /app
ENV NODE_ENV=production
# An app that can't open its database stays up, so that `npx tiny restore` can be run in the container's terminal
ENV TINY_WAIT_ON_ERROR=true
# The header the proxy in front of the app gives the client's address in: attempts to sign in are limited by it, and
# without it, everyone's would count as one client's
ENV ADDRESS_HEADER=x-forwarded-for
# The largest upload the app takes: 512 KB without it. A BODY_SIZE_LIMIT in the .env wins
ENV BODY_SIZE_LIMIT=100M

# curl, which docker-compose.yml's healthcheck runs, and litecli, to look into the database: `npx tiny db` in the
# container's terminal opens it on the app's database
RUN apt-get update \
  && apt-get install -y --no-install-recommends curl litecli \
  && rm -rf /var/lib/apt/lists/*

COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/build build

RUN mkdir .tiny && chown node:node .tiny
VOLUME /app/.tiny

USER node
EXPOSE 3000
CMD ["node", "build"]
