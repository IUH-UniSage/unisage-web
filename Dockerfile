# syntax=docker/dockerfile:1

# ---- Build: compile the SPA with the pnpm version pinned in package.json ----
FROM node:24-alpine AS build
WORKDIR /app

# corepack reads `packageManager` from package.json and installs that pnpm.
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .

# VITE_* values are inlined into the bundle at build time. The defaults are
# relative, so the browser calls the API on the page's own origin.
ARG VITE_API_BASE_URL=/api/v1/master
ARG VITE_AI_API_BASE_URL=/api/v1/ai
ARG VITE_ENABLE_QUERY_DEVTOOLS=false
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_AI_API_BASE_URL=$VITE_AI_API_BASE_URL \
    VITE_ENABLE_QUERY_DEVTOOLS=$VITE_ENABLE_QUERY_DEVTOOLS
RUN pnpm build

# ---- Runtime: static files on unprivileged nginx (uid 101, port 8080) ----
FROM nginxinc/nginx-unprivileged:alpine AS runtime
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
