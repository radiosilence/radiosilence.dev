#import "article.typ": *

SwiftUI's containers decide spacing, row metrics, and type, so pages written against them can't drift. GPUI has no such thing, every `div()` takes any padding, size, and colour. koan-kit puts the containers back: a page declares what it shows, and the kit decides how it looks. The escape hatches (`px`, `rgb`, font sizes) aren't re-exported, so going around it is a compile error.

Components follow the system for contrast, text size, and reduced motion, and text reaches 7:1 in high contrast. It draws kōan, sbr's desktop app, and dither's.

= On the web

koan-kit-web is the same design for server-rendered pages: controls as askama components, wired for Datastar, with one stylesheet. A checker fails the build on colours and sizes from outside it. kōan's web UI, séanced, dither, and this site use it.

The web storybook is at #link("https://kit.koan.rocks")[kit.koan.rocks], and `cargo run -p koan-kit` opens the GPUI one.
