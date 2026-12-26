# ferrflow-core

The logic shared by the [FerrFlow](https://github.com/FerrLabs/FerrFlow) CLI, its API and its WebAssembly build: config parsing, commit classification, version computation, changelog rendering, version files and the bundled JSON schemas.

This crate is an internal building block. It is released in lockstep with `ferrflow`, which pins the exact same version, and its API can change in any release. Depend on [`ferrflow`](https://crates.io/crates/ferrflow) instead: its library re-exports the supported modules.

The `cli` feature adds what only the command line needs: `ferrflow.ts` and `ferrflow.js` configs, default-branch detection through git, and `clap` value enums.
