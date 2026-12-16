// The camera uses logical pixels. Art is independent of combat coordinates.
const skyline = [
  [1, 2, 3],
  [2, 1, 6],
  [3, 8, 4],
  [4, 3, 5],
  [5, 4, 3],
  [6, 1, 2],
  [7, 8, 3],
  [8, 3, 7],
  [9, 10, 4],
  [10, 9, 3],
];
const canvas = document.createElement("canvas");
canvas.id = "world";
canvas.setAttribute("aria-hidden", "true");
document.body.prepend(canvas);
const ctx = canvas.getContext("2d", { alpha: false })!;
type Layer = {
  image: HTMLImageElement;
  x: number;
  y: number;
  w: number;
  h: number;
};
type District = { vista: Layer; road: Layer; homes: Layer[] };
let district: District | undefined,
  active = -1,
  pending = -1;
let previous = -1,
  width = 0,
  height = 0;
const margin = 5;
async function layer(name: string, transparent = false): Promise<Layer> {
  const image = new Image();
  image.src = "world/" + name + ".webp";
  await image.decode();
  const w = image.naturalWidth,
    h = image.naturalHeight;
  if (!transparent) return { image, x: 0, y: 0, w, h };
  // Measure the alpha bounds so every building stands on the same baseline.
  const probe = document.createElement("canvas");
  probe.width = 256;
  probe.height = 256;
  const p = probe.getContext("2d")!;
  p.drawImage(image, 0, 0, 256, 256);
  const pixels = p.getImageData(0, 0, 256, 256).data;
  let left = 255,
    top = 255,
    right = 0,
    bottom = 0;
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      if (pixels[(y * 256 + x) * 4 + 3] < 90) continue;
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
  return {
    image,
    x: (left * w) / 256,
    y: (top * h) / 256,
    w: ((right - left + 1) * w) / 256,
    h: ((bottom - top + 1) * h) / 256,
  };
}
let failedAt = -Infinity;
export function ready(level: number) {
  if (active === level) {
    pending = level;
    return true;
  }
  if (pending !== level && performance.now() - failedAt > 2500) {
    pending = level;
    const id = level + 1;
    Promise.all([
      layer("vista" + id),
      layer("road" + id),
      ...skyline[level].map((n) => layer("house" + n, true)),
    ])
      .then(([vista, road, ...homes]) => {
        if (pending !== level) return;
        district = { vista, road, homes };
        active = level;
        previous = -1;
      })
      .catch((err) => {
        if (pending !== level) return;
        console.error(err);
        failedAt = performance.now();
        pending = -1;
      });
  }
  return false;
}
// Absolute indices keep the same arrangement at a checkpoint, regardless of frame rate.
function variation(index: number, seed: number) {
  let k = Math.imul(index + seed * 911, 0x45d9f3b);
  k = Math.imul(k ^ (k >>> 16), 0x45d9f3b);
  return ((k ^ (k >>> 16)) >>> 0) / 4294967296;
}
function tile(
  layer: Layer,
  distance: number,
  y: number,
  w: number,
  h: number,
  left: number,
  right: number,
) {
  const start = Math.floor((distance + left) / w);
  for (let i = start; i * w - distance < right; i++) {
    const x = Math.round((i * w - distance) * 2) / 2;
    ctx.save();
    ctx.translate(x + (i % 2 ? w : 0), y);
    if (i % 2) ctx.scale(-1, 1);
    ctx.drawImage(layer.image, 0, 0, w + 0.5, h);
    ctx.restore();
  }
}
function buildings(phase: number, left: number, right: number, far: boolean) {
  const homes = district!.homes,
    pitch = far ? 336 : 540,
    seed = active * 31 + (far ? 17 : 3);
  const offset = far ? 155 : 50;
  for (
    let i = Math.floor((left + phase) / pitch) - 1;
    i <= (right + phase) / pitch + 1;
    i++
  ) {
    const roll = variation(i, seed);
    if (far && roll < 0.4) continue;
    const part =
      homes[
        i === 0 && !far ? 0 : Math.floor(variation(i, seed + 2) * homes.length)
      ];
    const x = i * pitch - phase + offset + roll * pitch * 0.32;
    const h = Math.min(
      (far ? 101 : 200) * (0.78 + variation(i, seed + 1) * 0.36),
      (pitch * 0.88 * part.h) / part.w,
    );
    const w = (h * part.w) / part.h;
    ctx.save();
    ctx.translate(Math.round(x * 2) / 2, 286);
    if (variation(i, seed + 7) < 0.5) ctx.scale(-1, 1);
    if (far) ctx.globalAlpha = 0.82;
    ctx.drawImage(
      part.image,
      part.x,
      part.y,
      part.w,
      part.h,
      -w / 2,
      -h,
      w,
      h + 1,
    );
    ctx.restore();
  }
}
export function paintWorld(level: number, scroll: number) {
  const loaded = ready(level);
  if (!district) return false;
  const vw = window.innerWidth,
    vh = window.innerHeight;
  if (width === vw && height === vh && scroll === previous) return loaded;
  width = vw;
  height = vh;
  previous = scroll;
  const scale = Math.min(vw / 960, vh / 540);
  const resolution = Math.min(devicePixelRatio, 2304 / vw, 1536 / vh);
  const cw = Math.round(vw * resolution),
    ch = Math.round(vh * resolution);
  if (canvas.width !== cw || canvas.height !== ch) {
    canvas.width = cw;
    canvas.height = ch;
  }
  const left = (960 - vw / scale) / 2,
    top = (540 - vh / scale) / 2,
    right = 960 - left;
  const sx = (cw / vw) * scale,
    sy = (ch / vh) * scale;
  ctx.setTransform(sx, 0, 0, sy, -left * sx, -top * sy);
  const { vista, road } = district;
  const viewHeight = Math.max(352, 310 - top);
  tile(
    vista,
    scroll * 0.11,
    310 - viewHeight,
    Math.max(1024, Math.round((viewHeight * vista.w) / vista.h)),
    viewHeight,
    left - margin,
    right + margin,
  );
  buildings(scroll * 0.3, left, right, true);
  buildings(scroll * 0.65, left, right, false);
  const base = 282;
  tile(
    road,
    scroll,
    base,
    530,
    Math.max(260, 540 - top - base),
    left - margin,
    right + margin,
  );
  const shade = ctx.createLinearGradient(0, base, 0, 540 - top);
  shade.addColorStop(0, "#081322aa");
  shade.addColorStop(0.08, "#07132418");
  shade.addColorStop(0.43, "#09183130");
  shade.addColorStop(1, "#030c22ab");
  ctx.fillStyle = shade;
  ctx.fillRect(
    left - margin,
    base,
    right - left + 2 * margin,
    540 - top - base + 1,
  );
  return loaded;
}
