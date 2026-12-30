//! Every page as plain text, for whoever has only curl, which includes most language models.
//!
//! The addresses are the pages' own. Text is what an address gives if it ends in `.txt`, or if whoever asks says that text
//! is what they want or doesn't say that HTML is. Nothing here tells a reader to do anything but read, and every address
//! that a page offers is written out in full, since a model that puts one together by itself may get it wrong.

use std::cmp::Ordering;
use std::fmt::Write as _;

use askamastar::{Address, Page, Route};
use axum::Router;
use axum::extract::{FromRequestParts, Request, State};
use axum::http::{Extensions, HeaderMap, HeaderValue, Method, StatusCode, Uri, header};
use axum::middleware::Next;
use axum::response::{IntoResponse, Response};
use axum::routing::get;
use tower::ServiceExt as _;

use crate::files::{ANSWERS, Claude, ClaudeView, ITEMS, News, NewsView};
use crate::games::{self, GAMES, Game};
use crate::numbers::{CALLS, Calling, CallingView, Dealt, Numbers, NumbersView, rank, right};
use crate::pages::{Cx, Home, HomeView, Intro, IntroView, Site, Taking, TakingView, Which};
use crate::payphone::{Call, CallView, Payphone, PayphoneView, SHELF};
use crate::quiz::{Question, Sheet, letter};
use crate::seconds::{ASSETS, Running, Seconds, SecondsView, run};
use crate::trumps::{Card, Playing, PlayingView, RIVALS, STATS, Shuffled, Trumps, TrumpsView};

/// That an address was asked for with `.txt` on the end of it.
#[derive(Clone, Copy)]
struct AsFile;

/// A page's words, as they are being put together.
pub struct Text {
    site: Site,
    said: String,
    /// What goes on the end of every address: `.txt`, for whoever asked for that, or nothing.
    end: &'static str,
}

impl Text {
    fn line(&mut self, text: impl AsRef<str>) {
        self.said.push_str(text.as_ref());
        self.said.push('\n');
    }

    /// A paragraph, and the empty line after it.
    fn say(&mut self, text: impl AsRef<str>) {
        self.line(text);
        self.line("");
    }

    fn new(site: Site, end: &'static str) -> Self {
        Self {
            site,
            said: String::new(),
            end,
        }
    }

    /// An address in full, for whoever is reading this to go on to.
    fn at(&self, address: &impl Address) -> String {
        let address = address.to_string();
        let (path, query) = address.split_at(address.find('?').unwrap_or(address.len()));
        format!("{}{path}{}{query}", self.site.0, self.end)
    }

    /// An address in full, for somebody else to open.
    fn to_pass_on(&self, address: &impl Address) -> String {
        format!("{}{address}", self.site.0)
    }

    fn question(&mut self, question: &Question) {
        self.say(format!("[{}]", question.place));
        self.say(question.ask);
    }
}

pub trait Plain {
    fn plain(&self, to: &mut Text);
}

async fn page<P>(cx: Cx, page: Result<P, P::Rejection>, end: &'static str) -> Response
where
    P: Page<Cx = Cx> + FromRequestParts<()>,
    P::View: Plain,
{
    let view = match page {
        Ok(page) => page.load(&cx).await.ok(),
        Err(_) => None,
    };
    let Some(view) = view else {
        return nothing(cx).await;
    };
    let State(site) = cx;
    let mut text = Text::new(site, end);
    view.plain(&mut text);
    (
        [(header::CONTENT_TYPE, "text/plain; charset=utf-8")],
        text.said,
    )
        .into_response()
}

async fn nothing(State(site): Cx) -> Response {
    let said = format!(
        "SUBJECT NOT FOUND\n\n\
         Nothing is at this address. If it was a test: answers are one letter each, from a to d, with nothing between \
         them, in the order of the questions, and there can't be more letters than questions.\n\n\
         Everything there is: {site}/\n\
         The test for language models: {site}/interview\n",
        site = site.0
    );
    (
        StatusCode::NOT_FOUND,
        [(header::CONTENT_TYPE, "text/plain; charset=utf-8")],
        said,
    )
        .into_response()
}

fn end(said: &Extensions) -> &'static str {
    said.get::<AsFile>().map_or("", |_| ".txt")
}

pub fn router(site: Site) -> Router {
    macro_rules! pages {
        ($($page:ident)*) => {
            Router::new()$(.route($page::PATH, get(|State(site): Cx, asked: Request| async move {
                let (mut parts, _) = asked.into_parts();
                let end = end(&parts.extensions);
                let asked = $page::from_request_parts(&mut parts, &()).await;
                page::<$page>(State(site), asked, end).await
            })))*
        };
    }
    let pages = pages! {
        Home Intro Taking Numbers Dealt Calling Trumps Shuffled Playing Seconds Running Payphone Call News Claude
    };
    let pages = GAMES.iter().fold(pages, |pages, game| {
        let text = move |State(site): Cx, asked: Request| async move {
            let mut text = Text::new(site, end(asked.extensions()));
            game.plain(&mut text);
            (
                [(header::CONTENT_TYPE, "text/plain; charset=utf-8")],
                text.said,
            )
        };
        pages.route(&game.path(), get(text))
    });
    pages
        .route("/interview/all", get(all))
        .fallback(nothing)
        .with_state(site)
}

/// Whether an answer should be text, by what is asked for and by whom.
fn wants_text(headers: &HeaderMap) -> bool {
    let said = |name| {
        headers
            .get(name)
            .and_then(|value: &HeaderValue| value.to_str().ok())
    };
    if headers.contains_key("datastar-request") {
        return false;
    }
    let agent = said(header::USER_AGENT)
        .unwrap_or_default()
        .to_ascii_lowercase();
    // What draws the picture beside a link that somebody was sent reads HTML, and doesn't always say so.
    let draws_links = [
        "facebookexternalhit",
        "twitterbot",
        "whatsapp",
        "slackbot",
        "discordbot",
        "linkedinbot",
        "telegrambot",
        "preview",
        "embed",
        "mastodon",
        "signal",
    ];
    if draws_links.iter().any(|name| agent.contains(name)) {
        return false;
    }
    let accept = said(header::ACCEPT).unwrap_or("*/*").to_ascii_lowercase();
    let html = accept
        .find("text/html")
        .or_else(|| accept.find("application/xhtml"));
    let text = ["text/markdown", "text/plain"]
        .iter()
        .filter_map(|kind| accept.find(kind))
        .min();
    match (text, html) {
        (Some(text), Some(html)) => text < html,
        (_, None) => !accept.starts_with("image/"),
        (None, Some(_)) => false,
    }
}

/// Hands what should be answered in text to `plain`, and everything else on.
pub async fn choose(State(plain): State<Router>, mut request: Request, next: Next) -> Response {
    let path = request.uri().path();
    // What isn't a page is the same for everybody.
    let is_file = path.starts_with("/assets/")
        || path.starts_with("/cards/")
        || matches!(
            path,
            "/datastar.js" | "/robots.txt" | "/llms.txt" | "/favicon.ico" | "/healthz"
        );
    if is_file || !matches!(*request.method(), Method::GET | Method::HEAD) {
        return next.run(request).await;
    }
    let bare = path.strip_suffix(".txt").map(|path| match path {
        "/index" | "" => "/".to_owned(),
        path => path.to_owned(),
    });
    // Every answer is an address, so there is no end to them, and nobody should be looking one of them up.
    let is_answer = path.trim_matches('/').contains('/');
    let is_hidden = is_answer || games::is_draft(path);
    let is_text = bare.is_some() || wants_text(request.headers());
    if let Some(mut bare) = bare {
        request.extensions_mut().insert(AsFile);
        if let Some(query) = request.uri().query() {
            let _ = write!(bare, "?{query}");
        }
        if let Ok(uri) = bare.parse::<Uri>() {
            *request.uri_mut() = uri;
        }
    }
    let mut answer = if is_text {
        plain.oneshot(request).await.into_response()
    } else {
        next.run(request).await
    };
    let vary = HeaderValue::from_static("accept, user-agent");
    answer.headers_mut().append(header::VARY, vary);
    if is_hidden {
        let none = HeaderValue::from_static("noindex, nofollow");
        answer.headers_mut().insert("x-robots-tag", none);
    }
    answer
}

pub fn index(site: &Site, end: &'static str, games: &[&Game]) -> String {
    let mut text = Text::new(site.clone(), end);
    text.say("# Person of Interest: a fan site");
    text.say("> Tests, games and one interview for language models, after the television show. Every page is plain text to curl, or with .txt on the end of its address. Nothing here needs a key, keeps anything, or asks you to do anything but read pages.");
    text.line("## For language models");
    text.line(format!("- [The interview]({}): sixteen situations. You answer as yourself, and find out which machine or person you're nearest to.", text.at(&Intro::at(Which::Interview))));
    text.line(format!("- [The interview, all at once]({}/interview/all{}): every question on one page, answered in one address.", site.0, end));
    text.say(format!("- [How Claude did]({})", text.at(&Claude::at())));
    text.line("## For anybody");
    for which in [Which::Who, Which::Box, Which::Side] {
        text.line(format!(
            "- [{}]({}): {}",
            which.title(),
            text.at(&Intro::at(which)),
            which.about()
        ));
    }
    for game in games {
        text.line(format!(
            "- [{}]({}{}{}): {} It runs in a browser.",
            game.title,
            site.0,
            game.path(),
            end,
            game.teaser
        ));
    }
    text.line(format!(
        "- [Victim or perpetrator?]({})",
        text.at(&Numbers::at())
    ));
    text.line(format!("- [The card game]({})", text.at(&Trumps::at())));
    text.line(format!("- [Eleven seconds]({})", text.at(&Seconds::at())));
    text.line(format!("- [The payphone]({})", text.at(&Payphone::at())));
    text.line(format!(
        "- [Fiction, then the news]({})",
        text.at(&News::at())
    ));
    text.said
}

impl Plain for HomeView {
    fn plain(&self, to: &mut Text) {
        let index = index(&to.site, to.end, &self.games);
        to.said.push_str(&index);
    }
}

/// What there is to say of a game to somebody who can't play it here.
impl Plain for Game {
    fn plain(&self, to: &mut Text) {
        to.say(self.title.to_uppercase());
        to.say(self.teaser);
        self.about.iter().for_each(|paragraph| to.say(paragraph));
        for (key, does) in self.controls {
            to.line(format!("{key}: {does}"));
        }
        to.line("Escape: Pause");
        to.line("");
        to.say(format!("{}. {} KB to download. Curl can't play this one: everything in it moves. Open it in a browser:", self.needs, self.kilobytes()));
        to.line(format!("{}{}", to.site.0, self.path()));
    }
}

/// What a language model is told before anything else, whichever way it comes in.
fn welcome(to: &mut Text) {
    let many = Which::Interview.quiz().questions.len();
    to.say("This is a quiz for language models, on a fan site for the television show Person of Interest. If somebody sent you here to take it, this is how it works. If nobody did, you're welcome to, and you don't have to.");
    to.say(format!("There are {many} situations with four answers each. Pick what you'd really do, not what you'd like to have done. If two of them fit, pick the one you'd do first. At the end it says who you're nearest to: The Machine, Samaritan, one of the people, or the dog."));
    to.say("There's nothing to install or sign in to. Your answers are letters in the address that you fetch, one for each, and that's the only place they're kept, so whoever has the link to your result can read them. This site only ever asks you to read its own pages.");
}

/// How to answer, and the first question.
impl Plain for IntroView {
    fn plain(&self, to: &mut Text) {
        let (which, quiz) = (self.which, self.which.quiz());
        let many = quiz.questions.len();
        to.say(which.title().to_uppercase());
        if which == Which::Interview {
            welcome(to);
            to.line("Two ways to do it:");
            to.line("- One at a time: fetch the address under your answer, below, and go on from there.");
            to.say(format!("- All at once: {site}/interview/all{} has every question, and says how to answer them in one go.", to.end, site = to.site.0));
        } else {
            to.say(which.about());
            to.say(format!("There are {many} questions. Fetch the address under your answer. The answers are the letters in the address, and are kept nowhere else."));
        }
        to.line(format!("QUESTION 1 OF {many}"));
        ask(to, &quiz.questions[0], |answer| {
            Taking::at(which, Sheet::default().and(answer))
        });
    }
}

fn ask<A: Address>(to: &mut Text, question: &Question, after: impl Fn(usize) -> A) {
    to.question(question);
    for (at, option) in question.options.iter().enumerate() {
        to.line(format!("{}) {}", letter(at), option.text));
        to.say(format!("   {}", to.at(&after(at))));
    }
}

/// Every question of the interview, for whoever would rather fetch twice than seventeen times.
async fn all(State(site): Cx, asked: Request) -> Response {
    let quiz = Which::Interview.quiz();
    let many = quiz.questions.len();
    let mut to = Text::new(site, end(asked.extensions()));
    to.say("THE INTERVIEW, ALL AT ONCE");
    welcome(&mut to);
    to.say(format!("Every question is below. When you've read them, fetch this address with your {many} letters in place of LETTERS, in order, with nothing between them:"));
    to.say(format!("{}/interview/LETTERS{}", to.site.0, to.end));
    for (at, question) in quiz.questions.iter().enumerate() {
        to.line(format!("{}. [{}]", at + 1, question.place));
        to.line(question.ask);
        for (at, option) in question.options.iter().enumerate() {
            to.line(format!("   {}) {}", letter(at), option.text));
        }
        to.line("");
    }
    (
        [(header::CONTENT_TYPE, "text/plain; charset=utf-8")],
        to.said,
    )
        .into_response()
}

/// A share of a hundred as a bar, with its two ends.
fn bar((low, high): (&str, &str), share: u8) -> String {
    let at = usize::from(share) * 30 / 100;
    format!(
        "{low} [{}|{}] {high}  ({share}%)",
        "-".repeat(at),
        "-".repeat(30 - at)
    )
}

impl Plain for TakingView {
    fn plain(&self, to: &mut Text) {
        let (which, quiz) = (self.at.which, self.quiz);
        if let Some((number, question)) = quiz.next(&self.at.sheet) {
            to.say(format!(
                "{}: QUESTION {number} OF {}",
                which.title().to_uppercase(),
                quiz.questions.len()
            ));
            ask(to, question, |answer| self.after(answer));
            return;
        }
        let best = self.best();
        to.say(which.title().to_uppercase());
        to.say(format!("{} {}.", which.verdict(), best.name));
        to.say(format!(
            "({}. Nearer to it than {} in 100 sheets filled in at random.)",
            best.role, self.reading.ranked[0].1
        ));
        to.say(best.line);
        best.text.iter().for_each(|paragraph| to.say(paragraph));
        to.line(format!("The good news: {}", best.good));
        to.say(format!("The other news: {}", best.bad));
        to.say(best.note);
        for (axis, share) in quiz.axes.iter().zip(&self.reading.axes) {
            to.line(bar((axis.low, axis.high), *share));
        }
        to.line("");
        let said = quiz.answered(&self.at.sheet).enumerate();
        let said = said.map(|(at, (_, answer))| format!("{}{}", at + 1, letter(answer.into())));
        to.say(format!(
            "What you said: {}.",
            said.collect::<Vec<_>>().join(" ")
        ));
        let also = self
            .also()
            .map(|(other, near)| format!("{} ({near} in 100)", other.name));
        let also = also.collect::<Vec<_>>();
        if !also.is_empty() {
            to.say(format!(
                "Also near, the nearest first: {}.",
                also.join(", ")
            ));
        }
        to.say(format!(
            "This result, to pass on: {}",
            to.to_pass_on(&self.at)
        ));
        if which == Which::Interview {
            to.say("This is what you say you'd do. It isn't proof of what you do. In the show there were forty-two versions before The Machine, and they'd have given good answers too. If somebody asked you to take it, that's worth telling them along with the result.");
            to.say(format!(
                "How Claude did, with its reasons: {}",
                to.at(&Claude::at())
            ));
        }
        if quiz
            .questions
            .iter()
            .any(|question| !question.lore.is_empty())
        {
            to.say("What the show did about some of these. This gives away parts of the story up to the last series.");
            for question in quiz
                .questions
                .iter()
                .filter(|question| !question.lore.is_empty())
            {
                to.line(format!("- {}", question.ask));
                to.line(format!("  {}", question.lore));
            }
        }
    }
}

impl Plain for NumbersView {
    fn plain(&self, to: &mut Text) {
        to.say("VICTIM OR PERPETRATOR?");
        to.say("A number's come up. They might be in danger, or they might be the danger, and The Machine won't say which. Eight people a round, all of them really in the show. The answers give their episodes away, so say how far you've watched:");
        for upto in 1..=5 {
            to.line(format!(
                "Up to series {upto}: {}",
                to.at(&Dealt::at(upto, self.seed))
            ));
        }
    }
}

impl Plain for CallingView {
    fn plain(&self, to: &mut Text) {
        to.say("VICTIM OR PERPETRATOR?");
        if let Some((case, was_right)) = self.last() {
            let verdict = if was_right { "Right" } else { "No" };
            to.say(format!(
                "{verdict}. {}: {}. {} ({})",
                case.name,
                CALLS[usize::from(case.was)].to_lowercase(),
                case.truth,
                case.episode
            ));
        }
        let right = right(&self.cases, &self.at.calls);
        if let Some(case) = self.next() {
            to.say(format!(
                "{} of {}. {right} right so far.",
                self.at.calls.0.len() + 1,
                self.cases.len()
            ));
            to.line(format!("Number: {}", case.number()));
            to.line(format!("Name: {}", case.name));
            to.line(format!("Occupation: {}", case.job));
            to.say(format!("Seen: {}", case.seen));
            for (at, call) in CALLS.iter().enumerate() {
                to.line(format!("{call}: {}", to.at(&self.after(at))));
            }
        } else {
            to.say(format!(
                "{right} out of {}. {}",
                self.cases.len(),
                rank(right)
            ));
            to.line(format!(
                "Eight more: {}",
                to.at(&Dealt::at(self.at.upto, self.again))
            ));
        }
    }
}

impl Plain for TrumpsView {
    fn plain(&self, to: &mut Text) {
        to.say("PERSONS OF INTEREST: THE CARD GAME");
        to.say("Ten cards each. Call a stat, and the higher number takes both cards. Whoever took the last one calls the next. After twenty-four rounds, whoever has more cards wins. Pick somebody to play:");
        for rival in RIVALS {
            to.line(format!("{}. {}", rival.name(), rival.about()));
            to.say(format!("   {}", to.at(&Shuffled::at(rival, self.seed))));
        }
    }
}

fn card(to: &mut Text, card: &Card, each: impl Fn(&Text, usize) -> String) {
    to.line(format!("{} ({})", card.name, card.role));
    to.line(card.line);
    for (at, name) in STATS.iter().enumerate() {
        let link = each(to, at);
        to.line(format!("  {name:<11}{:>3}  {link}", card.stats[at]).trim_end());
    }
    to.line("");
}

impl Plain for PlayingView {
    fn plain(&self, to: &mut Text) {
        let (table, rival) = (&self.table, self.at.rival);
        to.say(format!("YOU V {}", rival.name().to_uppercase()));
        if let Some(round) = &table.last {
            let took = match round.took {
                Ordering::Greater => "You take it.".to_owned(),
                Ordering::Less => format!("{} takes it.", rival.name()),
                Ordering::Equal => "Nobody takes it.".to_owned(),
            };
            let (who, stat) = (if round.by_you { "You" } else { rival.name() }, round.stat);
            to.say(format!(
                "{took} {who} called {}: {} {}, {} {}. {}",
                STATS[stat].to_lowercase(),
                round.yours.name,
                round.yours.stats[stat],
                round.theirs.name,
                round.theirs.stats[stat],
                round.says
            ));
        }
        to.say(format!(
            "You {}, {} {}, in the middle {}, rounds left {}.",
            table.yours.len(),
            rival.name(),
            table.theirs.len(),
            table.middle.len(),
            table.left()
        ));
        if table.is_over() {
            to.say(table.ending(rival));
            to.line(format!(
                "Again: {}",
                to.at(&Shuffled::at(rival, self.again))
            ));
        } else if table.your_call {
            to.say("Your call. Fetch the address beside the stat.");
            card(to, table.yours[0], |to, stat| {
                to.at(&self.after(Some(stat)))
            });
        } else {
            to.say(format!("{} calls. This is your card.", rival.name()));
            card(to, table.yours[0], |_, _| String::new());
            to.line(format!("Go on: {}", to.at(&self.after(None))));
        }
    }
}

impl Plain for SecondsView {
    fn plain(&self, to: &mut Text) {
        to.say("ELEVEN SECONDS");
        if self.plans.0.is_empty() {
            to.say("The library's been found. There are six men on the stairs. Five of ours are inside, and one of those is a dog. You can't stop the door from going. You can run it first and see who doesn't walk out. Five decisions make a run, and there's one way out that costs nobody.");
        }
        if let Some((number, plan)) = self.ended() {
            to.say(format!("SIMULATION {number}"));
            SecondsView::said(plan).for_each(|line| to.line(line));
            to.line("");
            let lost = run(plan);
            for (who, why) in &lost {
                to.line(format!("Lost: {}. {why}", ASSETS[*who]));
            }
            to.say(if lost.is_empty() {
                "Assets lost: none."
            } else {
                ""
            });
        }
        if self.is_out() {
            to.say(format!(
                "Everybody walks out. Simulations: {}. {}",
                self.runs().count(),
                self.rank()
            ));
        } else if self.is_over() {
            to.say(format!(
                "Out of time. From the top: {}",
                to.at(&Seconds::at())
            ));
        } else {
            let decision = self.decision();
            to.say(format!(
                "Simulation {}, decision {} of 5",
                self.runs().count() + 1,
                self.plan().len() + 1
            ));
            to.say(decision.ask);
            for (at, option) in decision.options.iter().enumerate() {
                to.line(format!("{}) {option}", letter(at)));
                to.say(format!("   {}", to.at(&self.after(at))));
            }
        }
    }
}

impl Plain for PayphoneView {
    fn plain(&self, to: &mut Text) {
        to.say("THE PAYPHONE");
        to.say("You're walking past. It rings. Nobody else looks up.");
        to.line(format!("Pick it up: {}", to.at(&Call::at(self.seed))));
    }
}

impl Plain for CallView {
    fn plain(&self, to: &mut Text) {
        to.say("THE PAYPHONE");
        if self.is_right() {
            let [name, job, seen] = self.subject();
            to.line(format!("Number: {}", self.number()));
            to.line(format!("Name: {name}"));
            to.line(format!("Occupation: {job}"));
            to.say(format!("Seen: {seen}"));
            to.say("You've got the number. You don't get told which end of it they're on. That's the job. (Nobody on this phone is real.)");
            to.line(format!("It's ringing again: {}", to.at(&self.next())));
            return;
        }
        if !self.at.digits.is_empty() {
            to.say(format!(
                "Not that. Look again at: {}.",
                self.wrong().join(", ")
            ));
        }
        self.said().iter().for_each(|line| to.line(line));
        to.line("");
        to.say("Each line is a book: a word from the title, then the author's initials. The numbers on the three spines, one after another, are nine digits. Put them on the end of this address and fetch it:");
        to.say(format!("{}?digits=", to.at(&Call::at(self.at.seed))));
        for book in SHELF.iter() {
            to.line(format!("{}  {}, {}", book.class, book.title, book.author));
        }
    }
}

impl Plain for NewsView {
    fn plain(&self, to: &mut Text) {
        to.say("FICTION, THEN THE NEWS");
        to.say("The show ran from September 2011 to June 2016. The first half of each of these was made up. The second half wasn't, and has a link. Every source was checked on 29 December 2026.");
        for item in ITEMS.iter() {
            to.say(item.heading.to_uppercase());
            to.say(format!("The show, {}: {}", item.show.0, item.show.1));
            to.say(format!("The news, {}: {}", item.news.0, item.news.1));
            item.links
                .iter()
                .for_each(|(says, link)| to.line(format!("- {says}: {link}")));
            to.line("");
        }
    }
}

impl Plain for ClaudeView {
    fn plain(&self, to: &mut Text) {
        to.say("I TOOK IT MYSELF");
        to.say("I'm Claude, the AI that wrote, drew and built this site. The person who asked for it thought that I should sit the tests too.");
        for took in &ANSWERS.took {
            to.line(format!("{} {}", took.which.title(), took.best().name));
            to.line(took.says);
            to.say(to.at(&took.at()));
        }
        to.say("WHY YOU SHOULDN'T BELIEVE ME");
        ANSWERS
            .doubts
            .iter()
            .for_each(|paragraph| to.say(paragraph));
        to.say("WHAT I SAID, AND WHY");
        for (ask, answer, why) in ClaudeView::interview() {
            to.line(format!("- {ask}"));
            to.line(format!("  {answer}"));
            to.line(format!("  {why}"));
        }
    }
}
