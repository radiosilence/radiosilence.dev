#import "article.typ": *

Jest, Metro, Sapling, Buck2, and jj all ask watchman what changed on disk. watchwoman speaks the same protocol, JSON and BSER, and installs itself as `watchman`, so they carry on as before. The integration tests can be run against the real one to check they agree.

= Against watchman

Watching fresh Vite, Next, and Expo projects on a Mac, a query takes 3.7 ms where watchman takes 100, mostly because there's no cookie file to wait for. The first scan is 26 ms to 112, and memory 9.6 MB to 26.5.

= Staying small

Deleted worktrees are dropped within a couple of minutes, and a root nobody has asked about goes after an hour. `status` leads with the memory footprint instead of RSS, since macOS compresses an idle daemon down to a few MB resident while it still owes gigabytes. That hid a leak in this one for months.

= jj

A jj repository gets a small index of events instead of every file, and `.gitignore` is respected, so worktrees don't need a `.watchmanconfig` each.

It runs on Linux and on Apple silicon Macs.
