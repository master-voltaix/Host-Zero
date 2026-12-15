"use strict";
// Original adaptive score and synthesized foley. No external audio requests.
const mix = { master: 0.68, music: 0.48, effects: 0.76, ambient: 0.39 };
try {
  Object.assign(mix, JSON.parse(localStorage.getItem("hz:mix") || "{}"));
} catch {}
let ctx,
  noise,
  beat = 0,
  nextBeat = 0;
const bus = {},
  lastSound = {};
function volume(channel, value) {
  mix[channel] = value;
  if (ctx) bus[channel].gain.setTargetAtTime(value, ctx.currentTime, 0.025);
  try {
    localStorage.setItem("hz:mix", JSON.stringify(mix));
  } catch {}
  $("audio").innerHTML = icon(mix.master ? "volume" : "mute");
}
function enableSound() {
  if (!window.AudioContext) return;
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  ctx = new AudioContext();
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -16;
  limiter.ratio.value = 5;
  limiter.connect(ctx.destination);
  for (const key of Object.keys(mix)) {
    const v = (bus[key] = ctx.createGain());
    v.gain.value = mix[key];
    v.connect(key === "master" ? limiter : bus.master);
  }
  noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  nextBeat = ctx.currentTime + 0.05;
  setInterval(score, 90);
  score();
}
window.addEventListener("pointerdown", enableSound, true);
window.addEventListener("keydown", enableSound, true);
document.addEventListener("visibilitychange", () => {
  if (ctx) document.hidden ? ctx.suspend() : ctx.resume();
});
function note(channel, wave, from, to, at, length, amp, attack = 0.005, pan = 0) {
  const out = ctx.createGain(),
    p = ctx.createStereoPanner();
  p.pan.value = clamp(pan, -1, 1);
  out.connect(p);
  p.connect(bus[channel]);
  let src, param;
  if (wave === "noise") {
    src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 1.27;
    param = filter.frequency;
    src.connect(filter);
    filter.connect(out);
  } else {
    src = ctx.createOscillator();
    src.type = wave;
    param = src.frequency;
    src.connect(out);
  }
  param.setValueAtTime(from, at);
  param.exponentialRampToValueAtTime(to, at + length);
  out.gain.setValueAtTime(0.0001, at);
  out.gain.exponentialRampToValueAtTime(Math.max(0.0002, amp), at + attack);
  out.gain.exponentialRampToValueAtTime(0.0001, at + length);
  src.start(at);
  src.stop(at + length + 0.01);
}
function score() {
  const now = ctx.currentTime;
  if (nextBeat < now - 0.2) nextBeat = now + 0.04;
  while (nextBeat < now + 0.35) {
    const live = g.phase === "live" && !dialog,
      step = beat % 16,
      bar = Math.floor(beat / 16) % 8;
    const root = [36, 32, 39, 34, 36, 32, 29, 31][bar];
    const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
    const dur = live ? 0.192 : 0.237,
      t = nextBeat;
    if (step === 0) {
      for (const [i, n] of [0, 7, 12, 15, 26].entries()) {
        const f = hz(root + n);
        note(
          "music",
          i < 2 ? "triangle" : "sine",
          f,
          f * 1.003,
          t,
          24 * dur,
          0.111 - i * 0.014,
          0.73,
          i % 2 ? 0.37 : -0.37
        );
      }
      note("ambient", "noise", 175, 421, t, 6.6, 0.24, 1.3, Math.sin(bar) * 0.65);
      if (bar % 2 === 0) note("ambient", "noise", 800, 170, t, 7, 0.096, 2.1, -0.38);
    }
    if (step % 4 === 0 || (live && step % 2 === 0)) {
      const f = hz(root + [12, 19, 24, 26, 19, 24, 15, 19][step / 2]);
      note("music", "triangle", f, f * 0.999, t, dur * 4, 0.08, 0.019, Math.sin(beat) * 0.48);
      note("music", "sine", f * 2, f * 2, t + dur * 1.5, dur * 5, 0.026, 0.015, 0.32);
    }
    if (live) {
      if ([0, 6, 8, 11].includes(step)) {
        note("music", "sine", 115, 37, t, 0.37, 0.31);
        note("music", "noise", 350, 50, t, 0.24, 0.25);
      }
      if (step % 8 === 4) note("music", "noise", 1200, 242, t, 0.44, 0.17);
      if (step % 2 === 0 || g.round > 3) note("music", "noise", 8700, 5130, t, 0.09, 0.062, 0.003, 0.55);
    }
    if (beat % 48 === 12) note("ambient", "sine", 182, 305, t, 5, 0.029, 0.84, -0.7);
    nextBeat += dur;
    beat++;
  }
}
const sounds = {
  hover: [[520, 610, 0.055, 0.04]],
  select: [
    [330, 580, 0.13, 0.1],
    [890, 880, 0.1, 0.041, 0.045],
  ],
  order: [
    [610, 649, 0.09, 0.13],
    [807, 920, 0.16, 0.12, 0.08],
  ],
  squad: [
    [1300, 520, 0.19, 0.16, 0, "noise"],
    [420, 660, 0.19, 0.11, 0.08],
  ],
  error: [
    [116, 83, 0.19, 0.12],
    [115, 68, 0.22, 0.11, 0.16],
  ],
  build: [
    [211, 56, 0.3, 0.22],
    [2000, 310, 0.27, 0.39, 0.01, "noise"],
    [1250, 800, 0.21, 0.08, 0.14],
  ],
  expand: [
    [80, 45, 1, 0.28],
    [247, 246, 0.56, 0.14, 0.08],
    [370, 369, 0.75, 0.14, 0.19],
    [494, 494, 1, 0.13, 0.3],
  ],
  repair: [
    [2200, 270, 0.33, 0.23, 0, "noise"],
    [780, 990, 0.26, 0.1, 0.15],
  ],
  upgrade: [
    [293, 295, 0.35, 0.15],
    [440, 442, 0.42, 0.13, 0.11],
    [587, 590, 0.61, 0.11, 0.24],
  ],
  sell: [
    [770, 319, 0.17, 0.1],
    [450, 206, 0.13, 0.08, 0.1],
  ],
  alarm: [
    [110, 219, 1.8, 0.22, 0, "sawtooth"],
    [116, 221, 1.8, 0.12, 0.44, "triangle"],
    [96, 33, 1.4, 0.26],
  ],
  round: [
    [98, 58, 0.92, 0.3],
    [196, 247, 0.7, 0.1, 0.2],
    [294, 295, 0.55, 0.09, 0.5],
  ],
  shot: [
    [157, 40, 0.1, 0.15],
    [1800, 127, 0.135, 0.58, 0, "noise"],
  ],
  rifle: [
    [2600, 245, 0.14, 0.63, 0, "noise"],
    [102, 35, 0.18, 0.17],
    [1875, 365, 0.1, 0.44, 0.08, "noise"],
  ],
  blast: [
    [121, 28, 0.76, 0.44],
    [980, 48, 1.06, 0.87, 0, "noise"],
  ],
  flame: [
    [1800, 527, 0.64, 0.32, 0, "noise"],
    [295, 155, 0.44, 0.29, 0.03, "noise"],
  ],
  zap: [
    [1143, 58, 0.22, 0.095, 0, "sawtooth"],
    [2700, 860, 0.35, 0.26, 0, "noise"],
  ],
  collapse: [
    [145, 40, 0.61, 0.32],
    [3100, 77, 1.22, 0.81, 0, "noise"],
  ],
  death: [
    [430, 143, 0.26, 0.31, 0, "noise"],
    [122, 58, 0.24, 0.09],
  ],
  hit: [
    [630, 88, 0.19, 0.32, 0, "noise"],
    [215, 90, 0.16, 0.086],
  ],
  breach: [
    [320, 245, 0.5, 0.13],
    [320, 245, 0.5, 0.13, 0.32],
  ],
  shriek: [
    [735, 188, 1, 0.078, 0, "sawtooth"],
    [1120, 340, 1.2, 0.25, 0, "noise"],
  ],
  growl: [
    [96, 42, 1.4, 0.09, 0, "sawtooth"],
    [301, 117, 1.4, 0.38, 0.03, "noise"],
  ],
  capture: [
    [660, 660, 0.42, 0.12],
    [882, 882, 0.6, 0.11, 0.14],
  ],
  supply: [
    [1420, 460, 0.19, 0.34, 0, "noise"],
    [335, 334, 0.14, 0.09, 0.1],
    [452, 452, 0.27, 0.09, 0.2],
  ],
  liberate: [
    [68, 31, 1, 0.32],
    [196, 197, 0.45, 0.16, 0.22],
    [294, 295, 0.66, 0.14, 0.34],
    [392, 392, 0.88, 0.13, 0.5],
  ],
  lost: [
    [196, 110, 1.2, 0.2],
    [147, 73, 1.6, 0.18, 0.4],
    [98, 49, 2.5, 0.23, 0.8],
  ],
};
function cue(key, pos) {
  if (!ctx || !mix.master || !mix.effects) return;
  const t = ctx.currentTime;
  if (t - (lastSound[key] ?? -10) < (key === "breach" ? 1.5 : key === "death" ? 0.24 : 0.074)) return;
  lastSound[key] = t;
  const pan = pos ? (sx(pos) / W - 0.5) * 1.6 : 0,
    volume = 1 / (1 + Math.abs(pan) * 0.57);
  const pitch = pos?.x != null ? 0.94 + Math.random() * 0.12 : 1;
  for (const [from, to, len, v, delay = 0, wave = "triangle"] of sounds[key])
    note("effects", wave, from * pitch, to * pitch, t + delay, len, v * volume, 0.004, pan);
}
