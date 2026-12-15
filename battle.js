"use strict";
let map = layout(game.zone),
  phase = "build",
  speed = 1,
  elapsed = 0,
  queue = [],
  horde = [],
  effects = [],
  stand = 0;
let supply = false,
  bridge = false,
  waveKills = 0,
  initialScrap = 0;
const diverted = () => game.zone === 5 || eventId() === 3;
function fx(kind, a, b = a, color = "#ffc86a", life = 0.21) {
  effects.push({ kind, x: a.x, y: a.y, to: { x: b.x, y: b.y }, color, life, total: life });
}
function spawn(type, lane, d = 0) {
  const pos = point(map.routes[lane], d);
  if (!pos) return;
  const hp = Math.round(enemies[type][1] * (1 + (game.wave - 1) * 0.055));
  horde.push({
    ...pos,
    type,
    hp,
    max: hp,
    d,
    lane,
    offset: Math.random() * 0.42 - 0.21,
    age: 0,
    attack: 0,
    fire: 0,
    slow: 0,
    stun: 0,
  });
}
function begin() {
  if (phase !== "build") return;
  clearChoice();
  save();
  phase = "fight";
  elapsed = waveKills = stand = 0;
  initialScrap = game.scrap;
  queue = [];
  const counts = composition(),
    types = [];
  for (let i = 0; i < 8; i++) for (let n = 0; n < counts[i]; n++) types.push(i);
  // Reproducible interleaving keeps the boss back until the first rush.
  let tick = 0;
  while (types.length) {
    const n = types.findIndex((i) => i === 7);
    const k = (tick * 17 + game.wave * 7) % (n > 0 && tick < 10 ? n : types.length);
    const type = types.splice(k, 1)[0];
    queue.push({
      type,
      lane: tick % (diverted() ? 3 : 2),
      time: tick * (0.88 - game.wave * 0.045) + Math.floor(tick / 12) * 1.8,
    });
    tick++;
  }
  supply = false;
  bridge = eventId() === 4;
  for (const u of area().units) {
    u.cd = 0;
    u.heat = 0;
  }
  sound("wave");
  updateHUD();
}
function damage(u, hp) {
  if (u.hp <= 0) return;
  u.hp -= hp;
  if (u.hp <= 0) {
    if (u.type === 1 && perk(2)) game.scrap += 23;
    fx("burst", u, u, "#ff6d33", 0.42);
  }
}
function hurt(z, hp) {
  if (z.hp <= 0) return;
  z.hp -= hp;
  if (z.hp <= 0) {
    game.kills++;
    waveKills++;
    game.scrap += z.type === 7 ? 50 : 3;
    fx("blood", z, z, "#cd4336", 0.33);
  }
}
function act(u, dt) {
  if (u.hp <= 0 || u.type === 1) return;
  u.cd -= dt;
  if (u.cd > 0) return;
  const { type: i, mod } = u;
  const [, , , , delay, base] = equipment[i];
  const r = radius(i);
  if (i === 6) {
    const targets = area().units.filter((v) => v !== u && v.hp > 0 && v.hp < maxHP(v) && dist(v, u) <= r);
    for (const v of targets.slice(0, mod === 1 ? targets.length : 1)) {
      v.hp = Math.min(v.hp + base, maxHP(v));
      fx("beam", u, v, "#55ffba");
    }
    u.cd = delay;
    return;
  }
  const ammo = i === 0 ? 1 : i === 5 ? 4 : 0;
  if (game.ammo < ammo) return;
  const near = horde.filter(
    (z) => z.hp > 0 && dist(z, u) <= (i === 2 ? 0.47 : r) && !(i === 2 && z.type === 6)
  );
  if (!near.length) return;
  near.sort((a, b) => a.remaining - b.remaining);
  const z = near[0];
  u.angle = Math.atan2(Y(z.x, z.y) - Y(u.x, u.y) + 12, X(z.x, z.y) - X(u.x, u.y));
  let power = base * (stand > 0 ? 2 : 1);
  if (area().units.some((v) => v.type === 6 && v.mod === 2 && dist(u, v) <= radius(6))) power *= 1.5;
  u.cd = delay;
  if (perk(3)) {
    u.cd /= 1.5;
    if (++u.heat >= 10) {
      u.cd += 2;
      u.heat = 0;
      fx("burst", u, u, "#ee9044", 0.5);
    }
  }
  game.ammo -= ammo;
  if (i === 0) {
    if (mod === 1) z.slow = 1.1;
    hurt(z, power * ([2, 7].includes(z.type) ? (mod === 2 ? 3 : 0.58) : 1));
    fx("beam", u, z, "#ffe591", 0.09);
    sound("shot");
  } else if (i === 2 || i === 5) {
    const center = i === 2 ? u : z;
    if (i === 2) u.hp = 0;
    else fx("beam", u, z, "#ff9442", 0.18);
    for (const e of horde)
      if (dist(e, center) < (i === 2 ? 1.3 : mod === 1 ? 1.7 : 1.04))
        hurt(e, power * (e === z && mod === 2 ? 2 : 1));
    fx("burst", center, center, "#ffa13e", 0.46);
    sound("blast");
  } else if (i === 3) {
    for (const e of near)
      if (dist(z, e) < (mod === 2 ? 1.8 : 1)) {
        e.fire = mod === 1 ? 6 : 3;
        hurt(e, power);
      }
    fx("beam", u, z, "#ff722c", 0.35);
  } else if (i === 4) {
    let last = u;
    for (const e of near.slice(0, mod === 1 ? 5 : 3)) {
      hurt(e, power);
      e.stun = mod === 2 ? 0.72 : 0.32;
      fx("beam", last, e, "#7eeaff");
      last = e;
    }
    sound("zap");
  }
}
function move(z, dt) {
  z.age += dt;
  z.attack -= dt;
  z.stun -= dt;
  z.slow -= dt;
  if (z.fire > 0) {
    hurt(z, dt * (game.zone === 1 ? 24 : 15));
    z.fire -= dt;
    if (perk(0) && z.fire > 1)
      for (const e of horde) if (dist(e, z) < 0.68) e.fire = Math.max(e.fire, z.fire - 0.6);
  }
  if (eventId() === 2 && elapsed > 6 && elapsed < 21 && dist(z, { x: 0, y: 0 }) < 1.6) z.fire = 3;
  if (z.hp <= 0 || z.stun > 0) return;
  if (z.type === 4 && z.age >= 8 && !z.called) {
    for (let k = 0; k < 3; k++) spawn(0, z.lane, Math.max(0, z.d - k * 0.53));
    z.called = true;
    fx("burst", z, z, "#c98cfc", 0.8);
  }
  if ((z.type === 3 || z.type === 7) && z.attack <= 0) {
    for (const u of area().units)
      if (u.hp > 0 && dist(z, u) < (z.type === 3 ? 2.3 : 1.45)) {
        damage(u, z.type === 3 ? 19 : 35);
        z.attack = 2.2;
        fx("beam", z, u, z.type === 3 ? "#c2ff39" : "#ff5647");
        if (z.type === 3) break;
      }
  }
  const block = z.type !== 6 && area().units.find((u) => u.type === 1 && u.hp > 0 && dist(z, u) < 0.48);
  if (block) {
    if (z.type === 5) {
      for (const u of area().units) if (dist(z, u) < 1.5) damage(u, 180);
      z.hp = 0;
      fx("burst", z, z, "#ff5325", 0.55);
      sound("blast");
    } else if (z.attack <= 0) {
      damage(block, z.type === 7 ? 85 : z.type === 2 ? 35 : 13);
      z.attack = 0.9;
      if (block.mod === 2) hurt(z, 28);
    }
    return;
  }
  z.d += enemies[z.type][2] * dt * (z.slow > 0 ? 0.48 : 1) * (game.zone === 2 ? 1.15 : 1);
  const route = map.routes[z.lane],
    pos = point(route, z.d);
  if (pos) {
    z.dir = X(pos.x, pos.y) > X(z.x, z.y) ? 1 : -1;
    Object.assign(z, pos);
    z.remaining =
      route.slice(1).reduce((s, [x, y], i) => s + Math.abs(x - route[i][0]) + Math.abs(y - route[i][1]), 0) -
      z.d;
  } else {
    area().health = Math.max(0, area().health - Math.ceil(enemies[z.type][3] * (game.zone === 7 ? 0.65 : 1)));
    z.hp = 0;
    if (perk(1)) stand = 15;
    fx("burst", z, z, "#ff3939", 0.55);
    sound("breach");
  }
}
function simulate(dt) {
  elapsed += dt;
  stand -= dt;
  if (eventId() === 1 && elapsed >= 6 && elapsed - dt < 6) {
    supply = true;
    notice("Abwurf gelandet · Kiste anklicken");
  }
  while (queue.length && queue[0].time <= elapsed) {
    const e = queue.shift();
    spawn(e.type, e.lane);
  }
  for (const z of horde) move(z, dt);
  for (const u of area().units) act(u, dt);
  area().units = area().units.filter((u) => u.hp > 0);
  horde = horde.filter((z) => z.hp > 0);
  for (const e of effects) e.life -= dt;
  effects = effects.filter((e) => e.life > 0);
  if (!area().health) retreat();
  else if (!queue.length && !horde.length) win();
}
function collapse() {
  if (phase !== "fight" || !bridge) return;
  bridge = false;
  for (const z of horde)
    if (z.lane === 1 && z.d < 5) {
      hurt(z, 450);
      fx("burst", z);
    }
  for (const e of queue) if (e.lane === 1) e.lane = 0;
  fx("burst", { x: 0, y: -4 }, undefined, "#ff8b38", 1);
  sound("blast");
  notice("Brücke gefallen · Horde weicht nach Westen aus");
  updateHUD();
}
function cleanup() {
  horde = [];
  queue = [];
  effects = [];
  supply = bridge = false;
  speed = 1;
  phase = "build";
  clearChoice();
}
function win() {
  const first = !area().status;
  const abandoned = game.threat >= 0 && game.threat !== game.zone ? districts[game.threat][0] : "";
  if (abandoned) loseArea(game.threat);
  game.anchor = game.zone;
  area().status = 1;
  const plans = first && game.plans < 2;
  if (plans) game.plans++;
  const pay = income() + 65,
    req = first ? 3 : 1;
  game.req += req;
  game.scrap += pay;
  game.ammo += game.zone === 4 ? 260 : 130;
  area().health = game.zone === 3 ? 100 : Math.min(100, area().health + 15);
  const rewards = {
    abandoned,
    pay: game.scrap - initialScrap,
    req,
    plan: plans ? equipment[game.plans + 4][0] : "",
    wave: game.wave,
  };
  if (game.wave === waves.length) game.done = true;
  else game.wave++;
  game.threat = pickThreat();
  cleanup();
  save();
  resetBoard();
  sound("win");
  report(rewards);
}
function loseArea(i) {
  const a = game.areas[i];
  a.status = -1;
  a.health = 0;
  a.units = [];
}
function retreat() {
  const old = game.zone;
  loseArea(old);
  const remaining = game.areas.map((a, i) => i).filter((i) => game.areas[i].status >= 0);
  const next =
    remaining.find((i) => game.areas[i].status === 1) ??
    remaining.find((i) => reachable(i)) ??
    remaining[0] ??
    -1;
  cleanup();
  if (next < 0) game.done = "lost";
  else {
    game.anchor = game.zone = next;
    game.threat = pickThreat();
    game.scrap = Math.max(game.scrap, 350);
    game.ammo = Math.max(game.ammo, 230);
  }
  save();
  resetBoard();
  report({ lost: districts[old][0] });
}
