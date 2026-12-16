//! radiosilence.dev: the index of the small projects on its subdomains.

use askama::Template;
use axum::Router;
use axum::response::Html;
use axum::routing::get;
use koan_kit_web as kit;
use sando::Assets;

sando::include_config!();

struct Project {
    /// The repository's name, its subdomain of radiosilence.dev and its path on radiosilence.github.io.
    slug: &'static str,
    title: &'static str,
    about: &'static str,
}

const PROJECTS: &[Project] = &[
    Project {
        slug: "bpp-sun",
        title: "Beckenham Place Park sun map",
        about: "Which benches in the park are in the sun, hour by hour, from a 3D model of its trees and buildings.",
    },
    Project {
        slug: "rushey-sun",
        title: "Rushey Sun",
        about: "The same for Catford, Lewisham, Ladywell, Brockley and Honor Oak, pub gardens included.",
    },
    Project {
        slug: "tubele-solver",
        title: "Solving Tubele",
        about: "How a program plays the daily London station game in 2.26 guesses on average, and never more than four.",
    },
    Project {
        slug: "rickyisms",
        title: "Rickyisms",
        about: "Ricky's malapropisms from Trailer Park Boys, searchable.",
    },
    Project {
        slug: "silo",
        title: "Silo",
        about: "Fan games: a job assignment quiz, a character quiz and a card game.",
    },
    Project {
        slug: "slowhorses",
        title: "Slow Horses",
        about: "Fan games: a posting quiz, a character quiz and a card game.",
    },
    Project {
        slug: "gentlemen",
        title: "The Gentlemen",
        about: "Fan games: two personality quizzes and a card game.",
    },
];

#[derive(Template)]
#[template(path = "index.html")]
struct Index<'a> {
    assets: &'a Assets,
    projects: &'a [Project],
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let assets = Assets::from_env()?;
    let index = Index {
        assets: &assets,
        projects: PROJECTS,
    }
    .render()?;

    let app = Router::new()
        .route("/healthz", get(|| async { "ok" }))
        .route("/", get(move || async move { Html(index) }))
        .fallback_service(assets.service());

    axum::serve(sando::listener().await?, app)
        .with_graceful_shutdown(async {
            // Without a handler the server runs until it is killed, which is no worse.
            if tokio::signal::ctrl_c().await.is_err() {
                std::future::pending::<()>().await;
            }
        })
        .await?;
    Ok(())
}
