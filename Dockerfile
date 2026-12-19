FROM node:24-bookworm-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends python3 && rm -rf /var/lib/apt/lists/*
COPY . .
RUN python3 package_kit.py
FROM node:24-bookworm-slim
WORKDIR /app
COPY --from=build /app/worker ./worker
COPY --from=build /app/drizzle ./drizzle
COPY --from=build /app/local.mjs /app/package.json ./
ENV LAB_HOST=0.0.0.0 LAB_DB=/tmp/lab.sqlite
USER node
EXPOSE 4173
CMD ["node","local.mjs"]
