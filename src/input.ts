export const $ = (s: string) => document.querySelector<HTMLElement>(s)!;
const keys = new Set<string>(),
  pad = $("#pad");
let x = 0,
  y = 0,
  id = -1;
export const held = (k: string) => keys.has(k);
export const axes = () => [
  x + Number(held("d")) - Number(held("a")),
  y + Number(held("s")) - Number(held("w")),
];
export function reset() {
  keys.clear();
  x = y = 0;
  id = -1;
  $("i").style.translate = "0 0";
  document.querySelectorAll(".down").forEach((e) => e.classList.remove("down"));
}
export function input(pause: () => void) {
  const map: Record<string, string> = {
    arrowup: "w",
    arrowdown: "s",
    arrowleft: "a",
    arrowright: "d",
    " ": "l",
  };
  onkeydown = (e) => {
    const k = e.key.toLowerCase();
    if (k === "escape" && !e.repeat) pause();
    keys.add(map[k] || k);
  };
  onkeyup = (e) => {
    const k = e.key.toLowerCase();
    keys.delete(map[k] || k);
  };
  pad.onpointerdown = (e) => {
    id = e.pointerId;
    pad.setPointerCapture(id);
    move(e);
  };
  function move(e: PointerEvent) {
    if (e.pointerId !== id) return;
    const r = pad.getBoundingClientRect(),
      a = (e.clientX - r.left) / r.width - 0.5,
      b = (e.clientY - r.top) / r.height - 0.5,
      n = Math.max(0.23, Math.hypot(a, b));
    x = a / n;
    y = b / n;
    $("i").style.translate = x * 58 + "% " + y * 58 + "%";
  }
  pad.onpointermove = move;
  pad.onlostpointercapture = (e) => {
    if (id === e.pointerId) {
      x = y = 0;
      id = -1;
      $("i").style.translate = "0 0";
    }
  };
  ["Hit", "Kick", "Jump", "Burst", "Guard", "Ⅱ", "Grab"].forEach((label, i) => {
    const b = document.createElement("button"),
      key = "jklui g"[i];
    b.textContent = label;
    b.style.right = [3, 12, 3, 12, 21, 2, 21][i] + "%";
    b.style.bottom = [5, 4, 21, 20, 5, 83, 20][i] + "%";
    b.onpointerdown = (e) => {
      if (i === 5) {
        pause();
        return;
      }
      b.setPointerCapture(e.pointerId);
      keys.add(key);
      b.classList.add("down");
    };
    b.onlostpointercapture = () => {
      keys.delete(key);
      b.classList.remove("down");
    };
    $("#actions").append(b);
  });
}
