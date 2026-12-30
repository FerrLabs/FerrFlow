use std::path::Path;

use anyhow::Result;
use colored::Colorize;

use super::{ChangelogRender, update_changelog_with};
use crate::config::Config;
use crate::conventional_commits::{BumpType, determine_bump};
use crate::formats::read_version;
use crate::git::{
    find_highest_semver_tag_with_cache, get_commits_since_last_tag, get_repo_root, open_repo,
};
use crate::versioning::bump_version;

pub fn generate_only(config_path: Option<&Path>, dry_run: bool) -> Result<()> {
    let repo = open_repo(&std::env::current_dir()?)?;
    let root = get_repo_root(&repo)?;
    let config = Config::load(&root, config_path)?;

    if config.packages.is_empty() {
        tracing::warn!(
            "{}",
            "No packages configured. Run `ferrflow init` to create a ferrflow config.".yellow()
        );
        return Ok(());
    }

    let forge_base = config.workspace.changelog.as_ref().and_then(|cl| {
        if cl.include_commit_links || cl.include_compare_link {
            crate::git::get_remote_url(&repo, &config.workspace.remote)
                .as_deref()
                .and_then(crate::forge::web_base_url)
        } else {
            None
        }
    });

    for pkg in &config.packages {
        let tag_prefix = format!("{}@v", pkg.name);
        let skip_markers = config.workspace.effective_commit_skip_markers();
        let commits = get_commits_since_last_tag(
            &repo,
            &tag_prefix,
            config.workspace.orphaned_tag_strategy,
            &skip_markers,
            None,
        )?;

        if commits.is_empty() {
            continue;
        }

        let bump = commits
            .iter()
            .map(|c| determine_bump(&c.message, &config.workspace.commit_formats))
            .max()
            .unwrap_or(BumpType::None);

        if bump == BumpType::None {
            continue;
        }

        let highest_tag = find_highest_semver_tag_with_cache(
            &repo,
            &tag_prefix,
            config.workspace.orphaned_tag_strategy,
            None,
        )?;
        let last_tag = highest_tag.as_ref().map(|(tag, _version)| tag.clone());

        let current_version = match pkg.versioned_files.first() {
            Some(vf) => read_version(vf, &root)?,
            None => highest_tag
                .map(|(_tag, version)| version)
                .unwrap_or_else(|| "0.0.0".to_string()),
        };
        let new_version = bump_version(&current_version, bump)?;
        let new_tag = pkg.tag_for_version(&config.workspace, config.is_monorepo(), &new_version);

        let changelog_path = match &pkg.changelog {
            Some(rel) => crate::formats::join_within_repo(&root, rel)?,
            None => {
                tracing::warn!(
                    "{}",
                    format!(
                        "  No changelog configured for '{}', defaulting to CHANGELOG.md.",
                        pkg.name
                    )
                    .yellow()
                );
                root.join("CHANGELOG.md")
            }
        };

        let render = ChangelogRender {
            formats: None,
            config: config.workspace.changelog.as_ref(),
            forge_base: forge_base.clone(),
            last_tag,
            new_tag: Some(new_tag),
        };

        update_changelog_with(
            &changelog_path,
            &pkg.name,
            &new_version,
            &commits,
            bump,
            dry_run,
            &render,
        )?;
    }

    Ok(())
}
