pub use ferrflow_core::validate::*;

#[cfg(feature = "cli")]
mod output;
#[cfg(feature = "cli")]
mod remote;
#[cfg(feature = "cli")]
mod run;

#[cfg(feature = "cli")]
pub use remote::{GitHubSource, GitLabSource, RemoteProvider, parse_repo_spec};
#[cfg(feature = "cli")]
pub use run::run;

#[cfg(all(test, feature = "cli"))]
mod tests;
