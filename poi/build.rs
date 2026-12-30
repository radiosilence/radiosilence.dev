//! Finds the games in `assets/games/`, so that one is on the site because its directory is there. Writes the table that
//! `src/games.rs` reads: each file, each game as its `about.txt` has it, and a number made of all of it.

#![expect(
    clippy::case_sensitive_file_extension_comparisons,
    reason = "a file's name is in small letters"
)]

use std::fmt::Write as _;
use std::fs;
use std::io::Write as _;
use std::path::Path;

use flate2::Compression;
use flate2::write::GzEncoder;

const GAMES: &str = "assets/games";

/// A file that a browser asks for, by its path from `assets/games/`.
struct File {
    path: String,
    kind: &'static str,
    bytes: Vec<u8>,
}

impl File {
    /// How much of it is sent: what is already compressed isn't compressed again.
    fn sent(&self) -> usize {
        if !self.kind.contains("text") && !self.kind.contains("json") && !self.kind.contains("svg")
        {
            return self.bytes.len();
        }
        let mut gzip = GzEncoder::new(Vec::new(), Compression::default());
        gzip.write_all(&self.bytes)
            .expect("memory can be written to");
        gzip.finish().expect("memory can be written to").len()
    }
}

fn kind(path: &str) -> &'static str {
    match path.rsplit_once('.').map(|(_, end)| end) {
        Some("js") => "text/javascript; charset=utf-8",
        Some("css") => "text/css; charset=utf-8",
        Some("glsl" | "txt") => "text/plain; charset=utf-8",
        Some("json") => "application/json",
        Some("svg") => "image/svg+xml",
        Some("png") => "image/png",
        Some("webp") => "image/webp",
        Some("woff2") => "font/woff2",
        _ => panic!("{GAMES}/{path}: build.rs doesn't know what to serve that as"),
    }
}

/// Every file under a directory that is for the browser, in the same order on every machine.
fn files(of: &str, into: &mut Vec<File>) {
    let entries = fs::read_dir(Path::new(GAMES).join(of)).expect("a directory of a game");
    let mut names = entries
        .map(|entry| entry.expect("an entry").file_name())
        .map(|name| name.into_string().expect("a name in letters"))
        .collect::<Vec<_>>();
    names.sort();
    for name in names {
        let path = format!("{of}/{name}");
        let on_disk = Path::new(GAMES).join(&path);
        if on_disk.is_dir() {
            files(&path, into);
        } else if !(name.starts_with('.')
            || name == "about.txt"
            || name.ends_with(".md")
            || name.ends_with(".test.js"))
        {
            into.push(File {
                kind: kind(&path),
                bytes: fs::read(on_disk).expect("a file that can be read"),
                path,
            });
        }
    }
}

/// `about.txt`: a name, a colon and a value on each line. Every name has to be there, and only two may be there twice.
struct About {
    slug: String,
    lines: Vec<(String, String)>,
}

impl About {
    fn read(slug: &str) -> Self {
        let at = format!("{GAMES}/{slug}/about.txt");
        let text = fs::read_to_string(&at).unwrap_or_else(|why| panic!("{at}: {why}"));
        let known = "draft title teaser about needs control calm ceiling";
        let lines = text
            .lines()
            .map(str::trim)
            .filter(|line| !line.is_empty() && !line.starts_with('#'));
        let lines = lines.map(|line| {
            let (name, value) = line
                .split_once(':')
                .unwrap_or_else(|| panic!("{at}: no name and colon: {line}"));
            assert!(
                known.split(' ').any(|known| known == name),
                "{at}: {name} isn't one of: {known}"
            );
            (name.to_owned(), value.trim().to_owned())
        });
        Self {
            slug: slug.to_owned(),
            lines: lines.collect(),
        }
    }

    fn all(&self, name: &str) -> Vec<&str> {
        let named = self.lines.iter().filter(|(is, _)| is == name);
        let all = named.map(|(_, value)| value.as_str()).collect::<Vec<_>>();
        assert!(!all.is_empty(), "{GAMES}/{}: no {name}", self.slug);
        all
    }

    fn one(&self, name: &str) -> &str {
        let all = self.all(name);
        assert_eq!(all.len(), 1, "{GAMES}/{}: more than one {name}", self.slug);
        all[0]
    }

    fn is_draft(&self) -> bool {
        if !self.lines.iter().any(|(name, _)| name == "draft") {
            return false;
        }
        match self.one("draft") {
            "yes" => true,
            "no" => false,
            said => panic!("{GAMES}/{}: draft is yes or no: {said}", self.slug),
        }
    }

    /// `100 KB`, in bytes.
    fn ceiling(&self) -> usize {
        let said = self.one("ceiling");
        let many = said
            .strip_suffix(" KB")
            .and_then(|many| many.parse::<usize>().ok());
        many.unwrap_or_else(|| panic!("{GAMES}/{}: not like 100 KB: {said}", self.slug)) * 1000
    }

    fn write(&self, files: &[File], into: &mut String) {
        let slug = &self.slug;
        assert!(
            slug.bytes()
                .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == b'-'),
            "{GAMES}/{slug}: an address has small letters, digits and hyphens"
        );
        let mine = |name: &str| {
            files
                .iter()
                .any(|file| file.path == format!("{slug}/{name}"))
        };
        for needed in ["main.js", "picture.svg"] {
            assert!(mine(needed), "{GAMES}/{slug}: no {needed}");
        }
        let controls = self.all("control").into_iter().map(|line| {
            let (key, does) = line
                .split_once('|')
                .unwrap_or_else(|| panic!("{GAMES}/{slug}: not `key | what it does`: {line}"));
            (key.trim(), does.trim())
        });
        writeln!(
            into,
            "Game {{ slug: {slug:?}, is_draft: {}, title: {:?}, teaser: {:?}, about: &{:?}, needs: {:?}, controls: &{:?}, calm: {:?}, has_style: {}, size: {}, ceiling: {} }},",
            self.is_draft(),
            self.one("title"),
            self.one("teaser"),
            self.all("about"),
            self.one("needs"),
            controls.collect::<Vec<_>>(),
            self.one("calm"),
            mine("style.css"),
            literal(sent(files, slug)),
            literal(self.ceiling()),
        )
        .expect("memory can be written to");
    }
}

/// A number as it is written in Rust, `12_345`, which clippy asks of the table as well.
fn literal(number: usize) -> String {
    let digits = number.to_string();
    let first = digits.len() % 3;
    let mut written = String::new();
    for (at, digit) in digits.char_indices() {
        if at > 0 && at % 3 == first {
            written.push('_');
        }
        written.push(digit);
    }
    written
}

/// What a directory costs to load. The picture is on other pages.
fn sent(files: &[File], of: &str) -> usize {
    let mine = files.iter().filter(|file| {
        file.path
            .strip_prefix(of)
            .is_some_and(|rest| rest.starts_with('/') && rest != "/picture.svg")
    });
    mine.map(File::sent).sum()
}

fn main() {
    println!("cargo:rerun-if-changed=build.rs");
    println!("cargo:rerun-if-changed={GAMES}");
    let entries = fs::read_dir(GAMES).expect("the directory of the games");
    let mut slugs = entries
        .map(|entry| entry.expect("an entry"))
        .filter(|entry| entry.path().is_dir())
        .map(|entry| entry.file_name().into_string().expect("a name in letters"))
        .collect::<Vec<_>>();
    slugs.sort();
    let mut found = Vec::new();
    for slug in &slugs {
        files(slug, &mut found);
    }

    // FNV-1a, which is enough to notice a change.
    let mut release = 0xcbf2_9ce4_8422_2325_u64;
    for file in &found {
        for byte in file
            .path
            .bytes()
            .chain([0])
            .chain(file.bytes.iter().copied())
        {
            release = (release ^ u64::from(byte)).wrapping_mul(0x0100_0000_01b3);
        }
    }

    let mut table = format!(
        "pub const RELEASE: &str = \"{release:016x}\";\npub const SHARED: usize = {};\n",
        literal(sent(&found, "shared"))
    );
    table.push_str("pub static GAMES: &[Game] = &[\n");
    for slug in slugs.iter().filter(|slug| *slug != "shared") {
        About::read(slug).write(&found, &mut table);
    }
    table.push_str("];\npub static FILES: &[File] = &[\n");
    for File { path, kind, .. } in &found {
        writeln!(
            table,
            "File {{ path: {path:?}, kind: {kind:?}, bytes: include_bytes!(concat!(env!(\"CARGO_MANIFEST_DIR\"), \"/{GAMES}/{path}\")) }},"
        )
        .expect("memory can be written to");
    }
    table.push_str("];\n");
    let out = std::env::var("OUT_DIR").expect("cargo says where");
    fs::write(Path::new(&out).join("games.rs"), table).expect("the table can be written");
}
