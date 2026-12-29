//! The stylesheet, the script, the fonts and the icon. Each is at an address with a number made of what is in it, so that a
//! browser asks for one once.

use std::sync::LazyLock;

use askama_datastar::Asset;
use axum::Router;
use axum::extract::{Path, RawQuery};
use axum::http::StatusCode;
use axum::response::{IntoResponse, Response};
use axum::routing::get;

/// What the drawings need goes first, since the pictures beside links have only that.
const STYLE: &str = concat!(
    include_str!("../assets/drawn.css"),
    include_str!("../assets/poi.css")
);

macro_rules! assets {
    ($($name:literal $kind:literal)*) => {
        static ASSETS: LazyLock<Vec<(&str, Asset)>> = LazyLock::new(|| {
            vec![
                ("poi.css", Asset::new(STYLE.as_bytes(), "text/css; charset=utf-8")),
                $(($name, Asset::new(include_bytes!(concat!("../assets/", $name)), $kind))),*
            ]
        });
    };
}

assets! {
    "poi.js" "text/javascript; charset=utf-8"
    "icon.svg" "image/svg+xml"
    "b612-400.woff2" "font/woff2"
    "b612-700.woff2" "font/woff2"
    "b612-mono-400.woff2" "font/woff2"
    "b612-mono-700.woff2" "font/woff2"
}

fn named(name: &str) -> Option<&'static Asset> {
    ASSETS
        .iter()
        .find_map(|(is, asset)| (*is == name).then_some(asset))
}

/// Where a file is that a template names.
pub fn url(name: &str) -> String {
    let asset = named(name).unwrap_or_else(|| panic!("there is no {name}"));
    asset.url(&format!("/assets/{name}"))
}

async fn asset(Path(name): Path<String>, RawQuery(query): RawQuery) -> Response {
    match named(&name) {
        Some(asset) => asset.response(query.as_deref()),
        None => StatusCode::NOT_FOUND.into_response(),
    }
}

pub fn router() -> Router {
    Router::new().route("/assets/{name}", get(asset))
}
