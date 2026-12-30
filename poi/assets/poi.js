// What a page can do that needs a script. Every page works without it. Pages are changed in place, so nothing here holds
// on to an element: it listens on the document, and what moves is an element of its own.
(() => {
  const root = document.documentElement;
  root.dataset.js = "";
  const kept = (() => { try { return localStorage; } catch { return {}; } })();
  if (kept.pov === "sam") root.dataset.pov = "sam";

  const say = (button, text) => {
    const was = button.dataset.was ??= button.textContent;
    button.textContent = text;
    setTimeout(() => { button.textContent = was; }, 2000);
  };
  const copy = async (button, text) => {
    try { await navigator.clipboard.writeText(text); say(button, "Copied"); } catch { prompt("Copy this:", text); }
  };

  document.addEventListener("click", async (event) => {
    const on = (name) => event.target.closest?.(`[data-${name}]`);
    let button;
    if (on("pov-toggle")) {
      const sam = root.dataset.pov !== "sam";
      if (sam) root.dataset.pov = "sam"; else delete root.dataset.pov;
      try { kept.pov = sam ? "sam" : ""; } catch { /* It lasts as long as the page, then. */ }
    } else if ((button = on("share"))) {
      const text = button.dataset.share, url = location.href;
      if (navigator.share) { try { await navigator.share({ text, url }); } catch { /* They thought better of it. */ } }
      else copy(button, `${text} ${url}`);
    } else if ((button = on("copy"))) copy(button, document.querySelector(button.dataset.copy).textContent.trim());
    else if ((button = on("say"))) speak(button.dataset.say);
  });

  // The Machine has no voice, so it borrows one for each word.
  const speak = (text) => {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const voices = speechSynthesis.getVoices().filter((voice) => voice.lang.startsWith("en"));
    text.split(/\.\s*/).filter(Boolean).forEach((word, at) => {
      const said = new SpeechSynthesisUtterance(word);
      if (voices.length) said.voice = voices[(at * 7 + word.length) % voices.length];
      said.rate = 0.85;
      said.pitch = [0.7, 1.2, 0.9, 1.1][at % 4];
      speechSynthesis.speak(said);
    });
  };

  // 1 to 7 or a letter answers; Backspace goes back.
  document.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
    if (event.target.closest?.("input, textarea, select, summary, [data-game]")) return;
    if (event.key === "Backspace") { document.querySelector("[data-back]")?.click(); return; }
    const answers = [...document.querySelectorAll("[data-answer]")];
    const key = event.key.toLowerCase();
    const at = /^[1-9]$/.test(key) ? key - 1 : /^[a-g]$/.test(key) ? key.charCodeAt(0) - 97 : -1;
    if (answers[at]) { event.preventDefault(); answers[at].click(); }
  });

  // People going by on the front page. Whoever is nearest to the pointer, or to the middle, is looked into.
  const NOTICED = [
    "Third time round the block. He's working up to something. It's a proposal.",
    "Late for the dentist. On purpose.",
    "Two phones. One of them's for the dog sitter.",
    "Told them she was in Leeds.",
    "Carrying somebody else's umbrella. Knows it.",
    "Has rehearsed this conversation eleven times. Will order a coffee and leave.",
    "Library book, nineteen years overdue. Still thinks about it.",
    "First day. Has already walked past the right door twice.",
    "Won forty dollars. Hasn't told anybody.",
    "Humming. Unaware that it's out loud.",
    "Gave up smoking. Is following a man who hasn't.",
    "Three people love her. She's counted two.",
    "It's his birthday. Nobody at work has said.",
    "Going home. It's been a good day.",
    "Not a threat. Terrible haircut.",
    "Bought flowers for himself. Good.",
  ];
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  customElements.define("poi-feed", class extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return this.start();
      const shadow = this.attachShadow({ mode: "open" });
      const style = new CSSStyleSheet();
      style.replaceSync(":host{position:relative}::slotted(svg){width:100%;height:100%}canvas{position:absolute;inset:0;width:100%;height:100%}");
      shadow.adoptedStyleSheets = [style];
      this.canvas = document.createElement("canvas");
      shadow.append(document.createElement("slot"), this.canvas);
      this.start();
    }
    start() {
      const mix = (n) => Math.floor(Math.random() * n);
      this.people = Array.from({ length: 11 }, (_, at) => ({
        x: Math.random(), depth: 0.35 + (at / 11) * 0.65, way: mix(2) ? 1 : -1, pace: 0.6 + Math.random() * 0.7,
        step: Math.random() * 6, says: NOTICED[(at * 5 + mix(16)) % NOTICED.length], id: 1000 + mix(8999), seen: 0,
      }));
      this.point = null;
      this.onpointermove = (event) => {
        const box = this.getBoundingClientRect();
        this.point = [event.clientX - box.left, event.clientY - box.top];
      };
      this.onpointerleave = () => { this.point = null; };
      let last = performance.now();
      const frame = (now) => {
        if (!this.isConnected) return;
        const passed = Math.min(now - last, 60) / 1000;
        last = now;
        if (this.getBoundingClientRect().bottom > 0) this.draw(still.matches ? 0 : passed);
        this.next = still.matches ? setTimeout(() => frame(performance.now()), 250) : requestAnimationFrame(frame);
      };
      frame(last);
    }
    draw(passed) {
      const { canvas, people } = this, ratio = Math.min(devicePixelRatio || 1, 2);
      const w = this.clientWidth, h = this.clientHeight;
      const [wide, high] = [w, h].map((size) => Math.round(size * ratio));
      if (canvas.width !== wide || canvas.height !== high) { canvas.width = wide; canvas.height = high; }
      const on = canvas.getContext("2d");
      on.setTransform(ratio, 0, 0, ratio, 0, 0);
      on.clearRect(0, 0, w, h);
      const sam = root.dataset.pov === "sam", mark = sam ? "#ff2a44" : "#eee93c";
      const at = this.point ?? [w * 0.5, h * 0.4];
      let nearest, least = Infinity;
      // A narrow street has room for fewer.
      const here = people.filter((_, at) => at % 11 >= 11 - Math.max(4, Math.min(11, Math.round(w / 90))));
      for (const one of here) {
        one.x += (one.way * one.pace * one.depth * passed * 46) / w;
        if (one.x < -0.08) one.x = 1.08;
        if (one.x > 1.08) one.x = -0.08;
        one.step += one.pace * passed * 7;
        one.high = h * (0.14 + one.depth * 0.42);
        one.foot = h * (0.44 + one.depth * 0.42);
        const away = Math.hypot(one.x * w - at[0], (one.foot - one.high * 0.9 - at[1]) * 0.6);
        one.away = one.x > 0.05 && one.x < 0.95 ? away : Infinity;
        if (one.away < least) { least = one.away; nearest = one; }
      }
      // Whoever was being looked into goes on being, for as long as it takes to read, or until somebody else is pointed at.
      const now = performance.now(), before = this.looked;
      if (before && before.away < Infinity && here.includes(before) && (this.point ? before.away < least + 14 : now - this.since < 4500)) nearest = before;
      if (nearest !== before) { this.looked = nearest; this.since = now; }
      for (const one of here) {
        const { high, foot } = one, x = one.x * w, head = high * 0.075, swing = Math.sin(one.step) * high * 0.12;
        on.fillStyle = `rgb(${[14, 16, 17].map((c) => Math.round(c + (1 - one.depth) * 34)).join()})`;
        on.strokeStyle = on.fillStyle;
        on.lineCap = "round";
        on.lineWidth = high * 0.085;
        const hip = foot - high * 0.46;
        on.beginPath();
        for (const leg of [swing, -swing]) { on.moveTo(x, hip); on.lineTo(x + leg, foot); }
        on.stroke();
        on.beginPath();
        on.roundRect(x - high * 0.12, foot - high * 0.84, high * 0.24, high * 0.46, high * 0.07);
        on.arc(x, foot - high * 0.93, head, 0, Math.PI * 2);
        on.fill();
        const it = one === nearest;
        one.seen = Math.min(1, Math.max(0, one.seen + (it ? 4 : -4) * (passed || 1)));
        const side = head * (it ? 4.4 : 3.6), left = x - side / 2, top = foot - high * 0.93 - side / 2;
        on.lineWidth = it ? 2.5 : 1.5;
        on.strokeStyle = it ? mark : "#ffffffb0";
        on.beginPath();
        if (sam) on.arc(x, top + side / 2, side * 0.62, 0, Math.PI * 2);
        else {
          const arm = side / 4;
          for (const [cx, cy, dx, dy] of [[left, top, 1, 1], [left + side, top, -1, 1], [left, top + side, 1, -1], [left + side, top + side, -1, -1]]) {
            on.moveTo(cx + dx * arm, cy); on.lineTo(cx, cy); on.lineTo(cx, cy + dy * arm);
          }
        }
        on.stroke();
      }
      // Whatever is said of somebody is in front of everybody.
      if (nearest) {
        const one = nearest, { high, foot } = one, x = one.x * w, side = high * 0.33, left = x - side / 2, top = foot - high * 0.93 - side / 2;
        const words = one.says.split(" "), lines = [`SUBJECT ${one.id}`], most = Math.min(300, w * 0.6);
        on.font = "14px B612, sans-serif";
        for (const word of words) {
          const line = lines.length > 1 ? `${lines.at(-1)} ${word}` : word;
          if (lines.length > 1 && on.measureText(line).width < most) lines[lines.length - 1] = line; else lines.push(word);
        }
        const wide = Math.max(...lines.map((line) => on.measureText(line).width), 100) + 20, tall = lines.length * 20 + 12;
        const toLeft = x + side + wide > w - 8;
        // Beside the box, or above it where there is no room beside.
        const isNarrow = w < 640;
        const tx = Math.max(8, Math.min(isNarrow ? x - wide / 2 : toLeft ? left - wide - 10 : left + side + 10, w - wide - 8));
        const ty = Math.max(8, isNarrow ? top - tall - 8 : top - 4);
        on.globalAlpha = one.seen;
        on.fillStyle = sam ? "#fffffff2" : "#000000d9";
        on.fillRect(tx, ty, wide, tall);
        on.fillStyle = mark;
        on.fillRect(tx, ty, 3, tall);
        lines.forEach((line, n) => {
          on.font = n ? "14px B612, sans-serif" : "700 12px 'B612 Mono', monospace";
          on.fillStyle = n ? (sam ? "#0d0d0d" : "#fff") : (sam ? "#b80f28" : mark);
          on.fillText(line, tx + 12, ty + 21 + n * 20);
        });
        on.globalAlpha = 1;
      }
    }
    disconnectedCallback() { cancelAnimationFrame(this.next); clearTimeout(this.next); }
  });
})();
