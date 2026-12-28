pub use ferrflow_core::changelog::*;

#[cfg(feature = "cli")]
mod generate;

#[cfg(feature = "cli")]
pub use generate::generate_only;
