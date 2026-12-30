<img alt="" src="public/icon.svg" width="96">

# radiosilence.dev

What radiosilence makes: a front page, an article for each project, and the small experiments. [blit.cc](https://blit.cc) is the CV. [askama](https://github.com/askama-rs/askama) templates drawn with [koan-kit-web](https://kit.koan.rocks), articles in [Typst](https://typst.app), prerendered by [sandō](https://github.com/radiosilence/sando).

`mise run dev` serves it on http://localhost:3000; `mise run build` writes `dist/`.

## Content

- `src/projects.rs` lists what the front page shows, in order: three headline projects, the smaller ones, then the MCP servers, the tooling, what was written by hand, and the experiments. A project's blurb also heads its article and describes it to search engines.
- `content/<slug>.typ` is the article at `/work/<slug>`. `content/article.typ` holds what articles are written with, such as `shot` for a picture. Anything Typst warns about fails the build.
- `templates/terminal/<slug>.html` is what a command-line project shows instead of a picture: output captured from a real run of it, as text.
- `public/shots` holds the pictures, from the apps' demo data rather than anyone's own library. One that follows the colour scheme is a pair, `<name>-dark.avif` and `<name>-light.avif`.

## Where it runs

Each push to main publishes an image on [nano-web](https://github.com/radiosilence/nano-web). [jaritanet](https://github.com/radiosilence/jaritanet) deploys it at radiosilence.dev, its updater following this repository's main.

## Person of Interest

[poi.radiosilence.dev](https://poi.radiosilence.dev) is a fan site for the television show: tests, games, and an interview that a language model takes with curl. It is a server, so it lives here in `poi/`, a Rust workspace of its own on [askamastar](https://askamastar.radiosilence.dev), and not in a repository on GitHub Pages.

`mise run poi` serves it on http://127.0.0.1:3000, and `mise run poi:check` checks it. The questions, the results and what each answer counts towards are in `poi/content/*.quiz`, and the cases, the cards and the news are text files beside them. Everything a visitor does in those is in the address, so the server keeps nothing.

The games that move run in the browser, and keep their progress there. Each is a directory of `poi/assets/games/`, which is all that puts it on the site; [its README](poi/assets/games/README.md) is the contract for writing one. `mise run poi:look` draws one moment of a game to a file, and with `--flashes` checks that nothing in it flashes.

A push to main that changes `poi/` publishes its image, and jaritanet deploys that, its updater following the image's `main` tag.

## Adding an experiment

Experiments stay in their own repositories, on their own GitHub Pages, unless one needs a server of its own, as [Person of Interest](#person-of-interest) does. Add one to `EXPERIMENTS` in `src/projects.rs`, linked at `https://radiosilence.github.io/<name>/`.

An experiment can have `<name>.radiosilence.dev` instead:

1. Add the repository's name to `pagesSites` in jaritanet's `packages/infra/src/stack.ts`, which makes its DNS record.
2. Once that has deployed, set the custom domain: `gh api -X PUT repos/radiosilence/<name>/pages -f cname=<name>.radiosilence.dev`. GitHub then redirects `radiosilence.github.io/<name>/` to it.

To retire one with a subdomain, remove it from `EXPERIMENTS` and `pagesSites`, and clear the custom domain or delete the repository only once the DNS record is gone. A record left pointing at GitHub lets any account serve a site at that name.
