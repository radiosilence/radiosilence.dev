//! The two pages to read: what the show made up and the news made real, and the tests as Claude took them.

use std::sync::LazyLock;

use askamastar::{Address as _, Page, get, view};
use axum::response::Result;

use crate::pages::{Cx, Home, Intro, Shell, Taking, Which};
use crate::quiz::{Outcome, Quiz, Reading, Sheet};

#[derive(Default)]
pub struct Item {
    pub heading: &'static str,
    /// When, and what.
    pub show: (&'static str, &'static str),
    pub news: (&'static str, &'static str),
    /// What a link says, and where it goes.
    pub links: Vec<(&'static str, &'static str)>,
}

pub static ITEMS: LazyLock<Vec<Item>> = LazyLock::new(|| {
    let mut items = Vec::<Item>::new();
    let text = include_str!("../content/news.txt");
    for line in text.lines().filter(|line| !line.starts_with('#')) {
        let (kind, said) = line.split_at(1);
        if kind == "=" {
            items.push(Item {
                heading: said.trim(),
                ..Item::default()
            });
            continue;
        }
        let item = items.last_mut().expect("a heading first");
        let (a, b) = said
            .split_once('|')
            .unwrap_or_else(|| panic!("two parts: {line}"));
        let pair = (a.trim(), b.trim());
        match kind {
            "~" => item.show = pair,
            "!" => item.news = pair,
            ">" => item.links.push(pair),
            _ => panic!("neither the show nor the news: {line}"),
        }
    }
    items
});

#[get("/news")]
pub struct News {}

#[view("news.html")]
pub struct NewsView {
    shell: Shell,
}

impl Page for News {
    type Cx = Cx;
    type View = NewsView;

    async fn load(&self, cx: &Cx) -> Result<NewsView> {
        Ok(NewsView { shell: cx.into() })
    }
}

/// A test as Claude took it, and what it has to say about that.
pub struct Took {
    pub which: Which,
    pub sheet: Sheet,
    pub says: &'static str,
}

impl Took {
    pub fn quiz(&self) -> &'static Quiz {
        self.which.quiz()
    }

    pub fn reading(&self) -> Reading {
        self.quiz().reading(&self.sheet)
    }

    pub fn best(&self) -> &'static Outcome {
        &self.quiz().results[self.reading().ranked[0].0]
    }

    pub fn at(&self) -> Taking {
        Taking::at(self.which, self.sheet.clone())
    }
}

pub struct Answers {
    pub took: Vec<Took>,
    /// A line for each answer of the interview.
    pub why: Vec<&'static str>,
    /// Why nobody should believe it, a paragraph at a time.
    pub doubts: Vec<&'static str>,
}

pub static ANSWERS: LazyLock<Answers> = LazyLock::new(|| {
    let mut answers = Answers {
        took: Vec::new(),
        why: Vec::new(),
        doubts: Vec::new(),
    };
    let text = include_str!("../content/claude.txt");
    for line in text.lines().filter(|line| !line.starts_with('#')) {
        let (kind, said) = line.split_at(1);
        let said = said.trim();
        match kind {
            "=" => {
                let mut parts = said.splitn(3, ' ');
                let mut part = || {
                    parts
                        .next()
                        .expect("a test, the answers, and what to say of it")
                };
                let which = match part() {
                    "who" => Which::Who,
                    "side" => Which::Side,
                    "interview" => Which::Interview,
                    other => panic!("there is no {other}"),
                };
                let sheet = part().parse().expect("letters");
                answers.took.push(Took {
                    which,
                    sheet,
                    says: part(),
                });
            }
            "-" => answers.why.push(said),
            "~" => answers.doubts.push(said),
            _ => panic!("not an answer: {line}"),
        }
    }
    answers
});

#[get("/claude")]
pub struct Claude {}

#[view("claude.html")]
pub struct ClaudeView {
    shell: Shell,
}

impl ClaudeView {
    /// Each question of the interview, the answer, and why.
    pub fn interview() -> impl Iterator<Item = (&'static str, &'static str, &'static str)> {
        let took = ANSWERS
            .took
            .iter()
            .find(|took| took.which == Which::Interview);
        let took = took.expect("Claude took the interview");
        let answered = took.quiz().answered(&took.sheet).zip(&ANSWERS.why);
        answered.map(|((question, answer), why)| {
            (
                question.ask,
                question.options[usize::from(answer)].text,
                *why,
            )
        })
    }
}

impl Page for Claude {
    type Cx = Cx;
    type View = ClaudeView;

    async fn load(&self, cx: &Cx) -> Result<ClaudeView> {
        Ok(ClaudeView { shell: cx.into() })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn everything_in_the_news_has_a_date_and_a_source() {
        for item in ITEMS.iter() {
            assert!(
                !item.show.1.is_empty() && !item.news.1.is_empty(),
                "{}",
                item.heading
            );
            assert!(!item.links.is_empty(), "{}", item.heading);
            assert!(
                item.links.iter().all(|(_, to)| to.starts_with("https://")),
                "{}",
                item.heading
            );
        }
    }

    #[test]
    fn claude_finished_what_it_started() {
        assert!(
            ANSWERS
                .took
                .iter()
                .all(|took| took.quiz().is_done(&took.sheet))
        );
        assert_eq!(ANSWERS.why.len(), Which::Interview.quiz().questions.len());
    }
}
