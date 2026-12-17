#import "article.typ": *

An album is its images in order with captions, on plain HTML. Accounts are by invite and albums are unlisted, at ten random base62 characters.

= Previews

Links unfurl on Reddit, WhatsApp, Discord, iMessage, Slack, and X. WhatsApp shows nothing for a big image and not every fetcher reads WebP, so each upload gets a JPEG of at most 1200 px and 300 KB for them. Add `.jpg` to an address and you get the file itself.

= The wash

A page takes its colour from its picture, blurred until only the colour is left and drifting slowly behind everything. In an album it follows the picture you've scrolled to, and scrolling on mid-fade carries on from whatever is showing. The browser gets a 64-pixel image and the GPU does the moving. The app does the same.

= Metadata

Files are rebuilt from an allowlist: image data, colour profile, orientation. Everything else is dropped, so GPS, camera details, embedded thumbnails, and the depth map a phone appends all go, as will whatever gets invented next. JPEGs aren't re-encoded.

The server is axum, askama, and SQLite with the images in S3 (Garage, on my own disks), and there's a native app on koan-kit.
