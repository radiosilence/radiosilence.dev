//! The picture beside a link: who somebody turned out to be, or where they are being asked to look. Each is drawn as the
//! pages draw it and then made a PNG, since nothing that shows links reads SVG, the first time that it is asked for.

use std::collections::BTreeMap;
use std::fmt::Write as _;
use std::sync::{LazyLock, OnceLock};

use axum::Router;
use axum::body::Bytes;
use axum::extract::Path;
use axum::http::{StatusCode, header};
use axum::response::{IntoResponse, Response};
use axum::routing::get;
use resvg::tiny_skia::{Pixmap, Transform};
use resvg::usvg::fontdb::Database;
use resvg::usvg::{Error, FontdbResolver, Options, Resolvers, Tree};

use crate::games::GAMES;
use crate::pages::Which;
use crate::{art, people};

enum Picture {
    /// A place and which of its evenings it is, over the whole card.
    Place(&'static str, u64),
    /// Somebody, and the box they are in.
    Person(&'static str, &'static str),
    /// What a game has drawn of itself.
    Game(&'static str),
}

struct Card {
    kicker: &'static str,
    title: &'static str,
    line: &'static str,
    picture: Picture,
    png: OnceLock<Bytes>,
}

/// By the names that the templates have for them.
static CARDS: LazyLock<BTreeMap<String, Card>> = LazyLock::new(|| {
    let place = |title, line, place, seed| Card {
        kicker: "",
        title,
        line,
        picture: Picture::Place(place, seed),
        png: OnceLock::new(),
    };
    let pages = [
        (
            "site",
            place(
                "You are being watched.",
                "Tests, games, and an interview for your chatbot.",
                "street",
                5,
            ),
        ),
        (
            "numbers",
            place(
                "Victim or perpetrator?",
                "A number's come up. The Machine won't say which.",
                "waterfront",
                3,
            ),
        ),
        (
            "trumps",
            place(
                "The card game",
                "Forty persons of interest. Samaritan can see your hand.",
                "office",
                6,
            ),
        ),
        (
            "seconds",
            place(
                "Eleven seconds",
                "Run it again until everybody walks out.",
                "library",
                11,
            ),
        ),
        (
            "payphone",
            place(
                "It's for you.",
                "Three books, nine digits, one person who might be in trouble.",
                "subway",
                1,
            ),
        ),
        (
            "news",
            place(
                "Fiction, then the news",
                "What the show made up, and the date it stopped being made up.",
                "rooftop",
                8,
            ),
        ),
        (
            "claude",
            place(
                "The AI took its own test",
                "Its answers, and why you shouldn't rely on them.",
                "servers",
                4,
            ),
        ),
    ];
    let mut cards = BTreeMap::from(pages.map(|(name, card)| (name.to_owned(), card)));
    for game in GAMES {
        let card = Card {
            kicker: "",
            title: game.title,
            line: game.teaser,
            picture: Picture::Game(game.picture()),
            png: OnceLock::new(),
        };
        cards.insert(game.slug.to_owned(), card);
    }
    for which in Which::ALL {
        let intro = place(which.title(), which.teaser(), which.place(), 7);
        cards.insert(which.id().to_owned(), intro);
        for result in &which.quiz().results {
            let card = Card {
                kicker: which.title(),
                title: result.name,
                line: result.line,
                picture: Picture::Person(result.id, result.frame),
                png: OnceLock::new(),
            };
            cards.insert(format!("{}-{}", which.id(), result.id), card);
        }
    }
    cards
});

static FONTS: LazyLock<FontdbResolver> = LazyLock::new(|| {
    FontdbResolver::new(|| {
        let fonts: [&[u8]; 3] = [
            include_bytes!("../assets/b612-400.ttf"),
            include_bytes!("../assets/b612-700.ttf"),
            include_bytes!("../assets/b612-mono-400.ttf"),
        ];
        let mut known = Database::new();
        for font in fonts {
            known.load_font_data(font.to_vec());
        }
        known
    })
});

fn read(svg: &str) -> Result<Tree, Error> {
    let fonts = Resolvers {
        font: &*FONTS,
        ..Resolvers::default()
    };
    Tree::from_str(svg, &Options::default(), &fonts)
}

/// Lines of at most `wide` letters, which is near enough for a typeface whose letters are nearly as wide as each other.
fn lines(text: &str, wide: usize) -> Vec<String> {
    let mut lines = vec![String::new()];
    for word in text.split(' ') {
        let line = lines.last_mut().expect("there is always one");
        if !line.is_empty() && line.chars().count() + word.chars().count() >= wide {
            lines.push(word.to_owned());
        } else {
            let gap = if line.is_empty() { "" } else { " " };
            line.push_str(gap);
            line.push_str(word);
        }
    }
    lines
}

/// Words below one another, from `y` down.
struct Words {
    svg: String,
    x: u32,
    y: u32,
}

impl Words {
    fn say(&mut self, lines: &[String], size: u32, weight: u32, fill: &str) {
        for line in lines {
            self.y += size * 125 / 100;
            let line = line.replace('&', "&amp;").replace('<', "&lt;");
            let (x, y) = (self.x, self.y);
            let _ = write!(
                self.svg,
                r#"<text x="{x}" y="{y}" font-size="{size}" font-weight="{weight}" fill="{fill}">{line}</text>"#
            );
        }
    }
}

impl Card {
    fn svg(&self) -> String {
        let sized = |svg: String, wide: u32| {
            svg.replacen("<svg ", &format!(r#"<svg width="{wide}" height="630" "#), 1)
        };
        let is_sam = matches!(self.picture, Picture::Person(_, "sam"));
        let [ground, ink, dim, mark] = if is_sam {
            ["#f5f5f2", "#0d0d0d", "#565651", "#c8102e"]
        } else {
            ["#0a0b0c", "#f1f4f3", "#b4bcba", "#eee93c"]
        };
        let (picture, words, corner) = match self.picture {
            Picture::Place(..) | Picture::Game(_) => {
                let (title, line) = (lines(self.title, 26), lines(self.line, 58));
                let tall = title.len() as u32 * 100 + line.len() as u32 * 45;
                let mut words = Words {
                    svg: String::new(),
                    x: 60,
                    y: 560 - tall,
                };
                words.say(&title, 80, 700, ink);
                words.y += 8;
                words.say(&line, 36, 400, ink);
                let dark = r##"<linearGradient id="card-shade" x2="0" y2="1"><stop stop-color="#000" stop-opacity="0"/><stop offset=".6" stop-color="#000" stop-opacity=".82"/></linearGradient><path fill="url(#card-shade)" d="M0 150H1200V630H0z"/>"##;
                let picture = match self.picture {
                    Picture::Game(picture) => picture.to_owned(),
                    Picture::Place(place, seed) => art::scene(place, seed),
                    Picture::Person(..) => unreachable!("a person has a card of another shape"),
                };
                (sized(picture, 1200) + dark, words, (60, 60))
            }
            Picture::Person(id, frame) => {
                let (title, line) = (lines(self.title, 15), lines(self.line, 31));
                let tall = 60 + title.len() as u32 * 92 + line.len() as u32 * 45;
                let mut words = Words {
                    svg: String::new(),
                    x: 580,
                    y: (560 - tall) / 2,
                };
                words.say(&[self.kicker.to_owned()], 28, 400, dim);
                words.y += 6;
                words.say(&title, 72, 700, ink);
                words.y += 14;
                words.say(&line, 34, 400, ink);
                (sized(people::portrait(id, frame), 525), words, (580, 570))
            }
        };
        let (x, y) = corner;
        let style = include_str!("../assets/drawn.css");
        format!(
            r#"<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="B612"><style>{style}</style><path fill="{ground}" d="M0 0H1200V630H0z"/>{picture}{words}<path fill="none" stroke="{mark}" stroke-width="3" d="M{x} {a}v-8h8M{b} {c}h8v8M{d} {e}v8h-8M{f} {g}h-8v-8"/><circle cx="{h}" cy="{y}" r="5" fill="{ink}"/><text x="{i}" y="{j}" font-family="B612 Mono" font-size="24" fill="{ink}">poi.radiosilence.dev</text></svg>"#,
            words = words.svg,
            a = y - 6,
            b = x + 20,
            c = y - 14,
            d = x + 28,
            e = y + 6,
            f = x + 8,
            g = y + 14,
            h = x + 14,
            i = x + 44,
            j = y + 8,
        )
    }

    fn png(&self) -> Bytes {
        let draw = || {
            let tree = read(&self.svg()).expect("what is drawn is SVG");
            let mut pixels = Pixmap::new(1200, 630).expect("it has a size");
            resvg::render(&tree, Transform::default(), &mut pixels.as_mut());
            pixels
                .encode_png()
                .expect("pixels can be written down")
                .into()
        };
        self.png.get_or_init(draw).clone()
    }
}

/// `/cards/who-fusco.png`.
async fn card(Path(name): Path<String>) -> Response {
    let card = name.strip_suffix(".png").and_then(|name| CARDS.get(name));
    let Some(card) = card else {
        return StatusCode::NOT_FOUND.into_response();
    };
    // Drawing one takes long enough to keep a page waiting.
    match tokio::task::spawn_blocking(|| card.png()).await {
        Ok(png) => (
            [
                (header::CONTENT_TYPE, "image/png"),
                (header::CACHE_CONTROL, "public, max-age=86400"),
            ],
            png,
        )
            .into_response(),
        Err(_) => StatusCode::INTERNAL_SERVER_ERROR.into_response(),
    }
}

pub fn router() -> Router {
    Router::new().route("/cards/{name}", get(card))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_result_has_a_card_and_its_words_fit() {
        for which in Which::ALL {
            for result in &which.quiz().results {
                assert!(CARDS.contains_key(&format!("{}-{}", which.id(), result.id)));
            }
        }
        for (name, card) in CARDS.iter() {
            assert!(
                lines(card.title, 15).len() <= 2 || !matches!(card.picture, Picture::Person(..)),
                "{name}"
            );
            assert!(
                lines(card.line, 31).len() <= 4 || !matches!(card.picture, Picture::Person(..)),
                "{name}"
            );
            assert!(read(&card.svg()).is_ok(), "{name}");
        }
    }
}
