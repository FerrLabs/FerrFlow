pub const VERSION: &str = env!("CARGO_PKG_VERSION");

pub mod changelog;
pub mod cleanup;
pub mod config;
pub mod conventional_commits;
pub mod error_code;
pub mod formats;
pub mod git_cmd;
pub mod prerelease;
pub mod schema;
pub mod uri;
pub mod validate;
pub mod versioning;

#[cfg(test)]
mod test_utils;
