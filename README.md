# radiosilence.dev

The index of the small projects at `<name>.radiosilence.dev`. One [askama](https://github.com/askama-rs/askama) page drawn with [koan-kit-web](https://ui.koan.rocks) and prerendered by [sandō](https://github.com/radiosilence/sando).

`mise run dev` serves it on http://localhost:3000; `mise run build` writes `dist/`.

## Where it runs

Each push to main publishes the same files twice:

- **radiosilence.dev**: an image on [nano-web](https://github.com/radiosilence/nano-web), deployed by [jaritanet](https://github.com/radiosilence/jaritanet), whose updater follows this repository's main.
- **radiosilence.github.io**: GitHub Pages, with the canonical link naming radiosilence.dev.

This repository's Pages site must not be given a custom domain. GitHub would then redirect every project under radiosilence.github.io, including `/sbr/`, where sbr's OpenWrt package feeds are proxied from.

## Adding a project

Projects stay in their own repositories, on their own GitHub Pages.

1. Add the repository's name to `pagesSites` in jaritanet's `packages/infra/src/stack.ts`, which makes its DNS record.
2. Once that has deployed, set the custom domain: `gh api -X PUT repos/radiosilence/<name>/pages -f cname=<name>.radiosilence.dev`. GitHub then redirects `radiosilence.github.io/<name>/` to it.
3. Add it to `PROJECTS` in `src/main.rs`.

To retire one, remove it from `PROJECTS` and `pagesSites`, and clear the custom domain or delete the repository only once the DNS record is gone. A record left pointing at GitHub lets any account serve a site at that name.
