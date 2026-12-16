#import "article.typ": *

`grab("artist album")` searches, scores what comes back, takes the best lossless copy from a peer with a free slot, and keeps four fallbacks in case it stalls. The result is matched against MusicBrainz, Discogs, and AcoustID, gets artwork, ReplayGain, and lyrics, and is filed by your beets naming rules.

= Transcodes

Plenty of FLACs on Soulseek started life as MP3s. An album whose spectrum says so is held for review with a spectrogram per track. A match the tagger isn't sure of is held too, with the candidates and how far off each one is.

= The engine

The Soulseek protocol and engine are written from scratch in async Rust. Sharing 210,000 files it idles at 281 MB, rescans in 4 s, and serves the whole share list in 49 ms. It shares back with 500 upload slots by default, and rations searches so an assistant can't flood the network.

The web UI is askama and Datastar, and GraphQL and MCP reach everything it does. Tagging is its own library and CLI, #link(gh("sift"))[sift], which can stand in for `beet import`.
