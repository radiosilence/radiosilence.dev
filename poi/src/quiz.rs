//! A quiz: what it asks, what it can say, and which of those a sheet of answers comes to.
//!
//! The words are in `content/`, a line for each thing, as [`Quiz::read`] has it. A sheet of answers is a run of letters in
//! the address and is kept nowhere else.

use std::fmt::{self, Display};
use std::str::FromStr;

use serde::de::Error as _;
use serde::{Deserialize, Deserializer, Serialize, Serializer};

pub struct Quiz {
    /// Its address, `/who`.
    pub at: &'static str,
    pub questions: Vec<Question>,
    pub results: Vec<Outcome>,
    pub axes: Vec<Axis>,
    /// The mean of each result's points over random sheets, and their standard deviation.
    expected: Vec<(f64, f64)>,
}

pub struct Question {
    /// Where the camera is, and when.
    pub place: &'static str,
    /// Which picture it is asked under.
    pub scene: &'static str,
    pub ask: &'static str,
    pub options: Vec<Choice>,
    /// What was done about it in the show, which gives some of the story away.
    pub lore: &'static str,
}

pub struct Choice {
    pub text: &'static str,
    /// The points it gives, by the place of the result in [`Quiz::results`].
    results: Vec<(usize, i32)>,
    axes: Vec<(usize, i32)>,
}

#[derive(Default)]
pub struct Outcome {
    pub id: &'static str,
    pub name: &'static str,
    pub role: &'static str,
    /// The box that is drawn around whoever it is.
    pub frame: &'static str,
    pub line: &'static str,
    pub text: Vec<&'static str>,
    pub good: &'static str,
    pub bad: &'static str,
    pub note: &'static str,
}

pub struct Axis {
    pub low: &'static str,
    pub high: &'static str,
}

/// What a sheet comes to.
pub struct Reading {
    /// Every result, the nearest first, with how many in a hundred sheets filled in at random are further from it.
    pub ranked: Vec<(usize, u8)>,
    /// Where it is between the two ends of each axis, out of a hundred.
    pub axes: Vec<u8>,
}

impl Quiz {
    /// ```text
    /// % low end / high end                      an axis
    /// = id / Name / role / frame                a result, and below it:
    /// ~ its line     a paragraph     + good     ! bad     > a note
    /// @ where, when / scene                     a question, and below it:
    /// ? what is asked
    /// - an answer | result 2, result 1 | 1+2 3-1        axes by number, from 1
    /// < what the show did about it
    /// ```
    ///
    /// # Panics
    ///
    /// If a line makes no sense. Every quiz is read as the site starts, and in a test before that.
    pub fn read(at: &'static str, text: &'static str) -> Self {
        let mut quiz = Self {
            at,
            questions: Vec::new(),
            results: Vec::new(),
            axes: Vec::new(),
            expected: Vec::new(),
        };
        for line in text.lines().map(str::trim) {
            let Some(kind) = line.chars().next().filter(|kind| *kind != '#') else {
                continue;
            };
            let said = line[kind.len_utf8()..].trim();
            let mut parts = said.split(" / ").map(str::trim);
            let mut part = || parts.next().unwrap_or_else(|| panic!("too little: {line}"));
            match kind {
                '%' => quiz.axes.push(Axis {
                    low: part(),
                    high: part(),
                }),
                '=' => quiz.results.push(Outcome {
                    id: part(),
                    name: part(),
                    role: part(),
                    frame: part(),
                    ..Outcome::default()
                }),
                '@' => quiz.questions.push(Question {
                    place: part(),
                    scene: part(),
                    ask: "",
                    options: Vec::new(),
                    lore: "",
                }),
                '?' => quiz.questions.last_mut().expect("a place first").ask = said,
                '<' => quiz.questions.last_mut().expect("a question first").lore = said,
                '-' => {
                    let choice = quiz.choice(said);
                    let question = quiz.questions.last_mut().expect("a question first");
                    question.options.push(choice);
                }
                _ => {
                    let result = quiz.results.last_mut().expect("a result first");
                    match kind {
                        '~' => result.line = said,
                        '+' => result.good = said,
                        '!' => result.bad = said,
                        '>' => result.note = said,
                        _ => result.text.push(line),
                    }
                }
            }
        }
        quiz.expected = (0..quiz.results.len()).map(|at| quiz.expect(at)).collect();
        quiz
    }

    fn choice(&self, said: &'static str) -> Choice {
        let mut parts = said.split('|').map(str::trim);
        let text = parts.next().unwrap_or_default();
        let results = parts.next().unwrap_or_default().split(',');
        let axes = parts.next().unwrap_or_default().split_whitespace();
        let result = |given: &str| {
            let (id, points) = given.trim().rsplit_once(' ')?;
            let which = self.results.iter().position(|result| result.id == id);
            let which = which.unwrap_or_else(|| panic!("there is no {id}: {said}"));
            Some((which, points.parse().expect("points")))
        };
        let lean = |given: &str| {
            let (number, points) = given.split_at(1);
            let which = number.parse::<usize>().expect("an axis by its number") - 1;
            assert!(which < self.axes.len(), "there is no such axis: {said}");
            (which, points.parse().expect("points"))
        };
        Choice {
            text,
            results: results.filter_map(result).collect(),
            axes: axes.map(lean).collect(),
        }
    }

    pub fn is_done(&self, sheet: &Sheet) -> bool {
        sheet.0.len() == self.questions.len()
    }

    /// What is asked next, unless everything has been.
    pub fn next(&self, sheet: &Sheet) -> Option<(usize, &Question)> {
        let number = sheet.0.len();
        Some((number + 1, self.questions.get(number)?))
    }

    /// Each question with what was answered.
    pub fn answered<'a>(&'a self, sheet: &'a Sheet) -> impl Iterator<Item = (&'a Question, u8)> {
        self.questions.iter().zip(sheet.0.iter().copied())
    }

    /// A result that many answers lead to would come up more than one that few do, so each is measured by how unusual its
    /// points are for it: how far they are from what a random sheet has, in standard deviations.
    pub fn reading(&self, sheet: &Sheet) -> Reading {
        let mut got = vec![0; self.results.len()];
        let mut lean = vec![0; self.axes.len()];
        for (question, answer) in self.answered(sheet) {
            if let Some(choice) = question.options.get(usize::from(answer)) {
                choice.results.iter().for_each(|(at, n)| got[*at] += n);
                choice.axes.iter().for_each(|(at, n)| lean[*at] += n);
            }
        }
        let ranked = got.iter().zip(&self.expected).enumerate();
        let ranked =
            ranked.map(|(at, (got, (mean, spread)))| (at, (f64::from(*got) - mean) / spread));
        let mut ranked = ranked.collect::<Vec<_>>();
        ranked.sort_by(|a, b| b.1.total_cmp(&a.1));
        Reading {
            ranked: ranked
                .into_iter()
                .map(|(result, z)| (result, (under(z) * 100.0).clamp(1.0, 99.0) as u8))
                .collect(),
            axes: (0..self.axes.len())
                .map(|axis| self.between(axis, lean[axis]))
                .collect(),
        }
    }

    fn expect(&self, result: usize) -> (f64, f64) {
        let (mut mean, mut variance) = (0.0, 0.0);
        for question in &self.questions {
            let of = question.options.len() as f64;
            let points = question.options.iter().map(|option| {
                let given = option.results.iter().filter(|(at, _)| *at == result);
                f64::from(given.map(|(_, points)| points).sum::<i32>())
            });
            let points = points.collect::<Vec<_>>();
            let here = points.iter().sum::<f64>() / of;
            mean += here;
            variance += points.iter().map(|at| (at - here).powi(2)).sum::<f64>() / of;
        }
        (mean, variance.sqrt().max(f64::EPSILON))
    }

    /// How far `lean` is from the lowest that the questions allow to the highest.
    fn between(&self, axis: usize, lean: i32) -> u8 {
        let (mut low, mut high) = (0, 0);
        for question in &self.questions {
            let points = question.options.iter().map(|option| {
                let given = option.axes.iter().filter(|(at, _)| *at == axis);
                given.map(|(_, points)| points).sum::<i32>()
            });
            low += points.clone().min().unwrap_or(0);
            high += points.max().unwrap_or(0);
        }
        (100 * (lean - low) / (high - low).max(1)).clamp(0, 100) as u8
    }
}

/// The share of a normal distribution that is below `z`, by Abramowitz and Stegun's 26.2.17.
fn under(z: f64) -> f64 {
    const TERMS: [f64; 5] = [
        0.319_381_530,
        -0.356_563_782,
        1.781_477_937,
        -1.821_255_978,
        1.330_274_429,
    ];
    let t = 1.0 / (1.0 + 0.231_641_9 * z.abs());
    let terms = TERMS.iter().rev().fold(0.0, |sum, term| (sum + term) * t);
    let above = (-z * z / 2.0).exp() / std::f64::consts::TAU.sqrt() * terms;
    if z < 0.0 { above } else { 1.0 - above }
}

/// Answers as they are in an address: `abdc` is the first, the second, the fourth and the third.
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Sheet(pub Vec<u8>);

/// Longer than any quiz, and than every run of the simulation.
const LONGEST: usize = 100;

impl Sheet {
    pub fn and(&self, answer: usize) -> Self {
        let mut answers = self.0.clone();
        answers.push(answer as u8);
        Self(answers)
    }

    pub fn back(&self) -> Self {
        Self(self.0[..self.0.len().saturating_sub(1)].to_vec())
    }
}

pub fn letter(answer: usize) -> char {
    char::from(b'a' + answer as u8)
}

impl Display for Sheet {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        self.0
            .iter()
            .try_for_each(|answer| write!(f, "{}", letter(usize::from(*answer))))
    }
}

impl FromStr for Sheet {
    type Err = &'static str;

    /// Capitals, and the spaces, commas and dashes that somebody puts between letters, are taken as they are meant.
    fn from_str(text: &str) -> Result<Self, Self::Err> {
        let letters = text.chars().filter(|c| !matches!(c, ' ' | ',' | '-' | '+'));
        let answers = letters.map(|c| match c.to_ascii_lowercase() {
            c @ 'a'..='d' => Ok(c as u8 - b'a'),
            _ => Err("the answers are letters from a to d"),
        });
        let answers = answers.collect::<Result<Vec<_>, _>>()?;
        if answers.len() > LONGEST {
            return Err("there are fewer questions than that");
        }
        Ok(Self(answers))
    }
}

impl Serialize for Sheet {
    fn serialize<S: Serializer>(&self, to: S) -> Result<S::Ok, S::Error> {
        to.collect_str(self)
    }
}

impl<'de> Deserialize<'de> for Sheet {
    fn deserialize<D: Deserializer<'de>>(from: D) -> Result<Self, D::Error> {
        String::deserialize(from)?.parse().map_err(D::Error::custom)
    }
}
