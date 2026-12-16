import { effect } from "./audio";
import poses from "./animations.json";
export const BOSS_WAVE = 10;
import { axes, held } from "./input";
type Stage = {
  title: string;
  boss: string;
  story: string;
  taunt: string;
  roster: number[];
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
  effects: { x: number; y: number; msg: string; t: number }[] = [];
  time = 0;
  energy = 50;
  chain = 0;
  combo = 0;
  air = 0;
  hit = 0;
  guard = false;
  revived = false;
  nextStep = 0;
  earned = 0;
  // Checkpoints use the same world coordinate as uninterrupted play.
  scroll = this.wave * 960;
  moving = false;
  rage = 0;
  dodge = 0;
  counter = 0;
  constructor() {
    this.spawn();
  }
  spawn() {
    const l = this.level,
      w = this.wave,
      boss = w === BOSS_WAVE;
    const roster = this.stage.roster;
    const count = w < 2 ? 2 : w < 7 ? 3 : 4;
    const group = Array.from(
      { length: count },
      (_, i) =>
        roster[(w + (w % 3 === 2 ? -i : i) + roster.length) % roster.length],
    );
    this.enemies = (boss ? [24 + l] : group).map((id, i) => {
      const elite = !boss && (w === 4 || w === 7 || w === 9) && i === 0;
      const hp = boss
        ? 245 + l * 34
        : 38 + l * 4 + (id % 4) * 5 + (elite ? 38 : 0);
      const e = new Unit(
        i % 2 ? 135 - 75 * (i >> 1) : 730 + 68 * i,
        325 + ((w + i * 3) % 4) * 43,
        id,
        hp,
        "enemy",
      );
      e.face = i % 2 ? 1 : -1;
      e.cd = 0.5 + i * 0.3;
      return e;
    });
  }
  pop(u: Unit, msg: string) {
    this.effects.push({ x: u.x, y: u.y - 120, msg, t: 0.52 });
  }
  damage(n: number, enemy: Unit) {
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
        [0.65, 1, 1.4][save.mode] *
        (this.guard ? 0.2 : 1),
    );
    h.hp -= d;
    h.flash = 0.58;
    this.pop(h, "−" + d);
    effect(
      this.guard
        ? "guard"
        : enemy.id >= 24
          ? "heavy"
          : enemy.pattern === 3
            ? "kick"
            : "punch",
      0.7,
      enemy.id === 7 ? 0.75 : 0.88,
      (enemy.x - 480) / 700,
    );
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
    const reach = burst ? 320 : kick ? 155 : 128;
    const near = this.enemies
      .filter((e) => Math.abs(h.y - e.y) < 61)
      .sort((a, b) => Math.abs(h.x - a.x) - Math.abs(h.x - b.x))[0];
    if (near && Math.abs(h.x - near.x) < reach)
      h.face = Math.sign(near.x - h.x) || 1;
    effect(burst ? "burst" : "whoosh", burst ? 0.82 : 0.27, kick ? 0.9 : 1.15);
    let contact = false;
    if (burst) {
      this.pop(
        h,
        ultimate ? "FINAL STAND!" : upper ? "UPPERCUT!" : "HURRICANE!",
      );
      h.flash = 0.55;
    }
    for (const e of this.enemies) {
      const dx = e.x - h.x;
      if (
        Math.abs(dx) > reach ||
        Math.abs(h.y - e.y) > (burst ? 175 : 60) ||
        (!burst && dx * h.face < -36)
      )
        continue;
      this.chain = this.combo > 0 ? this.chain + 1 : 1;
      this.combo = 1.05;
      save.best = Math.max(this.chain, save.best);
      const dmg = Math.round(
        (upper ? 68 : burst ? 46 : kick ? 21 : 12) *
          (1 + save.str * 0.13) *
          (this.air > 0 ? 1.3 : 1) *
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
      if (!contact) {
        effect(
          burst || this.chain % 3 === 0 ? "heavy" : kick ? "kick" : "punch",
          0.82,
          1,
          (e.x - 480) / 700,
        );
        contact = true;
      }
      if (e.hp <= 0) {
        this.earned += 5;
        const voice =
          e.id >= 24
            ? "olum_b"
            : e.id === 7
              ? "olum_h"
              : e.id === 4
                ? "olum_f"
                : e.id === 6
                  ? "olum_k"
                  : e.id === 2
                    ? "olum_m"
                    : "olum_p";
        effect(voice, 0.42, e.id >= 24 ? 0.83 : 1, (e.x - 480) / 700);
      }
    }
    this.counter = 0;
    this.enemies = this.enemies.filter((e) => e.hp > 0);
  }
  step(dt: number) {
    const h = this.hero;
    this.time += dt;
    this.counter -= dt;
    this.rage -= dt;
    this.dodge -= dt;
    this.combo -= dt;
    this.effects = this.effects.filter((p) => (p.t -= dt) > 0);
    h.flash -= dt;
    h.cd -= dt;
    this.hit -= dt;
    if (this.air > 0 && this.air <= dt) effect("inis", 0.31);
    this.air = Math.max(0, this.air - dt);
    this.guard = held("i");
    if (held("l") && !this.air && !this.guard) {
      this.air = 0.58;
      effect("jump", 0.29);
    }
    const [a, b] = axes();
    if (this.guard && a && this.dodge <= 0) this.dodge = 0.8;
    h.stride = a || b ? h.stride + dt : 0;
    h.running = h.stride >= 0.32 && Math.hypot(a, b) > 0.68;
    const speed =
      ((this.dodge > 0.58 ? 6 : this.rage > 0 ? 1.33 : 1) *
        (this.guard ? 95 : h.running ? 268 : 154) *
        dt) /
      Math.max(1, Math.hypot(a, b));
    if (h.stride > 0 && !this.air && this.time >= this.nextStep) {
      effect(
        this.level === 6 ? "stepsnow" : "woodfoot",
        0.13,
        h.running ? 1.08 : 0.95,
      );
      this.nextStep = this.time + (h.running ? 0.205 : 0.33);
    }
    const forward = a * speed;
    h.y = clamp(h.y + b * speed * 0.64, 313, 469);
    if (Math.abs(a) > 0.04) h.face = Math.sign(a);
    if (this.moving) {
      // Transfer horizontal travel to the camera without wrapping the player.
      const end = (this.wave + 1) * 960;
      const travel = Math.min(
        end - this.scroll,
        Math.max(0, forward),
        Math.max(0, h.x + forward - 360),
      );
      const catchUp = Math.min(
        end - this.scroll - travel,
        Math.max(0, h.x - 360),
        Math.max(0, forward),
      );
      this.scroll += travel + catchUp;
      h.x = clamp(h.x + forward - travel - catchUp, 40, 920);
      if (this.scroll >= end - 0.001) {
        this.scroll = end;
        this.moving = false;
        save.wave = ++this.wave;
        persist();
        h.hp = Math.min(h.max, h.hp + 24);
        this.spawn();
        return "next";
      }
      return;
    }
    h.x = clamp(h.x + forward, 40, 920);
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
    if (
      h.cd <= 0 &&
      !this.guard &&
      (held("j") || held("k") || (held("u") && this.energy >= 50))
    )
      this.attack(held("k"), held("u") && this.energy >= 50);
    for (const e of this.enemies) {
      const dx = h.x - e.x,
        dy = h.y - e.y,
        id = e.id,
        boss = id >= 24,
        elite = e.max > 90 && !boss,
        fast = boss && e.hp < e.max / 2;
      e.cd -= dt;
      e.flash -= dt;
      e.move -= dt;
      const previousX = e.x,
        previousY = e.y;
      const stride = e.stride;
      e.stride = 0;
      if (e.warn > 0) {
        e.warn -= dt;
        if (e.warn <= 0) {
          effect(
            "whoosh",
            0.21,
            boss ? 0.65 : id === 6 ? 1.27 : 0.93,
            (e.x - 480) / 700,
          );
          e.move = 0.23;
          e.cd = fast || elite ? 0.54 : 1.14;
          if (e.pattern === 2) {
            const advance = clamp(Math.abs(dx) - 74, 0, 180);
            e.x = clamp(e.x + e.face * advance, 40, 920);
          }
          const radius = [120, 145, 120, 167][e.pattern];
          if (
            Math.abs(h.x - e.x) < radius &&
            Math.abs(dy) < (e.pattern === 3 ? 80 : 50)
          )
            this.damage(boss ? 19 : 8 + (id % 6), e);
        }
        continue;
      }
      e.face = Math.sign(dx) || 1;
      e.pattern = boss
        ? (id + e.turn * (id % 2 ? 3 : 1) + (fast ? 1 : 0)) % 4
        : elite && e.turn % 2
          ? 2
          : id === 6
            ? 2
            : id === 4
              ? 3
              : id === 2
                ? 1
                : 0;
      const range = [90, 115, 220, 135][e.pattern],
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
    if (h.hp <= 0) return "lost";
    if (!this.enemies.length) {
      save.cash += this.earned;
      this.earned = 0;
      save.xp += 5;
      if (this.wave === BOSS_WAVE) {
        save.wins |= 1 << this.level;
        save.open = Math.max(save.open, Math.min(9, this.level + 1));
        save.wave = 0;
        save.cash += 50;
        persist();
        return "won";
      }
      this.moving = true;
      this.hit = 0;
      h.art = "k0";
    }
  }
}
