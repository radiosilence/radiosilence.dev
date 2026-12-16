#import "article.typ": *

iOS kills a packet tunnel extension at about 50 MB, and Go's garbage-collected heap is why sing-box needs constant tuning to stay under it. sbr is a Rust core that reads the same config files and relays a connection for about 32 KB.

= Getting through

ClientHellos are captured from Chrome, Safari, and Firefox. A handshake that's reset or ignored is retried fragmented. Some filters complete the handshake and then stop carrying data, so failover watches for that, demotes the server, and moves the connections.

#shot("sbr-connections", "sbr's list of open connections, with the server each one uses", width: 1760, height: 1280, themed: true)

= Compatibility

sing-box profiles run unchanged, remote profiles and rule-sets included. A field sbr doesn't implement is rejected at import with its JSON path, since ignoring it could route traffic somewhere you didn't expect. Interop tests run against sing-box and Xray themselves.

= Privacy

It connects only to what your profile names. No account, no analytics, and credentials stay in the Keychain. The #link("https://sbr.blit.cc/benchmarks/")[benchmarks] include the paths where sing-box is faster.

The iPhone, iPad, and Apple TV apps are in beta on TestFlight. There's a notarised Mac app, static Linux binaries, and signed OpenWrt feeds.
