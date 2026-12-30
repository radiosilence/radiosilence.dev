//! The site as somebody finds it: every page, in both of the forms that it has, asked for as browsers, bots and language
//! models ask.

#![expect(
    clippy::case_sensitive_file_extension_comparisons,
    reason = "an address is in small letters"
)]

use axum::body::to_bytes;
use axum::http::{HeaderMap, Request, StatusCode, header};
use axum::{Router, body::Body};
use tower::ServiceExt as _;

use super::app;
use crate::art::Dice;
use crate::games::{self, FILES, GAMES, Game, RELEASE};
use crate::numbers::CASES;
use crate::pages::{HomeView, Shell, Site, Which};
use crate::plain;
use crate::quizzes;

const SITE: &str = "https://poi.example";
const BROWSER: &str = "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8";

struct Answer {
    status: StatusCode,
    headers: HeaderMap,
    said: String,
}

impl Answer {
    /// Every value that a header has, since `Vary` has more than one.
    fn header(&self, name: impl header::AsHeaderName) -> String {
        let values = self.headers.get_all(name).iter();
        let values = values.map(|value| value.to_str().expect("a header is text"));
        values.collect::<Vec<_>>().join(", ")
    }

    fn is_text(&self) -> bool {
        self.header(header::CONTENT_TYPE).starts_with("text/plain")
    }

    /// Every address of this site in it.
    fn addresses(&self) -> Vec<&str> {
        let ends = |c: char| c.is_whitespace() || matches!(c, ')' | '"' | '<');
        let found = self.said.match_indices(SITE).map(|(at, _)| {
            let address = &self.said[at + SITE.len()..];
            &address[..address.find(ends).unwrap_or(address.len())]
        });
        found.collect()
    }
}

async fn ask(app: &Router, path: &str, headers: &[(&str, &str)]) -> Answer {
    let mut request = Request::get(path);
    for (name, value) in headers {
        request = request.header(*name, *value);
    }
    let request = request.body(Body::empty()).expect("a request");
    let answer = app.clone().oneshot(request).await.expect("an answer");
    let (parts, body) = answer.into_parts();
    let said = to_bytes(body, usize::MAX).await.expect("all of it");
    Answer {
        status: parts.status,
        headers: parts.headers,
        said: String::from_utf8_lossy(&said).into_owned(),
    }
}

async fn curl(app: &Router, path: &str) -> Answer {
    ask(
        app,
        path,
        &[("user-agent", "curl/8.9.1"), ("accept", "*/*")],
    )
    .await
}

async fn browse(app: &Router, path: &str) -> Answer {
    ask(
        app,
        path,
        &[("user-agent", "Mozilla/5.0"), ("accept", BROWSER)],
    )
    .await
}

fn site() -> Router {
    app(Site(SITE))
}

/// One address of each kind.
const PAGES: [&str; 25] = [
    "/",
    "/who",
    "/box",
    "/side",
    "/interview",
    "/who/abdc",
    "/who/abcdabcdabcdabcdabcd",
    "/box/abcdabcdabcdabc",
    "/side/abcdabcdabcdabcd",
    "/interview/abcdabcdabcdabcd",
    "/numbers",
    "/numbers/1/12345",
    "/numbers/5/12345/abcab",
    "/numbers/5/12345/abcabcab",
    "/trumps",
    "/trumps/samaritan/12345",
    "/trumps/bear/7/a",
    "/seconds",
    "/seconds/aabbca",
    "/seconds/cbbcd",
    "/payphone",
    "/payphone/12345",
    "/news",
    "/claude",
    "/stub",
];

#[tokio::test]
async fn every_page_is_html_to_a_browser_and_text_to_curl() {
    let app = site();
    for path in PAGES {
        let (page, text) = (browse(&app, path).await, curl(&app, path).await);
        assert_eq!(
            (page.status, text.status),
            (StatusCode::OK, StatusCode::OK),
            "{path}"
        );
        assert!(page.said.starts_with("<!doctype html>"), "{path}");
        assert!(page.said.contains("<h1"), "{path} has no heading");
        assert!(
            text.is_text() && !text.said.contains("</"),
            "{path} has markup in its text"
        );
        for answer in [page, text] {
            assert!(answer.header(header::VARY).contains("accept"), "{path}");
            assert!(
                answer
                    .header("content-security-policy")
                    .contains("default-src"),
                "{path}"
            );
        }
    }
}

#[tokio::test]
async fn an_address_that_ends_in_txt_is_text_to_anybody_and_leads_to_more_of_it() {
    let app = site();
    for path in PAGES {
        let path = if path == "/" {
            "/index.txt".to_owned()
        } else {
            format!("{path}.txt")
        };
        let text = browse(&app, &path).await;
        assert!(text.status.is_success() && text.is_text(), "{path}");
    }
    let first = browse(&app, "/interview.txt").await;
    for address in first.addresses() {
        assert!(address.ends_with(".txt"), "{address}");
        assert!(browse(&app, address).await.is_text(), "{address}");
    }
    let asked = browse(&app, "/payphone/12345.txt?digits=1").await;
    assert!(asked.said.contains("Not that."), "{}", asked.said);
}

#[tokio::test]
async fn what_draws_links_and_what_shows_pages_get_html() {
    let app = site();
    for agent in [
        "facebookexternalhit/1.1",
        "Twitterbot/1.0",
        "WhatsApp/2.23",
        "Slackbot-LinkExpanding 1.0",
    ] {
        let answer = ask(
            &app,
            "/who/abcdabcdabcdabcdabcd",
            &[("user-agent", agent), ("accept", "*/*")],
        )
        .await;
        assert!(
            answer
                .said
                .contains(r#"<meta property="og:image" content="https://poi.example/cards/who-"#),
            "{agent}"
        );
    }
    let visit = ask(
        &app,
        "/who",
        &[("accept", "*/*"), ("datastar-request", "true")],
    )
    .await;
    assert!(!visit.is_text(), "a visit in place is a page");
    let markdown = ask(&app, "/who", &[("accept", "text/markdown, text/html, */*")]).await;
    assert!(
        markdown.is_text(),
        "whoever would rather have words than markup gets them"
    );
}

/// Whoever follows the addresses in the text, and nothing else, gets to the end of the interview.
#[tokio::test]
async fn the_interview_can_be_taken_by_reading_it() {
    let app = site();
    for end in ["", ".txt"] {
        let mut dice = Dice::new(3);
        let mut page = curl(&app, &format!("/interview{end}")).await;
        let many = Which::Interview.quiz().questions.len();
        for number in 1..=many {
            assert!(
                page.said.contains(&format!("QUESTION {number} OF {many}")),
                "{}",
                page.said
            );
            let answers = page
                .addresses()
                .into_iter()
                .filter(|at| at.starts_with("/interview/") && !at.contains("all"));
            let answers = answers.map(ToOwned::to_owned).collect::<Vec<_>>();
            assert_eq!(answers.len(), 4, "{}", page.said);
            page = curl(&app, &answers[dice.roll(4)]).await;
            assert_eq!(page.status, StatusCode::OK);
        }
        assert!(page.said.contains("You are "), "{}", page.said);
        assert!(
            page.said
                .contains("This result, to pass on: https://poi.example/interview/")
        );
    }
}

/// All at once, as [`plain`](crate::plain) says how, and in the ways that somebody might write the letters down.
#[tokio::test]
async fn the_interview_can_be_taken_in_two_goes() {
    let app = site();
    let all = curl(&app, "/interview/all").await;
    let quiz = Which::Interview.quiz();
    for question in &quiz.questions {
        assert!(all.said.contains(question.ask));
        assert!(
            question
                .options
                .iter()
                .all(|option| all.said.contains(option.text))
        );
    }
    assert!(all.said.contains("https://poi.example/interview/LETTERS"));
    let result = curl(&app, "/interview/abcdabcdabcdabcd").await;
    for written in [
        "ABCDABCDABCDABCD",
        "abcd-abcd-abcd-abcd",
        "a,b,c,d,a,b,c,d,a,b,c,d,a,b,c,d",
        "abcd%20abcd%20abcd%20abcd",
    ] {
        assert_eq!(
            curl(&app, &format!("/interview/{written}")).await.said,
            result.said,
            "{written}"
        );
    }
}

#[tokio::test]
async fn what_makes_no_sense_is_not_found_and_says_so_in_kind() {
    let app = site();
    for path in [
        "/nobody",
        "/who/xyz",
        "/who/abcdabcdabcdabcdabcda",
        "/interview/LETTERS",
        "/numbers/6/1",
        "/numbers/1/1/d",
        "/trumps/leon/1",
        "/trumps/bear/7/x",
        "/seconds/cbbcdaaaaaa",
        "/payphone/one",
        "/a/b/c/d",
        "/who.txt.txt",
    ] {
        let (page, text) = (browse(&app, path).await, curl(&app, path).await);
        assert_eq!(
            (page.status, text.status),
            (StatusCode::NOT_FOUND, StatusCode::NOT_FOUND),
            "{path}"
        );
        assert!(
            text.is_text() && text.said.starts_with("SUBJECT NOT FOUND"),
            "{path}: {}",
            text.said
        );
        assert!(
            path.ends_with(".txt") || page.said.contains("Subject not found"),
            "{path}"
        );
    }
}

/// Whatever is in an address, somebody is told something.
#[tokio::test]
async fn no_address_breaks_it() {
    let app = site();
    let mut dice = Dice::new(1);
    let kinds = [
        "/who/",
        "/box/",
        "/side/",
        "/interview/",
        "/seconds/",
        "/numbers/5/77/",
        "/trumps/elias/77/",
        "/payphone/77?digits=",
    ];
    for _ in 0..3_000 {
        let letters = (0..dice.roll(30))
            .map(|_| char::from(b"abcdefgx019-,. "[dice.roll(15)]))
            .collect::<String>();
        let letters = letters.replace(' ', "%20");
        let path = format!("{}{letters}", kinds[dice.roll(kinds.len())]);
        let answer = if dice.roll(2) == 0 {
            browse(&app, &path).await
        } else {
            curl(&app, &path).await
        };
        assert!(
            matches!(answer.status.as_u16(), 200 | 404),
            "{path}: {}",
            answer.status
        );
    }
    let long = format!("/payphone/1?digits={}", "9".repeat(5_000));
    assert_eq!(curl(&app, &long).await.status, StatusCode::OK);
}

/// Each result, by its card, at the address of a sheet that comes to it.
#[tokio::test]
async fn there_is_a_picture_for_every_result() {
    let app = site();
    let mut asked = tokio::task::JoinSet::new();
    for which in Which::ALL {
        for result in &which.quiz().results {
            let (app, path) = (
                app.clone(),
                format!("/cards/{}-{}.png", which.id(), result.id),
            );
            asked.spawn(async move { (curl(&app, &path).await, path) });
        }
    }
    while let Some(asked) = asked.join_next().await {
        let (answer, path) = asked.expect("no card panics");
        assert_eq!(answer.status, StatusCode::OK, "{path}");
        assert_eq!(answer.header(header::CONTENT_TYPE), "image/png", "{path}");
    }
    assert_eq!(
        curl(&app, "/cards/who-nobody.png").await.status,
        StatusCode::NOT_FOUND
    );
}

#[tokio::test]
async fn every_link_on_a_page_goes_somewhere() {
    let app = site();
    for path in PAGES {
        let page = browse(&app, path).await;
        for link in page
            .said
            .split(r#"href=""#)
            .skip(1)
            .filter_map(|rest| rest.split('"').next())
        {
            if link.starts_with('/') {
                let answer = browse(&app, &link.replace("&amp;", "&")).await;
                assert_eq!(answer.status, StatusCode::OK, "{link}, on {path}");
            }
        }
    }
}

#[tokio::test]
async fn crawlers_are_kept_out_of_what_has_no_end() {
    let app = site();
    let robots = curl(&app, "/robots.txt").await;
    for games in [
        "/who/",
        "/box/",
        "/side/",
        "/interview/",
        "/numbers/",
        "/trumps/",
        "/seconds/",
        "/payphone/",
    ] {
        assert!(
            robots.said.contains(&format!("Disallow: {games}")),
            "{games}"
        );
    }
    assert_eq!(
        browse(&app, "/who/abdc").await.header("x-robots-tag"),
        "noindex, nofollow"
    );
    assert_eq!(browse(&app, "/who").await.header("x-robots-tag"), "");
    let index = curl(&app, "/llms.txt").await;
    for address in index.addresses() {
        assert_eq!(
            curl(&app, address).await.status,
            StatusCode::OK,
            "{address}"
        );
    }
}

/// What is said in words of how much there is.
#[test]
fn the_counts_that_are_written_out_are_right() {
    let count = |which: Which| (which.quiz().questions.len(), which.quiz().results.len());
    assert_eq!(count(Which::Who), (20, 18), "{}", Which::Who.about());
    assert_eq!(count(Which::Box), (15, 9), "{}", Which::Box.teaser());
    assert_eq!(count(Which::Side), (16, 8), "{}", Which::Side.about());
    assert_eq!(
        count(Which::Interview),
        (16, 12),
        "{}",
        Which::Interview.about()
    );
    assert_eq!(crate::trumps::PACK.len(), 40, "forty cards");
    assert!(CASES.len() > 40);
    assert_eq!(quizzes::all().count(), Which::ALL.len());
}

/// The game that is there for the tests.
fn stub() -> &'static Game {
    let stub = GAMES.iter().find(|game| game.slug == "stub");
    stub.expect("assets/games/stub")
}

#[tokio::test]
async fn a_game_is_found_from_the_home_page_unless_it_is_a_draft() {
    let app = site();
    for path in ["/", "/llms.txt", "/index.txt"] {
        let page = browse(&app, path).await;
        for game in GAMES {
            assert_eq!(
                page.said.contains(&game.path()),
                !game.is_draft,
                "{} on {path}",
                game.slug
            );
        }
    }
    for path in ["/stub", "/stub.txt"] {
        let page = browse(&app, path).await;
        assert_eq!(page.header("x-robots-tag"), "noindex, nofollow", "{path}");
    }

    let home = HomeView {
        shell: Shell { site: Site(SITE) },
        games: vec![stub()],
    };
    let page = askamastar::View::draw(&home).expect("a page");
    assert!(
        page.contains(r#"<a href="/stub" rel="external">"#),
        "it's loaded whole"
    );
    let index = plain::index(&Site(SITE), ".txt", &[stub()]);
    assert!(index.contains("](https://poi.example/stub.txt)"), "{index}");
}

#[tokio::test]
async fn a_game_has_a_page_a_text_and_a_card() {
    let app = site();
    for game in GAMES {
        let (page, text) = (
            browse(&app, &game.path()).await,
            curl(&app, &game.path()).await,
        );
        // Datastar would put the next page in place of this one and leave the game running.
        assert!(!page.said.contains("datastar.js"), "{}", game.slug);
        assert!(!page.said.contains("data-at="), "{}", game.slug);
        assert!(page.said.contains(&game.file("main.js")), "{}", game.slug);
        assert!(
            page.said
                .contains(&format!("https://poi.example/cards/{}.png", game.slug))
        );
        assert!(
            text.said
                .ends_with(&format!("https://poi.example{}\n", game.path())),
            "{}",
            text.said
        );
        let card = curl(&app, &format!("/cards/{}.png", game.slug)).await;
        assert_eq!(card.header(header::CONTENT_TYPE), "image/png");
    }
}

#[tokio::test]
async fn a_file_of_a_game_is_kept_for_good_and_only_at_its_own_release() {
    let app = site();
    let main = ask(&app, &stub().file("main.js"), &[("accept", "*/*")]).await;
    assert_eq!(main.status, StatusCode::OK);
    assert!(
        main.header(header::CONTENT_TYPE)
            .starts_with("text/javascript")
    );
    assert!(main.header(header::CACHE_CONTROL).contains("immutable"));
    let old = stub().file("main.js").replace(RELEASE, "0000000000000000");
    for path in [
        old,
        stub().file("about.txt"),
        games::url("../../Cargo.toml"),
    ] {
        let answer = browse(&app, &path).await;
        assert_eq!(answer.status, StatusCode::NOT_FOUND, "{path}");
        assert!(!answer.header(header::CACHE_CONTROL).contains("immutable"));
    }
}

#[test]
fn a_game_has_an_address_of_its_own_and_keeps_to_its_size() {
    for game in GAMES {
        let taken = Which::ALL.iter().any(|which| which.id() == game.slug);
        assert!(!taken, "{} is a quiz", game.slug);
        assert!(
            game.size <= game.ceiling,
            "{} is {} bytes compressed, and its about.txt says at most {}",
            game.slug,
            game.size,
            game.ceiling
        );
    }
}

/// A Mac finds `./Levels.js` when the file is `levels.js`, and the site doesn't.
#[test]
fn every_script_that_a_script_imports_is_there() {
    for file in FILES.iter().filter(|file| file.path.ends_with(".js")) {
        let text = str::from_utf8(file.bytes).expect("a script is text");
        let quoted = text.split(['"', '\'', '`']);
        let imports = quoted.filter(|part| {
            (part.starts_with("./") || part.starts_with("../"))
                && part.ends_with(".js")
                && !part.contains("${")
        });
        for import in imports {
            let mut at = file.path.split('/').collect::<Vec<_>>();
            at.pop();
            for step in import.split('/') {
                match step {
                    "." => {}
                    ".." => assert!(at.pop().is_some(), "{import}, in {}", file.path),
                    step => at.push(step),
                }
            }
            let at = at.join("/");
            assert!(
                FILES.iter().any(|file| file.path == at),
                "{import}, in {}",
                file.path
            );
        }
    }
}

/// The scripts' own tests, which Node runs: `*.test.js` beside what they are about, and those of `checks/`.
#[test]
fn what_the_scripts_say_of_themselves_is_true() {
    let ran = std::process::Command::new("node")
        .args(["--test", "assets/games/**/*.test.js", "checks/*.test.mjs"])
        .current_dir(env!("CARGO_MANIFEST_DIR"))
        .output()
        .expect("node is needed to test the games");
    assert!(
        ran.status.success(),
        "{}",
        String::from_utf8_lossy(&ran.stdout)
    );
}
