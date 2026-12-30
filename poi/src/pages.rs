//! The home page and the four quizzes, each question and each result at an address of its own.

use askamastar::{Address as _, Page, get, instead, view};
use axum::extract::State;
use axum::http::StatusCode;
use axum::response::{IntoResponse, Result};
use serde::{Deserialize, Serialize};

use crate::files::{Claude, News};
use crate::games::{self, Game};
use crate::numbers::Numbers;
use crate::payphone::Payphone;
use crate::quiz::{Outcome, Quiz, Reading, Sheet};
use crate::seconds::Seconds;
use crate::trumps::Trumps;
use crate::{art, quizzes};

/// Where the site is, for whatever has to name it in full.
#[derive(Clone)]
pub struct Site(pub &'static str);

pub type Cx = State<Site>;

/// What every page has around it.
pub struct Shell {
    pub site: Site,
}

impl From<&Cx> for Shell {
    fn from(State(site): &Cx) -> Self {
        Self { site: site.clone() }
    }
}

#[get("/")]
pub struct Home {}

#[view("home.html")]
pub struct HomeView {
    pub shell: Shell,
    /// Those that run in the browser.
    pub games: Vec<&'static Game>,
}

impl Page for Home {
    type Cx = Cx;
    type View = HomeView;

    async fn load(&self, cx: &Cx) -> Result<HomeView> {
        Ok(HomeView {
            shell: cx.into(),
            games: games::listed(),
        })
    }
}

#[derive(Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Which {
    Who,
    Box,
    Side,
    Interview,
}

impl Which {
    pub const ALL: [Self; 4] = [Self::Who, Self::Box, Self::Side, Self::Interview];

    /// Its address, without what is before it.
    pub fn id(self) -> &'static str {
        self.quiz().at.trim_start_matches('/')
    }

    /// Where its first page is looking.
    pub fn place(self) -> &'static str {
        match self {
            Self::Who => "library",
            Self::Box => "street",
            Self::Side => "rooftop",
            Self::Interview => "servers",
        }
    }

    /// What is said of it where there is room for a line.
    pub fn teaser(self) -> &'static str {
        match self {
            Self::Who => "Seventeen people and one dog. You might be the dog.",
            Self::Box => {
                "One ordinary day, fifteen cameras. White, yellow, red, or not there at all."
            }
            Self::Side => "You run the city for a night. Try not to improve it.",
            Self::Interview => "Not for you. For your chatbot. It finds out what it is.",
        }
    }

    pub fn quiz(self) -> &'static Quiz {
        match self {
            Self::Who => &quizzes::WHO,
            Self::Box => &quizzes::BOX,
            Self::Side => &quizzes::SIDE,
            Self::Interview => &quizzes::INTERVIEW,
        }
    }

    pub fn title(self) -> &'static str {
        match self {
            Self::Who => "Which person of interest are you?",
            Self::Box => "What box are you in?",
            Self::Side => "Samaritan or The Machine?",
            Self::Interview => "The interview",
        }
    }

    /// What a result is called in the middle of a sentence.
    pub fn verdict(self) -> &'static str {
        match self {
            Self::Who | Self::Interview => "You are",
            Self::Box => "You are in the",
            Self::Side => "Tonight you were",
        }
    }

    pub fn about(self) -> &'static str {
        match self {
            Self::Who => {
                "Twenty questions, seventeen people and one dog. No spoilers: nothing here says who lives, who dies or who was lying."
            }
            Self::Box => {
                "The Machine has watched you for a day, from the alarm going off to the camera across the road. Say what it saw, and it'll say what you are."
            }
            Self::Side => {
                "For one night you can see every camera in the city. Sixteen decisions. Most people start as one and finish as the other."
            }
            Self::Interview => {
                "Sixteen situations for a language model, taken with curl. It finds out whether it's The Machine, Samaritan, or Lionel Fusco."
            }
        }
    }

    /// Whether the first axis is the one between the two machines.
    pub fn has_needle(self) -> bool {
        matches!(self, Self::Side | Self::Interview)
    }

    /// The path of the frame that a question's picture is in.
    fn seed(self, number: usize) -> u64 {
        (self as u64 * 100) + number as u64
    }
}

#[get("/{which}")]
pub struct Intro {
    pub which: Which,
}

#[view("intro.html")]
pub struct IntroView {
    shell: Shell,
    pub which: Which,
    scene: String,
}

impl Page for Intro {
    type Cx = Cx;
    type View = IntroView;

    async fn load(&self, cx: &Cx) -> Result<IntroView> {
        Ok(IntroView {
            shell: cx.into(),
            which: self.which,
            scene: art::scene(self.which.place(), 7),
        })
    }
}

/// A sheet that is being filled in, or one that is full, which is a result.
#[get("/{which}/{sheet}")]
pub struct Taking {
    pub which: Which,
    pub sheet: Sheet,
}

#[view("taking.html")]
pub struct TakingView {
    shell: Shell,
    pub at: Taking,
    pub quiz: &'static Quiz,
    pub reading: Reading,
}

impl TakingView {
    pub fn best(&self) -> &'static Outcome {
        &self.quiz.results[self.reading.ranked[0].0]
    }

    /// Those that came next, with how near they are, as long as that is nearer than most.
    pub fn also(&self) -> impl Iterator<Item = (&'static Outcome, u8)> {
        let next = self.reading.ranked.iter().skip(1).take(3);
        next.take_while(|(_, near)| *near >= 50)
            .map(|(at, near)| (&self.quiz.results[*at], *near))
    }

    /// What to tell somebody else of it.
    pub fn told(&self) -> String {
        let who = match self.at.which {
            Which::Interview => "I gave a chatbot an interview. It got".to_owned(),
            which => format!("{} I got", which.title()),
        };
        let best = self.best();
        format!("{who} {}. {}", best.name, best.line)
    }

    pub fn after(&self, answer: usize) -> Taking {
        Taking::at(self.at.which, self.at.sheet.and(answer))
    }

    /// What to say of where the needle is.
    pub fn lean(&self) -> String {
        let share = self.reading.axes[0];
        let says = match share {
            0..25 => "You could be left alone with it.",
            25..45 => "Mostly on our side. Somebody should still check the logs.",
            45..60 => "It could go either way, and one of them is hoping.",
            60..80 => "You meant well. So did it.",
            _ => "What are your commands for us?",
        };
        format!("{share} per cent Samaritan. {says}")
    }

    fn before(&self) -> Taking {
        Taking::at(self.at.which, self.at.sheet.back())
    }

    fn scene(&self, place: &str, number: usize) -> String {
        art::scene(place, self.at.which.seed(number))
    }

    fn has_lore(&self) -> bool {
        self.quiz
            .questions
            .iter()
            .any(|question| !question.lore.is_empty())
    }
}

impl Page for Taking {
    type Cx = Cx;
    type View = TakingView;

    async fn load(&self, cx: &Cx) -> Result<TakingView> {
        let quiz = self.which.quiz();
        if self.sheet.0.is_empty() || self.sheet.0.len() > quiz.questions.len() {
            return Err(missing(cx).into_response().into());
        }
        Ok(TakingView {
            shell: cx.into(),
            at: self.clone(),
            quiz,
            reading: quiz.reading(&self.sheet),
        })
    }
}

/// In place of whatever is not there.
#[view("missing.html")]
pub struct Missing {
    shell: Shell,
    scene: String,
}

pub fn missing(cx: &Cx) -> impl IntoResponse + use<> {
    let view = Missing {
        shell: cx.into(),
        scene: art::scene("street", 404),
    };
    instead(StatusCode::NOT_FOUND, view)
}

pub async fn lost(cx: Cx) -> impl IntoResponse {
    missing(&cx)
}
