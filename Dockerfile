FROM node:24-alpine

WORKDIR /app
COPY --from=ghcr.io/pnpm/pnpm:12.28.0-alpine /opt/pnpm /opt/pnpm
RUN ln -s /opt/pnpm/pnpm /usr/local/bin/pnpm

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --prod
COPY public ./public
COPY src ./src
RUN mkdir -p /app/data

ENV NODE_ENV=production PORT=3000 HOST=0.0.0.0 DATABASE_PATH=/app/data/inventra.db
EXPOSE 3000
CMD ["pnpm", "start"]
