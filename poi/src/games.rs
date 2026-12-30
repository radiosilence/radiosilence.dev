//! The games that run in the browser. Each is a directory of `assets/games/`, which `build.rs` finds, so that nothing here
//! or anywhere else names one. `assets/games/README.md` is for whoever writes one.
//!
//! A game's page is loaded whole, coming and going, and has no Datastar: what is on it moves by itself.

use std::path::PathBuf;
use std::sync::LazyLock;

use askama::Template as _;
use askamastar::Address as _;
use axum::Router;
use axum::extract::Path;
use axum::http::{StatusCode, header};
use axum::response::{Html, IntoResponse, Response};
use axum::routing::get;

use crate::pages::{Cx, Home, Shell, Site};

/// A game as its `about.txt` has it.
#[derive(Clone, Copy)]
pub struct Game {
    /// Its directory, and its address.
    pub slug: &'static str,
    /// Whether it's only for whoever has the address.
    pub is_draft: bool,
    pub title: &'static str,
    pub teaser: &'static str,
    /// A paragraph each.
    pub about: &'static [&'static str],
    pub needs: &'static str,
    /// What to press, and what that does.
    pub controls: &'static [(&'static str, &'static str)],
    /// What's different when it's calm.
    pub calm: &'static str,
    has_style: bool,
    /// What its own files come to, compressed, in bytes.
    pub size: usize,
    /// What they may come to.
    #[cfg_attr(not(test), expect(dead_code, reason = "a test holds games to it"))]
    pub ceiling: usize,
}

pub struct File {
    pub path: &'static str,
    kind: &'static str,
    pub bytes: &'static [u8],
}

include!(concat!(env!("OUT_DIR"), "/games.rs"));

/// Where a file of the games is. The release is in the path, and not after it, so that a script which imports the one
/// beside it gets the one it was written with.
pub fn url(path: &str) -> String {
    format!("/assets/games/{RELEASE}/{path}")
}

pub fn listed() -> Vec<&'static Game> {
    GAMES.iter().filter(|game| !game.is_draft).collect()
}

/// Whether an address is of a game that isn't to be found yet.
pub fn is_draft(path: &str) -> bool {
    let slug = path.trim_matches('/');
    let slug = slug.strip_suffix(".txt").unwrap_or(slug);
    GAMES.iter().any(|game| game.is_draft && game.slug == slug)
}

impl Game {
    pub fn path(&self) -> String {
        format!("/{}", self.slug)
    }

    pub fn file(&self, name: &str) -> String {
        url(&format!("{}/{name}", self.slug))
    }

    /// The picture on its card and beside its name on the home page.
    pub fn picture(&self) -> &'static str {
        let path = format!("{}/picture.svg", self.slug);
        let file = FILES.iter().find(|file| file.path == path);
        let bytes = file.expect("build.rs looks for it").bytes;
        str::from_utf8(bytes).expect("a picture is text")
    }

    /// How much there is to download, the shared parts included.
    pub fn kilobytes(&self) -> usize {
        (self.size + SHARED).div_ceil(1000)
    }
}

#[derive(askama::Template)]
#[template(path = "game.html")]
struct GameView {
    shell: Shell,
    game: &'static Game,
}

/// A directory to read the files from instead, as they are now, so that whoever is writing a game needs only to reload.
static FOLDER: LazyLock<Option<PathBuf>> =
    LazyLock::new(|| std::env::var_os("GAMES_FROM").map(PathBuf::from));

async fn file(Path((release, path)): Path<(String, String)>) -> Response {
    let found = FILES
        .iter()
        .find(|file| release == RELEASE && file.path == path);
    let Some(file) = found else {
        return (
            StatusCode::NOT_FOUND,
            [(header::CACHE_CONTROL, "no-store")],
            "",
        )
            .into_response();
    };
    let kind = (header::CONTENT_TYPE, file.kind);
    if let Some(folder) = &*FOLDER {
        let bytes = std::fs::read(folder.join(file.path)).map_err(|why| why.to_string());
        return ([kind, (header::CACHE_CONTROL, "no-store")], bytes).into_response();
    }
    let for_good = "public, max-age=31536000, immutable";
    ([kind, (header::CACHE_CONTROL, for_good)], file.bytes).into_response()
}

pub fn router(site: Site) -> Router {
    let mut router = Router::new();
    for game in GAMES {
        let page = move |cx: Cx| async move {
            let shell = Shell::from(&cx);
            match (GameView { shell, game }).render() {
                Ok(html) => Html(html).into_response(),
                Err(_) => StatusCode::INTERNAL_SERVER_ERROR.into_response(),
            }
        };
        router = router.route(&game.path(), get(page));
    }
    router
        .route("/assets/games/{release}/{*path}", get(file))
        .with_state(site)
}
