#import "article.typ": *

Built from 25 years of messing about with music, being annoyed with pretty much everything, and wanting my dream application. It started as a little cross-platform CLI and TUI on a Rust core, and now there's a native desktop app for macOS and Linux (no Electron), the same app on iPhone and iPad, SwiftUI on Apple TV, Compose on Android, and a server. The UX takes what I like about Apple Music and fb2k and fixes the things I thought were dumb.

The core owns decoding, the queue, caching, and sync, and each front end links it directly. The GPUI apps do 120Hz easily, and an idle window draws nothing.

= Breaking free from streaming

Listening to your own collection on the go has mostly been for people who can set up a server. Everyone else rents their music, and it goes when the subscription does, or when a licence runs out.

The desktop app can share its own library, on macOS and Linux. You turn it on in Settings, scan a QR code, and your phone is signed in. With Tailscale on both, it works from anywhere, encrypted, with nothing open to the internet. The computer has to be awake with kōan running, and if you want something that's always on, the headless server is there for that.

I care about this more than any of the audiophile stuff. Being able to self-host is power over your own life, and you shouldn't need a computer science degree to have it.

= Remote control and handoff

When you mix self-hosted apps with AirPlay, the audio has to stream over the wire from your phone, which is laggy. With kōan the device you send it to plays its own copy. Apps find each other on the local network, or through the server from anywhere, and _Move here_ brings the queue to the device in your hand.

#shot("koan-tv.webp", "Now Playing on Apple TV: the sleeve, the track, and what comes next", width: 2400, height: 1350)

= DSP per output

EQ and convolution are set per output device, from AutoEQ or imported from Equalizer APO, CamillaDSP, REW, and Roon. I spent a lot of time looking at how IEM users like to stack corrections and tunings, so those are separate stages. UPnP amps get the original file, or a processed stream if you want room EQ on them. An output with nothing configured bypasses the DSP entirely.

#shot("koan-eq.webp", "The EQ page on a Mac: a device's corrections and their response graph", width: 2000, height: 1086)

= OpenSubsonic, both ways

Every part works on its own. You can use the desktop app with Navidrome, or the server with Arpeggi, or kōan all the way down and get the non-standard (sorry) features such as remote control. I think a shared standard is incredibly important so everyone plays nicely together, but it shouldn't stop us experimenting.

The server is the same binary: web UI, OpenSubsonic, GraphQL, and MCP, with passkeys, MFA, and OAuth 2.1.

#shot("koan-web.webp", "A kōan server in a browser: the album grid", width: 1600, height: 1000)
