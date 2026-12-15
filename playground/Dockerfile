# syntax=docker/dockerfile:1
# The playground, built with adapter-node and served by node. Apps get the CLI's (`tiny generate docker`) instead.

ARG NODE_VERSION=26

FROM node:${NODE_VERSION}-slim AS build
WORKDIR /app

COPY package*.json ./

# The playground has no lockfile of its own (it's the repo's): npm installs tiny's packages at the ranges in its
# package.json, which each release's version commit moves, rebuilding this layer
RUN npm install

COPY . .

# Where the build uploads its source maps, if all three are set: the token is a secret, so that no layer keeps it
ARG SENTRY_URL
ARG SENTRY_PROJECT
RUN --mount=type=secret,id=SENTRY_AUTH_TOKEN,env=SENTRY_AUTH_TOKEN npm run build && npm prune --omit=dev

FROM node:${NODE_VERSION}-slim
WORKDIR /app
ENV NODE_ENV=production

# litecli, to look into the database: `npx tiny db` in the container's terminal opens it on the app's database
RUN apt-get update \
  && apt-get install -y --no-install-recommends litecli \
  && rm -rf /var/lib/apt/lists/*

COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/build build

RUN mkdir .tiny && chown node:node .tiny
VOLUME /app/.tiny

USER node
EXPOSE 3000
CMD ["node", "build"]
