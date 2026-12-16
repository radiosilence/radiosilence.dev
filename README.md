# radiosilence.dev

What radiosilence makes: a front page, an article for each project, and the small experiments at `<name>.radiosilence.dev`. [blit.cc](https://blit.cc) is the CV. [askama](https://github.com/askama-rs/askama) templates drawn with [koan-kit-web](https://ui.koan.rocks), articles in [Typst](https://typst.app), prerendered by [sandō](https://github.com/radiosilence/sando).

`mise run dev` serves it on http://localhost:3000; `mise run build` writes `dist/`.

## Content

- `src/projects.rs` lists what the front page shows, in order: three headline projects, the smaller ones, then the MCP servers, the tooling and the experiments. A project's blurb also heads its article and describes it to search engines.
- `content/<slug>.typ` is the article at `/work/<slug>`. `content/article.typ` holds what articles are written with, such as `shot` for a picture. Anything Typst warns about fails the build.
- `public/shots` holds the pictures, from the apps' demo data rather than anyone's own library. One that follows the colour scheme is a pair, `<name>-dark.avif` and `<name>-light.avif`.

Articles sit under `/work` because at radiosilence.github.io `/<repo>/` belongs to that repository's own Pages site.

## Where it runs

Each push to main publishes the same files twice:

- **radiosilence.dev**: an image on [nano-web](https://github.com/radiosilence/nano-web), deployed by [jaritanet](https://github.com/radiosilence/jaritanet), whose updater follows this repository's main.
- **radiosilence.github.io**: GitHub Pages, with the canonical link naming radiosilence.dev.

This repository's Pages site must not be given a custom domain. GitHub would then redirect every project under radiosilence.github.io, including `/sbr/`, where sbr's OpenWrt package feeds are proxied from.

## Adding an experiment

Experiments stay in their own repositories, on their own GitHub Pages.

1. Add the repository's name to `pagesSites` in jaritanet's `packages/infra/src/stack.ts`, which makes its DNS record.
2. Once that has deployed, set the custom domain: `gh api -X PUT repos/radiosilence/<name>/pages -f cname=<name>.radiosilence.dev`. GitHub then redirects `radiosilence.github.io/<name>/` to it.
3. Add it to `EXPERIMENTS` in `src/projects.rs`.

To retire one, remove it from `EXPERIMENTS` and `pagesSites`, and clear the custom domain or delete the repository only once the DNS record is gone. A record left pointing at GitHub lets any account serve a site at that name.
