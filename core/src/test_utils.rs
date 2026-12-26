use std::path::Path;
use std::process::Command;
use std::sync::{Mutex, OnceLock};

pub static CWD_LOCK: Mutex<()> = Mutex::new(());
pub static ENV_LOCK: Mutex<()> = Mutex::new(());

pub fn with_cwd<F: FnOnce() -> anyhow::Result<()>>(
    dir: &std::path::Path,
    f: F,
) -> anyhow::Result<()> {
    let _lock = CWD_LOCK.lock().unwrap_or_else(|e| e.into_inner());
    let saved = std::env::current_dir().unwrap();
    std::env::set_current_dir(dir).unwrap();
    let result = f();
    std::env::set_current_dir(&saved).unwrap();
    result
}

pub fn git_command() -> Command {
    static LOCAL_ENV_VARS: OnceLock<Vec<String>> = OnceLock::new();
    let vars = LOCAL_ENV_VARS.get_or_init(|| {
        let out = Command::new("git")
            .args(["rev-parse", "--local-env-vars"])
            .output()
            .expect("git should be on PATH");
        String::from_utf8_lossy(&out.stdout)
            .lines()
            .map(str::to_owned)
            .collect()
    });
    let mut cmd = Command::new("git");
    for var in vars {
        cmd.env_remove(var);
    }
    cmd
}

pub fn git(dir: &Path, args: &[&str]) -> String {
    let out = git_command()
        .current_dir(dir)
        .args(args)
        .output()
        .unwrap_or_else(|e| panic!("git {} failed to spawn: {}", args.join(" "), e));
    if !out.status.success() {
        let stderr = String::from_utf8_lossy(&out.stderr);
        let stdout = String::from_utf8_lossy(&out.stdout);
        panic!("git {} failed: {}{}", args.join(" "), stdout, stderr);
    }
    String::from_utf8_lossy(&out.stdout).into_owned()
}
