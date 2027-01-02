use anyhow::{Context, Result};
use ferrflow_api::{build_router, config::Config, state::AppState};

#[tokio::main]
async fn main() -> Result<()> {
    init_tracing();

    let config = Config::from_env().context("loading configuration")?;
    let state = AppState::from_config(&config);

    if state.github_app().is_some() {
        tracing::info!("FerrFlow bot token service: enabled");
    } else {
        tracing::warn!(
            "FerrFlow bot token service: disabled (no FERRFLOW_APP_CLIENT_ID / FERRFLOW_APP_PRIVATE_KEY) — /v1/ferrflow/token will answer 503"
        );
    }

    let app = build_router(state, &config.allowed_origins);
    let shutdown = shutdown_signal().context("installing signal handlers")?;
    let bind = format!("0.0.0.0:{}", config.port);
    let listener = tokio::net::TcpListener::bind(&bind)
        .await
        .with_context(|| format!("binding {bind}"))?;

    let bind = listener.local_addr().context("reading the bound address")?;
    tracing::info!(%bind, version = env!("CARGO_PKG_VERSION"), "starting FerrFlow API");
    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown)
        .await
        .context("serving")
}

fn init_tracing() {
    use tracing_subscriber::{EnvFilter, fmt, prelude::*};
    let filter = EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new("info"));
    tracing_subscriber::registry()
        .with(filter)
        .with(fmt::layer().with_target(false).json())
        .init();
}

#[cfg(unix)]
fn shutdown_signal() -> std::io::Result<impl Future<Output = ()>> {
    use tokio::signal::unix::{SignalKind, signal};
    let mut interrupt = signal(SignalKind::interrupt())?;
    let mut terminate = signal(SignalKind::terminate())?;
    Ok(async move {
        tokio::select! {
            _ = interrupt.recv() => {}
            _ = terminate.recv() => {}
        }
    })
}

#[cfg(not(unix))]
fn shutdown_signal() -> std::io::Result<impl Future<Output = ()>> {
    Ok(async {
        let _ = tokio::signal::ctrl_c().await;
    })
}
