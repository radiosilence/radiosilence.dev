//! What the cameras see. There are no pictures of anybody: every place and every person is drawn here, in greys, and the
//! boxes around them are the show's.

use std::fmt::Write as _;

/// Numbers that look random and are the same every time.
#[derive(Clone, Copy)]
pub struct Dice(u64);

impl Dice {
    pub fn new(seed: u64) -> Self {
        // One that starts at nothing stays there, and seeds that are close would begin alike.
        Self(seed.wrapping_add(1).wrapping_mul(0x9E37_79B9_7F4A_7C15) | 1)
    }

    /// From nothing up to `below`, which it never is.
    pub fn roll(&mut self, below: usize) -> usize {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        (self.0 >> 24) as usize % below.max(1)
    }

    pub fn shuffle<T>(&mut self, all: &mut [T]) {
        for last in (1..all.len()).rev() {
            all.swap(last, self.roll(last + 1));
        }
    }
}

struct Art {
    svg: String,
    dice: Dice,
    /// Whether nobody is there.
    is_empty: bool,
}

impl Art {
    fn rect(&mut self, (x, y, w, h): (i32, i32, i32, i32), fill: &str) {
        let _ = write!(
            self.svg,
            r#"<path fill="{fill}" d="M{x} {y}h{w}v{h}h-{w}z"/>"#
        );
    }

    fn path(&mut self, fill: &str, d: &str) {
        let _ = write!(self.svg, r#"<path fill="{fill}" d="{d}"/>"#);
    }

    fn line(&mut self, stroke: &str, width: i32, d: &str) {
        let _ = write!(
            self.svg,
            r#"<path fill="none" stroke="{stroke}" stroke-width="{width}" d="{d}"/>"#
        );
    }

    fn dot(&mut self, x: i32, y: i32, r: i32, fill: &str) {
        let _ = write!(
            self.svg,
            r#"<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}"/>"#
        );
    }

    /// Lit windows among dark ones.
    fn windows(&mut self, (x, y, w, h): (i32, i32, i32, i32), of: (i32, i32), gap: i32) {
        for row in 0..h / (of.1 + gap) {
            for column in 0..w / (of.0 + gap) {
                let shade = ["#1b1e1f", "#1b1e1f", "#25292a", "#5b6261", "#8d9492"];
                let shade = shade[self.dice.roll(shade.len())];
                let at = (x + column * (of.0 + gap), y + row * (of.1 + gap));
                self.rect((at.0, at.1, of.0, of.1), shade);
            }
        }
    }

    /// Somebody standing with their feet at `x`, `y`, `h` high.
    fn person(&mut self, x: i32, y: i32, h: i32, shade: &str) {
        let of = |part: i32| h * part / 100;
        let (head, top) = (of(8), y - h);
        self.path(
            shade,
            &format!(
                "M{} {}q{} {} {} 0l{} {}l-{} {}l-{} {}h-{}l-{} -{}l-{} {}h-{}l-{} -{}l-{} -{}z",
                x - of(13),
                top + of(20),
                of(13),
                -of(7),
                of(26),
                of(4),
                of(36),
                of(5),
                of(2),
                of(3),
                of(42),
                of(8),
                of(4),
                of(38),
                of(4),
                of(38),
                of(8),
                of(3),
                of(42),
                of(5),
                of(2),
            ),
        );
        self.dot(x, top + head, head, shade);
    }

    /// The box that The Machine puts around whatever is at `x`, `y`.
    fn boxed(&mut self, (x, y, w, h): (i32, i32, i32, i32), kind: &str, label: &str) {
        self.svg.push_str(&frame((x, y, w, h), kind));
        if !label.is_empty() {
            let _ = write!(
                self.svg,
                r#"<text x="{}" y="{}" class="tag">{label}</text>"#,
                x + w + 8,
                y + 10
            );
        }
    }

    /// A person with a box around the head.
    fn watched(&mut self, (x, y, h): (i32, i32, i32), shade: &str, kind: &str, label: &str) {
        if self.is_empty {
            return;
        }
        self.person(x, y, h, shade);
        let side = h * 26 / 100;
        self.boxed((x - side / 2, y - h - side / 6, side, side), kind, label);
    }
}

/// A box as The Machine draws it: corners, and a tick in the middle of each side. Samaritan has its own ideas.
pub fn frame((x, y, w, h): (i32, i32, i32, i32), kind: &str) -> String {
    let (right, bottom) = (x + w, y + h);
    let (middle, level) = (x + w / 2, y + h / 2);
    let arm = w.min(h) / 4;
    let corners = |arm: i32| {
        format!(
            "M{x} {}V{y}H{}M{} {y}H{right}V{}M{right} {}V{bottom}H{}M{} {bottom}H{x}V{}",
            y + arm,
            x + arm,
            right - arm,
            y + arm,
            bottom - arm,
            right - arm,
            x + arm,
            bottom - arm
        )
    };
    let ticks = format!(
        "M{middle} {y}v{t}M{middle} {bottom}v-{t}M{x} {level}h{t}M{right} {level}h-{t}",
        t = (arm / 3).max(3)
    );
    let whole = format!("M{x} {y}H{right}V{bottom}H{x}z");
    let stroke = |class: &str, d: &str| format!(r#"<path class="{class}" d="{d}"/>"#);
    match kind {
        "sam" => {
            let radius = w.max(h) * 60 / 100;
            format!(
                r#"<circle class="box sam" cx="{middle}" cy="{level}" r="{radius}"/><path class="fill sam" d="M{} {}h{}l-{} {}z"/>"#,
                middle - arm / 2,
                y - arm,
                arm,
                arm / 2,
                arm * 3 / 4
            )
        }
        "unknown" => stroke("box unknown", &whole),
        "interface" => stroke("box dark", &whole) + &stroke("box yellow", &corners(arm)),
        "redwhite" => {
            stroke("box white", &corners(arm))
                + &stroke("box red", &corners(arm / 2))
                + &stroke("box white", &ticks)
        }
        "relevant" => {
            stroke("box catalyst", &whole)
                + &stroke("box white", &corners(arm))
                + &stroke("box catalyst", &ticks)
        }
        "red" => stroke("box red", &whole) + &stroke("box red", &ticks),
        "admin" | "machine" => stroke("box yellow", &whole) + &stroke("box yellow", &ticks),
        other => {
            stroke(&format!("box {other}"), &corners(arm))
                + &stroke(&format!("box {other}"), &ticks)
        }
    }
}

/// Where something is between two ends, out of a hundred, with a box around it.
pub fn gauge(share: u8) -> String {
    let at = 12 + i32::from(share) * 376 / 100;
    format!(
        r#"<svg class="gauge" viewBox="0 0 400 24" role="img" aria-label="{share} per cent"><path class="scale" d="M2 12H398M2 6V18M398 6V18M200 9V15"/><path class="at" d="M{} 7V2H{}M{} 2H{}V7M{} 17V22H{}M{} 22H{}V17"/><circle cx="{at}" cy="12" r="4"/></svg>"#,
        at - 10,
        at - 5,
        at + 5,
        at + 10,
        at - 10,
        at - 5,
        at + 5,
        at + 10
    )
}

/// A place under a camera, 640 by 360, with somebody in it. `seed` is which of its evenings it is.
pub fn scene(place: &str, seed: u64) -> String {
    draw(place, seed, false)
}

/// The same with nobody there, for whoever is going to walk through it.
pub fn empty(place: &str, seed: u64) -> String {
    draw(place, seed, true)
}

#[expect(clippy::too_many_lines, reason = "ten places")]
fn draw(place: &str, seed: u64, is_empty: bool) -> String {
    let mut art = Art {
        is_empty,
        svg: String::from(
            r#"<svg class="scene" viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">"#,
        ),
        dice: Dice::new(seed),
    };
    let nudge = art.dice.roll(60) as i32 - 30;
    match place {
        "subway" => {
            art.rect((0, 0, 640, 360), "#2b3031");
            for column in 0..17 {
                for row in 0..5 {
                    art.rect(
                        (column * 40 - 12 + row % 2 * 20, 40 + row * 24, 38, 22),
                        "#363c3d",
                    );
                }
            }
            art.path("#17191a", "M0 360V300L640 236V360z");
            art.path("#d8d07a", "M0 300L640 236V242L0 310z");
            art.path("#0d0e0f", "M0 360V336L640 262V360z");
            for post in [96, 300, 504] {
                art.rect((post, 0, 20, 300 - post / 10), "#1d2021");
                art.rect((post + 2, 0, 4, 296 - post / 10), "#4a5152");
            }
            art.rect((374, 118, 40, 74), "#121415");
            art.rect((380, 126, 12, 40), "#7f8887");
            art.rect((396, 128, 12, 16), "#c9d0ce");
            art.boxed((366, 108, 56, 92), "red", "INCOMING CALL");
            art.watched((210 + nudge, 300, 168), "#0b0c0d", "white", "SUBJECT");
        }
        "kitchen" => {
            art.rect((0, 0, 640, 360), "#33393a");
            art.rect((0, 262, 640, 98), "#23282a");
            art.rect((40, 40, 160, 90), "#444b4c");
            art.rect((460, 40, 150, 90), "#444b4c");
            art.rect((0, 196, 210, 80), "#4e5657");
            art.rect((0, 190, 214, 8), "#6a7372");
            art.rect((256, 28, 128, 250), "#8c9593");
            art.rect((264, 36, 112, 234), "#e9eeec");
            for shelf in [92, 146, 200] {
                art.rect((264, shelf, 112, 4), "#98a19f");
            }
            art.rect((274, 78, 60, 12), "#1c1f20");
            art.rect((280, 88, 10, 8), "#1c1f20");
            art.rect((342, 66, 14, 26), "#c7b845");
            art.rect((276, 130, 34, 16), "#7b8482");
            art.dot(346, 134, 11, "#59605f");
            art.watched((440 + nudge / 2, 336, 236), "#0c0d0e", "white", "SUBJECT");
        }
        "diner" => {
            art.rect((0, 0, 640, 360), "#262b2c");
            art.rect((30, 30, 580, 150), "#4c5455");
            art.windows((44, 42, 556, 130), (26, 18), 8);
            art.rect((0, 182, 640, 8), "#6a7372");
            for lamp in [140, 320, 500] {
                art.line("#111314", 2, &format!("M{lamp} 0V56"));
                art.path("#d5dcda", &format!("M{} 56h44l12 22h-68z", lamp - 22));
            }
            for table in [90, 290, 490] {
                art.rect((table - 60, 214, 22, 100), "#1a1d1e");
                art.rect((table + 60, 214, 22, 100), "#1a1d1e");
                art.rect((table - 30, 250, 82, 8), "#87908e");
                art.rect((table + 6, 258, 8, 60), "#111314");
            }
            art.watched((58, 322, 150), "#0c0d0e", "white", "");
            art.watched((366 + nudge / 3, 322, 156), "#0c0d0e", "yellow", "SUBJECT");
        }
        "street" => {
            art.rect((0, 0, 640, 360), "#3a4142");
            for (x, top, wide) in [
                (0, 20, 130),
                (134, 60, 96),
                (234, 0, 110),
                (420, 34, 100),
                (524, 0, 116),
            ] {
                art.rect((x, top, wide, 250), "#24292a");
                art.windows((x + 10, top + 12, wide - 16, 190), (12, 16), 8);
            }
            art.path("#17191a", "M0 262H640V360H0z");
            art.path("#24282a", "M0 262H640V282H0z");
            for dash in 0..7 {
                art.path(
                    "#8b9391",
                    &format!("M{} 322h44l-6 7h-44z", dash * 100 + nudge),
                );
            }
            art.path("#0f1112", "M470 300v-22l16-20h70l22 20h20v22z");
            art.dot(494, 302, 10, "#0a0b0b");
            art.dot(572, 302, 10, "#0a0b0b");
            art.watched((96, 304, 98), "#0c0d0e", "white", "");
            art.watched((392, 298, 90), "#0c0d0e", "white", "");
            art.watched((236 + nudge, 330, 130), "#0a0b0b", "yellow", "SUBJECT");
        }
        "library" => {
            art.rect((0, 0, 640, 360), "#1d2021");
            art.path("#5b6362", "M262 0H378V230H262z");
            art.path("#a9b2b0", "M272 10H368V222H272z");
            art.line("#3a4041", 5, "M320 10V222M272 80H368M272 150H368");
            for (left, right) in [(0, 236), (404, 640)] {
                for shelf in 0..6 {
                    let top = 12 + shelf * 48;
                    let mut x = left + 6;
                    while x < right - 12 {
                        let (w, h) = (5 + art.dice.roll(8) as i32, 26 + art.dice.roll(12) as i32);
                        let shade = ["#4c5455", "#6f7877", "#363c3d", "#8b9492", "#59605f"];
                        let shade = shade[art.dice.roll(shade.len())];
                        art.rect((x, top + 40 - h, w, h), shade);
                        x += w + 1;
                    }
                    art.rect((left, top + 40, right - left, 5), "#0f1112");
                }
            }
            art.path("#131516", "M0 306H640V360H0z");
            art.rect((250, 262, 150, 8), "#0a0b0b");
            art.rect((284, 214, 54, 40), "#0a0b0b");
            art.rect((288, 218, 46, 32), "#dfe6e4");
            art.watched((372 + nudge / 3, 340, 186), "#070808", "yellow", "SUBJECT");
        }
        "park" => {
            art.rect((0, 0, 640, 360), "#59605f");
            for (x, r) in [(60, 70), (160, 52), (470, 60), (590, 84), (330, 44)] {
                art.rect((x - 5, 110, 10, 130), "#23282a");
                art.dot(x, 100, r, "#343a3b");
                art.dot(x + r / 2, 120, r * 2 / 3, "#2b3031");
            }
            art.path("#7b8482", "M0 236H640V360H0z");
            art.path("#98a19f", "M200 360L300 236H350L520 360z");
            art.rect((214, 268, 130, 8), "#1a1d1e");
            art.rect((214, 246, 130, 6), "#1a1d1e");
            art.rect((224, 276, 6, 30), "#1a1d1e");
            art.rect((328, 276, 6, 30), "#1a1d1e");
            art.watched((266 + nudge / 3, 308, 116), "#0c0d0e", "yellow", "SUBJECT");
            art.watched((468, 330, 126), "#0c0d0e", "white", "");
            art.path(
                "#0c0d0e",
                "M420 330v-20l-8-8 4-8h12l6 8h18v28h-6v-14h-14v14z",
            );
        }
        "office" => {
            art.rect((0, 0, 640, 360), "#4c5455");
            art.path("#6f7877", "M0 0H640L520 70H120z");
            for lamp in [190, 320, 450] {
                art.path("#eef3f1", &format!("M{} 18h70l-6 20h-58z", lamp - 35));
            }
            art.path("#3a4041", "M120 70H520V220H120z");
            art.windows((136, 84, 370, 110), (44, 44), 8);
            art.path("#23282a", "M0 360L120 220H520L640 360z");
            art.path("#121415", "M150 300L190 244H450L490 300z");
            art.watched((210, 292, 124), "#0c0d0e", "white", "");
            art.watched((436, 292, 124), "#0c0d0e", "white", "");
            art.watched((318 + nudge / 2, 352, 184), "#08090a", "yellow", "SUBJECT");
        }
        "rooftop" => {
            art.rect((0, 0, 640, 360), "#121415");
            for (x, top, wide) in [
                (0, 120, 90),
                (96, 80, 70),
                (172, 140, 84),
                (262, 60, 60),
                (330, 110, 96),
                (432, 70, 74),
                (512, 130, 128),
            ] {
                art.rect((x, top, wide, 200), "#1d2021");
                art.windows((x + 6, top + 8, wide - 8, 170), (7, 9), 6);
            }
            art.path("#0a0b0b", "M0 270H640V360H0z");
            art.path("#2b3031", "M0 264H640V272H0z");
            art.path("#1a1d1e", "M500 264v-70h70v70zM508 194l27-26 27 26z");
            for _ in 0..50 {
                let (x, y) = (art.dice.roll(640), art.dice.roll(340));
                art.line("#59605f", 1, &format!("M{x} {y}l-4 16"));
            }
            art.watched((250 + nudge, 346, 170), "#000", "yellow", "SUBJECT");
        }
        "waterfront" => {
            art.rect((0, 0, 640, 360), "#1a1d1e");
            for (x, top, wide) in [
                (0, 90, 60),
                (64, 60, 44),
                (112, 100, 70),
                (430, 80, 60),
                (494, 50, 50),
                (548, 96, 92),
            ] {
                art.rect((x, top, wide, 110), "#24292a");
                art.windows((x + 5, top + 6, wide - 6, 96), (6, 8), 5);
            }
            art.line("#6a7372", 4, "M0 176H640");
            art.line(
                "#6a7372",
                3,
                "M0 80Q110 176 210 60Q320 190 430 60Q540 176 640 80",
            );
            art.rect((202, 50, 16, 140), "#3a4041");
            art.rect((422, 50, 16, 140), "#3a4041");
            art.rect((0, 196, 640, 90), "#0d0e0f");
            for _ in 0..26 {
                let (x, y) = (art.dice.roll(640), 200 + art.dice.roll(80));
                art.line("#4a5152", 2, &format!("M{x} {y}h18"));
            }
            art.path("#23282a", "M0 286H640V360H0z");
            art.watched((180, 344, 150), "#070808", "redwhite", "");
            art.watched((262 + nudge / 3, 346, 156), "#070808", "yellow", "SUBJECT");
        }
        _ => {
            art.rect((0, 0, 640, 360), "#0f1112");
            for (rack, x) in [0, 92, 184, 392, 484, 576].into_iter().enumerate() {
                art.rect((x, 20, 82, 270), "#1d2021");
                for unit in 0..13 {
                    art.rect((x + 5, 28 + unit * 20, 72, 15), "#2b3031");
                    for light in 0..4 {
                        let shade = ["#e9eeec", "#59605f", "#59605f", "#8fd0a8"];
                        let shade = shade[(art.dice.roll(4) + rack) % 4];
                        art.dot(x + 14 + light * 9, 35 + unit * 20, 2, shade);
                    }
                }
            }
            art.path("#1a1d1e", "M0 290H640V360H0z");
            art.path("#23282a", "M250 360L284 290H374L410 360z");
            art.watched((324 + nudge / 3, 340, 206), "#000", "yellow", "SUBJECT");
        }
    }
    art.svg.push_str("</svg>");
    art.svg
}

/// A person from the shoulders up. What tells them apart is the outline, as it would for a camera across the road.
pub struct Look {
    pub hair: &'static str,
    pub tone: u8,
    pub coat: &'static str,
    /// Glasses, a beard, a scar, a hat: whatever else there is, with spaces between.
    pub more: &'static str,
}

/// Greys for a skin, the lit side and the other.
const TONES: [(&str, &str); 4] = [
    ("#d9dfdd", "#aab2b0"),
    ("#b9c1bf", "#8b9492"),
    ("#8d9694", "#666f6d"),
    ("#6c7573", "#4b5251"),
];

/// 200 by 240, with a box of the kind around the face.
#[expect(clippy::too_many_lines, reason = "a list of haircuts")]
pub fn portrait(look: &Look, kind: &str) -> String {
    let mut art = Art {
        is_empty: false,
        svg: String::from(
            r#"<svg class="portrait" viewBox="0 0 200 240" preserveAspectRatio="xMidYMin slice" aria-hidden="true">"#,
        ),
        dice: Dice::new(u64::from(look.tone)),
    };
    art.rect((0, 0, 200, 240), "#2b3031");
    for line in 0..12 {
        art.rect((0, line * 20, 200, 10), "#303637");
    }
    let (lit, dim) = TONES[usize::from(look.tone) % TONES.len()];
    let has = |what: &str| look.more.split(' ').any(|one| one == what);
    let hair = if has("grey") {
        "#aeb6b4"
    } else if has("fair") {
        "#c9cfa9"
    } else if has("red") {
        "#7d7268"
    } else {
        "#15181a"
    };
    match look.hair {
        "dog" => {
            art.path("#8d8775", "M52 240Q42 176 72 158H128Q158 176 148 240z");
            art.path("#15181a", "M60 74L52 16L90 50zM140 74L148 16L110 50z");
            art.path("#a39c86", "M62 72Q74 44 100 44Q126 44 138 72Q144 104 128 122L120 150Q100 164 80 150L72 122Q56 104 62 72z");
            art.path("#15181a", "M84 104Q100 92 116 104L120 146Q100 164 80 146z");
            art.path("#0a0b0b", "M88 114h24l-6 12h-12z");
            art.path("#a5524f", "M94 144h12v14q-6 6 -12 0z");
            art.dot(82, 90, 6, "#15181a");
            art.dot(118, 90, 6, "#15181a");
            art.dot(84, 88, 2, "#fff");
            art.dot(120, 88, 2, "#fff");
            art.rect((68, 176, 64, 10), "#aeb6b4");
        }
        "eye" => {
            art.rect((0, 0, 200, 240), "#0a0b0b");
            for ring in 0..6 {
                art.line(
                    "#eee93c",
                    1,
                    &format!(
                        "M{} 120a{r} {r} 0 1 0 {} 0a{r} {r} 0 1 0 -{} 0",
                        88 - ring * 13,
                        24 + ring * 26,
                        24 + ring * 26,
                        r = 12 + ring * 13
                    ),
                );
            }
            art.dot(100, 120, 8, "#fff");
        }
        "triangle" => {
            art.rect((0, 0, 200, 240), "#f3f3f0");
            art.line("#0d0d0d", 1, "M100 0V240M0 104H200");
            art.path("#c8102e", "M46 72H154L100 166z");
        }
        "nobody" => {
            art.rect((0, 0, 200, 240), "#dfe3dc");
            for line in 0..18 {
                let wide = 90 + art.dice.roll(62) as i32;
                art.rect((24, 26 + line * 11, wide, 3), "#6a7372");
            }
        }
        style => {
            let long = matches!(style, "long" | "wave" | "bob");
            if long {
                let fall = if style == "bob" { 138 } else { 196 };
                let wide = if style == "wave" { 56 } else { 48 };
                art.path(
                    hair,
                    &format!(
                        "M{} {fall}Q{} 30 100 28Q{} 30 {} {fall}z",
                        100 - wide,
                        96 - wide,
                        104 + wide,
                        100 + wide
                    ),
                );
            }
            // The coat, and what is under it.
            let coat = match look.coat {
                "uniform" => "#1b2430",
                "white" | "lab" => "#cdd4d2",
                "leather" => "#101213",
                "hoodie" => "#4c5455",
                "soft" => "#7b8482",
                _ => "#17191a",
            };
            art.path(
                coat,
                "M14 240Q18 186 74 176L100 192L126 176Q182 186 186 240z",
            );
            art.path(dim, "M82 140H118V178L100 194L82 178z");
            match look.coat {
                "suit" => art.path("#e9eeec", "M84 176L100 194L116 176L108 240H92z"),
                "tie" | "three" => {
                    art.path("#e9eeec", "M82 174L100 194L118 174L110 240H90z");
                    art.path("#59605f", "M95 192h10l3 48h-16z");
                    if look.coat == "three" {
                        art.path("#363c3d", "M76 184L94 240H70zM124 184L106 240H130z");
                    }
                }
                "uniform" => {
                    art.path("#98a19f", "M136 206l8-6 8 6v12l-8 8-8-8z");
                    art.line("#98a19f", 2, "M84 178L100 196L116 178");
                }
                "hoodie" => art.line("#23282a", 5, "M76 178Q100 214 124 178"),
                "leather" => art.line("#4a5152", 3, "M78 178L92 240M122 178L108 240"),
                "vest" => art.path("#3a4041", "M66 186L84 178L100 196L116 178L134 186V240H66z"),
                "lab" | "white" => art.line("#7b8482", 3, "M80 178L100 206L120 178M100 206V240"),
                _ => art.line("#6a7372", 3, "M80 176Q100 202 120 176"),
            }
            art.path(
                lit,
                "M68 82Q66 46 100 44Q134 46 132 82Q132 122 118 140Q100 156 82 140Q68 122 68 82z",
            );
            art.path(
                dim,
                "M100 44Q134 46 132 82Q132 122 118 140Q108 150 100 150Q112 100 100 44z",
            );
            match style {
                "bald" => {}
                "short" => art.path(hair, "M66 84Q58 34 100 32Q142 34 134 84Q130 60 116 58Q92 62 78 58Q70 64 66 84z"),
                "crop" => art.path(hair, "M67 74Q64 36 100 35Q136 36 133 74Q126 54 100 53Q74 54 67 74z"),
                "side" => art.path(hair, "M65 86Q56 32 104 31Q146 36 134 86Q132 64 120 58Q96 66 76 54Q68 66 65 86z"),
                "spike" => art.path(hair, "M66 80L62 46L76 50L82 28L94 42L104 22L112 42L128 32L126 52L140 50L134 80Q126 60 100 58Q74 60 66 80z"),
                "curly" => {
                    for (x, y, r) in [(72, 58, 15), (86, 44, 15), (102, 40, 16), (118, 45, 15), (130, 60, 14), (67, 76, 9), (134, 77, 9)] {
                        art.dot(x, y, r, hair);
                    }
                }
                "receding" => art.path(hair, "M65 90Q58 50 78 46Q72 60 72 78zM135 90Q142 50 122 46Q128 60 128 78z"),
                "bun" => {
                    art.dot(100, 26, 15, hair);
                    art.path(hair, "M66 82Q60 36 100 34Q140 36 134 82Q126 56 100 54Q74 56 66 82z");
                }
                "tied" => art.path(hair, "M66 88Q58 34 100 32Q142 34 134 88Q148 120 142 150L132 146Q134 100 128 66Q112 50 90 56Q72 62 66 88z"),
                _ => art.path(hair, "M64 100Q56 34 100 31Q144 34 136 100Q132 70 116 54Q104 70 78 66Q66 78 64 100z"),
            }
            if has("cap") {
                art.path(
                    "#15181a",
                    "M62 66Q64 26 100 26Q136 26 138 66zM60 64H142L152 74H60z",
                );
            }
            if has("hat") {
                art.path(
                    "#3a4041",
                    "M40 58Q100 40 160 58L156 66Q100 52 44 66zM68 54L74 22Q100 12 126 22L132 54z",
                );
            }
            if has("beard") {
                art.path(hair, "M69 98Q74 108 84 114Q100 106 116 114Q126 108 131 98Q132 128 118 144Q100 160 82 144Q68 128 69 98z");
            }
            if has("glasses") {
                art.line("#0a0b0b", 3, "M74 84h20v14h-20zM106 84h20v14h-20zM94 88h12");
            }
            if has("scar") {
                art.line("#3a4041", 3, "M118 92Q126 112 114 130");
            }
            if has("ear") {
                art.dot(134, 98, 4, "#eee93c");
                art.line("#eee93c", 1, "M134 100Q140 140 126 176");
            }
            if has("paint") {
                art.path("#98a19f", "M150 170l22 -26 6 5 -20 28z");
            }
        }
    }
    if !matches!(look.hair, "triangle" | "eye") {
        art.boxed((46, 26, 108, 134), kind, "");
    }
    art.svg.push_str("</svg>");
    art.svg
}
