import { paintFighter } from "./fighters.js";
import { BOSS_WAVE, Fight, Unit, save } from "./combat";
export function draw(
  c: CanvasRenderingContext2D,
  f: Fight | undefined,
  t: number,
  playing: boolean,
  level: number,
  art: string,
) {
  const text = (
    msg: string,
    x: number,
    y: number,
    size = 19,
    color = "#fff6d7",
    align: CanvasTextAlign = "left",
  ) => {
    c.font = "italic 1000 " + size + "px sans-serif";
    c.textAlign = align;
    c.lineWidth = 5;
    c.strokeStyle = "#08182a";
    c.strokeText(msg, x, y);
    c.fillStyle = color;
    c.fillText(msg, x, y);
  };
  const bar = (x: number, y: number, w: number, v: number, color: string) => {
    c.fillStyle = "#081628";
    c.fillRect(x - 3, y - 3, w + 6, 17);
    c.fillStyle = color;
    c.fillRect(x, y, w * Math.max(0, v), 11);
  };
  c.clearRect(0, 0, c.canvas.width, c.canvas.height);
  c.save();
  c.scale(2, 2);
  function actor(u: Unit, size: number, air = 0) {
    c.save();
    c.translate(u.x, u.y);
    c.fillStyle = "#07172e75";
    c.beginPath();
    c.ellipse(0, -3, size * 0.32, size * 0.06, 0, 0, 7);
    c.fill();
    c.translate(0, -air);
    if (u.id >= 0) {
      bar(-38, -size - 12, 76, u.hp / u.max, "#fb5541");
      if (u.warn > 0) text("!", 0, -size - 24, 40, "#ffbe19", "center");
    }
    c.scale(u.face, 1);
    paintFighter(c, u, size, playing ? f : undefined, t);
    c.restore();
  }
  if (!playing) {
    actor(new Unit(706, 498, -1, 1, art), 398);
    c.restore();
    return;
  }
  if (!f) {
    c.restore();
    return;
  }
  const h = f.hero;
  if (f.moving) text(save.lang === "tr" ? "İLERİ ➜" : "GO  ➜", 785, 212, 37, "#ffdc38");
  if (f.target) {
    c.fillStyle = "#fc341964";
    c.fillRect(f.target - 48 - level * 3, 265, 96 + level * 6, 275);
    text(f.stage.hazard.toUpperCase(), f.target, 285, 20, "#ffca23", "center");
  }
  for (const u of [h, ...f.enemies].sort((a, b) => a.y - b.y))
    actor(
      u,
      u === h ? 144 : u.id >= 24 ? 196 : 132,
      u === h ? Math.sin((f.air / 0.58) * Math.PI) * 110 : 0,
    );
  for (const p of f.effects)
    text(p.msg, p.x, p.y - (0.52 - p.t) * 100, 27, "#ffdc38", "center");
  text("KIT  /  " + Math.ceil(h.hp) + " HP", 22, 30);
  bar(24, 41, 216, h.hp / h.max, "#41efb4");
  bar(24, 60, 216, f.energy / 100, "#ffc43a");
  text("◈ " + (save.cash + f.earned), 24, 96);
  text(
    level +
      1 +
      "   /   " +
      (f.wave === BOSS_WAVE ? f.stage.boss : f.stage.title).toUpperCase(),
    490,
    32,
    21,
    "#ffdb64",
    "center",
  );
  text(
    f.wave === BOSS_WAVE
      ? "BOSS"
      : (save.lang === "tr" ? "GRUP  " : "WAVE  ") +
          (f.wave + 1) +
          " / " +
          BOSS_WAVE,
    490,
    58,
    17,
    "#fff",
    "center",
  );
  if (f.combo > 0 && f.chain > 1)
    text("×" + f.chain + " COMBO", 787, 49, 25, "#ffcf27", "center");
  if (f.rage > 0) text("★ " + Math.ceil(f.rage), 270, 65, 24, "#ffcd11");
  if (f.guard) text("GUARD", h.x, h.y - 155, 18, "#66ffff", "center");
  c.restore();
}
