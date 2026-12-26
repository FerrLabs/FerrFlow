use std::collections::BTreeMap;
use std::path::Path;

use crate::config::Config;

mod checks;
mod result;
mod source;

#[allow(unused_imports)]
pub use result::{EntryOutput, ValidationEntry, ValidationLevel, ValidationResult};
pub use source::{FileSource, LocalSource, MemorySource, load_config_from_source};

use checks::{
    check_changelog_paths, check_duplicate_names, check_duplicate_paths, check_groups,
    check_package_paths, check_shared_paths, check_suggestions, check_tag_templates,
    check_version_consistency, check_version_templates, check_versioned_files,
    check_versioned_files_exist,
};

#[doc(hidden)]
pub fn collect_entries(
    config: &crate::config::Config,
    source: &dyn FileSource,
) -> Vec<ValidationEntry> {
    let mut entries = Vec::new();
    entries.extend(check_duplicate_names(config));
    entries.extend(check_duplicate_paths(config));
    entries.extend(check_tag_templates(config));
    entries.extend(check_version_templates(config));
    entries.extend(check_package_paths(config, source));
    entries.extend(check_versioned_files_exist(config, source));
    let (file_entries, versions) = check_versioned_files(config, source);
    entries.extend(file_entries);
    entries.extend(check_version_consistency(&versions));
    entries.extend(check_changelog_paths(config, source));
    entries.extend(check_shared_paths(config, source));
    entries.extend(check_groups(config, &versions));
    entries.extend(check_suggestions(config));
    entries
}

pub fn validate_files(config: &Config, files: BTreeMap<String, Vec<u8>>) -> ValidationResult {
    let source = MemorySource::new(files);
    let mut result = ValidationResult::from_entries(collect_entries(config, &source));
    result.package_count = config.packages.len();
    result
}

pub fn local_entries(config: &Config, root: &Path) -> Vec<ValidationEntry> {
    let source = LocalSource {
        root: root.to_path_buf(),
    };
    collect_entries(config, &source)
}

#[cfg(test)]
mod tests;
