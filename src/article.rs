//! The articles, written in Typst under `content/` and compiled to the HTML each page places in its template.
//!
//! The world is rooted at `content/` and resolves no packages, so nothing is fetched. HTML has no use for fonts, so
//! there are none.

use std::fmt::Write as _;
use std::fs;
use std::path::Path;

use anyhow::{Context, Result, anyhow, bail};
use sando::Assets;
use typst::diag::{FileError, FileResult, SourceDiagnostic};
use typst::foundations::{Bytes, Datetime, Duration};
use typst::syntax::{FileId, RootedPath, Source, VirtualPath, VirtualRoot};
use typst::text::{Font, FontBook};
use typst::utils::LazyHash;
use typst::{Feature, Library, LibraryExt, World, WorldExt};
use typst_html::{HtmlDocument, HtmlOptions};

const CONTENT: &str = concat!(env!("CARGO_MANIFEST_DIR"), "/content");

/// Typst says this of every HTML compile. Anything else it says fails the build.
const HTML_EXPERIMENTAL: &str = "html export is under active development and incomplete";

/// The HTML of `content/<slug>.typ`, its pictures at their hashed addresses.
pub fn render(slug: &str, assets: &Assets) -> Result<String> {
    let world = ArticleWorld::new(slug)?;
    let warned = typst::compile::<HtmlDocument>(&world);
    let document = warned.output.map_err(|errors| diagnose(&world, &errors))?;
    let warnings: Vec<_> = warned
        .warnings
        .iter()
        .filter(|w| !(w.span.is_detached() && w.message == HTML_EXPERIMENTAL))
        .cloned()
        .collect();
    if !warnings.is_empty() {
        return Err(diagnose(&world, &warnings));
    }
    let page = typst_html::html(&document, &HtmlOptions::default())
        .map_err(|errors| diagnose(&world, &errors))?;
    link_assets(body(&page)?, assets).with_context(|| format!("content/{slug}.typ"))
}

/// What sits between `<body>` and `</body>`: the page around it is askama's.
fn body(page: &str) -> Result<&str> {
    let (_, inner) = page.split_once("<body>").context("no <body>")?;
    let (inner, _) = inner.rsplit_once("</body>").context("no </body>")?;
    // kit: raw: the check that keeps inline styles out, rather than one.
    if inner.contains(" style=\"") {
        bail!("an inline style, which the stylesheet can't see");
    }
    Ok(inner)
}

/// Replaces each `"asset:<name>"` with the asset's hashed address.
fn link_assets(html: &str, assets: &Assets) -> Result<String> {
    let mut parts = html.split("\"asset:");
    let mut out = parts.next().unwrap_or_default().to_owned();
    for part in parts {
        let (name, rest) = part.split_once('"').context("an unclosed attribute")?;
        write!(out, "\"{}\"{rest}", assets.href(name))?;
    }
    Ok(out)
}

struct ArticleWorld {
    library: LazyHash<Library>,
    book: LazyHash<FontBook>,
    main: FileId,
}

impl ArticleWorld {
    fn new(slug: &str) -> Result<Self> {
        let main = VirtualPath::new(format!("/{slug}.typ")).map_err(|e| anyhow!("{e:?}"))?;
        Ok(Self {
            library: LazyHash::new(
                Library::builder()
                    .with_features([Feature::Html].into_iter().collect())
                    .build(),
            ),
            book: LazyHash::new(FontBook::new()),
            main: RootedPath::new(VirtualRoot::Project, main).intern(),
        })
    }
}

impl World for ArticleWorld {
    fn library(&self) -> &LazyHash<Library> {
        &self.library
    }

    fn book(&self) -> &LazyHash<FontBook> {
        &self.book
    }

    fn main(&self) -> FileId {
        self.main
    }

    fn source(&self, id: FileId) -> FileResult<Source> {
        let bytes = self.file(id)?;
        let text = std::str::from_utf8(&bytes).map_err(|_| FileError::InvalidUtf8)?;
        Ok(Source::new(id, text.to_owned()))
    }

    fn file(&self, id: FileId) -> FileResult<Bytes> {
        let path = id.get();
        if *path.root() != VirtualRoot::Project {
            return Err(FileError::Other(Some(
                "articles import nothing from packages".into(),
            )));
        }
        let real = path
            .vpath()
            .realize(Path::new(CONTENT))
            .map_err(FileError::Realize)?;
        fs::read(&real)
            .map(Bytes::new)
            .map_err(|e| FileError::from_io(e, &real))
    }

    fn font(&self, _: usize) -> Option<Font> {
        None
    }

    fn today(&self, _: Option<Duration>) -> Option<Datetime> {
        None
    }
}

fn diagnose(world: &ArticleWorld, errors: &[SourceDiagnostic]) -> anyhow::Error {
    let mut out = String::from("typesetting an article:");
    for error in errors {
        let _ = write!(out, "\n  {}", error.message);
        if let Some(id) = error.span.id()
            && let Ok(source) = world.source(id)
            && let Some(range) = world.range(error.span)
        {
            let path = id.get().vpath().get_without_slash();
            let _ = write!(out, " ({path}: {:?})", &source.text()[range]);
        }
        for hint in &error.hints {
            let _ = write!(out, "\n  hint: {}", hint.v);
        }
    }
    anyhow!(out)
}
