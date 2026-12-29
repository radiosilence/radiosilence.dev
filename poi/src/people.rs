//! What everybody looks like, by the names that the quizzes and the cards have for them.

use crate::art::{self, Look};

const fn look(hair: &'static str, tone: u8, coat: &'static str, more: &'static str) -> Look {
    Look {
        hair,
        tone,
        coat,
        more,
    }
}

const PEOPLE: &[(&str, Look)] = &[
    ("finch", look("spike", 0, "three", "glasses")),
    ("harold", look("spike", 0, "three", "glasses")),
    ("reese", look("short", 0, "suit", "grey")),
    ("shaw", look("tied", 1, "leather", "")),
    ("root", look("wave", 0, "leather", "ear red")),
    ("godmode", look("wave", 0, "leather", "ear red")),
    ("interface", look("wave", 0, "leather", "ear")),
    ("carter", look("bob", 2, "suit", "")),
    ("fusco", look("curly", 0, "tie", "")),
    ("bear", look("dog", 0, "", "")),
    ("elias", look("bald", 0, "soft", "glasses")),
    ("zoe", look("wave", 0, "suit", "")),
    ("leon", look("short", 1, "tie", "")),
    ("pierce", look("side", 0, "hoodie", "fair")),
    ("harper", look("bun", 2, "hoodie", "")),
    ("anthony", look("crop", 0, "leather", "scar")),
    ("control", look("bob", 0, "suit", "red")),
    ("hersh", look("crop", 0, "suit", "grey")),
    ("greer", look("side", 0, "three", "grey")),
    ("collier", look("side", 1, "soft", "beard")),
    ("grace", look("long", 0, "soft", "red paint")),
    ("white", look("long", 1, "hoodie", "")),
    ("redwhite", look("crop", 1, "hoodie", "beard")),
    ("red", look("side", 0, "tie", "")),
    ("yellow", look("bob", 1, "leather", "")),
    ("admin", look("receding", 0, "soft", "glasses")),
    ("catalyst", look("crop", 2, "suit", "")),
    ("relevant", look("side", 0, "tie", "grey")),
    ("unknown", look("short", 3, "leather", "hat")),
    ("machine", look("eye", 0, "", "")),
    ("early", look("eye", 0, "", "")),
    ("thornhill", look("nobody", 0, "", "")),
    ("samaritan", look("triangle", 0, "", "")),
    ("aux", look("triangle", 0, "", "")),
    ("gabriel", look("side", 0, "tie", "fair")),
    ("lambert", look("side", 0, "suit", "")),
    ("martine", look("bun", 0, "suit", "fair")),
    ("stanton", look("long", 0, "suit", "")),
    ("snow", look("crop", 0, "tie", "")),
    ("dominic", look("crop", 3, "hoodie", "beard")),
    ("quinn", look("receding", 0, "tie", "grey")),
    ("simmons", look("crop", 0, "uniform", "cap")),
    ("ingram", look("side", 0, "suit", "fair")),
    ("claypool", look("curly", 0, "soft", "grey glasses")),
    ("genrika", look("tied", 0, "hoodie", "")),
    ("claire", look("bob", 0, "hoodie", "fair")),
    ("silva", look("tied", 1, "uniform", "")),
    ("casey", look("spike", 0, "hoodie", "")),
    ("daizo", look("short", 1, "hoodie", "glasses")),
    ("durban", look("crop", 0, "soft", "")),
    ("szymanski", look("receding", 0, "leather", "grey")),
    ("iris", look("wave", 0, "soft", "red")),
    ("dang", look("short", 1, "suit", "hat")),
];

/// The one called `id`, in a box of the kind.
pub fn portrait(id: &str, kind: &str) -> String {
    let look = PEOPLE.iter().find(|(name, _)| *name == id);
    let (_, look) = look.unwrap_or_else(|| panic!("nobody knows what {id} looks like"));
    art::portrait(look, kind)
}
