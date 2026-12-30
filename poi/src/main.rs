//! Serves poi.radiosilence.dev.
//!
//! `mise run poi`, then open <http://127.0.0.1:3000>, or curl it.

mod art;
mod assets;
mod cards;
mod files;
mod games;
mod numbers;
mod pages;
mod payphone;
mod people;
mod plain;
mod quiz;
mod quizzes;
mod seconds;
mod trumps;

#[cfg(test)]
mod tests;

use std::time::Duration;

use askama_datastar::{Csp, SecurityHeaders};
use askamastar::RouterExt as _;
use axum::Router;
use axum::http::header;
use axum::middleware::from_fn_with_state;
use axum::routing::get;
use tokio::net::TcpListener;
use tokio::time::sleep;
use tower_http::compression::CompressionLayer;
use tower_http::limit::RequestBodyLimitLayer;

use pages::Site;

const ROBOTS: &str = include_str!("../content/robots.txt");

fn app(site: Site) -> Router {
    let index = plain::index(&site, ".txt", &games::listed());
    let text = || [(header::CONTENT_TYPE, "text/plain; charset=utf-8")];
    let plain = plain::router(site.clone());
    let pages = Router::new()
        .page::<pages::Home>()
        .page::<files::News>()
        .page::<files::Claude>()
        .page::<numbers::Numbers>()
        .page::<numbers::Dealt>()
        .page::<numbers::Calling>()
        .page::<trumps::Trumps>()
        .page::<trumps::Shuffled>()
        .page::<trumps::Playing>()
        .page::<seconds::Seconds>()
        .page::<seconds::Running>()
        .page::<payphone::Payphone>()
        .page::<payphone::Call>()
        .page::<pages::Intro>()
        .page::<pages::Taking>()
        .route("/llms.txt", get(move || async move { (text(), index) }))
        .route("/robots.txt", get(move || async move { (text(), ROBOTS) }))
        .route("/healthz", get(|| async { "ok" }))
        .datastar()
        .nowhere(pages::lost)
        .with_state(site.clone())
        .merge(games::router(site))
        .merge(assets::router())
        .merge(cards::router());
    // Which of the two answers is settled before either looks at the address.
    Router::new()
        .fallback_service(pages)
        .layer(from_fn_with_state(plain, plain::choose))
        .layer(SecurityHeaders::new(&Csp::new().datastar()))
        .layer(CompressionLayer::new())
        .layer(RequestBodyLimitLayer::new(1024))
}

#[tokio::main]
async fn main() -> std::io::Result<()> {
    // Everything is read now, so that a line which makes no sense stops the site from starting.
    let _ = (
        quizzes::all().count(),
        numbers::CASES.len(),
        trumps::PACK.len(),
        payphone::SHELF.len(),
    );
    let _ = (files::ITEMS.len(), files::ANSWERS.why.len());
    let said = |name| std::env::var(name).ok();
    let site = said("PUBLIC_URL").map_or("https://poi.radiosilence.dev", |url| url.leak());
    let at = said("BIND_ADDR").unwrap_or_else(|| "127.0.0.1:3000".to_owned());
    let listener = TcpListener::bind(&at).await?;
    println!("http://{}", listener.local_addr()?);
    let (stop, stopping) = tokio::sync::watch::channel(false);
    tokio::spawn(async move {
        asked_to_stop().await;
        let _ = stop.send(true);
    });
    let stopped = || {
        let mut stopping = stopping.clone();
        async move { drop(stopping.wait_for(|stop| *stop).await) }
    };
    let app = app(Site(site)).open_until(stopped());
    let served = axum::serve(listener, app).with_graceful_shutdown(stopped());
    // Whoever has asked for half of something is not waited for.
    let late = async {
        stopped().await;
        sleep(Duration::from_secs(5)).await;
    };
    tokio::select! {
        served = async { served.await } => served,
        () = late => Ok(()),
    }
}

/// A process that is the first of its container is not stopped by a signal that it does not listen for.
async fn asked_to_stop() {
    use tokio::signal::unix::{SignalKind, signal};
    let mut stop = signal(SignalKind::terminate()).expect("signals can be listened for");
    tokio::select! {
        _ = stop.recv() => {}
        _ = tokio::signal::ctrl_c() => {}
    }
}
