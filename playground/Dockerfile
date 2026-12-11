# The playground as an app on its own: tiny is installed from npm, not from the monorepo's packages.

ARG NODE_VERSION=26

FROM node:${NODE_VERSION}-slim AS build
WORKDIR /app

# No lockfile: the playground's is the monorepo's, so `@ampatspell/tiny` resolves to its latest release
COPY package.json ./
RUN npm install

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
