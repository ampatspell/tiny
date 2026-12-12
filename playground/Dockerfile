ARG NODE_VERSION=26

FROM node:${NODE_VERSION}-slim AS build
WORKDIR /app

COPY package*.json ./

ADD https://registry.npmjs.org/@ampatspell/tiny/latest /tmp/tiny-latest.json
RUN npm install

COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:${NODE_VERSION}-slim
WORKDIR /app
ENV NODE_ENV=production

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
