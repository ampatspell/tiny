# A tiny app, built with adapter-node and served by node. `npx tiny scaffolds docker` copies it into an app.

ARG NODE_VERSION=26

FROM node:${NODE_VERSION}-slim AS build
WORKDIR /app

# With the app's lockfile if it has one. The playground has none (it uses the monorepo's), so it gets tiny's latest
# release from npm, not the monorepo's packages
COPY package*.json ./
# npm's record of tiny's latest release: fetched on each build, it reinstalls once tiny is released, where the cached
# install would keep the version it first got
ADD https://registry.npmjs.org/@ampatspell/tiny/latest /tmp/tiny-latest.json
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:${NODE_VERSION}-slim
WORKDIR /app
ENV NODE_ENV=production

# litecli, to look into the database: `db` in the container's terminal opens it on the app's database
RUN apt-get update \
  && apt-get install -y --no-install-recommends litecli \
  && rm -rf /var/lib/apt/lists/* \
  && printf '#!/bin/sh\nexec litecli /app/.tiny/database.sqlite "$@"\n' > /usr/local/bin/db \
  && chmod +x /usr/local/bin/db

COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/build build

# The database, the signing secret and files live in `.tiny` in the working directory
RUN mkdir .tiny && chown node:node .tiny
VOLUME /app/.tiny

USER node
EXPOSE 3000
CMD ["node", "build"]
