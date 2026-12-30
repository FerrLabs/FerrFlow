use std::fs;

use super::*;

fn code(err: &anyhow::Error) -> Option<String> {
    crate::error_code::code_from_error(err)
}

#[test]
fn parse_repo_spec_github_short() {
    let (p, o, r) = parse_repo_spec("owner/repo").unwrap();
    assert_eq!(p, RemoteProvider::GitHub);
    assert_eq!(o, "owner");
    assert_eq!(r, "repo");
}

#[test]
fn parse_repo_spec_github_full() {
    let (p, o, r) = parse_repo_spec("github.com/owner/repo").unwrap();
    assert_eq!(p, RemoteProvider::GitHub);
    assert_eq!(o, "owner");
    assert_eq!(r, "repo");
}

#[test]
fn parse_repo_spec_gitlab() {
    let (p, o, r) = parse_repo_spec("gitlab.com/owner/repo").unwrap();
    assert_eq!(p, RemoteProvider::GitLab);
    assert_eq!(o, "owner");
    assert_eq!(r, "repo");
}

#[test]
fn parse_repo_spec_invalid() {
    assert!(parse_repo_spec("just-a-name").is_err());
}

#[test]
fn run_ref_without_repo_errors() {
    let result = run(None, false, None, Some("main"));
    assert!(result.is_err());
    assert!(format!("{:?}", result.unwrap_err()).contains("--ref"));
}

#[test]
fn an_invalid_repo_spec_fails_before_any_request() {
    let err = run(None, true, Some("a/b/c/d"), None).unwrap_err();
    assert_eq!(code(&err).as_deref(), Some("E1100"));
}

#[test]
fn ref_without_repo_carries_its_error_code() {
    let err = run(None, false, None, Some("main")).unwrap_err();
    assert_eq!(code(&err).as_deref(), Some("E1107"));
}

#[test]
fn run_validates_the_local_repo_config_in_both_output_modes() {
    use crate::test_utils::{commit_file, init_repo, with_cwd};

    let (dir, _repo) = init_repo();
    let root = dir.path();
    fs::write(
        root.join("ferrflow.json"),
        r#"{"package": [{"name": "app", "path": ".",
            "versionedFiles": [{"path": "Cargo.toml", "format": "toml"}]}]}"#,
    )
    .unwrap();
    fs::write(
        root.join("Cargo.toml"),
        "[package]\nname = \"app\"\nversion = \"1.0.0\"\n",
    )
    .unwrap();
    commit_file(root, "seed.txt", "x", "chore: seed", 1_940_000_000);

    with_cwd(root, || run(None, true, None, None)).unwrap();
    with_cwd(root, || run(None, false, None, None)).unwrap();
}
