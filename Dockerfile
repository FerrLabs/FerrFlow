# Build stage
FROM rust:1.100-alpine@sha256:5c7584b1eeb97b488e5124358520a0d1b00925a0a54c53b00d1175b1947430ef AS builder
RUN apk add --no-cache musl-dev openssl-dev openssl-libs-static pkgconfig cmake make
ENV OPENSSL_NO_VENDOR=1
WORKDIR /app

# Cache dependencies — copy all workspace manifests
COPY Cargo.toml Cargo.lock ./
COPY ferrflow-wasm/Cargo.toml ferrflow-wasm/Cargo.toml
COPY api/Cargo.toml api/Cargo.toml

# Create stubs for all crates/bins so cargo resolves the workspace
RUN mkdir src && echo 'fn main() {}' > src/main.rs && echo '' > src/lib.rs \
    && mkdir -p benchmarks/fixtures && echo 'fn main() {}' > benchmarks/fixtures/generate.rs \
    && mkdir -p benches && echo 'fn main() {}' > benches/ferrflow_benchmarks.rs \
    && mkdir -p ferrflow-wasm/src && echo '' > ferrflow-wasm/src/lib.rs \
    && mkdir -p api/src && echo 'fn main() {}' > api/src/main.rs && echo '' > api/src/lib.rs \
    && cargo build --release --bin ferrflow \
    && rm -rf src benchmarks benches ferrflow-wasm/src api/src

# Build for real
COPY src ./src
COPY schema ./schema
COPY benchmarks ./benchmarks
RUN mkdir -p benches && echo 'fn main() {}' > benches/ferrflow_benchmarks.rs \
    && mkdir -p ferrflow-wasm/src && echo '' > ferrflow-wasm/src/lib.rs \
    && mkdir -p api/src && echo 'fn main() {}' > api/src/main.rs && echo '' > api/src/lib.rs \
    && touch src/main.rs src/lib.rs \
    && cargo build --release --bin ferrflow

# Runtime stage
FROM alpine:3.25@sha256:69447917796609cfd4bc55d0e4989e311549510ca3c5ee4eb768e25dce5f78bc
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
