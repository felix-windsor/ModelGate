# syntax=docker/dockerfile:1

ARG MODELGATE_VERSION=0.1.0
ARG MODELGATE_SOURCE_REVISION=unknown
ARG MODELGATE_SOURCE_STATE=unknown
ARG MODELGATE_BUILD_DATE=unknown
FROM node:24-bookworm-slim AS builder

WORKDIR /app
COPY dashboard/package.json dashboard/package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY dashboard ./
ARG VITE_API_BASE_URL=
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
RUN npm run build

FROM nginx:1.30.4-alpine AS runtime

ARG MODELGATE_VERSION
ARG MODELGATE_SOURCE_REVISION
ARG MODELGATE_SOURCE_STATE
ARG MODELGATE_BUILD_DATE
LABEL org.opencontainers.image.title="ModelGate Dashboard" \
      org.opencontainers.image.description="Same-origin administration dashboard for ModelGate" \
      org.opencontainers.image.source="https://github.com/felix-windsor/ModelGate" \
      org.opencontainers.image.revision="$MODELGATE_SOURCE_REVISION" \
      org.opencontainers.image.version="$MODELGATE_VERSION" \
      org.opencontainers.image.created="$MODELGATE_BUILD_DATE" \
      org.opencontainers.image.licenses="MIT" \
      io.modelgate.source-state="$MODELGATE_SOURCE_STATE"

COPY deploy/docker/dashboard.nginx-main.conf /etc/nginx/nginx.conf
COPY deploy/docker/dashboard.nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

USER nginx

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/ >/dev/null || exit 1
