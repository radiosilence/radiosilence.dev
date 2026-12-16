//! radiosilence.dev: what radiosilence makes, and why. The front page introduces each project, and an article in
//! Typst under `content/` tells the rest.

mod article;
mod projects;

use askama::Template;
use axum::Router;
use axum::response::Html;
use axum::routing::get;
use koan_kit_web as kit;
use projects::{
    ARCHITECTURE, BY_HAND, EXPERIMENTS, HEADLINES, Item, MCP, PROJECTS, Project, SERVERS, TOOLING,
    TOOLS,
};
use sando::Assets;

sando::include_config!();

const NO_ITEMS: &[Item] = &[];

#[derive(Template)]
#[template(path = "index.html")]
struct Index<'a> {
    assets: &'a Assets,
    title: &'a str,
    about: &'a str,
    path: &'a str,
}

#[derive(Template)]
#[template(path = "article.html")]
struct Article<'a> {
    assets: &'a Assets,
    title: String,
    about: &'a str,
    path: String,
    project: &'a Project,
    html: String,
    next: Option<&'a Project>,
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let assets = Assets::from_env()?;
    let index = Index {
        assets: &assets,
        title: "radiosilence",
        about: "Software by James Cleveland: music, apps, infrastructure, MCP servers, and Rust web tooling. Free, with the source.",
        path: "/",
    }.render()?;

    let mut app = Router::new()
        .route("/healthz", get(|| async { "ok" }))
        .route("/", get(move || async move { Html(index) }));
    let pages: Vec<&Project> = HEADLINES
        .iter()
        .chain(PROJECTS)
        .chain([&MCP, &TOOLING, &ARCHITECTURE])
        .collect();
    for (i, project) in pages.iter().enumerate() {
        let path = project.path();
        let page = Article {
            assets: &assets,
            title: format!("{} · radiosilence", project.name),
            about: project.about,
            path: path.clone(),
            project,
            html: article::render(project.slug, &assets)?,
            next: pages.get(i + 1).copied(),
        }
        .render()?;
        app = app.route(&path, get(move || async move { Html(page) }));
    }

    axum::serve(
        sando::listener().await?,
        app.fallback_service(assets.service()),
    )
    .with_graceful_shutdown(async {
        // Without a handler the server runs until it is killed, which is no worse.
        if tokio::signal::ctrl_c().await.is_err() {
            std::future::pending::<()>().await;
        }
    })
    .await?;
    Ok(())
}
