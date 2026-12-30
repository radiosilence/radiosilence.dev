# Writing a game

A game is a directory here. Its name is its address: `going-up/` is at `/going-up`. It needs nothing else to be on the home page, in `/llms.txt` and on a social card, so an author changes no file outside it. `shared/` is not for editing. `stub/` is the smallest whole game.

| File | |
|---|---|
| `about.txt` | What the pages say of it, below. |
| `main.js` | Exports `mount`. May import anything beside it, and `../shared/loop.js`. |
| `picture.svg` | For the home page and the card. `viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice"`, and no text: a card has words over the lower half, and the home page shows the middle, nearly square. |
| `style.css` | Optional. Styles the stage and nothing outside it. |
| `*.test.js` | Optional. `cargo test` runs them with Node. |

`about.txt` has a name, a colon and a value on each line. All are needed but `draft`; `about` and `control` can be repeated.

```
draft: yes
title: Stub
teaser: One line, for the home page, the card and search results.
about: A paragraph.
needs: Keyboard, mouse or touch
control: Arrows or WASD | Move
calm: What is different in calm mode.
ceiling: 100 KB
```

With `draft: yes` a game has a page and nothing links to it. `draft: no` is the same as leaving the line out. `ceiling` is for the game's own files, compressed, and a test holds it to that.

## The contract

```js
export const mount = ({ stage, seed, dice, input, sound, save, settings, asked, say }) => ({
  step() {},                      // a sixtieth of a second, and never while paused
  draw(between) {},               // `between` is how far it is to the next step, from 0 up to 1
  resize(width, height, ratio) {}, // optional: before the first draw, and whenever the stage changes, in CSS pixels
  destroy() {},                   // optional: only for what is outside the stage
});
```

`mount` can be async. "Start again" destroys the game and mounts another. The shell has the loop, the pause, half speed, full screen and the settings, so a game has no loop, no pause and no timers. The stage is `inert` whenever the game isn't playing, so nothing on it can be clicked or have the focus then.

- **`stage`** is an empty element for a canvas or anything else. It is 16:9, or 3:4 on a phone held upright, and any size. On a phone held sideways it has nearly the whole height of the screen. Draw for what `resize` gives.
- **`dice()`** is from 0 up to 1, and `dice.below(6)` is a whole number from 0 to 5. Both follow `seed`.
- **`input.bind({ jump: ["Space", "Pointer"] })`** names actions, by a KeyboardEvent's `code`, `Pointer` for the main button or a finger, and `Pointer2` for the other button. Then `input.held("jump")`, `input.pressed("jump")` for the step after it went down, and `input.pointer.x` and `.y` in the stage's CSS pixels, which are 0 until the pointer first moves in a new game and stay put while it's paused. `input.button(element, "jump")` makes an element a button to hold. It acts as it's pressed, and it's let go of when the finger lifts anywhere, or when the game hides it or takes it away. The click of that same press comes afterwards, and on a touch screen it goes to whatever is under the finger by then.
- **`sound.tone({ from, to, shape, length, loud, attack, pan, at })`** and **`sound.noise({ filter, from, to, q, … })`** play one sound. **`sound.always((context, out) => stop)`** is for rain and music. All of them are silent until somebody turns the sound on.
- **`save.write(version, record)`** and **`save.read(version)`**, which is `null` for no record or another version. Read before the first write. The game may be open in two tabs, and a record is never half of one and half of the other: once another tab has written, this one's writes are refused and the shell throws its game away, so that Play goes on from the newer record. A write reaches the storage about a tenth of a second later, once no other tab is writing, or at once if the page closes. `save.read` has it straight away.
- **`save.joins((was, now) => record)`**, called before the first write, is for a record of best scores, where neither tab should lose anything: it makes one record of what's kept and what's being written, and `save.write` answers with it. `was` comes from the storage, so don't trust its shape. Leave it out where the record is how far somebody has got in a story.
- **`settings.calm`** can change while the game runs, so read it when drawing.
- **`asked`** is the page's query, for a game's own `?level=3` or `?robot=400`.
- **`say(text)`** tells a screen reader.

## One exact moment

`/stub?seed=7&at=600` mounts that seed, takes 600 steps, draws once and stops, with no progress read or written. `at` goes up to 36000, which is ten minutes. "Start again" and "Forget my progress" are off there. That holds only if the game moves by its steps: no `Math.random`, `Date`, `performance.now`, timers or CSS animations in anything that can be seen. Nothing is pressed on the way and `input` stays silent, so to reach the interesting parts give the game a robot, turned on through `asked`, that acts from inside `step`.

`mise run poi` serves the files as they are on disk: reload to see a change. A new file, or a change to `about.txt`, needs it started again. Then, for a picture and for the check that nothing flashes:

```sh
mise run poi:look 'http://127.0.0.1:3000/stub?seed=7&at=600' /tmp/stub.png
mise run poi:look 'http://127.0.0.1:3000/stub?seed=7&at=0' --flashes 10
```

## What the page won't allow

- Everything comes from this site. A `style="…"` in markup is refused, as are `blob:` images and workers; `element.style.x = …` and `new Worker(new URL("./worker.js", import.meta.url), { type: "module" })` are not.
- Fetch a file with `new URL("./levels.json", import.meta.url)`. A path from the root misses the release and isn't found.
- `Tab` and `Escape` belong to the page. So do Ctrl, Alt and Cmd.
- The stage is in a shadow root: `document.querySelector` doesn't find what is on it, and `stage.querySelector` does. The site's fonts and its custom properties, such as `var(--mono)`, still reach it.
- Binding `Pointer` takes every press on the stage except those on buttons, links and fields. Put `data-own` on anything else that has a click of its own.
