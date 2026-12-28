FROM docker.io/library/rust:1.100-slim-bookworm AS builder

WORKDIR /app

RUN apt-get update \
 && apt-get install -y --no-install-recommends git ca-certificates \
 && rm -rf /var/lib/apt/lists/*

COPY Cargo.toml Cargo.lock ./
COPY cli/Cargo.toml cli/Cargo.toml
COPY core/Cargo.toml core/Cargo.toml
COPY ferrflow-wasm/Cargo.toml ferrflow-wasm/Cargo.toml
COPY api/Cargo.toml api/Cargo.toml
RUN mkdir -p cli/src cli/benches core/src benchmarks/fixtures ferrflow-wasm/src api/src \
 && printf 'fn main() {}' > cli/src/main.rs \
 && printf '' > cli/src/lib.rs \
 && printf '' > core/src/lib.rs \
 && printf 'fn main() {}' > cli/benches/ferrflow_benchmarks.rs \
 && printf 'fn main() {}' > benchmarks/fixtures/generate.rs \
 && printf '' > ferrflow-wasm/src/lib.rs \
 && printf 'fn main() {}' > api/src/main.rs \
 && printf '' > api/src/lib.rs \
 && cargo build --release --locked -p ferrflow-api --bin ferrflow-api \
 && rm -rf core/src api/src

COPY core/schema ./core/schema
COPY core/src ./core/src
COPY api/openapi ./api/openapi
COPY api/src ./api/src
RUN touch core/src/lib.rs api/src/main.rs api/src/lib.rs \
 && cargo build --release --locked -p ferrflow-api --bin ferrflow-api

FROM gcr.io/distroless/cc-debian12:nonroot

WORKDIR /app
COPY --from=builder /app/target/release/ferrflow-api /app/ferrflow-api

EXPOSE 3000
ENTRYPOINT ["/app/ferrflow-api"]
