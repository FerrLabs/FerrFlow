# Build stage
FROM rust:1.101-alpine@sha256:8d4d01b8a90fa378730b35ca7a07c6dae02c95a3b4ca5e4905807206f26ae997 AS builder
RUN apk add --no-cache musl-dev openssl-dev openssl-libs-static pkgconfig cmake make
ENV OPENSSL_NO_VENDOR=1
WORKDIR /app

# Cache dependencies — copy all workspace manifests
COPY Cargo.toml Cargo.lock ./
COPY cli/Cargo.toml cli/Cargo.toml
COPY core/Cargo.toml core/Cargo.toml
COPY ferrflow-wasm/Cargo.toml ferrflow-wasm/Cargo.toml
COPY api/Cargo.toml api/Cargo.toml

# Create stubs for all crates/bins so cargo resolves the workspace
RUN mkdir -p cli/src && echo 'fn main() {}' > cli/src/main.rs && echo '' > cli/src/lib.rs \
    && mkdir -p core/src && echo '' > core/src/lib.rs \
    && mkdir -p benchmarks/fixtures && echo 'fn main() {}' > benchmarks/fixtures/generate.rs \
    && mkdir -p cli/benches && echo 'fn main() {}' > cli/benches/ferrflow_benchmarks.rs \
    && mkdir -p ferrflow-wasm/src && echo '' > ferrflow-wasm/src/lib.rs \
    && mkdir -p api/src && echo 'fn main() {}' > api/src/main.rs && echo '' > api/src/lib.rs \
    && cargo build --release --bin ferrflow \
    && rm -rf cli/src core/src benchmarks cli/benches ferrflow-wasm/src api/src

# Build for real
COPY cli/src ./cli/src
COPY core/src ./core/src
COPY core/schema ./core/schema
COPY benchmarks ./benchmarks
RUN mkdir -p cli/benches && echo 'fn main() {}' > cli/benches/ferrflow_benchmarks.rs \
    && mkdir -p ferrflow-wasm/src && echo '' > ferrflow-wasm/src/lib.rs \
    && mkdir -p api/src && echo 'fn main() {}' > api/src/main.rs && echo '' > api/src/lib.rs \
    && touch cli/src/main.rs cli/src/lib.rs core/src/lib.rs \
    && cargo build --release --bin ferrflow

# Runtime stage
FROM alpine:3.25@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
RUN apk add --no-cache ca-certificates git \
    && git config --system --add safe.directory '*' \
    && git config --system user.name FerrFlow \
    && git config --system user.email bot@ferrflow.com \
    && adduser -D -u 1000 ferrflow
COPY --from=builder /app/target/release/ferrflow /usr/local/bin/ferrflow
USER ferrflow
WORKDIR /repo
ENTRYPOINT ["ferrflow"]
CMD ["--help"]
