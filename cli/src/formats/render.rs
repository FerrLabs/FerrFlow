use std::path::Path;

use anyhow::{Context, Result};

use super::{get_handler, join_within_repo};
use crate::config::VersionedFile;

pub fn render_new_version(vf: &VersionedFile, repo_root: &Path, version: &str) -> Result<String> {
    let path = join_within_repo(repo_root, &vf.path)?;
    let handler = get_handler(&vf.format);
    let original = std::fs::read(&path)
        .with_context(|| format!("Cannot read {} for dry-run diff", path.display()))?;

    let tmp = tempfile::Builder::new()
        .prefix(".ferrflow-diff-")
        .tempfile_in(path.parent().unwrap_or(repo_root))?;
    std::fs::write(tmp.path(), &original)?;
    handler.write_version_with_selector(tmp.path(), version, vf.selector.as_deref())?;
    let rendered = std::fs::read_to_string(tmp.path())
        .with_context(|| format!("Cannot read rendered version for {}", path.display()))?;
    Ok(rendered)
}
