"use strict";
let effects = [],
  rate = 0;
function effect(kind, a, b, col, life = 0.18) {
  if (effects.length < 300)
    effects.push({ kind, x: a.x, y: a.y, to: b && { x: b.x, y: b.y }, col, life, total: life });
}
function random() {
  return (g.seed = (Math.imul(g.seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function start() {
  if (g.phase !== "plan") return;
  g.phase = "live";
  rate = supplyRate();
  cue("alarm");
  save();
}
function spawn(type, point) {
  const hp = infected[type][0] * (1 + (g.round - 1) * 0.067);
  g.zombies.push({
    type,
    x: point.x,
    y: point.y,
    hp,
    max: hp,
    age: 0,
    cd: 0,
    stun: 0,
    burn: 0,
    shift: random() * 6.28,
  });
}
function approach(type) {
  // Prefer exposed outer edges. Avoid materializing inside another connected outpost.
  let p;
  for (let i = 0; i < 18; i++) {
    const r = network[Math.floor(random() * network.length)],
      a = random() * Math.PI * 2;
    const d = reach(r) + 105 + random() * 210;
    p = { x: clamp(r.x + Math.cos(a) * d, -LIMIT, LIMIT), y: clamp(r.y + Math.sin(a) * d, -LIMIT, LIMIT) };
    if (frontier(p) > 75) break;
  }
  const site = g.sites.find((s) => livingNest(s) && dist(p, s) < 195 && frontier(s) > 40);
  spawn(type, site || p);
}
function hurt(z, damage) {
  if (z.hp <= 0) return;
  z.hp -= damage;
  if (z.hp > 0) return;
  if (z.nest) {
    g.scrap += 95;
    g.science += 2;
    g.expansion++;
    cue("liberate", z);
    effect("burst", z, null, "#ff7538", 0.72);
    notify("Nest geräumt · +1 Expansion, +95 Schrott, +2 Forschung");
  } else {
    g.kills++;
    g.scrap += (z.type === 7 ? 85 : 3) + (has(2) ? 2 : 0);
    effect("blood", z, null, "#922c26", 0.52);
    cue("death", z);
  }
}
function damage(u, h) {
  if (!u || u.hp <= 0) return;
  u.hp = Math.max(0, u.hp - h);
  u.hit = g.time;
  if (u.hp <= 0) {
    if (u.type === TEAM) {
      effect("blood", u, null, "#9d3e2e", 0.44);
      cue("hit", u);
    } else {
      effect("burst", u, null, "#ff9b4a", 0.64);
      cue("collapse", u);
    }
  } else cue(u === hq() ? "breach" : u.type === TEAM ? "hit" : "structure", u);
}
function advance(p, target, step) {
  const d = dist(p, target);
  if (d < 0.1) return;
  p.heading = Math.atan2(target.x - p.x, target.y - p.y);
  p.stride = (p.stride || 0) + Math.min(step, d);
  const k = Math.min(1, step / d);
  p.x += (target.x - p.x) * k;
  p.y += (target.y - p.y) * k;
}
function enemy(z, dt) {
  if (z.hp <= 0) return;
  z.cd -= dt;
  z.age += dt;
  z.stun -= dt;
  if (z.burn > 0) {
    z.burn -= dt;
    hurt(z, dt * 22);
    if (has(0) && z.burn > 1.5)
      for (const e of g.zombies) if (dist(z, e) < 42) e.burn = Math.max(e.burn, z.burn - 1.4);
  }
  if (z.hp <= 0 || z.stun > 0) return;
  if (z.type === 4 && z.age >= 6 && !z.called) {
    z.called = true;
    cue("shriek", z);
    for (let i = 0; i < 3; i++) spawn(0, { x: z.x + random() * 22, y: z.y + random() * 22 });
  }
  let target = hq(),
    best = Infinity,
    wall = null;
  for (const u of g.units) {
    if (u.hp <= 0 || u.type === 8 || (z.type === 6 && u.type !== HQ && u.type !== 0)) continue;
    const d = dist(z, u) - spec(u.type)[5];
    if (u.type === 2 && d < 14) wall = u;
    if (u.type === TEAM && d > 185) continue;
    if (d < best) {
      best = d;
      target = u;
    }
  }
  if (wall) {
    target = wall;
    best = 0;
  }
  z.heading = Math.atan2(target.x - z.x, target.y - z.y);
  z.walking = false;
  const ranged = z.type === 3;
  if (best > (ranged ? 126 : 8)) {
    z.walking = true;
    advance(z, target, dt * infected[z.type][1] * (1 + Math.min(0.62, g.round * 0.018)));
    z.x += Math.cos(z.shift + z.age * 1.6) * dt * 6;
    z.y += Math.sin(z.shift + z.age * 1.6) * dt * 6;
  } else if (z.cd <= 0) {
    z.strike = g.time;
    z.cd = ranged ? 2.45 : 1.04;
    const hit = infected[z.type][2] * (1 + 0.036 * g.round);
    if (z.type === 5 || z.type === 7) {
      for (const u of g.units) if (dist(u, z) - spec(u.type)[5] < 78) damage(u, hit);
      effect("burst", z, null, "#ff6e38", 0.6);
      cue("blast", z);
      if (z.type === 5) z.hp = 0;
    } else {
      damage(target, hit);
      if (ranged) effect("beam", z, target, "#9cdb42", 0.25);
    }
  }
}
const attacks = {
  "-1": [12, 0.59, 0, "guard"],
  1: [19, 0.29, 1, "shot"],
  5: [34, 1.19, 0, "zap"],
  6: [20, 0.65, 0, "flame"],
  7: [105, 2.7, 4, "mortar"],
  8: [175, 0, 0, "blast"],
  10: [19.5, 1.16, 0, "rifle"],
};
// World-space offsets are shared by rendering, picking and shot origins.
const formation = [
  [-23, -22],
  [13, -24],
  [-11, 18],
  [25, 19],
];
function soldier(u, i) {
  const [dx, dy] = formation[i];
  return { x: u.x + dx, y: u.y + dy, member: i };
}
const flightTime = 0.52;
const volleyGaps = [0.17, 0.145, 0.195];
function fireMember(u, near, power, delay) {
  const i = u.member || 0,
    pos = soldier(u, i);
  const target = near || u.lastTarget;
  const angle = Math.atan2(target.x - pos.x, target.y - pos.y);
  u.lastTarget = { x: target.x, y: target.y };
  u.shots ??= [];
  u.shots[i] = { at: g.time, angle };
  u.fired = g.time;
  u.member = (i + 1) % formation.length;
  // Preserve any fraction of the interval left over from the previous tick.
  const gap = volleyGaps[i] ?? delay - volleyGaps.reduce((sum, n) => sum + n, 0);
  u.cd = gap / (has(3) ? 1.25 : 1) + Math.max(-0.04, u.cd);
  cue("rifle", pos);
  effect(
    "tracer",
    { x: pos.x + Math.sin(angle) * 20, y: pos.y + Math.cos(angle) * 20 },
    target,
    "#ffe4a0",
    0.128
  );
  if (near) hurt(near, power);
}
function act(u, dt) {
  if (u.hp <= 0 || !u.active) return;
  const t = u.type;
  if (t === TEAM) {
    if (u.target) {
      advance(u, u.target, dt * 99);
      if (dist(u, u.target) < 1) u.target = null;
    }
    if (has(1) && g.time - (u.hit || 0) > 5) u.hp = Math.min(hpMax(u), u.hp + dt * 4);
  }
  u.cd -= dt;
  if (u.cd > 0) return;
  const r = reach(u);
  if (t === 9) {
    for (const a of g.units)
      if (a.hp > 0 && a.hp < hpMax(a) && dist(u, a) < r) {
        a.hp = Math.min(a.hp + 11 * u.level, hpMax(a));
        effect("beam", u, a, "#6bf5bc", 0.4);
      }
    g.ammo += 3 * u.level;
    u.cd = 1;
    return;
  }
  if (!attacks[t]) return;
  const [base, delay, ammo, sfx] = attacks[t];
  if (ammo > g.ammo) return;
  let near = null,
    closest = t === 8 ? 34 : r;
  for (const z of g.zombies) {
    if (z.hp <= 0 || (t === 8 && z.type === 6)) continue;
    const d = dist(z, u);
    if (d <= closest) {
      closest = d;
      near = z;
    }
  }
  if (t === TEAM && !near)
    for (const s of g.sites)
      if (livingNest(s) && dist(s, u) < closest) {
        near = s;
        closest = dist(u, s);
      }
  const power = base * (1 + 0.58 * (u.level - 1));
  if (t === TEAM && (near || (u.member && u.lastTarget))) {
    fireMember(u, near, power, delay);
    return;
  }
  if (!near) {
    u.cd = 0;
    return;
  }
  u.aim = Math.atan2(near.x - u.x, near.y - u.y);
  u.fired = g.time;
  u.cd = delay / (has(3) ? 1.25 : 1);
  g.ammo -= ammo;
  cue(sfx, u);
  if (t === 7) {
    const target = { x: near.x, y: near.y };
    (g.shells ??= []).push({ target, power, remaining: flightTime, from: { x: u.x, y: u.y } });
  } else if (t === 8) {
    u.hp = 0;
    for (const z of g.zombies) if (dist(z, u) < r) hurt(z, power);
    effect("burst", u, null, "#ffb643", 0.6);
  } else if (t === 5) {
    let count = 0,
      last = u;
    for (const z of [near, ...g.zombies]) {
      if (z.hp <= 0 || (last !== u && z === near) || dist(near, z) > 107) continue;
      effect("arc", last, z, "#7aedff", 0.25);
      z.stun = 0.39;
      hurt(z, power);
      last = z;
      if (++count >= 4) break;
    }
  } else if (t === 6) {
    effect("flame", u, near, "#ff8531", 0.43);
    for (const z of g.zombies)
      if (dist(z, near) < 76) {
        z.burn = 3;
        hurt(z, power);
      }
  } else {
    effect("tracer", u, near, "#ffdb85", 0.13);
    hurt(near, power);
  }
}
function tick(dt) {
  for (const e of effects) e.life -= dt;
  effects = effects.filter((e) => e.life > 0);
  if (g.phase !== "live") return;
  const old = g.time;
  g.time += dt;
  if (g.time >= ROUND * g.round) {
    g.round++;
    g.expansion++;
    g.science++;
    g.scrap += 65;
    g.ammo += 75;
    if (g.round % 5 === 0) {
      approach(7);
      cue("titan", g.zombies.at(-1));
    }
    cue("round");
    notify("Runde " + g.round + " · +1 Expansion, +65 Schrott, +75 Munition");
  }
  g.spawn -= dt;
  while (g.spawn <= 0) {
    const type = random() < 0.6 ? 0 : 1 + Math.floor(random() * Math.min(6, g.round));
    approach(type);
    g.spawn += 1 / (0.64 + (g.round - 1) * 0.26 + (g.time % ROUND) * 0.003);
  }
  if (Math.floor(old) !== Math.floor(g.time)) {
    rate = supplyRate();
    g.scrap += rate;
    if (g.zombies.length && Math.floor(g.time) % 11 === 0) cue("growl", g.zombies[0]);
  }
  for (const s of g.sites) {
    if (s.nest || s.taken) continue;
    if (
      network.some((r) => !r.taken && dist(r, s) <= reach(r)) ||
      g.units.some((u) => u.type === TEAM && dist(s, u) < 115)
    ) {
      s.control += dt;
      if (s.control >= 3) {
        s.taken = true;
        reconnect();
        g.scrap += 105;
        g.science++;
        cue("capture", s);
        notify("Depot gesichert · 165 m neues Bauland, +105 Schrott, +1 Forschung");
      }
    } else s.control = 0;
  }
  for (const z of g.zombies) enemy(z, dt);
  if (g.shells?.length) {
    for (const shell of g.shells) {
      shell.remaining -= dt;
      if (shell.remaining > 0) continue;
      cue("blast", shell.target);
      for (const z of g.zombies) if (dist(z, shell.target) < 102) hurt(z, shell.power);
      effect("burst", shell.target, null, "#ffb643", 0.6);
    }
    g.shells = g.shells.filter((s) => s.remaining > 0);
  }
  for (const u of g.units) act(u, dt);
  g.zombies = g.zombies.filter((z) => z.hp > 0);
  if (hq().hp <= 0) {
    g.phase = "over";
    cue("lost");
    save();
    return;
  }
  if (g.units.some((u) => u.hp <= 0)) {
    g.units = g.units.filter((u) => u.hp > 0);
    reconnect();
  }
  if (Math.floor(old / 5) !== Math.floor(g.time / 5)) save();
}
