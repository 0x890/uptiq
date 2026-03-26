FROM node:20-alpine AS base
WORKDIR /app

# Copy workspace root
COPY package.json ./
COPY tsconfig.base.json ./

# Copy api package
COPY packages/api/package.json ./packages/api/

# Install deps
RUN npm install --workspace=packages/api

# Copy source
COPY packages/api/tsconfig.json ./packages/api/
COPY packages/api/src ./packages/api/src

WORKDIR /app/packages/api

EXPOSE 4000

CMD ["npx", "tsx", "src/index.ts"]
