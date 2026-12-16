import { enableAudio, startMusic, stopMusic, tone } from "./audio";
import { loadFighters, prepareFighters } from "./fighters.js";
import { story } from "./story";
import turkish from "./tr.json";
import { translate, language } from "./i18n";
const tr = (v: string) => translate(v, s.lang);
import Phaser from "phaser";
import { App } from "@capacitor/app";
import { native, ad } from "./ads";
import { BOSS_WAVE, Fight, save as s, stages, persist } from "./combat";
import { ready, paintWorld } from "./world";
import { draw } from "./render";
import { $, input, reset } from "./input";
import "./style.css";
const menu = $("#menu"),
  deck = $("aside");
let f: Fight | undefined,
  level = s.stage,
  art = "k0",
  locked = false;
type Option = [string, () => unknown];
function page(
  title: string,
  desc: string,
  buttons: Option[],
  label = "JAWK   ★   ANCHOR BAY",
  portrait = "k0",
) {
  stopMusic();
  reset();
  art = portrait;
  deck.hidden = true;
  menu.hidden = false;
  menu.innerHTML =
    "<b>" +
    label +
    "</b>" +
    (title ? "<h2>" + tr(title) + "</h2>" : "<h1>Harbor<em>Rampage</em></h1>") +
    "<p>" +
    desc +
    "</p><nav></nav>";
  for (const [name, fn] of buttons) {
    const b = document.createElement("button");
    b.textContent = tr(name);
    b.onclick = () => {
      if (!locked) {
        enableAudio(s.sound);
        tone(550);
        fn();
      }
    };
    menu.querySelector("nav")!.append(b);
  }
}
function home() {
  level = s.stage;
  page("", "", [
    [
      s.wave ? "Continue" : "Start",
      () => (s.wave ? start() : s.open ? intro() : story(false, () => intro())),
    ],
    ["Districts", map],
    ["Shop", shop],
    ["Options", settings],
    ["Guide", guide],
    ["Records", records],
  ]);
}
function records() {
  page(
    "Logbook",
    "XP " +
      s.xp +
      " • Best combo ×" +
      s.best +
      "<br>" +
      [
        s.best >= 10 ? "★ Combo captain" : "☆ Chain 10 hits",
        s.wins ? "★ First victory" : "☆ Win a district",
        s.wins === 1023 ? "★ Bay legend" : "☆ Clear all districts",
      ].join("<br>"),
    [
      ["Back", home],
      ["Credits", credits],
    ],
  );
}
function settings() {
  page("Options", "", [
    [
      ["Easy", "Normal", "Hard"][s.mode],
      () => {
        s.mode = (s.mode + 1) % 3;
        persist();
        settings();
      },
    ],
    [
      tr("Sound") + " " + (s.sound ? "ON" : "OFF"),
      () => {
        s.sound = !s.sound;
        enableAudio(s.sound);
        if (s.sound) tone(660);
        persist();
        settings();
      },
    ],
    [
      tr("Language") + " " + s.lang,
      () => {
        s.lang = language(s.lang);
        persist();
        settings();
      },
    ],
    ["Back", home],
  ]);
}
function guide() {
  page(
    "How to play",
    s.lang === "tr"
      ? "WASD veya yön tuşlarıyla hareket et. J yumruk, K tekme, L zıplama, I savunma, U özel güç. Esc oyunu duraklatır.<br><br>10 grubu yen, ardından bölüm lideriyle dövüş. Ok çıkınca sağa ilerle."
      : "Move with WASD or arrows. Hold J to punch, K to kick, L to jump, I to guard. U spends 50 energy. Jump + U unlocks after district 1. At district 5, 100 energy triggers Final Stand. Esc pauses.<br><br>Move right after each fight. Beat 10 groups to reach the boss. Attack when you see !",
    [["Back", home]],
    "FIELD NOTES",
    "k3",
  );
}
function map() {
  page(
    "Anchor Bay",
    "",
    [
      ["Back", home],
      ...stages
        .slice(0, s.open + 1)
        .map((_, i): Option => [
          ((s.wins >> i) & 1 ? "★ " : "") + (i + 1),
          () => intro(i),
        ]),
    ],
    s.open + 1 + " / 10   DISTRICTS",
  );
}
function intro(i = s.open) {
  level = i;
  page(
    s.lang === "tr" ? turkish[i][0] : stages[i].title,
    s.lang === "tr" ? turkish[i][1] : stages[i].story,
    [
      [
        "Fight",
        () => {
          s.stage = i;
          s.wave = 0;
          persist();
          start();
        },
      ],
      ["Back", home],
    ],
    "CHAPTER  " + (i + 1) + "   /   10",
    "k1",
  );
}
function start() {
  level = s.stage;
  f = new Fight();
  if (f.wave === BOSS_WAVE) boss();
  else play();
}
function boss() {
  page(
    stages[level].boss,
    "“" + (s.lang === "tr" ? turkish[level][2] : stages[level].taunt) + "”",
    [["Showdown", play]],
    "IRON ANCHOR   /   COMMANDER",
    "k" + (15 + level),
  );
}
function play() {
  void startMusic(level, f?.wave === BOSS_WAVE);
  document
    .querySelectorAll("#actions button")
    .forEach(
      (b, i) =>
        (b.textContent = tr(["Hit", "Kick", "Jump", "Burst", "Guard", "Ⅱ"][i])),
    );
  reset();
  menu.hidden = true;
  deck.hidden = false;
}
function pause() {
  if (!menu.hidden) return;
  page("Paused", stages[level].title, [
    ["Resume", play],
    ["Checkpoint", start],
    ["Home", home],
  ]);
}
function shop(msg = "") {
  const items: Option[] = [];
  for (const k of ["str", "armor", "power", "med"] as const) {
    const price = k === "med" ? 25 : 40 + 25 * s[k];
    if (s[k] < 6)
      items.push([
        { str: "Punch", armor: "Health", power: "Burst", med: "Revive kit" }[
          k
        ] +
          " " +
          s[k] +
          " • " +
          price,
        () => {
          if (s.cash < price) return shop("Need more coins");
          s.cash -= price;
          s[k]++;
          persist();
          shop("Purchased");
        },
      ]);
  }
  page(
    "Outfitters",
    msg,
    [["Back", home], ...items],
    "◈ " + s.cash + "   /   COINS",
    "k2",
  );
}
async function reward(kind: "revive" | "double", fn: () => void) {
  locked = true;
  const ok = await ad(kind);
  locked = false;
  if (ok) fn();
  else $("p").textContent = "No reward available. Try again later.";
}
function lost() {
  const a: Option[] = [
    ["Retry checkpoint", start],
    ["Home", home],
  ];
  if (native && !f!.revived)
    a.push([
      "Watch ad • revive",
      () =>
        reward("revive", () => {
          f!.revived = true;
          f!.hero.hp = f!.hero.max;
          f!.hero.flash = 2;
          play();
        }),
    ]);
  page(
    "Knocked out",
    "Your last checkpoint is safe.",
    a,
    "KIT   /   DOWN",
    "m14",
  );
}
function won(double = false) {
  const a: Option[] = [
    [
      level === 9 ? "Finale" : "Next district",
      () => (level === 9 ? story(true, ending) : intro(level + 1)),
    ],
    ["Home", home],
    ["Shop", shop],
  ];
  if (native && !double)
    a.push([
      "Watch ad • +50",
      () =>
        reward("double", () => {
          s.cash += 50;
          persist();
          won(true);
        }),
    ]);
  page(
    "District clear",
    stages[level].boss + " defeated • +" + (double ? 100 : 50) + " coins",
    a,
    stages[level].title,
    "m15",
  );
}
function ending() {
  level = 0;
  page(
    "Home tide",
    s.lang === "tr"
      ? "Amiral yenildi. Kit liman kapılarını açtı. Çanlar çalarken balıkçılar evlerine dönüyor."
      : "The Admiral falls. Kit opens the harbor gates. The fishing fleet sails home as the bells of Anchor Bay ring out.",
    [["Credits", credits]],
    "ANCHOR BAY   /   DAWN",
    "k1",
  );
}
function credits() {
  page(
    "Harbor Rampage",
    "An original arcade adventure by Jawk<br>Powered by Phaser & Capacitor<br>Illustrations made with OpenAI<br><br>Thanks for playing!",
    [["Home", home]],
    "★   THE END   ★",
  );
}
class Harbor extends Phaser.Scene {
  surface!: Phaser.Textures.CanvasTexture;
  preload() {
    loadFighters(this);
    ready(level);
  }
  create() {
    prepareFighters(this);

    this.surface = this.textures.createCanvas("screen", 1920, 1080)!;
    this.add.image(0, 0, "screen").setOrigin(0);
    input(pause);
    home();
    document.onvisibilitychange = () => {
      if (document.hidden) {
        pause();
        enableAudio(false);
      }
    };
    if (native)
      void App.addListener("backButton", () => {
        if (menu.hidden) pause();
        else if (!locked) home();
      });
  }
  update(t: number, dt: number) {
    if (menu.hidden && f && ready(level)) {
      const event = f.step(Math.min(dt / 1000, 0.05));
      if (event === "lost") lost();
      if (event === "next" && f.wave === BOSS_WAVE) boss();
      if (event === "won") {
        won();
        if (native && level % 3 === 2) {
          locked = true;
          void ad("break").finally(() => (locked = false));
        }
      }
    }
    const loaded = paintWorld(
      level,
      f && f.level === level && (menu.hidden || s.wave > 0) ? f.scroll : 0,
    );
    const ctx = this.surface.context;
    if (!loaded && menu.hidden) {
      ctx.fillStyle = "#061828";
      ctx.fillRect(0, 0, 1920, 1080);
      ctx.fillStyle = "#ffdc38";
      ctx.font = "bold 58px sans-serif";
      ctx.fillText(s.lang === "tr" ? "Yükleniyor…" : "Loading…", 760, 540);
    } else draw(ctx, f, t / 1000, !!menu.hidden, level, art);
    this.surface.refresh();
  }
}
new Phaser.Game({
  type: Phaser.AUTO,
  transparent: true,
  width: 1920,
  height: 1080,
  parent: "game",
  scene: Harbor,
  audio: { noAudio: true },
  banner: false,
});
if (import.meta.env.PROD && !native && "serviceWorker" in navigator)
  void navigator.serviceWorker.register("./sw.js").catch(console.warn);
