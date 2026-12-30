pub use ferrflow_core::config::*;

#[cfg(feature = "cli")]
mod init;
#[cfg(feature = "cli")]
mod migrate;
#[cfg(feature = "cli")]
mod workspace_discovery;

#[cfg(feature = "cli")]
pub use init::init;
#[cfg(feature = "cli")]
pub use migrate::{Source as MigrateSource, migrate};
