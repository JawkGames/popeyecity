import bankURL from "./combat.mp3?inline";
import cues from "./cues.json";

type Cue = keyof typeof cues;
const groups = {
  punch: "1567",
  kick: "123456",
  whoosh: "12345",
  jump: "123",
  inis: "12",
  woodfoot: "1234",
  stepsnow: "234",
};
const previous = new Map<string, number>();
let context: AudioContext | undefined,
  bus: GainNode,
  bank: AudioBuffer | undefined;
let music: AudioBufferSourceNode | undefined;
let track = "",
  version = 0,
  enabled = false;
const cooldown = new Map<string, number>();

export function enableAudio(on: boolean) {
  enabled = on;
  if (!on) stopMusic();
  if (!context && on && window.AudioContext) {
    const ctx = (context = new AudioContext());
    bus = ctx.createGain();
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.ratio.value = 6;
    bus.connect(limiter).connect(ctx.destination);
    fetch(bankURL)
      .then((r) => r.arrayBuffer())
      .then((bytes) => ctx.decodeAudioData(bytes))
      .then((buffer) => (bank = buffer))
      .catch(console.warn);
  }
  if (!context) return;
  bus.gain.value = on ? 0.84 : 0;
  if (on && context.state !== "running")
    void context.resume().catch(console.warn);
}

export function effect(
  name: Cue | keyof typeof groups,
  volume = 0.55,
  rate = 1,
  pan = 0,
) {
  const ctx = context;
  if (!enabled || !ctx || !bank || document.hidden || ctx.state !== "running")
    return;
  const now = ctx.currentTime;
  const key = name.startsWith("olum_") ? "ko" : name;
  if ((cooldown.get(key) ?? 0) > now) return;
  cooldown.set(key, now + (key === "ko" ? 0.42 : 0.075));
  let cue: Cue;
  if (name in groups) {
    const choices = groups[name as keyof typeof groups];
    const last = previous.get(name) ?? -1;
    let idx = Math.floor(Math.random() * (choices.length - Number(last >= 0)));
    if (last >= 0 && idx >= last) idx++;
    previous.set(name, idx);
    cue = (name + "_" + choices[idx]) as Cue;
  } else cue = name as Cue;
  const [start, duration] = cues[cue];
  const node = ctx.createBufferSource(),
    gain = ctx.createGain(),
    stereo = ctx.createStereoPanner();
  node.buffer = bank;
  node.playbackRate.value = rate * (0.965 + Math.random() * 0.07);
  stereo.pan.value = Math.max(-0.65, Math.min(0.65, pan));
  gain.gain.value = volume;
  node.connect(gain).connect(stereo).connect(bus);
  node.start(now, start, duration);
}

export function stopMusic() {
  version++;
  track = "";
  if (music) {
    music.stop();
    music.disconnect();
    music = undefined;
  }
}
export async function startMusic(level: number, boss: boolean) {
  const ctx = context;
  const file = boss ? "m_boss" : "m_b" + [1, 2, 3, 4, 5, 6, 7, 8, 9, 4][level];
  if (!enabled || !ctx || track === file) return;
  stopMusic();
  const request = version;
  track = file;
  try {
    const res = await fetch("music/" + file + ".mp3");
    if (!res.ok) throw Error("Music " + res.status);
    const buffer = await ctx.decodeAudioData(await res.arrayBuffer());
    if (request !== version || !enabled || document.hidden) return;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.gain.linearRampToValueAtTime(0.19, ctx.currentTime + 0.4);
    const source = (music = ctx.createBufferSource());
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain).connect(bus);
    source.start();
  } catch (err) {
    if (request === version) track = "";
    console.warn(err);
  }
}
export function tone(freq: number, duration = 0.12, vol = 0.055) {
  if (!context || !enabled || document.hidden) return;
  const o = context.createOscillator(),
    g = context.createGain(),
    t = context.currentTime;
  o.type = "triangle";
  o.frequency.value = freq;
  o.frequency.exponentialRampToValueAtTime(freq * 0.52, t + duration);
  g.gain.value = vol;
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  o.connect(g).connect(bus);
  o.start();
  o.stop(t + duration);
}
