FROM node:20-alpine AS base
WORKDIR /app

COPY package.json ./
COPY tsconfig.base.json ./
COPY packages/processor/package.json ./packages/processor/

RUN npm install --workspace=packages/processor

COPY packages/processor/tsconfig.json ./packages/processor/
COPY packages/processor/src ./packages/processor/src

WORKDIR /app/packages/processor

CMD ["npx", "tsx", "src/index.ts"]
