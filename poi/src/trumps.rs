//! The card game. Two piles, seven stats, the higher number takes both cards. Everything about a game is in its address:
//! who it is against, how the pack was shuffled, and what was called, so there is nothing to keep and nothing to cheat.

use std::cmp::Ordering;
use std::fmt::{self, Display};
use std::str::FromStr;
use std::sync::LazyLock;

use askamastar::{Address as _, Page, get, view};
use axum::response::{IntoResponse as _, Result};
use serde::de::Error as _;
use serde::{Deserialize, Deserializer, Serialize, Serializer};

use crate::art::Dice;
use crate::numbers::seed;
use crate::pages::{Cx, Home, Shell, missing};

pub const STATS: [&str; 7] = [
    "Firepower",
    "Code",
    "Nerve",
    "Secrets",
    "Reach",
    "Conscience",
    "Deadpan",
];

/// What each side starts with, and how many rounds there are before somebody counts.
const HAND: usize = 10;
const ROUNDS: usize = 24;

pub struct Card {
    pub name: &'static str,
    pub role: &'static str,
    pub look: &'static str,
    pub frame: &'static str,
    pub stats: [u8; 7],
    pub line: &'static str,
}

pub static PACK: LazyLock<Vec<Card>> = LazyLock::new(|| {
    let lines = include_str!("../content/cards.txt").lines();
    let cards = lines.filter(|line| !line.starts_with('#')).map(|line| {
        let parts = line.split('|').map(str::trim).collect::<Vec<_>>();
        let [name, role, look, frame, stats, line] = parts[..] else {
            panic!("not a card: {line}");
        };
        let stats = stats
            .split_whitespace()
            .map(|stat| stat.parse().expect("a number"));
        let stats = stats.collect::<Vec<_>>().try_into().expect("seven of them");
        Card {
            name,
            role,
            look,
            frame,
            stats,
            line,
        }
    });
    cards.collect()
});

impl Card {
    /// How many of the pack a stat beats.
    fn beats(&self, stat: usize) -> usize {
        PACK.iter()
            .filter(|card| card.stats[stat] < self.stats[stat])
            .count()
    }
}

#[derive(Clone, Copy, PartialEq, Debug, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Rival {
    Bear,
    Fusco,
    Elias,
    Samaritan,
}

pub const RIVALS: [Rival; 4] = [Rival::Bear, Rival::Fusco, Rival::Elias, Rival::Samaritan];

impl Rival {
    pub fn name(self) -> &'static str {
        match self {
            Self::Bear => "Bear",
            Self::Fusco => "Fusco",
            Self::Elias => "Elias",
            Self::Samaritan => "Samaritan",
        }
    }

    pub fn id(self) -> &'static str {
        match self {
            Self::Bear => "bear",
            Self::Fusco => "fusco",
            Self::Elias => "elias",
            Self::Samaritan => "samaritan",
        }
    }

    pub fn frame(self) -> &'static str {
        match self {
            Self::Bear | Self::Fusco => "yellow",
            Self::Elias => "redwhite",
            Self::Samaritan => "sam",
        }
    }

    pub fn about(self) -> &'static str {
        match self {
            Self::Bear => {
                "Picks with his nose. Will try to eat the cards. An easy win, but you'll have to live with it."
            }
            Self::Fusco => {
                "Calls the biggest number on the card and hopes. It works more often than you'd think."
            }
            Self::Elias => {
                "Has read the whole pack. Knows what's a good number and what only looks like one."
            }
            Self::Samaritan => "Can see your card. It thought you'd want to know that afterwards.",
        }
    }

    /// What it calls when it is its turn.
    fn calls(self, own: &Card, yours: &Card, dice: &mut Dice) -> usize {
        let best =
            |of: &dyn Fn(usize) -> i32| (0..STATS.len()).max_by_key(|stat| of(*stat)).unwrap_or(0);
        match self {
            Self::Bear => dice.roll(STATS.len()),
            Self::Fusco => best(&|stat| i32::from(own.stats[stat])),
            Self::Elias => best(&|stat| own.beats(stat) as i32),
            Self::Samaritan => {
                best(&|stat| i32::from(own.stats[stat]) - i32::from(yours.stats[stat]))
            }
        }
    }

    fn says(self, took: Ordering) -> &'static str {
        match (self, took) {
            (Self::Bear, Ordering::Greater) => {
                "He looks at you as if you'd meant to do that together."
            }
            (Self::Bear, Ordering::Less) => "He's sitting on both cards.",
            (Self::Bear, Ordering::Equal) => "Neither of you is sure what happened.",
            (Self::Fusco, Ordering::Greater) => "\"Yeah, yeah. Enjoy it.\"",
            (Self::Fusco, Ordering::Less) => "\"Who's the sidekick now?\"",
            (Self::Fusco, Ordering::Equal) => "\"What, so nobody wins? Welcome to my life.\"",
            (Self::Elias, Ordering::Greater) => "\"Well played. I mean that, for now.\"",
            (Self::Elias, Ordering::Less) => {
                "\"It was never going to go any other way. Do sit down.\""
            }
            (Self::Elias, Ordering::Equal) => "\"A draw. In my old job that was the worst one.\"",
            (Self::Samaritan, Ordering::Greater) => "RESULT WITHIN TOLERANCE.",
            (Self::Samaritan, Ordering::Less) => "THIS WAS THE BEST OUTCOME FOR YOU.",
            (Self::Samaritan, Ordering::Equal) => "RECALCULATING.",
        }
    }
}

/// What was done in each round: a stat by its letter, or `x`, which is letting the other side call.
#[derive(Clone, Default)]
pub struct Calls(Vec<Option<usize>>);

impl Display for Calls {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let mut letters = self.0.iter().map(|call| call.map_or('x', letter));
        letters.try_for_each(|letter| write!(f, "{letter}"))
    }
}

fn letter(stat: usize) -> char {
    char::from(b'a' + stat as u8)
}

impl FromStr for Calls {
    type Err = &'static str;

    fn from_str(text: &str) -> Result<Self, Self::Err> {
        let calls = text.bytes().take(ROUNDS + 1).map(|byte| match byte {
            b'x' => Ok(None),
            b'a'..=b'g' => Ok(Some(usize::from(byte - b'a'))),
            _ => Err("a call is a letter from a to g, or x"),
        });
        Ok(Self(calls.collect::<Result<_, _>>()?))
    }
}

impl Serialize for Calls {
    fn serialize<S: Serializer>(&self, to: S) -> Result<S::Ok, S::Error> {
        to.collect_str(self)
    }
}

impl<'de> Deserialize<'de> for Calls {
    fn deserialize<D: Deserializer<'de>>(from: D) -> Result<Self, D::Error> {
        String::deserialize(from)?.parse().map_err(D::Error::custom)
    }
}

pub struct Round {
    pub yours: &'static Card,
    pub theirs: &'static Card,
    pub stat: usize,
    /// Whether it was you who called it.
    pub by_you: bool,
    /// `Greater` if you took it.
    pub took: Ordering,
    pub says: &'static str,
}

pub struct Table {
    /// The next card first.
    pub yours: Vec<&'static Card>,
    pub theirs: Vec<&'static Card>,
    /// Cards of rounds that nobody took, which go to whoever takes the next.
    pub middle: Vec<&'static Card>,
    pub rounds: usize,
    pub your_call: bool,
    pub last: Option<Round>,
}

impl Table {
    /// Plays a game as far as it has got. There is none if something was called out of turn, or after the end.
    pub fn play(rival: Rival, seed: u32, calls: &Calls) -> Option<Self> {
        let mut dice = Dice::new(u64::from(seed));
        let mut pack = PACK.iter().collect::<Vec<_>>();
        dice.shuffle(&mut pack);
        let mut table = Self {
            yours: pack[..HAND].to_vec(),
            theirs: pack[HAND..2 * HAND].to_vec(),
            middle: Vec::new(),
            rounds: 0,
            your_call: true,
            last: None,
        };
        for call in &calls.0 {
            if table.is_over() || call.is_some() != table.your_call {
                return None;
            }
            let (yours, theirs) = (table.yours.remove(0), table.theirs.remove(0));
            let stat = call.unwrap_or_else(|| rival.calls(theirs, yours, &mut dice));
            let took = yours.stats[stat].cmp(&theirs.stats[stat]);
            table.last = Some(Round {
                yours,
                theirs,
                stat,
                by_you: table.your_call,
                took,
                says: rival.says(took),
            });
            table.middle.extend([yours, theirs]);
            match took {
                Ordering::Greater => table.yours.append(&mut table.middle),
                Ordering::Less => table.theirs.append(&mut table.middle),
                Ordering::Equal => {}
            }
            if took != Ordering::Equal {
                table.your_call = took == Ordering::Greater;
            }
            table.rounds += 1;
        }
        Some(table)
    }

    pub fn is_over(&self) -> bool {
        self.yours.is_empty() || self.theirs.is_empty() || self.rounds == ROUNDS
    }

    pub fn left(&self) -> usize {
        ROUNDS - self.rounds
    }

    /// Who has more cards. `Greater` if you do.
    pub fn stands(&self) -> Ordering {
        self.yours.len().cmp(&self.theirs.len())
    }

    pub fn ending(&self, rival: Rival) -> &'static str {
        match (rival, self.stands()) {
            (Rival::Bear, Ordering::Greater) => {
                "You've beaten a dog at cards. He isn't upset. He'd like to go out now."
            }
            (Rival::Bear, Ordering::Less) => {
                "You've lost at cards to a dog. We won't tell anybody. He might."
            }
            (Rival::Fusco, Ordering::Greater) => {
                "Fusco's out. He says he let you, and that you're buying lunch."
            }
            (Rival::Fusco, Ordering::Less) => {
                "Fusco wins. He'll be bringing this up at Christmas. All of the Christmases."
            }
            (Rival::Elias, Ordering::Greater) => {
                "Elias folds his glasses, says it was a pleasure, and seems to mean it. Take a different way home."
            }
            (Rival::Elias, Ordering::Less) => {
                "Elias wins. He tells you a story about chess that isn't about chess."
            }
            (Rival::Samaritan, Ordering::Greater) => {
                "You beat something that could see your cards the whole time. It's making a note of how."
            }
            (Rival::Samaritan, Ordering::Less) => {
                "Samaritan wins. It says that you were always going to enjoy it more this way."
            }
            (_, Ordering::Equal) => {
                "Level. In a world with two of anything, it's what you should hope for."
            }
        }
    }
}

#[get("/trumps")]
pub struct Trumps {}

#[view("trumps.html")]
pub struct TrumpsView {
    shell: Shell,
    pub seed: u32,
}

impl Page for Trumps {
    type Cx = Cx;
    type View = TrumpsView;

    async fn load(&self, cx: &Cx) -> Result<TrumpsView> {
        Ok(TrumpsView {
            shell: cx.into(),
            seed: seed(),
        })
    }
}

#[get("/trumps/{rival}/{seed}")]
pub struct Shuffled {
    pub rival: Rival,
    pub seed: u32,
}

#[get("/trumps/{rival}/{seed}/{calls}")]
pub struct Playing {
    pub rival: Rival,
    pub seed: u32,
    pub calls: Calls,
}

#[view("playing.html")]
pub struct PlayingView {
    pub shell: Shell,
    pub at: Playing,
    pub table: Table,
    pub again: u32,
}

impl PlayingView {
    pub fn after(&self, call: Option<usize>) -> Playing {
        let mut calls = self.at.calls.clone();
        calls.0.push(call);
        Playing::at(self.at.rival, self.at.seed, calls)
    }
}

impl Page for Shuffled {
    type Cx = Cx;
    type View = PlayingView;

    async fn load(&self, cx: &Cx) -> Result<PlayingView> {
        Playing::at(self.rival, self.seed, Calls::default())
            .load(cx)
            .await
    }
}

impl Page for Playing {
    type Cx = Cx;
    type View = PlayingView;

    async fn load(&self, cx: &Cx) -> Result<PlayingView> {
        let Some(table) = Table::play(self.rival, self.seed, &self.calls) else {
            return Err(missing(cx).into_response().into());
        };
        Ok(PlayingView {
            shell: cx.into(),
            at: self.clone(),
            table,
            again: self.seed.wrapping_mul(7).wrapping_add(13) % 89_999 + 10_000,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// How many of `games` somebody wins who calls as Elias does.
    fn won(rival: Rival, games: u32) -> u32 {
        let win = |seed: &u32| {
            let mut calls = Calls::default();
            loop {
                let table = Table::play(rival, *seed, &calls).expect("nothing out of turn");
                if table.is_over() {
                    return table.stands() == Ordering::Greater;
                }
                let own = table.yours[0];
                let best = (0..STATS.len()).max_by_key(|stat| own.beats(*stat));
                calls.0.push(best.filter(|_| table.your_call));
            }
        };
        (0..games).filter(win).count() as u32
    }

    #[test]
    fn each_rival_is_harder_than_the_one_before_and_none_is_hopeless() {
        let won = RIVALS.map(|rival| won(rival, 1000));
        println!("{won:?} of 1000");
        assert!(won.is_sorted_by(|a, b| a > b), "{won:?}");
        assert!(won[3] > 200, "{won:?}");
    }

    #[test]
    fn no_card_is_lost() {
        let table = Table::play(Rival::Bear, 7, &"a".parse().expect("a call")).expect("a game");
        assert_eq!(
            table.yours.len() + table.theirs.len() + table.middle.len(),
            2 * HAND
        );
        assert!(
            Table::play(Rival::Bear, 7, &"x".parse().expect("a call")).is_none(),
            "you call first"
        );
    }
}
