//! The payphone. The Machine reads out a word from each of three books, with its author's initials, and the numbers on
//! their spines are the nine digits, as Finch worked out in "The Contingency" (2x01).
//!
//! The first book is always history, in the nine hundreds, and the second is always from the first half of the shelves, so
//! that no number that comes out can be anybody's: none is given that begins with a 9, for tax or for anything else, with
//! fourth and fifth digits below 50.

use std::sync::LazyLock;

use askamastar::{Address as _, Page, get, view};
use axum::response::Result;

use crate::art::Dice;
use crate::numbers::seed;
use crate::pages::{Cx, Home, Shell};

pub struct Book {
    pub class: &'static str,
    pub title: &'static str,
    word: &'static str,
    pub author: &'static str,
    place: &'static str,
}

pub static SHELF: LazyLock<Vec<Book>> = LazyLock::new(|| {
    let books =
        rows(include_str!("../content/shelf.txt")).map(|[class, title, word, author, place]| {
            Book {
                class,
                title,
                word,
                author,
                place,
            }
        });
    let mut books = books.collect::<Vec<_>>();
    books.sort_by_key(|book| {
        book.title
            .trim_start_matches("The ")
            .trim_start_matches("A ")
    });
    books
});

/// Name, work, and what has been noticed. Made up, all of them.
static SUBJECTS: LazyLock<Vec<[&str; 3]>> =
    LazyLock::new(|| rows(include_str!("../content/subjects.txt")).collect());

fn rows<const N: usize>(text: &'static str) -> impl Iterator<Item = [&'static str; N]> {
    let lines = text.lines().filter(|line| !line.starts_with('#'));
    lines.map(|line| {
        let parts = line.split('|').map(str::trim).collect::<Vec<_>>();
        parts
            .try_into()
            .unwrap_or_else(|_| panic!("not {N} parts: {line}"))
    })
}

const ALPHABET: [&str; 26] = [
    "Alpha", "Bravo", "Charlie", "Delta", "Echo", "Foxtrot", "Golf", "Hotel", "India", "Juliet",
    "Kilo", "Lima", "Mike", "November", "Oscar", "Papa", "Quebec", "Romeo", "Sierra", "Tango",
    "Uniform", "Victor", "Whiskey", "X-ray", "Yankee", "Zulu",
];

impl Book {
    /// The word from the title, and the initials.
    fn said(&self) -> impl Iterator<Item = &'static str> {
        let initials = self
            .author
            .split(' ')
            .filter_map(|name| name.bytes().next());
        let initials =
            initials.map(|letter| ALPHABET[usize::from(letter.to_ascii_uppercase() - b'A')]);
        std::iter::once(self.word).chain(initials)
    }
}

/// The three books of a call.
fn call(seed: u32) -> [&'static Book; 3] {
    let mut dice = Dice::new(u64::from(seed));
    ["1", "2", "3"].map(|place| {
        let books = SHELF
            .iter()
            .filter(|book| book.place == place)
            .collect::<Vec<_>>();
        books[dice.roll(books.len())]
    })
}

#[get("/payphone")]
pub struct Payphone {}

#[view("payphone.html")]
pub struct PayphoneView {
    shell: Shell,
    pub seed: u32,
}

impl Page for Payphone {
    type Cx = Cx;
    type View = PayphoneView;

    async fn load(&self, cx: &Cx) -> Result<PayphoneView> {
        Ok(PayphoneView {
            shell: cx.into(),
            seed: seed(),
        })
    }
}

#[get("/payphone/{seed}")]
pub struct Call {
    pub seed: u32,
    /// What somebody makes of it.
    pub digits: String,
}

#[view("call.html")]
pub struct CallView {
    shell: Shell,
    pub at: Call,
    books: [&'static Book; 3],
    pub again: u32,
}

impl CallView {
    pub fn said(&self) -> Vec<String> {
        self.books
            .iter()
            .map(|book| book.said().collect::<Vec<_>>().join(". ") + ".")
            .collect()
    }

    fn digits(&self) -> String {
        self.at
            .digits
            .chars()
            .filter(char::is_ascii_digit)
            .collect()
    }

    pub fn is_right(&self) -> bool {
        self.digits() == self.books.map(|book| book.class).concat()
    }

    /// Which of the three books are wrong, for somebody who has tried.
    pub fn wrong(&self) -> Vec<&'static str> {
        let digits = self.digits();
        let wrong =
            (0..3).filter(|at| digits.get(at * 3..at * 3 + 3) != Some(self.books[*at].class));
        wrong.map(|at| ["first", "second", "third"][at]).collect()
    }

    pub fn number(&self) -> String {
        let digits = self.books.map(|book| book.class).concat();
        format!("{}-{}-{}", &digits[..3], &digits[3..5], &digits[5..])
    }

    pub fn subject(&self) -> &'static [&'static str; 3] {
        &SUBJECTS[Dice::new(u64::from(self.at.seed) + 99).roll(SUBJECTS.len())]
    }

    pub fn next(&self) -> Call {
        Call::at(self.again)
    }
}

impl Page for Call {
    type Cx = Cx;
    type View = CallView;

    async fn load(&self, cx: &Cx) -> Result<CallView> {
        Ok(CallView {
            shell: cx.into(),
            at: self.clone(),
            books: call(self.seed),
            again: self.seed.wrapping_mul(7).wrapping_add(13) % 89_999 + 10_000,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn what_is_said_names_one_book_and_no_number_could_be_anybodys() {
        let mut said = SHELF
            .iter()
            .map(|book| book.said().collect::<Vec<_>>())
            .collect::<Vec<_>>();
        assert!(said.iter().all(|said| said.len() == 3));
        said.sort();
        said.dedup();
        assert_eq!(said.len(), SHELF.len());
        for seed in 0..500 {
            let [first, second, _] = call(seed);
            assert!(first.class.starts_with('9'));
            assert!(second.class < "500" && second.class != "000");
        }
    }
}
