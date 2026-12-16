#import "article.typ": *

I hate the concept of people profiting off others' misery and struggle. So I set out to build something easily better than the paid, closed source alternatives, and released it for free, to help people live the healthier lives they want without being productised by those wishing to exploit their difficulties.

The free option didn't cut it either: Drinkaware's app is slow, can't graph, can't export, and treats a forgotten day the same as a dry one.

= The model

- An unlogged day is unknown. It only counts as dry if you mark it, and gaps stay out of the averages.
- Days end at 5am (configurable), because the 1am pint belongs to the night it was part of.
- A drink is a name, a type, and a strength. A size and a price belong to the pour, so fixing an ABV fixes every entry that used it.
- Totals are derived from entries in the same transaction as the write, never incremented, so they can't drift.

= Logging

One tap on a tile. The grid ranks what you usually drink around this time on this kind of day, with a 45-day half-life so it follows a changed habit. Widgets, Shortcuts, and the Action Button go through the same write path as the app.

= Cutting down

A daily budget tapers at a pace you set, within UK clinical guidance. Charts are running totals against yesterday and your usual. Overnight HRV, heart rate, and sleep stages come from Apple Health, filed under the evening before, so a heavy Friday shows up on Friday.

= Under it

SwiftUI and SQLite on iOS, Compose and Room on Android, over a shared Rust core (uniffi) for units, days, goals, and backups. iPhones sync through your own private CloudKit database, so there's no GrogLog server. It exports as Markdown or JSON.
