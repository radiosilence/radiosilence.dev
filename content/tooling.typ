#import "article.typ": *

I've spent quite a while now playing with non-React stacks out of boredom and curiosity, and the one that's stuck for me has been axum, askama, and Datastar. It's pleasant to use, blindingly fast, low on resources, and SSR by default. You do miss out on the type safety TSX gives you though, and those ergonomics matter for both manual and AI-assisted coding, so I've been building up the ecosystem.

= askama-analyzer

#link(gh("askama-analyzer"))[A language server] for askama templates. It runs askama's own code generator, keeps the template position of every token it generates, and asks rust-analyzer about the result. Completion, go to definition, renames, and errors come back in template positions, and they're the compiler's answers because it's the compiler's code. #link(gh("zed-askama"))[zed-askama] packages it for Zed with a tree-sitter grammar.

= askama-datastar

#link(gh("askama-datastar"))[The glue] between the two: patches, SSE streams that reopen, typed signals, a CSP. A page is drawn by the same templates whether it's loaded whole or changed in place.

= askama-gettext

#link(gh("askama-gettext"))[i18n] using standard gettext catalogues, with CLDR plurals through ICU4X. blit.cc runs in 36 locales this way.

= sandō and nano-web

#link(gh("sando"))[sandō] is roughly Vite for this stack: dev server with live reload, hashed assets, and prerendering by crawling the app. #link(gh("nano-web"))[nano-web] serves the result from memory, pre-compressed at start-up, at around 150k requests a second on an M3 Max.

This site is an axum app with articles in Typst, prerendered by sandō into an image `FROM` nano-web, with no JavaScript.
