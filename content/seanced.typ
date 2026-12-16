#import "article.typ": *

`grab("artist album")` searches, scores what comes back, takes the best lossless copy from a peer with a free slot, and keeps four fallbacks in case it stalls. The result is matched against MusicBrainz, Discogs, and AcoustID, gets artwork, ReplayGain, and lyrics, and is filed by your beets naming rules.

= Transcodes

Plenty of FLACs on Soulseek started life as MP3s. An album whose spectrum says so is held for review with a spectrogram per track. A match the tagger isn't sure of is held too, with the candidates and how far off each one is.

= Fixing tags by asking

The MCP server gives an assistant the same GraphQL API, in two tools: the schema, and a query. Tell it "the titles on this album are all in capitals and disc two is numbered as disc one, sort it out". It reads every file's tags with `libraryTracks`, works out the corrections, and calls `editTracks` with `preview: true`, which lists each change and where the album would be re-filed. Say yes and it's written, all or nothing. A move onto an album that's already there is refused.

It can work through the review queue too, comparing each candidate release with the files track by track.

= The engine

The Soulseek protocol and engine are written from scratch in async Rust. Sharing 210,000 files it idles at 281 MB, rescans in 4 s, and serves the whole share list in 49 ms. It shares back with 500 upload slots by default, and rations searches so an assistant can't flood the network.

The web UI is askama and Datastar, and GraphQL reaches everything it does. Tagging is its own library and CLI, #link(gh("sift"))[sift], which can stand in for `beet import`.
