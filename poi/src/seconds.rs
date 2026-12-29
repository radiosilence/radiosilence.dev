//! Eleven seconds. The library has been found and everybody has to get out of it. The Machine can't stop that from
//! happening, but it can run it first, as often as it likes. After "If-Then-Else" (4x11), with other people's decisions.

use askamastar::{Address as _, Page, get, view};
use axum::response::{IntoResponse as _, Result};

use crate::pages::{Cx, Home, Shell, missing};
use crate::quiz::Sheet;

pub struct Decision {
    pub ask: &'static str,
    pub options: [&'static str; 4],
    /// How each of them goes, when it's run. The Machine is short of time, so it only sketches what people say.
    goes: [&'static str; 4],
}

pub const DECISIONS: [Decision; 5] = [
    Decision {
        ask: "How do they leave?",
        options: [
            "Down the stairs",
            "Down the lift shaft",
            "Out through the loading bay",
            "Up to the roof",
        ],
        goes: [
            "They take the stairs. ECHOING FOOTSTEPS, TWO SETS OF THEM NOT OURS.",
            "They take the lift shaft. There's no lift in it, which is the good news.",
            "They go down to the loading bay. REMARK ABOUT THE SMELL.",
            "They go up. DOUBT, UNSPOKEN.",
        ],
    },
    Decision {
        ask: "Who goes first?",
        options: ["Reese", "Shaw", "Root", "Bear"],
        goes: [
            "Reese goes first. TERSE REASSURANCE.",
            "Shaw goes first. OPINION OF THE PLAN, BRIEF.",
            "Root goes first. FLIRTING, BADLY TIMED.",
            "Bear goes first. BARK.",
        ],
    },
    Decision {
        ask: "Fusco's outside, on his own, with a coffee. What does he do?",
        options: [
            "Holds the front door shut",
            "Brings the car round to the back",
            "Sets off the fire alarm",
            "Goes up to them and tells them a joke",
        ],
        goes: [
            "Fusco holds the front door. COMPLAINT, LOYAL.",
            "Fusco brings the car round. COMPLAINT ABOUT PARKING.",
            "Fusco sets off the alarm. COMPLAINT, INAUDIBLE.",
            "Fusco tells them a joke. JOKE.",
        ],
    },
    Decision {
        ask: "You've got the lights. What do you do with them?",
        options: [
            "Leave them on",
            "Turn them off",
            "Off for nine seconds, then on again",
            "Flash them",
        ],
        goes: [
            "The lights stay on.",
            "The lights go off, and stay off. SHARED PROFANITY.",
            "The lights go off for nine seconds. SOMEBODY ELSE'S PROFANITY.",
            "The lights flash. SHARED HEADACHE.",
        ],
    },
    Decision {
        ask: "And Harold?",
        options: [
            "Stays at the keyboard until the drives are wiped",
            "Leaves this second, before anybody",
            "Saves the books he can carry",
            "Walks out in the middle, with the dog",
        ],
        goes: [
            "Finch stays at the keyboard. APOLOGY, UNFINISHED.",
            "Finch leaves at once. OBJECTION TO BEING HURRIED.",
            "Finch goes back for the books. TITLE, AUTHOR, YEAR.",
            "Finch takes the dog. POLITE COMMAND IN DUTCH.",
        ],
    },
];

const STAIRS: u8 = 0;
const SHAFT: u8 = 1;
const BAY: u8 = 2;
const ROOF: u8 = 3;
const REESE: u8 = 0;
const SHAW: u8 = 1;
const ROOT: u8 = 2;
const BEAR: u8 = 3;
const DOOR: u8 = 0;
const CAR: u8 = 1;
const ALARM: u8 = 2;
const JOKE: u8 = 3;
const ON: u8 = 0;
const OFF: u8 = 1;
const FLASH: u8 = 3;
const KEYBOARD: u8 = 0;
const AT_ONCE: u8 = 1;
const BOOKS: u8 = 2;
const WITH_DOG: u8 = 3;

/// Everybody who has to walk out.
pub const ASSETS: [&str; 6] = ["Finch", "Reese", "Shaw", "Root", "Fusco", "Bear"];

/// How many decisions make a run.
const STEPS: usize = DECISIONS.len();

/// How often it can be run before the door goes.
const RUNS: usize = 20;

/// Who doesn't walk out of it, by their place in [`ASSETS`], and why. Nobody is in it twice.
#[expect(clippy::too_many_lines, reason = "it is a table")]
pub fn run(plan: &[u8]) -> Vec<(usize, &'static str)> {
    let &[route, first, fusco, lights, finch] = plan else {
        return Vec::new();
    };
    let reasons = [
        (
            finch == KEYBOARD,
            0,
            "He wiped the drives. He was still typing when the door went.",
        ),
        (
            finch == BOOKS,
            0,
            "He went back for a first edition. He'd do it again.",
        ),
        (
            finch == AT_ONCE,
            0,
            "He left before there was anyone in front of him, or beside him. They'd put one man on that corridor for exactly this.",
        ),
        (
            route == SHAFT,
            0,
            "Four floors of ladder, with that leg. He got down one, and told them to go on.",
        ),
        (
            route == ROOF,
            0,
            "It's a three-metre jump to the next building. Harold did the sum, and sat down.",
        ),
        (
            lights == ON,
            1,
            "With the lights on they could see exactly who to shoot at. He made sure that it was him.",
        ),
        (
            route == BAY && first == REESE,
            1,
            "They've read his file. It says he goes first, so they were ready for him.",
        ),
        (
            route == STAIRS && fusco == ALARM,
            1,
            "Two hundred people on the stairs, and one of them wasn't leaving. He went back up for her.",
        ),
        (
            route == STAIRS && first != SHAW,
            2,
            "Somebody had to hold the landing. She'd volunteered before anyone asked.",
        ),
        (
            route == BAY && fusco == ALARM,
            2,
            "In a fire, the shutter on the bay comes down by itself. She was under it, holding it up for the others.",
        ),
        (
            lights == OFF,
            3,
            "No light means no picture. For once nobody in her ear could tell her what was round the corner. A few seconds would've been fine.",
        ),
        (
            lights == FLASH,
            3,
            "Every camera lost four frames in five. The Machine told her left. It was right.",
        ),
        (
            route == BAY && first == ROOT,
            3,
            "There's one camera in the bay and it's pointing at the bins. She walked in on faith.",
        ),
        (
            fusco == DOOR,
            4,
            "One detective, one door, six men with a ram. He held it for four seconds. Nobody else would've managed two.",
        ),
        (
            fusco == JOKE,
            4,
            "They didn't laugh. It was quite a good joke.",
        ),
        (
            fusco == CAR && route != BAY,
            4,
            "He was round the back with the engine running. Nobody came. He waited.",
        ),
        (
            route == SHAFT,
            5,
            "He looked at the ladder, and then he looked at you.",
        ),
        (
            first == BEAR && finch == WITH_DOG,
            5,
            "He can't go first and stay beside Harold. He tried to do both, because he's a good dog.",
        ),
        (
            fusco == ALARM && finch != WITH_DOG,
            5,
            "He hates that noise. He ran back up to see if Harold was all right.",
        ),
    ];
    let mut lost = Vec::<(usize, &str)>::new();
    for (is_so, who, why) in reasons {
        if is_so && lost.iter().all(|(already, _)| *already != who) {
            lost.push((who, why));
        }
    }
    lost
}

#[get("/seconds")]
pub struct Seconds {}

/// Every decision of every run so far, five to a run.
#[get("/seconds/{plans}")]
pub struct Running {
    pub plans: Sheet,
}

#[view("seconds.html")]
pub struct SecondsView {
    shell: Shell,
    pub plans: Sheet,
}

impl SecondsView {
    pub fn runs(&self) -> impl DoubleEndedIterator<Item = (usize, &[u8])> {
        let runs = self.plans.0.as_chunks::<STEPS>().0.iter().enumerate();
        runs.map(|(at, plan)| (at + 1, plan.as_slice()))
    }

    /// The run that has just ended, if one has.
    pub fn ended(&self) -> Option<(usize, &[u8])> {
        self.runs().last().filter(|_| self.plan().is_empty())
    }

    pub fn is_out(&self) -> bool {
        self.ended().is_some_and(|(_, plan)| run(plan).is_empty())
    }

    pub fn is_over(&self) -> bool {
        self.is_out() || self.plans.0.len() == RUNS * STEPS
    }

    /// What has been decided of the run that is being set up.
    pub fn plan(&self) -> &[u8] {
        self.plans.0.as_chunks::<STEPS>().1
    }

    pub fn decision(&self) -> &'static Decision {
        &DECISIONS[self.plan().len()]
    }

    pub fn after(&self, choice: usize) -> Running {
        Running::at(self.plans.and(choice))
    }

    pub fn before(&self) -> Running {
        Running::at(self.plans.back())
    }

    pub fn said(plan: &[u8]) -> impl Iterator<Item = &'static str> {
        let goes = DECISIONS.iter().zip(plan);
        goes.map(|(decision, choice)| decision.goes[usize::from(*choice)])
    }

    pub fn rank(&self) -> &'static str {
        match self.runs().count() {
            1 => "First go. Either you've been here before, or somebody's talking in your ear.",
            2..=4 => "The Machine took a lot more than that, and it could do them all at once.",
            5..=8 => {
                "Everybody's in the car. Shaw's complaining about the music. That's what winning sounds like."
            }
            9..=14 => {
                "It took a while. They'll never know how many times you watched that go wrong, and you won't tell them."
            }
            _ => "You wouldn't stop until all of them were out. That's the only bit that matters.",
        }
    }
}

impl Page for Seconds {
    type Cx = Cx;
    type View = SecondsView;

    async fn load(&self, cx: &Cx) -> Result<SecondsView> {
        Running::at(Sheet::default()).load(cx).await
    }
}

impl Page for Running {
    type Cx = Cx;
    type View = SecondsView;

    async fn load(&self, cx: &Cx) -> Result<SecondsView> {
        let decided = &self.plans.0;
        let out = decided
            .as_chunks::<STEPS>()
            .0
            .iter()
            .position(|plan| run(plan).is_empty());
        let goes_on = out.is_some_and(|at| (at + 1) * STEPS < decided.len());
        if goes_on || decided.len() > RUNS * STEPS {
            return Err(missing(cx).into_response().into());
        }
        Ok(SecondsView {
            shell: cx.into(),
            plans: self.plans.clone(),
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Every plan there is.
    fn plans() -> impl Iterator<Item = [u8; 5]> {
        (0..4_u32.pow(5)).map(|n| std::array::from_fn(|at| (n / 4_u32.pow(at as u32) % 4) as u8))
    }

    #[test]
    fn there_is_one_way_out() {
        let out = plans()
            .filter(|plan| run(plan).is_empty())
            .collect::<Vec<_>>();
        assert_eq!(out, [[BAY, SHAW, CAR, 2, WITH_DOG]]);
    }

    #[test]
    fn everybody_can_be_lost_and_every_other_choice_costs_somebody() {
        for who in 0..ASSETS.len() {
            assert!(plans().any(|plan| run(&plan).iter().any(|(lost, _)| *lost == who)));
        }
        let best = [BAY, SHAW, CAR, 2, WITH_DOG];
        for at in 0..best.len() {
            for other in (0..4).filter(|other| *other != best[at]) {
                let mut plan = best;
                plan[at] = other;
                assert!(!run(&plan).is_empty(), "{plan:?}");
            }
        }
    }
}
