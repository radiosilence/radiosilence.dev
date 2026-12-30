// Keys, mouse and touch as the actions that a game names. A key is where it is on the keyboard and not what is printed on
// it, so WASD is a square on every layout.

const TYPED = "input, textarea, select, [contenteditable]";
const PRESSED = "button, a[href], summary, label";
const KEPT = /^(Tab|Escape|(Control|Alt|Meta)(Left|Right))$/;

export const input = (stage) => {
  const actions = new Map();
  const held = new Map();
  const fresh = new Set();
  const nowhere = { x: 0, y: 0, kind: "mouse" }, pointer = { ...nowhere };
  let isLive = false;

  /** What a finger went down on, for as long as it's down. */
  const under = new Map();

  const release = (action, by) => held.get(action)?.delete(by);
  /** Whether anything holds it. A button that the game has taken away, or hidden, lets go of itself. */
  const isHeld = (action) => {
    const all = held.get(action);
    if (!all) return false;
    for (const by of all) if (under.has(by) && !(under.get(by).isConnected && under.get(by).checkVisibility?.() !== false)) all.delete(by);
    return all.size > 0;
  };
  const press = (action, by) => {
    if (!isLive || !action) return;
    if (!isHeld(action)) fresh.add(action);
    if (!held.has(action)) held.set(action, new Set());
    held.get(action).add(by);
  };
  const clear = () => { held.clear(); fresh.clear(); };

  const on = (event) => {
    const at = event.composedPath?.()[0] ?? event.target;
    return (what) => Boolean(at?.closest?.(what));
  };

  stage.addEventListener("keydown", (event) => {
    // The system keeps the end of a shortcut to itself, and a key would stay down.
    if (event.metaKey || event.ctrlKey || event.altKey) { clear(); return; }
    const action = actions.get(event.code), is = on(event);
    if (!isLive || !action || is(TYPED)) return;
    if (is(PRESSED) && ["Enter", "Space"].includes(event.code)) return;
    event.preventDefault();
    if (!event.repeat) press(action, event.code);
  });
  stage.addEventListener("keyup", (event) => release(actions.get(event.code), event.code));

  const point = (event) => {
    // A game that isn't running doesn't see the mouse, so one exact moment is the same wherever the mouse is.
    if (!isLive || event.isPrimary === false) return;
    const box = stage.getBoundingClientRect();
    Object.assign(pointer, { x: event.clientX - box.left, y: event.clientY - box.top, kind: event.pointerType });
    // A second button pressed while the first is held is told of as a movement, but one that names the button.
    const mayPress = event.button >= 0 && !on(event)(`${TYPED}, ${PRESSED}, [data-own]`);
    for (const [bit, button, code] of [[1, 0, "Pointer"], [2, 2, "Pointer2"]]) {
      const action = actions.get(code);
      if (!(event.buttons & bit)) release(action, code);
      else if (action && event.button === button && mayPress) {
        press(action, code);
        // It's told of the release wherever that happens.
        stage.setPointerCapture?.(event.pointerId);
      }
    }
  };
  const letGo = () => ["Pointer", "Pointer2"].forEach((code) => release(actions.get(code), code));
  for (const kind of ["pointerdown", "pointermove", "pointerup"]) stage.addEventListener(kind, point);
  stage.addEventListener("pointercancel", (event) => { if (event.isPrimary !== false) letGo(); });
  // A finger on something inside the stage has a capture of its own, which isn't this one.
  stage.addEventListener("lostpointercapture", (event) => { if (event.composedPath()[0] === stage) letGo(); });
  // A button may have gone by the time its finger lifts, and then only the page hears of it.
  for (const kind of ["pointerup", "pointercancel"]) stage.ownerDocument.addEventListener(kind, ({ pointerId }) => {
    const by = `finger ${pointerId}`;
    under.delete(by);
    for (const all of held.values()) all.delete(by);
  }, true);
  stage.addEventListener("contextmenu", (event) => { if (isLive && actions.has("Pointer2")) event.preventDefault(); });

  return {
    /** What a game is given. */
    game: {
      /** `{ jump: ["Space", "Pointer"] }`: a KeyboardEvent's `code`, or `Pointer` and `Pointer2` for the buttons of a mouse. */
      bind(named) {
        clear();
        actions.clear();
        for (const [action, codes] of Object.entries(named)) {
          for (const code of codes) {
            if (KEPT.test(code)) throw new Error(`${code} belongs to the page`);
            actions.set(code, action);
          }
        }
        // A finger that plays the game shouldn't move the page as well.
        stage.style.touchAction = actions.has("Pointer") ? "none" : "manipulation";
      },
      held: isHeld,
      /** Whether it went down since the last step. */
      pressed: (action) => fresh.has(action),
      /** Makes an element on the stage hold an action for as long as it's pressed, with any finger. */
      button(element, action) {
        element.dataset.own = "";
        element.style.touchAction = "none";
        element.addEventListener("pointerdown", ({ pointerId }) => {
          under.set(`finger ${pointerId}`, element);
          press(action, `finger ${pointerId}`);
        });
        element.addEventListener("pointerleave", ({ pointerId }) => release(action, `finger ${pointerId}`));
        // From a keyboard, a press has no pointer and no length.
        element.addEventListener("click", (event) => { if (!event.detail && isLive) fresh.add(action); });
      },
      pointer,
    },
    live(is) { isLive = is; clear(); },
    stepped() { fresh.clear(); },
    unbind() { clear(); actions.clear(); Object.assign(pointer, nowhere); },
  };
};
