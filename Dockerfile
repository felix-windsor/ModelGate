# syntax=docker/dockerfile:1

ARG RUST_VERSION=1.96.0
ARG MODELGATE_VERSION=0.1.0
ARG MODELGATE_SOURCE_REVISION=unknown
ARG MODELGATE_SOURCE_STATE=unknown
ARG MODELGATE_BUILD_DATE=unknown
FROM rust:${RUST_VERSION}-bookworm AS builder

ARG MODELGATE_SOURCE_REVISION
ARG MODELGATE_SOURCE_STATE
ENV MODELGATE_BUILD_REVISION=${MODELGATE_SOURCE_REVISION}
ENV MODELGATE_BUILD_SOURCE_STATE=${MODELGATE_SOURCE_STATE}

WORKDIR /app
COPY Cargo.toml Cargo.lock ./
COPY src ./src
COPY migrations ./migrations

RUN cargo build --release --locked

FROM debian:bookworm-slim AS runtime

RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates curl \
  && rm -rf /var/lib/apt/lists/*

RUN useradd --system --home /nonexistent --shell /usr/sbin/nologin modelgate
RUN mkdir -p /data /config \
  && chown -R modelgate:modelgate /data /config

COPY --from=builder /app/target/release/model-gate /usr/local/bin/model-gate

# Keep source metadata after dependency and binary layers so a new commit label
# does not invalidate the slow apt or Rust build cache.
ARG MODELGATE_SOURCE_REVISION
ARG MODELGATE_SOURCE_STATE
ARG MODELGATE_VERSION
ARG MODELGATE_BUILD_DATE
LABEL org.opencontainers.image.title="ModelGate" \
      org.opencontainers.image.description="Self-hosted multi-protocol model gateway" \
      org.opencontainers.image.source="https://github.com/felix-windsor/ModelGate" \
      org.opencontainers.image.revision="$MODELGATE_SOURCE_REVISION" \
      org.opencontainers.image.version="$MODELGATE_VERSION" \
      org.opencontainers.image.created="$MODELGATE_BUILD_DATE" \
      org.opencontainers.image.licenses="MIT" \
      io.modelgate.source-state="$MODELGATE_SOURCE_STATE"

USER modelgate

ENV MODELGATE_BIND=0.0.0.0:17878
ENV MODELGATE_STATE_DIR=/data
ENV MODELGATE_CONFIG=/config/config.toml
ENV RUST_LOG=model_gate=info,tower_http=info

EXPOSE 17878
VOLUME ["/data"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -fsS http://127.0.0.1:17878/livez >/dev/null || exit 1

ENTRYPOINT ["/usr/local/bin/model-gate"]
