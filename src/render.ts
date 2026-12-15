import { Fight, Unit, save } from "./combat";
const frames: Record<string, HTMLCanvasElement> = {};
export function atlas(img: HTMLImageElement, key: string) {
  const bg = key === "b",
    cols = "wm".includes(key) ? 4 : 5,
    w = Math.floor(img.width / cols),
    h = Math.floor(img.height / (bg ? 2 : cols));
  for (let i = 0; i < (bg ? 10 : cols * cols); i++) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(
      img,
      -Math.round(((i % cols) * img.width) / cols),
      -Math.floor(i / cols) * h,
    );
    if (!bg) {
      const pixels = ctx.getImageData(0, 0, w, h),
        d = pixels.data;
      // Flood from the outside to keep eyes and white costume details opaque.
      const q: number[] = [];
      for (let p = 0; p < w * h; p++)
        if (p < w || p >= w * (h - 1) || p % w === 0 || p % w === w - 1)
          q.push(p);
      while (q.length) {
        const p = q.pop()!,
          j = 4 * p;
        if (!d[j + 3] || Math.min(d[j], d[j + 1], d[j + 2]) < 221) continue;
        d[j + 3] = 0;
        q.push(p + 1, p - 1, p + w, p - w);
      }
      ctx.putImageData(pixels, 0, 0);
    }
    frames[key + i] = c;
  }
}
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
  c.save();
  c.scale(2, 2);
  if (playing && f?.freeze) c.translate(Math.random() * 6 - 3, 3);
  const pan =
    playing && f ? (f.hero.x + f.scroll) * 0.13 : 96 + Math.sin(t * 0.42) * 37;
  c.drawImage(frames["b" + level], -pan, -90, 1320, 640);
  const shade = c.createLinearGradient(0, 280, 0, 540);
  shade.addColorStop(0, "#001a3200");
  shade.addColorStop(1, "#081b39a9");
  c.fillStyle = shade;
  c.fillRect(0, 280, 960, 260);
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
    c.rotate(u.warn > 0 ? -0.13 : u.move > 0 ? 0.22 : 0);
    if (u.flash > 0 && Math.floor(u.flash * 25) % 2) c.globalAlpha = 0.52;
    const bounce = Math.sin(t * 6 + u.x * 0.055) * size * 0.018;
    c.drawImage(
      frames[u.art],
      -size / 2 + (u.move > 0 ? 29 : 0),
      -size + bounce,
      size,
      size - bounce,
    );
    if (f && u === f.hero && f.gear) {
      c.translate(32, -70);
      c.rotate(f.hit > 0 ? 0.63 : -0.5);
      c.drawImage(frames[f.item.art], -10, -68, 86, 86);
    }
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
  if (f.moving) text("GO  ➜", 785, 212 + Math.sin(t * 6) * 6, 37, "#ffdc38");
  if (f.target) {
    c.fillStyle = "#fc341964";
    c.fillRect(f.target - 48 - level * 3, 265, 96 + level * 6, 275);
    text(f.stage.hazard.toUpperCase(), f.target, 285, 20, "#ffca23", "center");
  }
  for (const u of [...f.loot, ...f.shots, h, ...f.enemies].sort(
    (a, b) => a.y - b.y,
  ))
    actor(
      u,
      u === h
        ? 144
        : u.id >= 24
          ? 196
          : u.id >= 0
            ? 132
            : u.id === -2
              ? 78
              : 44,
      u === h ? Math.sin((f.air / 0.58) * Math.PI) * 110 : 0,
    );
  for (const p of f.effects)
    text(p.msg, p.x, p.y - (0.52 - p.t) * 100, 27, "#ffdc38", "center");
  text("KIT  /  " + Math.ceil(h.hp) + " HP", 22, 30);
  bar(24, 41, 216, h.hp / h.max, "#41efb4");
  bar(24, 60, 216, f.energy / 100, "#ffc43a");
  text(
    "◈ " +
      (save.cash + f.earned) +
      "   " +
      (f.gear ? f.item.name + " ×" + f.gear : ""),
    24,
    96,
  );
  text(
    level +
      1 +
      "   /   " +
      (f.wave === 2 ? f.stage.boss : f.stage.title).toUpperCase(),
    490,
    32,
    21,
    "#ffdb64",
    "center",
  );
  text("◆ ".repeat(f.wave + 1), 490, 58, 17, "#fff", "center");
  if (f.combo > 0 && f.chain > 1)
    text("×" + f.chain + " COMBO", 787, 49, 25, "#ffcf27", "center");
  if (f.rage > 0) text("★ " + Math.ceil(f.rage), 270, 65, 24, "#ffcd11");
  if (f.guard) text("GUARD", h.x, h.y - 155, 18, "#66ffff", "center");
  c.restore();
}
