const [WIDE, HIGH] = [320, 180];

export const mount = ({ stage, dice, input, sound, save, settings }) => {
  const canvas = Object.assign(document.createElement("canvas"), { width: WIDE, height: HIGH });
  Object.assign(canvas.style, { width: "100%", height: "100%", imageRendering: "pixelated" });
  stage.append(canvas);
  const on = canvas.getContext("2d");
  input.bind({
    left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"], up: ["ArrowUp", "KeyW"], down: ["ArrowDown", "KeyS"],
    mark: ["Space", "Pointer"],
  });
  const stars = Array.from({ length: 40 }, () => [dice.below(WIDE), dice.below(HIGH)]);
  const marks = save.read(1) ?? [];
  let steps = 0, at = [WIDE / 2, HIGH / 2], was = at;

  return {
    step() {
      steps += 1;
      was = at;
      const way = (less, more) => input.held(more) - input.held(less);
      at = [at[0] + way("left", "right") * 2, at[1] + way("up", "down") * 2];
      if (!input.pressed("mark")) return;
      marks.push(at);
      save.write(1, marks);
      sound.tone({ from: 330, to: 660 });
    },
    draw(between) {
      const [x, y] = at.map((now, side) => was[side] + (now - was[side]) * between);
      const sway = settings.calm ? 0 : Math.sin((steps + between) / 20) * 4;
      on.fillStyle = "#10201c";
      on.fillRect(0, 0, WIDE, HIGH);
      on.fillStyle = "#3f7a63";
      for (const [left, top] of stars) on.fillRect(left, top, 2, 2);
      on.fillStyle = "#e9c46a";
      for (const [left, top] of marks) on.fillRect(left - 1, top - 1, 3, 3);
      on.fillStyle = "#f4f1de";
      on.fillRect(x - 5, y - 5 + sway, 10, 10);
    },
  };
};
