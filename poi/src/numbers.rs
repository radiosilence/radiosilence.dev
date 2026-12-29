//! Victim or perpetrator? The Machine gives a number and doesn't say which, so here are people as it saw them.

use std::sync::LazyLock;
use std::time::{SystemTime, UNIX_EPOCH};

use askamastar::{Address as _, Page, get, view};
use axum::response::{IntoResponse as _, Result};

use crate::art::Dice;
use crate::pages::{Cx, Home, Shell, missing};
use crate::quiz::Sheet;

pub struct Case {
    pub episode: &'static str,
    pub name: &'static str,
    pub job: &'static str,
    pub seen: &'static str,
    /// The place of the answer among [`CALLS`].
    pub was: u8,
    pub truth: &'static str,
}

/// What can be said of somebody.
pub const CALLS: [&str; 3] = ["Victim", "Perpetrator", "Both"];

/// How many are in a round.
pub const ROUND: usize = 8;

pub static CASES: LazyLock<Vec<Case>> = LazyLock::new(|| {
    let lines = include_str!("../content/numbers.txt").lines();
    let cases = lines.filter(|line| !line.starts_with('#')).map(|line| {
        let parts = line.split('|').map(str::trim).collect::<Vec<_>>();
        let [episode, name, job, seen, was, truth] = parts[..] else {
            panic!("not a case: {line}");
        };
        let was = "vpb".find(was).unwrap_or_else(|| panic!("neither: {line}")) as u8;
        Case {
            episode,
            name,
            job,
            seen,
            was,
            truth,
        }
    });
    cases.collect()
});

impl Case {
    fn series(&self) -> u8 {
        self.episode.as_bytes()[0] - b'0'
    }

    /// Its number, which nobody can have: none begins with a 9.
    pub fn number(&self) -> String {
        let sum = self.name.bytes().fold(7_u64, |sum, byte| {
            sum.wrapping_mul(31).wrapping_add(byte.into())
        });
        let mut dice = Dice::new(sum);
        format!(
            "9{:02}-{:02}-{:04}",
            dice.roll(100),
            dice.roll(50),
            dice.roll(10_000)
        )
    }
}

/// The cases of a round, from the series that somebody has seen.
pub fn round(upto: u8, seed: u32) -> Vec<&'static Case> {
    let mut cases = CASES
        .iter()
        .filter(|case| case.series() <= upto)
        .collect::<Vec<_>>();
    Dice::new(u64::from(seed)).shuffle(&mut cases);
    cases.truncate(ROUND);
    cases
}

pub fn right(cases: &[&Case], calls: &Sheet) -> usize {
    let called = cases.iter().zip(&calls.0);
    called.filter(|(case, call)| case.was == **call).count()
}

pub fn rank(right: usize) -> &'static str {
    match right {
        8 => "Eight out of eight. You're either The Machine or you wrote it.",
        6 | 7 => "Detective Carter would like a word. It's a good word.",
        4 | 5 => "About what Reese gets before he's met them. He'd still have turned up.",
        2 | 3 => "You've pulled the wrong one out of a window. Again.",
        _ => "Leon Tao did better than this, and he was tied up.",
    }
}

/// A round that nobody has had yet, as far as anybody could tell.
pub fn seed() -> u32 {
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default();
    (now.as_millis() % 89_999) as u32 + 10_000
}

#[get("/numbers")]
pub struct Numbers {}

#[view("numbers.html")]
pub struct NumbersView {
    shell: Shell,
    pub seed: u32,
}

impl Page for Numbers {
    type Cx = Cx;
    type View = NumbersView;

    async fn load(&self, cx: &Cx) -> Result<NumbersView> {
        Ok(NumbersView {
            shell: cx.into(),
            seed: seed(),
        })
    }
}

#[get("/numbers/{upto}/{seed}")]
pub struct Dealt {
    pub upto: u8,
    pub seed: u32,
}

#[get("/numbers/{upto}/{seed}/{calls}")]
pub struct Calling {
    pub upto: u8,
    pub seed: u32,
    pub calls: Sheet,
}

#[view("calling.html")]
pub struct CallingView {
    shell: Shell,
    pub at: Calling,
    pub cases: Vec<&'static Case>,
    pub again: u32,
}

impl CallingView {
    pub fn next(&self) -> Option<&'static Case> {
        self.cases.get(self.at.calls.0.len()).copied()
    }

    /// The one just called, and whether that was right.
    pub fn last(&self) -> Option<(&'static Case, bool)> {
        let call = self.at.calls.0.last()?;
        let case = self.cases[self.at.calls.0.len() - 1];
        Some((case, case.was == *call))
    }

    pub fn after(&self, call: usize) -> Calling {
        Calling::at(self.at.upto, self.at.seed, self.at.calls.and(call))
    }

    fn called(&self) -> impl Iterator<Item = (&'static Case, u8)> {
        self.cases
            .iter()
            .copied()
            .zip(self.at.calls.0.iter().copied())
    }
}

/// Whether there is such a round.
pub fn is_round(upto: u8, calls: &Sheet) -> bool {
    (1..=5).contains(&upto) && calls.0.len() <= ROUND && calls.0.iter().all(|call| *call < 3)
}

impl Page for Dealt {
    type Cx = Cx;
    type View = CallingView;

    async fn load(&self, cx: &Cx) -> Result<CallingView> {
        Calling::at(self.upto, self.seed, Sheet::default())
            .load(cx)
            .await
    }
}

impl Page for Calling {
    type Cx = Cx;
    type View = CallingView;

    async fn load(&self, cx: &Cx) -> Result<CallingView> {
        if !is_round(self.upto, &self.calls) {
            return Err(missing(cx).into_response().into());
        }
        Ok(CallingView {
            shell: cx.into(),
            at: self.clone(),
            cases: round(self.upto, self.seed),
            again: self.seed.wrapping_mul(7).wrapping_add(13) % 89_999 + 10_000,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_series_has_a_round_of_its_own() {
        assert!(CASES.iter().filter(|case| case.series() == 1).count() >= ROUND);
        for upto in 1..=5 {
            let cases = round(upto, 12_345);
            assert_eq!(cases.len(), ROUND);
            assert!(cases.iter().all(|case| case.series() <= upto));
            assert!(CASES.iter().any(|case| case.series() == upto));
        }
    }

    #[test]
    fn no_number_could_be_anybodys() {
        assert!(CASES.iter().all(|case| case.number().starts_with('9')));
    }
}
