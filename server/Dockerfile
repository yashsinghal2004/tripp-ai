# Build: compile TypeScript and generate the Prisma client
FROM node:22-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# Prisma needs a URL to load its config; nothing connects at build time
RUN DIRECT_URL="postgresql://build:build@localhost:5432/build" npm run build

# Run: production dependencies and compiled code only, as a non-root user
FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
USER node
EXPOSE 5000
CMD ["node", "dist/server.js"]
