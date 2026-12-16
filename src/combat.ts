import poses from "./animations.json";
import { items } from "./items";
import { axes, held } from "./input";
type Stage = {
  title: string;
  boss: string;
  story: string;
  taunt: string;
  roster: number[];
  hazard: string;
};
const files = import.meta.glob<Stage>("./stages/*.json", {
  eager: true,
  import: "default",
});
export const stages = Array.from(
  { length: 10 },
  (_, i) => files["./stages/" + (i + 1) + ".json"],
);
export const save = {
  open: 0,
  stage: 0,
  wave: 0,
  cash: 0,
  str: 0,
  armor: 0,
  power: 0,
  best: 0,
  med: 0,
  mode: 1,
  sound: true,
  wins: 0,
  xp: 0,
  lang: navigator.language.slice(0, 2),
};
try {
  Object.assign(save, JSON.parse(localStorage.harbor || "{}"));
} catch {}
export function persist() {
  if (!location.pathname.startsWith("/tests/"))
    localStorage.harbor = JSON.stringify(save);
}
export const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));
let audio: AudioContext;
export function tone(freq: number, duration = 0.12, vol = 0.055) {
  if (!save.sound) return;
  audio ??= new AudioContext();
  if (audio.state === "suspended") void audio.resume();
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime;
  o.type = "triangle";
  o.frequency.value = freq;
  o.frequency.exponentialRampToValueAtTime(freq * 0.52, t + duration);
  g.gain.value = vol;
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(t + duration);
}
export class Unit {
  stride = 0;
  running = false;
  face = 1;
  flash = 0;
  cd = 0;
  warn = 0;
  move = 0;
  turn = 0;
  max: number;
  pattern = 0;
  constructor(
    public x: number,
    public y: number,
    public id: number,
    public hp: number,
    public art: string,
  ) {
    this.max = hp;
  }
}
export class Fight {
  level = save.stage;
  stage = stages[this.level];
  wave = save.wave;
  hero = new Unit(
    250,
    390,
    -1,
    115 + 20 * save.armor + Math.floor(save.xp / 30) * 4,
    "k0",
  );
  enemies: Unit[] = [];
  loot: Unit[] = [];
  shots: Unit[] = [];
  effects: { x: number; y: number; msg: string; t: number }[] = [];
  time = 0;
  energy = 50;
  chain = 0;
  combo = 0;
  air = 0;
  hit = 0;
  freeze = 0;
  guard = false;
  slow = 0;
  gear = 0;
  revived = false;
  hazard = 4;
  target = 0;
  beat = 0;
  earned = 0;
  scroll = 0;
  moving = false;
  item = items[0];
  rage = 0;
  dodge = 0;
  grab = 0;
  counter = 0;
  heldEnemy?: Unit;
  constructor() {
    this.spawn();
  }
  spawn() {
    const l = this.level,
      w = this.wave,
      boss = w === 2;
    this.shots = [];
    this.loot = [
      new Unit(470, 436, -2, 1, "c22"),
      new Unit(810, 330, -2, 1, "c22"),
    ];
    this.enemies = (
      boss ? [24 + l] : this.stage.roster.slice(w, w + 2 + Number(l > 1 || w === 1))
    ).map((id, i) => {
      const elite = !boss && w === 1 && i === 0 && l >= 2;
      const hp = boss
        ? 245 + l * 34
        : 38 + l * 4 + (id % 4) * 5 + (elite ? 38 : 0);
      const e = new Unit(
        i === 1 ? 60 : 650 + 100 * i,
        340 + i * 57,
        id,
        hp,
        "enemy",
      );
      e.face = i === 1 ? 1 : -1;
      e.cd = 0.5 + i * 0.3;
      return e;
    });
  }
  pop(u: Unit, msg: string) {
    this.effects.push({ x: u.x, y: u.y - 120, msg, t: 0.52 });
  }
  damage(n: number) {
    const h = this.hero;
    if (
      this.dodge > 0.58 ||
      h.flash > 0 ||
      (this.air > 0.19 && this.air < 0.52)
    )
      return;
    if (this.guard) this.counter = 0.5;
    const d = Math.round(
      n *
        (this.rage > 0 ? 0.55 : 1) *
        (this.gear && this.item.art === "w12" ? 0.65 : 1) *
        [0.65, 1, 1.4][save.mode] *
        (this.guard ? 0.2 : 1),
    );
    h.hp -= d;
    h.flash = 0.58;
    this.pop(h, "−" + d);
    tone(97, 0.2, 0.15);
    if (h.hp <= 0 && save.med) {
      save.med--;
      persist();
      h.hp = h.max * 0.5;
      this.pop(h, "+ HP");
    }
  }
  attack(kick: boolean, burst: boolean) {
    const h = this.hero;
    const ultimate = burst && this.energy >= 100 && save.open >= 4;
    const upper = burst && this.air > 0 && save.open >= 1;
    if (ultimate) this.rage = 8 + save.power;
    if (burst) this.energy -= ultimate ? 100 : 50;
    h.cd = burst ? 0.52 : kick ? 0.39 : 0.24;
    if (this.gear && !burst && !kick) h.cd *= this.item.delay;
    this.hit = h.cd * 0.68;
    h.art = upper
      ? poses.upper
      : burst
        ? poses.spin
        : kick
          ? this.air
            ? poses.airKick
            : "k3"
          : "k2";
    const reach = burst
      ? 320
      : this.gear && !kick
        ? this.item.reach
        : kick
          ? 155
          : 128;
    const near = this.enemies
      .filter((e) => Math.abs(h.y - e.y) < 61)
      .sort((a, b) => Math.abs(h.x - a.x) - Math.abs(h.x - b.x))[0];
    if (near && Math.abs(h.x - near.x) < reach)
      h.face = Math.sign(near.x - h.x) || 1;
    tone(220);
    if (burst) {
      this.pop(
        h,
        ultimate ? "FINAL STAND!" : upper ? "UPPERCUT!" : "HURRICANE!",
      );
      h.flash = 0.55;
    }
    for (const e of [...this.enemies, ...this.loot]) {
      const dx = e.x - h.x;
      if (
        e.id < -2 ||
        Math.abs(dx) > reach ||
        Math.abs(h.y - e.y) > (burst ? 175 : 60) ||
        (!burst && dx * h.face < -36)
      )
        continue;
      if (e.id === -2) {
        e.id = -3;
        e.art = this.gear ? "c24" : "c23";
        this.item =
          items[(this.level * 3 + this.wave + (e.x > 600 ? 5 : 0)) % 16];
        this.gear = this.item.uses + 1;
        this.pop(e, this.item.name);
        continue;
      }
      this.chain = this.combo > 0 ? this.chain + 1 : 1;
      this.combo = 1.05;
      save.best = Math.max(this.chain, save.best);
      const dmg = Math.round(
        (upper ? 68 : burst ? 46 : kick ? 21 : 12) *
          (1 + save.str * 0.13) *
          (this.air > 0 ? 1.3 : 1) *
          (this.gear && !kick ? this.item.strength : 1) *
          (this.rage > 0 ? 1.65 : 1) *
          (this.counter > 0 ? 2 : 1) *
          (this.chain % 3 === 0 ? 1.45 : 1) *
          (e.id === 13 && !kick && !burst ? 0.35 : 1),
      );
      if (!burst) this.energy = Math.min(100, this.energy + 8 + save.power * 2);
      e.hp -= dmg;
      e.flash = 0.15;
      e.x = clamp(
        e.x +
          (Math.sign(dx) || 1) *
            (this.rage > 0 ? 160 : burst ? 136 : kick ? 53 : 18),
        40,
        920,
      );
      if (e.id < 24 && (burst || (kick && this.chain % 3 === 0))) {
        e.warn = 0;
        e.cd = 0.36;
      }
      this.pop(e, e.hp <= 0 ? "KO!" : String(dmg));
      tone(135, 0.2, 0.24);
      this.freeze = 0.046;
      if (e.hp <= 0) {
        this.earned += 5;
        this.loot.push(new Unit(e.x, e.y, -3, 1, "c23"));
      }
    }
    this.counter = 0;
    if (this.gear && !kick && !burst) this.gear--;
    this.enemies = this.enemies.filter((e) => e.hp > 0);
  }
  step(dt: number) {
    if (this.freeze > 0) {
      this.freeze -= dt;
      return;
    }
    const h = this.hero;
    this.time += dt;
    this.grab -= dt;
    this.counter -= dt;
    this.rage -= dt;
    this.dodge -= dt;
    this.combo -= dt;
    this.slow -= dt;
    this.hazard -= dt;
    if (this.time > this.beat) {
      this.beat += 0.28;
      tone(
        [147, 220, 294, 330, 196, 247, 220, 165][
          Math.floor(this.beat / 0.28) % 8
        ] *
          (1 + this.level * 0.035),
        0.22,
        0.027,
      );
    }
    this.effects = this.effects.filter((p) => (p.t -= dt) > 0);
    h.flash -= dt;
    h.cd -= dt;
    this.hit -= dt;
    this.air = Math.max(0, this.air - dt);
    this.guard = held("i");
    if (held("l") && !this.air && !this.guard) this.air = 0.58;
    const [a, b] = axes();
    if (this.guard && a && this.dodge <= 0) this.dodge = 0.8;
    h.stride = a || b ? h.stride + dt : 0;
    h.running = h.stride >= 0.32 && Math.hypot(a, b) > 0.68;
    const speed =
      ((this.dodge > 0.58 ? 6 : this.rage > 0 ? 1.33 : 1) *
        (this.guard ? 95 : this.slow > 0 ? 135 : h.running ? 268 : 154) *
        dt) /
      Math.max(1, Math.hypot(a, b));
    h.x = clamp(
      h.x + a * speed + (this.level === 8 ? Math.sin(this.time) * dt * 60 : 0),
      40,
      920,
    );
    h.y = clamp(h.y + b * speed * 0.64, 313, 469);
    if (a) h.face = Math.sign(a);
    if (this.moving) {
      h.art = a ? poses.run[Math.floor(this.time * 11) % 4] : "k0";
      if (h.x > 800) {
        this.scroll += h.x - 100;
        h.x = 100;
        this.moving = false;
        save.wave = ++this.wave;
        persist();
        h.hp = Math.min(h.max, h.hp + 24);
        this.spawn();
        return "next";
      }
      return;
    }
    if (this.hit <= 0)
      h.art =
        h.flash > 0.4
          ? "k4"
          : this.guard
            ? poses.guard
            : this.air
              ? poses.jump[3 - Math.floor(this.air * 6)]
              : a || b
                ? poses.run[Math.floor(this.time * 11) % 4]
                : "k0";
    if (held("g") && this.grab <= 0) {
      this.heldEnemy = this.enemies.find(
        (e) => e.id < 24 && Math.hypot(e.x - h.x, e.y - h.y) < 95,
      );
      if (this.heldEnemy) this.grab = 0.52;
    }
    const carried = this.heldEnemy;
    if (carried) {
      h.art = poses.throw;
      carried.x = h.x;
      carried.y = h.y - 97;
      carried.warn = 0;
      carried.cd = 0.8;
      carried.flash = 0.04;
      if (this.grab < 0.22) {
        carried.x = clamp(h.x + h.face * 205, 40, 920);
        carried.y = h.y;
        for (const e of this.enemies)
          if (Math.hypot(e.x - carried.x, e.y - carried.y) < 115) {
            e.hp -= 30;
            this.pop(e, "SLAM!");
          }
        this.enemies = this.enemies.filter((e) => e.hp > 0);
        this.heldEnemy = undefined;
        this.grab = 0.84;
        tone(98);
      }
    }
    if (
      !carried &&
      h.cd <= 0 &&
      !this.guard &&
      (held("j") || held("k") || (held("u") && this.energy >= 50))
    )
      this.attack(held("k"), held("u") && this.energy >= 50);
    this.loot = this.loot.filter((e) => {
      if (e.id === -2 || Math.hypot(e.x - h.x, e.y - h.y) > 53) return true;
      if (e.art === "c24") h.hp = Math.min(h.max, h.hp + 32);
      else this.earned += 4;
      tone(990);
      return false;
    });
    if (this.hazard < 1 && !this.target) this.target = h.x;
    if (this.hazard <= 0) {
      if (Math.abs(this.target - h.x) < 48 + this.level * 3) {
        this.damage(10 + this.level);
        if (this.level === 6) this.slow = 2;
      }
      this.target = 0;
      this.hazard = 5 - this.level * 0.18;
    }
    for (const e of this.enemies) {
      if (e === this.heldEnemy) continue;
      const dx = h.x - e.x,
        dy = h.y - e.y,
        id = e.id,
        boss = id >= 24,
        elite = e.max > 90 && !boss,
        fast = boss && e.hp < e.max / 2;
      e.cd -= dt;
      e.flash -= dt;
      e.move -= dt;
      const previousX = e.x, previousY = e.y;
      const stride = e.stride;
      e.stride = 0;
      if (e.warn > 0) {
        e.warn -= dt;
        if (e.warn <= 0) {
          e.move = 0.23;
          e.cd = fast || elite ? 0.54 : 1.14;
          if (e.pattern === 1) {
            for (let i = 0; i < (fast ? 3 : 1); i++)
              this.shots.push(
                new Unit(
                  e.x,
                  e.y + (i - 1) * (fast ? 39 : 0),
                  id,
                  e.face * 335,
                  "c22",
                ),
              );
          } else {
            if (e.pattern === 2)
              e.x = clamp(e.x + e.face * Math.min(230, Math.abs(dx)), 40, 920);
            if (
              Math.abs(h.x - e.x) < (e.pattern === 3 ? 183 : 120) &&
              Math.abs(dy) < (e.pattern === 3 ? 95 : 50)
            ) {
              this.damage(boss ? 19 : 8 + (id % 6));
              if (id === 18) this.slow = 1.6;
            }
          }
        }
        continue;
      }
      e.face = Math.sign(dx) || 1;
      e.pattern = boss
        ? (id + e.turn * (id % 2 ? 3 : 1) + (fast ? 1 : 0)) % 4
        : elite && e.turn % 2
          ? 2
          : [2, 3, 10, 16, 17].includes(id)
            ? 1
            : [6, 19, 20].includes(id)
              ? 2
              : [4, 5, 12, 14, 23].includes(id)
                ? 3
                : 0;
      const range = [90, 470, 245, 145][e.pattern],
        s = dt * (86 + (id % 7) * 10 + (fast || elite ? 54 : 0));
      if ((e.flash > 0 && !boss) || e.move > 0) continue;
      e.running = Math.abs(dx) > range + 140 || fast;
      const pace = e.running ? 1.32 : 1;
      if (Math.abs(dy) > 26) e.y += Math.sign(dy) * s * pace * 0.78;
      if (Math.abs(dx) > range) e.x += e.face * s * pace;
      else if (Math.abs(dy) < 40 && e.cd <= 0) {
        e.warn = fast ? 0.32 : 0.54;
        e.turn++;
      } else if (id === 6 && e.cd > 0.2) e.x = clamp(e.x - e.face * s, 40, 920);
      if (previousX !== e.x || previousY !== e.y) e.stride = stride + dt;
    }
    this.shots = this.shots.filter((p) => {
      p.x += dt * p.hp;
      if (Math.hypot(p.x - h.x, p.y - h.y) < 46) {
        this.damage(13);
        return false;
      }
      return p.x > 0 && p.x < 960;
    });
    if (h.hp <= 0) return "lost";
    if (!this.enemies.length) {
      save.cash += this.earned;
      this.earned = 0;
      save.xp += 5;
      if (this.wave === 2) {
        save.wins |= 1 << this.level;
        save.open = Math.max(save.open, Math.min(9, this.level + 1));
        save.wave = 0;
        save.cash += 50;
        persist();
        return "won";
      }
      this.moving = true;
      this.shots = [];
      this.target = 0;
      this.hazard = 4;
      this.loot = [];
    }
  }
}
