"use strict";

// Only recordings are played. The private pack is kept outside Git.
const mix = { master: 0.78, music: 0.5, effects: 0.76, ambient: 0.53, radio: 0.74 };
try {
  const values = JSON.parse(localStorage.getItem("hz:mix") || "{}");
  for (const key of Object.keys(mix)) if (Number.isFinite(values[key])) mix[key] = clamp(values[key], 0, 1);
} catch {}
const bus = {},
  buffers = new Map(),
  songs = new Map(),
  loops = new Map();
const pendingCues = new Map();
const voices = new Set(),
  lastCue = new Map(),
  previous = new Map();
let ctx,
  currentMusic,
  audioError = "",
  lastPhase = "",
  lastRound = 0,
  duckUntil = 0,
  audioReady = false;
let lastMaster = mix.master || 0.78;
function volume(key, value) {
  mix[key] = clamp(value, 0, 1);
  if (key === "master" && value > 0) lastMaster = value;
  if (ctx) bus[key].gain.setTargetAtTime(mix[key], ctx.currentTime, 0.018);
  try {
    localStorage.setItem("hz:mix", JSON.stringify(mix));
  } catch {}
  $("audio").innerHTML = icon(mix.master ? "volume" : "mute");
  const mute = $("mix-toggle");
  if (mute) mute.innerHTML = icon(mix.master ? "volume" : "mute") + (mix.master ? "Stumm" : "Ton an");
  const indicator = $("level-" + key);
  if (indicator) indicator.textContent = Math.round(mix[key] * 100) + " %";
}
function bytes(base64) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(base64);
  const decoded = atob(base64),
    data = new Uint8Array(decoded.length);
  for (let i = 0; i < decoded.length; i++) data[i] = decoded.charCodeAt(i);
  return data;
}
function fade(node, value, duration) {
  const now = ctx.currentTime,
    p = node.gain;
  const start = p.value;
  p.cancelScheduledValues(now);
  p.setValueAtTime(start, now);
  p.linearRampToValueAtTime(value, now + duration);
}
function reportAudioError(message) {
  audioError = message;
  const label = document.getElementById("now-playing");
  if (label) label.textContent = message;
}
function nowPlaying() {
  if (audioError) return audioError;
  if (!currentMusic) return g.phase === "over" ? "Einsatz beendet" : "Aufnahmen werden geladen …";
  const info = songs.get(currentMusic.key);
  return info.title + " · " + info.artist;
}
// Stream only the active score and its crossfade partner to avoid decoding
// hundreds of megabytes of stereo PCM in memory on a long run.
const soundtrack = { plan: ["spiral", "circles"], live: ["deadlock", "chaos"] };
function endMusic(song, seconds) {
  if (!song) return;
  fade(song.gain, 0, seconds);
  const release = () => {
    song.player.pause();
    song.player.removeAttribute("src");
    song.player.load();
    song.gain.disconnect();
    song.source.disconnect();
  };
  song.player.onended = null;
  setTimeout(release, seconds * 1000 + 120);
}
function playMusic(key, seconds = 3) {
  if (!songs.has(key) || currentMusic?.key === key) return;
  const player = new Audio(songs.get(key).url);
  const source = ctx.createMediaElementSource(player),
    gain = ctx.createGain();
  gain.gain.value = 0;
  source.connect(gain);
  gain.connect(bus.score);
  const song = { player, source, gain, key };
  const before = currentMusic;
  currentMusic = song;
  player.onended = () => {
    if (song === currentMusic) nextSong();
  };
  player
    .play()
    .then(() => {
      if (song === currentMusic) {
        fade(gain, key === "chaos" ? 0.77 : 0.62, before ? seconds : 0.85);
      }
    })
    .catch((e) => {
      if (song === currentMusic) {
        reportAudioError("Wiedergabe blockiert · Ton erneut aktivieren");
        currentMusic = null;
        endMusic(song, 0.05);
        console.warn(e.name);
      }
    });
  endMusic(before, seconds);
}
function nextSong() {
  const tracks = soundtrack[g.phase];
  if (!tracks || !currentMusic) return;
  playMusic(tracks[(tracks.indexOf(currentMusic.key) + 1) % tracks.length]);
}
function updateMusic() {
  const now = ctx.currentTime;
  if (g.phase !== lastPhase) {
    lastPhase = g.phase;
    if (g.phase === "over") {
      endMusic(currentMusic, 1.3);
      currentMusic = null;
    } else playMusic(g.phase === "live" && g.round % 5 === 0 ? "chaos" : soundtrack[g.phase][0], 2.65);
  } else if (g.phase === "live" && g.round !== lastRound && g.round % 5 === 0) playMusic("chaos", 3);
  else if (currentMusic) {
    const el = currentMusic.player;
    // Both planning pieces end in long, very quiet tails.
    const tail = g.phase === "plan" ? 15 : 5.4;
    if (el.duration - el.currentTime < tail) nextSong();
  }
  lastRound = g.round;
  const soft = dialog && dialog !== "Ton & Musik";
  bus.score.gain.setTargetAtTime(
    soft ? 0.27 : now < duckUntil ? 0.44 : 1,
    now,
    now < duckUntil ? 0.07 : 0.44
  );
  const label = $("now-playing");
  if (label && label.textContent !== nowPlaying()) label.textContent = nowPlaying();
}
const beds = { wind: 1, fire: 1, horde: 1, boots: 1 };
// Normalize each recording by its peak and trim only the lead-in to one-shots.
// For repeating environments blend the beginning over the tail at the seam.
function prepareSample(name, buffer) {
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
  let peak = 0;
  for (const a of channels) for (let i = 0; i < a.length; i++) peak = Math.max(peak, Math.abs(a[i]));
  if (!peak) throw Error("Silent sample: " + name);
  const offset = channels.reduce(
    (n, a) =>
      Math.min(
        n,
        a.findIndex((x) => Math.abs(x) > peak * 0.035)
      ),
    buffer.length
  );
  if (beds[name]) {
    const n = Math.floor(buffer.sampleRate * (name === "boots" ? 0.12 : 0.7));
    for (const a of channels)
      for (let i = 0; i < n; i++) {
        const j = buffer.length - n + i;
        a[j] = a[j] * (1 - i / n) + (a[i] * i) / n;
      }
    const src = ctx.createBufferSource(),
      gain = ctx.createGain(),
      pan = ctx.createStereoPanner();
    src.buffer = buffer;
    src.loop = true;
    src.loopStart = n / buffer.sampleRate;
    gain.gain.value = 0;
    src.connect(pan);
    pan.connect(gain);
    gain.connect(bus.ambient);
    src.start(0, src.loopStart);
    loops.set(name, { gain, pan, peak, src });
  } else buffers.set(name, { buffer, peak, offset: Math.max(0, offset / buffer.sampleRate - 0.015) });
}
function proximity(p) {
  const dx = (sx(p) - W / 2) / W,
    dy = (sy(p) - H / 2) / H;
  return { pan: clamp(dx * 1.65, -0.94, 0.94), weight: 1 / (1 + 5 * (dx * dx + dy * dy)) };
}
function closest(items, accept) {
  let best = { weight: 0, pan: 0 };
  for (const p of items)
    if (accept(p)) {
      const s = proximity(p);
      if (s.weight > best.weight) best = s;
    }
  return best;
}
function scene() {
  if (!ctx || ctx.state !== "running" || !audioReady) return;
  updateMusic();
  const live = g.phase === "live" && !dialog;
  const fire = closest(flames, () => true),
    feet = closest(g.units, (u) => u.type === TEAM && u.target);
  const threat = closest(g.zombies, () => true);
  const zoom = clamp(cam.k / homeZoom, 0.12, 1);
  const levels = {
    wind: [0.26, 0],
    fire: [0.67 * fire.weight * zoom, fire.pan],
    horde: [live ? 0.29 * threat.weight * Math.min(1, g.zombies.length / 10) : 0, threat.pan],
    boots: [live ? 0.58 * feet.weight * zoom : 0, feet.pan],
  };
  for (const [name, loop] of loops) {
    const [level, pan] = levels[name];
    loop.gain.gain.setTargetAtTime(level / loop.peak, ctx.currentTime, name === "boots" ? 0.085 : 0.48);
    loop.pan.pan.setTargetAtTime(pan, ctx.currentTime, 0.15);
  }
}
async function loadBank() {
  if (!window.hostAudio) {
    await new Promise((ok, fail) => {
      const script = document.createElement("script");
      script.src = "host-audio.js";
      script.onload = ok;
      script.onerror = fail;
      document.head.appendChild(script);
    });
  }
  return window.hostAudio;
}
const localPack = loadBank().catch(() => {
  reportAudioError("Lokales Soundpaket fehlt. Hinweise stehen in der README.");
  return null;
});
async function decodeRecordings() {
  const bank = await localPack;
  if (!bank) return;
  delete window.hostAudio;
  for (const [key, file] of Object.entries(bank))
    if (file.artist) {
      const url = URL.createObjectURL(new Blob([bytes(file.data)], { type: "audio/mpeg" }));
      songs.set(key, { title: file.title, artist: file.artist, url });
      delete file.data;
    }
  updateMusic();
  const pending = Object.entries(bank)
    .filter(([, a]) => !a.artist)
    .sort(([a], [b]) => Number(!!beds[a]) - Number(!!beds[b]));
  for (let i = 0; i < pending.length; i += 6) {
    await Promise.all(
      pending.slice(i, i + 6).map(async ([key, file]) => {
        const decoded = await ctx.decodeAudioData(bytes(file.data).buffer);
        delete file.data;
        prepareSample(key, decoded);
      })
    );
  }
  audioReady = true;
  for (const [key, pos] of pendingCues) cue(key, pos);
  pendingCues.clear();
  scene();
  setInterval(scene, 160);
}
function enableSound() {
  if (!window.AudioContext) {
    reportAudioError("Dieser Browser unterstützt Web Audio nicht.");
    return;
  }
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    if (!currentMusic && audioReady && g.phase !== "over") {
      audioError = "";
      lastPhase = "";
      updateMusic();
    }
    return;
  }
  ctx = new AudioContext();
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -12;
  limiter.ratio.value = 7;
  limiter.attack.value = 0.004;
  limiter.release.value = 0.19;
  limiter.knee.value = 9;
  limiter.connect(ctx.destination);
  for (const key of [...Object.keys(mix), "score"]) {
    const v = (bus[key] = ctx.createGain());
    v.gain.value = mix[key] ?? 1;
    v.connect(key === "master" ? limiter : key === "score" ? bus.music : bus.master);
  }
  decodeRecordings().catch((err) => {
    reportAudioError("Das Soundpaket konnte nicht geladen werden.");
    console.warn(err);
  });
}
window.addEventListener("pointerdown", enableSound, true);
window.addEventListener("keydown", enableSound, true);
document.addEventListener("visibilitychange", () => {
  if (ctx) document.hidden ? ctx.suspend() : ctx.resume();
});

// Sample sets, peak gain, minimum gap in real seconds, and optional output bus.
const sounds = {
  hover: [["tick"], 0.084, 0.13],
  select: [["click", "toggle"], 0.32, 0.08],
  order: [["radio1", "radio2"], 0.59, 1.4, "radio"],
  squad: [["radio3", "radio2"], 0.48, 1.1, "radio"],
  error: [["lock"], 0.35, 0.24],
  build: [["build", "heavy"], 0.52, 0.15],
  post: [["post"], 0.39, 0.24],
  barricade: [["barricade"], 0.46, 0.13],
  mortar: [["mortar"], 0.36, 0.25],
  expand: [["flag"], 0.64, 0.6],
  repair: [["repair", "wrench"], 0.64, 0.4],
  upgrade: [["wrench"], 0.6, 0.38],
  sell: [["sell"], 0.43, 0.31],
  alarm: [["alarm"], 0.24, 10],
  round: [["clank"], 0.48, 3],
  shot: [["burst1", "burst2"], 0.22, 0.32],
  guard: [["shot1"], 0.15, 0.16],
  rifle: [["single0", "single1", "single2", "single3"], 0.245, 0],
  structure: [["clank", "heavy"], 0.18, 0.34],
  blast: [["blast1", "blast2"], 0.61, 0.39],
  flame: [["flame1", "flame2"], 0.28, 0.63],
  zap: [["zap"], 0.25, 0.39],
  collapse: [["collapse"], 0.65, 0.42],
  death: [["groan1", "groan2", "groan3"], 0.215, 0.73],
  hit: [["hit", "hit2"], 0.22, 0.22],
  breach: [["breach"], 0.24, 3],
  shriek: [["shriek"], 0.3, 2.4],
  titan: [["roar"], 0.46, 4],
  growl: [["growl", "snarl", "howl"], 0.22, 5],
  capture: [["capture"], 0.64, 0.7],
  supply: [["crate"], 0.54, 0.4],
  liberate: [["blast2"], 0.56, 0.65],
  lost: [["lost"], 0.68, 4],
  tool: [["tool"], 0.4, 0.15],
  latch: [["lock"], 0.39, 0.14],
};
function cue(key, pos, delay = 0) {
  if (!ctx || !sounds[key] || !mix.master || ctx.state === "suspended") return;
  const [names, gain, gap, channel = "effects"] = sounds[key];
  if (!mix[channel]) return;
  if (!audioReady) {
    // Keep the first actions during a slow load without queuing a backlog of combat.
    if (["alarm", "build", "order", "squad", "select", "expand", "growl", "barricade"].includes(key))
      pendingCues.set(key, pos);
    return;
  }
  const now = ctx.currentTime;
  if (now - (lastCue.get(key) ?? -Infinity) < gap) return;
  const radio = channel === "radio",
    important = radio || ["lost", "alarm", "round", "breach", "titan", "capture", "liberate"].includes(key);
  if (voices.size >= (important ? 48 : key === "rifle" ? 40 : 18)) return;
  const { pan, weight } = pos && !radio && terrainReady ? proximity(pos) : { pan: 0, weight: 1 };
  if (!important && weight < 0.04) return;
  const choices = names.filter((s) => s !== previous.get(key));
  const name =
    key === "rifle" && Number.isInteger(pos?.member)
      ? names[pos.member]
      : choices[Math.floor(Math.random() * choices.length)] || names[0];
  const sample = buffers.get(name);
  if (!sample) return;
  lastCue.set(key, now);
  previous.set(key, name);
  if (radio) {
    for (const v of voices) if (v.radio) v.src.stop();
  }
  if (important) duckUntil = now + (key === "alarm" ? 3.6 : 1.28);
  const src = ctx.createBufferSource(),
    level = ctx.createGain(),
    panner = ctx.createStereoPanner();
  src.buffer = sample.buffer;
  const distance = important ? 0.65 + 0.35 * weight : Math.sqrt(weight);
  level.gain.value = (gain * distance) / sample.peak;
  panner.pan.value = pan;
  src.connect(panner);
  panner.connect(level);
  level.connect(bus[channel]);
  const v = { src, radio };
  voices.add(v);
  src.onended = () => {
    voices.delete(v);
    src.disconnect();
    level.disconnect();
    panner.disconnect();
  };
  src.start(now + delay, sample.offset);
  if (key === "build" || key === "upgrade") cue("tool", pos, 0.23);
  if (key === "expand") cue("post", pos, 0.16);
  if (key === "supply") cue("latch", pos, 0.18);
}
