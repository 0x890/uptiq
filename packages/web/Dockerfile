FROM node:20-alpine AS base
WORKDIR /app

# Copy workspace root
COPY package.json ./
COPY tsconfig.base.json ./

# Copy web package
COPY packages/web/package.json ./packages/web/

# Install deps
RUN npm install --workspace=packages/web

# Copy source
COPY packages/web ./packages/web

WORKDIR /app/packages/web

EXPOSE 3000

CMD ["npm", "run", "dev"]
