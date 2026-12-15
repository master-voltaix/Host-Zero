"use strict";
const canvas = document.getElementById("field"),
  c = canvas.getContext("2d", { alpha: false });
const layer = () => document.createElement("canvas");
const ground = layer(),
  overlay = layer(),
  mini = document.getElementById("radar"),
  mc = mini.getContext("2d");
const pic = {},
  objects = [],
  flames = [];
const SQUASH = 0.684,
  cam = { x: 0, y: 0, k: 1 },
  mid = { x: 0, y: 0 };
let W,
  H,
  dpr,
  homeZoom,
  minZoom,
  redraw = true,
  terrainReady = false;
const sx = (p) => mid.x + (p.x - cam.x) * cam.k,
  sy = (p) => mid.y + (p.y - cam.y) * cam.k * SQUASH;
const world = (x, y) => ({ x: (x - mid.x) / cam.k + cam.x, y: (y - mid.y) / cam.k / SQUASH + cam.y });
const artSource = (name) => window.embeddedArt?.[name] || "assets/" + name + ".png";
function prepare() {
  const names = [
    "hq",
    "cache",
    "nest",
    "rocks",
    "patrol",
    "infected",
    "brute",
    "turret",
    "spitter",
    "bomber",
    "runner",
    ...plans.slice(0, 10).map((_, i) => i),
  ];
  for (let i = 0; i < 4; i++) {
    names.push("ruin" + i);
    if (i < 3) names.push("car" + i, "tree" + i);
  }
  return Promise.all(
    names.map((n) => {
      const img = (pic[n] = new Image());
      img.src = artSource(n);
      return img.decode();
    })
  );
}
function texture() {
  const tile = layer(),
    size = 1024,
    ctx = tile.getContext("2d");
  tile.width = tile.height = size;
  const random = generator(731),
    img = ctx.createImageData(size, size),
    data = img.data;
  const height = new Float32Array(size * size);
  for (let n = 4; n <= 1024; n *= 2) {
    const grid = Float32Array.from({ length: n * n }, () => random() - 0.5),
      f = n / size,
      amp = 74 / n ** 0.22 + (n === 1024 ? 28 : 0);
    for (let y = 0; y < size; y++) {
      const j = (y * f) | 0,
        v = y * f - j,
        q = ((j + 1) % n) * n;
      for (let x = 0; x < size; x++) {
        const i = (x * f) | 0,
          u = x * f - i,
          l = (i + 1) % n;
        height[y * size + x] +=
          amp *
          ((grid[j * n + i] * (1 - u) + grid[j * n + l] * u) * (1 - v) +
            (grid[q + i] * (1 - u) + grid[q + l] * u) * v);
      }
    }
  }
  for (let i = 0; i < height.length; i++) {
    const h = height[i],
      grain = (random() - 0.5) * 29;
    data[i * 4] = 86 + h + grain + Math.max(0, h * 0.36);
    data[i * 4 + 1] = 83 + h * 0.78 + grain;
    data[i * 4 + 2] = 62 + h * 0.64 + grain;
    data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  for (let i = 0; i < 15200; i++) {
    ctx.fillStyle = ["#322d1e96", "#82724e78", "#cdbe8663", "#1b241ab5"][i % 4];
    ctx.fillRect(random() * size, random() * size, random() * 4 + 1, random() * 2 + 1);
  }
  return tile;
}
const cs = Math.cos(0.61),
  sn = Math.sin(0.61);
function rotate(u, v) {
  return { x: u * cs - v * sn, y: u * sn + v * cs };
}
const streets = [
  -5980, -5160, -4300, -3500, -2640, -1750, -1050, -470, 295, 940, 1690, 2630, 3350, 4260, 5000, 5750,
];
function asphalt() {
  const el = layer(),
    k = el.getContext("2d"),
    rng = generator(841);
  el.width = 176;
  el.height = 768;
  k.fillStyle = "#55585b";
  k.fillRect(22, 0, 132, 768);
  for (const x of [22, 151]) {
    k.fillStyle = "#878171";
    k.fillRect(x, 0, 3, 768);
    k.fillStyle = "#b49e60";
    k.fillRect(88 + (x === 22 ? -2 : 2), 0, 1.5, 768);
    for (let j = 0; j < 768; j += 48) {
      k.fillStyle = "#cbc5ac99";
      k.fillRect(x === 22 ? 55 : 120, j, 2, 21);
    }
  }
  for (let i = 0; i < 27000; i++) {
    k.fillStyle = ["#0d14172b", "#ecdbb521", "#27261a3c"][i % 3];
    k.fillRect(20 + rng() * 134, rng() * 768, rng() * 3 + 1, rng() * 4 + 1);
  }
  for (let i = 0; i < 135; i++) {
    let x = 22 + rng() * 132,
      y = rng() * 768;
    k.strokeStyle = "#100e0b69";
    k.beginPath();
    k.moveTo(x, y);
    for (let j = 0; j < 6; j++) {
      x += rng() * 17 - 9;
      y += rng() * 5;
      k.lineTo(x, y);
    }
    k.stroke();
  }
  for (let i = 0; i < 170; i++) {
    const x = rng() ** 2 * 47,
      y = rng() * 768;
    k.fillStyle = ["#2a2a279c", "#77684ec5", "#3d422e94"][i % 3];
    k.beginPath();
    k.ellipse(i % 2 ? x : 176 - x, y, rng() * 12, rng() * 19, 0, 0, 7);
    k.fill();
  }
  return el;
}
let dirt, road;
function scatter() {
  dirt = texture();
  road = asphalt();
  const rng = generator(23),
    r = (n) => rng() * n;
  function add(u, v, name, size) {
    const p = rotate(u, v);
    if (
      Math.abs(p.x) > LIMIT ||
      Math.abs(p.y) > LIMIT ||
      Math.hypot(p.x, p.y) < (name.startsWith("ruin") ? 465 : 260)
    )
      return;
    if (g.sites.some((s) => dist(s, p) < Math.min(130, size * 0.39))) return;
    objects.push({ ...p, name, size });
    if ((name.startsWith("ruin") && rng() < 0.22) || (name.startsWith("car") && rng() < 0.15))
      flames.push({ ...p });
  }
  for (const a of streets) {
    for (let j = -8400; j < 8400; j += 230) {
      if (rng() < 0.45) add(a - 49 + r(98), j, "car" + (rng() < 0.52 ? 0 : 2), 70 + r(21));
      if (rng() < 0.45) add(j, a - 42 + r(84), "car1", 69 + r(22));
    }
  }
  const edge = [-8850, ...streets, 8850];
  for (let i = 1; i < edge.length; i++)
    for (let j = 1; j < edge.length; j++) {
      const x = edge[i - 1] + 110,
        y = edge[j - 1] + 110,
        w = edge[i] - x - 110,
        h = edge[j] - y - 110;
      const urban = rng() < 0.53;
      for (let a = 0; a < w; a += 154)
        for (let b = 0; b < h; b += 156) {
          const u = x + a + 53,
            v = y + b + 53;
          if (urban && rng() < 0.67) add(u, v, "ruin" + (r(4) | 0), 211 + r(75));
          else if (rng() < 0.84) {
            const type = rng();
            for (let k = 0; k < (urban ? 5 : 12); k++)
              add(
                u + r(154) - 77,
                v + r(154) - 77,
                type < 0.17 ? "rocks" : "tree" + (rng() < 0.09 ? 2 : r(2) | 0),
                type < 0.17 ? 30 + r(52) : 57 + r(110)
              );
          }
        }
    }
  // The starting square is a disused logistics yard beside the old ring road.
  for (const [x, y, k] of [
    [-378, 82, 1],
    [440, -280, 3],
    [421, -111, 1],
    [536, 48, 0],
    [-265, -380, 0],
    [150, -514, 3],
    [86, 456, 2],
    [-135, 518, 1],
  ])
    add(x, y, "ruin" + k, 238);
  for (let i = 0; i < 65; i++) {
    const a = r(6.283),
      d = 180 + r(260);
    add(Math.cos(a) * d, Math.sin(a) * d, i % 4 ? "rocks" : "tree1", i % 4 ? 18 + r(43) : 55 + r(66));
  }
  objects.sort((a, b) => a.y - b.y);
}
function sprite(ctx, name, x, y, size, mirror = false) {
  const image = pic[name];
  if (!image) return;
  if (mirror) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(-1, 1);
    x = y = 0;
  }
  ctx.drawImage(image, x - size * 0.5, y - size * 0.69, size, size);
  if (mirror) ctx.restore();
}
function oval(ctx, x, y, r, ry, col) {
  ctx.beginPath();
  ctx.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
}
function glow(ctx, x, y, r, col, a) {
  const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, col);
  grad.addColorStop(1, col + "00");
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = grad;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  ctx.restore();
}
function shadow(ctx, x, y, w) {
  oval(ctx, x + w * 0.055, y, w * 0.34, w * 0.155, "#0b0e13aa");
  oval(ctx, x + w * 0.165, y, w * 0.37, w * 0.169, "#11141966");
}
function visible(p, margin = 0) {
  return sx(p) >= -margin && sx(p) <= W + margin && sy(p) >= -margin && sy(p) <= H + margin;
}
function drawGround() {
  const k = ground.getContext("2d", { alpha: false }),
    z = cam.k;
  k.setTransform(dpr, 0, 0, dpr, 0, 0);
  k.fillStyle = "#10191c";
  k.fillRect(0, 0, W, H);
  k.save();
  k.translate(mid.x - cam.x * z, mid.y - cam.y * z * SQUASH);
  k.scale(z, z * SQUASH);
  k.beginPath();
  k.rect(-LIMIT, -LIMIT, LIMIT * 2, LIMIT * 2);
  k.clip();
  k.fillStyle = z < 0.15 ? "#504f40" : k.createPattern(dirt, "repeat");
  k.fillRect(-LIMIT, -LIMIT, LIMIT * 2, LIMIT * 2);
  k.save();
  k.rotate(0.61);
  for (let pass = 0; pass < 2; pass++) {
    k.fillStyle = z < 0.14 ? "#373b3a" : k.createPattern(road, "repeat");
    for (const a of streets) {
      k.save();
      k.translate(a - 88, 0);
      k.fillRect(z < 0.14 ? 22 : 0, -9000, z < 0.14 ? 132 : 176, 18000);
      k.restore();
    }
    k.transform(0, 1, 1, 0, 0, 0);
  }
  // Concrete hardstand
  for (let x = -3; x <= 3; x++)
    for (let y = -3; y <= 3; y++) {
      const u = x * 54 - 27,
        v = y * 54 - 27;
      if (x * x + y * y > 12) continue;
      k.fillStyle = "#68655c";
      k.fillRect(u, v, 53, 53);
      k.strokeStyle = "#373837";
      k.lineWidth = 1;
      k.strokeRect(u, v, 53, 53);
    }
  if (z > 0.25) {
    const rng = generator(44);
    k.lineWidth = 2;
    k.strokeStyle = "#d6b5788f";
    k.setLineDash([6, 3]);
    k.strokeRect(-129, -129, 258, 258);
    k.setLineDash([]);
    for (const dir of [-1, 1]) {
      k.save();
      k.scale(dir, dir);
      k.fillStyle = "#282923ab";
      k.fillRect(-75, 133, 150, 12);
      for (let i = -70; i < 76; i += 12) {
        k.fillStyle = "#ffb446a8";
        k.beginPath();
        k.moveTo(i, 133);
        k.lineTo(i + 5, 133);
        k.lineTo(i, 145);
        k.lineTo(i - 5, 145);
        k.fill();
      }
      for (let j = -1; j < 2; j++) {
        k.strokeStyle = "#cfbf8b9b";
        k.lineWidth = 1.8;
        k.strokeRect(137, j * 48 - 20, 44, 40);
      }
      k.restore();
    }
    k.fillStyle = "#e1cf9f99";
    k.textAlign = "center";
    k.font = "800 25px Cond";
    k.fillText("01", 159, 9);
    for (let i = 0; i < 1800; i++) {
      k.fillStyle = i % 2 ? "#252b2591" : "#dac69e50";
      k.fillRect(rng() * 368 - 184, rng() * 324 - 162, rng() * 3 + 1, rng() * 2 + 1);
    }
  }
  k.restore();
  if (z > 0.14) {
    k.globalCompositeOperation = "overlay";
    k.globalAlpha = 0.36;
    k.fillStyle = k.createPattern(dirt, "repeat");
    k.fillRect(-LIMIT, -LIMIT, LIMIT * 2, LIMIT * 2);
    k.globalAlpha = 1;
    k.globalCompositeOperation = "source-over";
  }
  k.restore();
  const buildings = g.units.filter((u) => u.type !== TEAM && visible(u, z * 300));
  const near = objects.filter(
    (o) =>
      visible(o, z * 210) &&
      o.size * z > 3.1 &&
      !buildings.some(
        (u) =>
          Math.abs(u.x - o.x) < o.size * 0.29 + spec(u.type)[5] &&
          Math.abs(u.y - o.y) < o.size * 0.39 + spec(u.type)[5]
      )
  );
  for (const o of near) {
    const x = sx(o),
      y = sy(o),
      s = o.size * z;
    if (s < 15) {
      k.fillStyle = o.name.startsWith("tree") ? "#1a2e24bb" : "#2d3034";
      k.fillRect(x - s * 0.22, y - s * 0.28, s * 0.45, s * 0.49);
      continue;
    }
    if (o.name.startsWith("tree")) {
      k.save();
      k.translate(x, y);
      k.transform(1, 0, -0.8, 0.47, 0, 0);
      oval(k, 0, -s * 0.23, s * 0.12, s * 0.45, "#070e1496");
      k.restore();
    } else shadow(k, x, y, s);
    sprite(k, o.name, x, y, s);
  }
  k.fillStyle = "#2219151c";
  k.fillRect(0, 0, W, H);
  const haze = k.createLinearGradient(0, 0, 0, H);
  haze.addColorStop(0, "#d8ab7533");
  haze.addColorStop(0.4, "#5c797300");
  haze.addColorStop(1, "#17232d47");
  k.fillStyle = haze;
  k.fillRect(0, 0, W, H);
  if (z > 0.17) for (const p of flames) if (visible(p, 100)) glow(k, sx(p), sy(p), 83 * z, "#ff6620", 0.44);
  k.lineWidth = 2;
  k.strokeStyle = "#738687";
  k.strokeRect(sx({ x: -LIMIT }), sy({ y: -LIMIT }), LIMIT * 2 * z, LIMIT * 2 * z * SQUASH);
  redraw = false;
  territoryDirty = true;
}
function circles(ctx, r, fill, col, dash = [], w = 1, range = reach(r)) {
  const size = range * cam.k;
  oval(ctx, sx(r), sy(r), size, size * SQUASH, fill);
  ctx.lineWidth = w;
  ctx.strokeStyle = col;
  ctx.setLineDash(dash);
  ctx.stroke();
  ctx.setLineDash([]);
}
function territory() {
  const k = overlay.getContext("2d");
  k.setTransform(dpr, 0, 0, dpr, 0, 0);
  k.clearRect(0, 0, W, H);
  for (const r of network) {
    circles(k, r, "#54d6b610", "#85ebc6", [], 1.58);
    const x = sx(r),
      y = sy(r),
      size = reach(r) * cam.k + 6;
    oval(k, x, y, size, size * SQUASH, "transparent");
    k.strokeStyle = "#75ffdcaf";
    k.lineWidth = 1.1;
    k.setLineDash([6, 7]);
    k.stroke();
    k.setLineDash([]);
    const grad = k.createRadialGradient(0, 0, 0.84, 0, 0, 1);
    grad.addColorStop(0, "#4fe9c100");
    grad.addColorStop(1, "#5bffdc30");
    k.save();
    k.translate(x, y);
    k.scale(size - 6, (size - 6) * SQUASH);
    oval(k, 0, 0, 1, 1, grad);
    k.restore();
  }
  territoryDirty = false;
}
function radar() {
  const size = mini.width,
    scale = size / (LIMIT * 2);
  mc.fillStyle = "#222620";
  mc.fillRect(0, 0, size, size);
  mc.save();
  mc.translate(size / 2, size / 2);
  mc.save();
  mc.rotate(0.61);
  mc.strokeStyle = "#565744";
  mc.lineWidth = 3;
  for (const a of streets) {
    mc.beginPath();
    mc.moveTo(a * scale, -size);
    mc.lineTo(a * scale, size);
    mc.moveTo(-size, a * scale);
    mc.lineTo(size, a * scale);
    mc.stroke();
  }
  mc.restore();
  mc.lineWidth = 1;
  mc.strokeStyle = "#ddd5b241";
  for (let i = 0; i < 25; i++) {
    const step = size / 5,
      x = ((i % 5) - 2.5) * step,
      y = (Math.floor(i / 5) - 2.5) * step;
    if (i === sector(cam)) {
      mc.fillStyle = "#f1c76624";
      mc.fillRect(x, y, step, step);
    }
    mc.strokeRect(x, y, step, step);
  }
  for (const s of g.sites) {
    if (s.nest && !livingNest(s)) continue;
    mc.fillStyle = livingNest(s) ? "#e76544" : s.taken ? "#4df0c4" : "#e8c479";
    mc.fillRect(s.x * scale, s.y * scale, 3.8, 3.8);
  }
  for (const r of network)
    oval(mc, r.x * scale, r.y * scale, reach(r) * scale, reach(r) * scale, "#4fdab5cb");
  for (const u of g.units) if (u.type === TEAM) oval(mc, u.x * scale, u.y * scale, 4, 4, "#fbd575");
  for (const z of g.zombies) {
    mc.fillStyle = "#ff4436";
    mc.fillRect(z.x * scale, z.y * scale, 5, 5);
  }
  const top = document.querySelector("header").offsetHeight;
  const nw = world(0, top);
  mc.strokeStyle = "#fff";
  mc.lineWidth = 2;
  mc.strokeRect(
    nw.x * scale,
    nw.y * scale,
    (W * scale) / cam.k,
    (2 * (mid.y - top + 5) * scale) / cam.k / SQUASH
  );
  mc.restore();
}
function line(col, w, points, dash = []) {
  c.beginPath();
  c.setLineDash(dash);
  c.moveTo(...points[0]);
  for (const p of points.slice(1)) c.lineTo(...p);
  c.strokeStyle = col;
  c.lineWidth = w;
  c.stroke();
  c.setLineDash([]);
}
function label(x, y, text, color, ratio = null) {
  c.font = "700 13px Cond";
  c.textAlign = "center";
  const w = c.measureText(text).width + 18;
  c.fillStyle = "#091117e8";
  c.fillRect(x - w / 2, y - 14, w, 21);
  c.fillStyle = color;
  c.fillText(text, x, y + 1);
  if (ratio != null) {
    c.fillStyle = "#364345";
    c.fillRect(x - w / 2, y + 7, w, 3);
    c.fillStyle = color;
    c.fillRect(x - w / 2, y + 7, w * ratio, 3);
  }
}
function marker(x, y, col, bad, small) {
  c.save();
  c.translate(x, y);
  if (small) {
    oval(c, 0, 0, 2.6, 2.6, col);
    c.restore();
    return;
  }
  c.rotate(0.7854);
  c.fillStyle = "#11191df2";
  c.fillRect(-10, -10, 20, 20);
  c.strokeStyle = col;
  c.lineWidth = 1.5;
  c.strokeRect(-10, -10, 20, 20);
  c.rotate(-0.7854);
  c.fillStyle = col;
  if (bad) {
    oval(c, 0, -1.5, 6, 5.4, col);
    c.fillRect(-3.6, 0, 7, 5.5);
    c.fillStyle = "#13181a";
    c.fillRect(-4, -2, 3, 2.6);
    c.fillRect(1, -2, 3, 2.6);
  } else {
    line(col, 1.4, [
      [-5, -3],
      [0, -6],
      [5, -3],
      [5, 3],
      [0, 6],
      [-5, 3],
      [-5, -3],
      [0, 0],
      [5, -3],
    ]);
    line(col, 1.3, [
      [0, 0],
      [0, 5],
    ]);
  }
  c.restore();
}
function fire(x, y, r, time) {
  glow(c, x, y - 9 * r, 35 * r, "#ff5513", 0.6);
  for (let i = 0; i < 11; i++) {
    const t = (i * 0.215 + time * 1.52) % 1;
    oval(
      c,
      x + Math.sin(i * 42 + t * 3) * r * 7,
      y - t * r * 24,
      (1 - t) * r * 4,
      r * (7 - 5 * t),
      t < 0.3 ? "#ffeca5" : t < 0.62 ? "#ff9b38" : "#e34d18"
    );
  }
  for (let i = 0; i < 8; i++) {
    const t = (i * 0.215 + time * 0.22) % 1;
    oval(
      c,
      x + t * r * 31,
      y - (t * 76 + 23) * r,
      r * (5 + 14 * t),
      r * (9 + 14 * t),
      "rgba(22,25,28," + (0.4 - t * 0.36) + ")"
    );
  }
}
function drawActor(sheet, x, y, size, angle, frame) {
  const d = (Math.round((angle * 4) / Math.PI) + 8) % 8;
  c.save();
  c.translate(x, y);
  if (d > 4) c.scale(-1, 1);
  c.drawImage(
    pic[sheet],
    frame * 112,
    Math.min(d, 8 - d) * 112,
    112,
    112,
    -size * 0.5,
    -size * 0.69,
    size,
    size
  );
  c.restore();
}
function drawTeam(u, x, y, z, s, ghost) {
  const moving = g.phase === "live" && u.target;
  const chosen = selected === u || hovered === u;
  if (u.target) {
    const tx = sx(u.target),
      ty = sy(u.target);
    c.lineDashOffset = -anim * 31;
    line(
      "#f6d590",
      1.9,
      [
        [x, y],
        [tx, ty],
      ],
      [8, 7]
    );
    c.lineDashOffset = 0;
    oval(c, tx, ty, 13, 9, "#fbd28739");
    c.strokeStyle = "#fada93";
    c.stroke();
    oval(c, tx, ty, 4, 3, "#ffe8b4");
  }
  for (let i = 0; i < formation.length; i++) {
    const p = soldier(u, i),
      px = sx(p),
      py = sy(p);
    const shot = u.shots?.[i],
      age = shot ? g.time - shot.at : 100;
    const stride = (u.stride || 0) / 58 + i * 0.32;
    const frame = age < 0.12 ? 9 : moving ? 1 + (Math.floor(stride * 8) % 8) : 0;
    const angle = age < 1.24 ? shot.angle : (u.heading ?? [2.15, 1, 1, 0.76][i]);
    const breath = moving ? 0 : Math.sin(anim * 3.2 + i * 1.72) * 0.89;
    if (chosen || ghost) {
      oval(c, px, py, 15 * z, 9.5 * z, "#58f8bf40");
      c.strokeStyle = "#86ffdb";
      c.lineWidth = 1.35;
      c.stroke();
    }
    shadow(c, px, py, 29 * z);
    if (moving && frame % 4 === 2 && z > 0.52)
      oval(c, px - 8 * Math.sin(angle) * z, py - 6 * Math.cos(angle) * z, 7 * z, 4 * z, "#dcc6974a");
    drawActor("patrol", px, py + breath * z, s, angle, frame);
    if (age < 0.095)
      glow(
        c,
        px + Math.sin(angle) * 20 * z,
        py + Math.cos(angle) * 14 * z - 21 * z,
        z * 25,
        "#ffb635",
        1 - age / 0.095
      );
  }
  if (ghost) return;
  const v = y - s * 0.98;
  if (z > 0.52) {
    const name = teamName(u).toUpperCase();
    c.font = "700 13px Cond";
    const width = Math.ceil(c.measureText(name).width) + 33;
    c.fillStyle = "#101816eb";
    c.fillRect(x - width / 2, v - 19, width, 21);
    for (let i = 0; i < 2; i++)
      line("#68eacc", 1.8, [
        [x - width / 2 + 6, v - 7 - i * 4],
        [x - width / 2 + 11, v - 10 - i * 4],
        [x - width / 2 + 16, v - 7 - i * 4],
      ]);
    c.textAlign = "left";
    c.fillStyle = "#f1f3de";
    c.fillText(name, x - width / 2 + 22, v - 5);
    for (let i = 0; i < 4; i++) {
      const segment = (width - 6) / 4;
      c.fillStyle = "#192722";
      c.fillRect(x - width / 2 + i * (segment + 2), v + 2, segment, 3);
      c.fillStyle = u.hp < hpMax(u) * 0.32 ? "#ff7953" : "#77dfb6";
      c.fillRect(
        x - width / 2 + i * (segment + 2),
        v + 2,
        segment * clamp((4 * u.hp) / hpMax(u) - i, 0, 1),
        3
      );
    }
  } else oval(c, x, v, 4, 4, "#82f8d3");
}
function flag(x, y, z, phase) {
  line("#342e23", 2 * z, [
    [x, y],
    [x, y - 46 * z],
  ]);
  line("#ddd2b0", 0.9 * z, [
    [x - z, y],
    [x - z, y - 46 * z],
  ]);
  for (let i = 0; i < 25; i++) {
    const a = phase - i * 0.23,
      b = Math.sin(a);
    c.fillStyle = i < 3 ? "#ffcd75" : b > 0 ? "#fa6d28" : "#d64c1d";
    c.fillRect(x + i * z, y - (45 + 2.6 * b) * z, 1.3 * z, 14 * z);
    if (i > 7 && i < 17) {
      c.fillStyle = "#f5d399";
      c.fillRect(x + i * z, y - (41 + b * 2.6 - Math.abs(i - 12) * 0.6) * z, z, 2 * z);
    }
  }
}
function activity(u, x, y, s) {
  if (!u.active || cam.k < 0.35) return;
  const f = anim * 2.8 + u.id,
    blink = 0.5 + 0.5 * Math.sin(f),
    z = cam.k,
    sign = u.turn ? -1 : 1;
  if (u.type === HQ) {
    glow(c, x - s * 0.048, y - s * 0.046, s * 0.164, "#52f6fd", 0.29 + blink * 0.09);
    glow(c, x - s * 0.025, y - s * 0.47, s * 0.052, "#ff4818", Math.pow(blink, 5));
    flag(x - s * 0.32, y - s * 0.224, z * 1.13, f * 1.42);
    // Searchlight rotates across the concrete apron.
    const a = 0.74 * Math.sin(anim * 0.51) + 2.05;
    c.save();
    c.translate(x - s * 0.064, y - s * 0.04);
    c.scale(1, SQUASH);
    const light = c.createRadialGradient(0, 0, 4, 0, 0, s * 0.72);
    light.addColorStop(0, "#fff5b930");
    light.addColorStop(1, "#fff5b900");
    c.fillStyle = light;
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, s * 0.72, a - 0.165, a + 0.165);
    c.fill();
    c.restore();
    for (let i = 0; i < 3; i++) {
      const t = (anim * 0.36 + i / 3) % 1;
      oval(
        c,
        x + s * (0.25 + 0.13 * t),
        y - s * (0.23 + t * 0.33),
        s * (0.014 + 0.026 * t),
        s * (0.02 + 0.032 * t),
        "rgba(202,204,186," + 0.18 * (1 - t) + ")"
      );
    }
  } else if (u.type === 0 || u.type === 5 || u.type === 3 || u.type === 9) {
    const ax = x + (u.type === 3 ? -0.1 : u.type === 9 ? 0.24 : 0) * sign * s,
      ay = y - s * (u.type === 0 ? 0.36 : u.type === 5 ? 0.4 : 0.32);
    glow(c, ax, ay, s * 0.28, "#54fff0", 0.22 + blink * 0.31);
    if (u.type === 0 || u.type === 5) {
      const t = (f * 0.21) % 1;
      c.globalAlpha = 1 - t;
      oval(c, ax, ay, (0.04 + t * 0.24) * s, (0.02 + t * 0.1) * s, "transparent");
      c.strokeStyle = "#9ffdeb";
      c.lineWidth = 1;
      c.stroke();
      c.globalAlpha = 1;
    }
  } else if (u.type === 4) {
    const ax = x + 0.348 * sign * s;
    line("#202427", 1.6, [
      [ax, y - 0.32 * s],
      [ax, y - s * (0.08 + blink * 0.16)],
    ]);
    c.fillStyle = "#f0a636";
    c.fillRect(ax - 3 * z, y - s * (0.08 + blink * 0.16), 6 * z, 6 * z);
  } else if (u.type === 8 || u.type === 2) glow(c, x, y - 0.12 * s, 0.18 * s, "#ff622a", blink * 0.57);
  if (u.hp < hpMax(u) * 0.33) fire(x + s * 0.18, y - 0.17 * s, 0.68 * z, anim);
}

const dimensions = [135, 101, 88, 114, 118, 110, 93, 92, 54, 112, 56];
function drawBuilding(u, ghost = false) {
  const x = sx(u),
    y = sy(u),
    z = cam.k,
    t = u.type,
    s = (t === HQ ? 256 : dimensions[t]) * z;
  if (z < 0.21 && !ghost) {
    oval(c, x, y, t === HQ ? 6 : 3, t === HQ ? 6 : 3, u.active ? "#69fddb" : "#ff774f");
    return;
  }
  if (t === TEAM) return drawTeam(u, x, y, z, s, ghost);
  shadow(c, x, y, s * 0.96);
  if (t === 1 && !ghost) {
    const aim = u.aim ?? (u.turn ? 1 : -1) * (0.73 + 0.32 * Math.sin(anim * 0.84 + u.id));
    const i = (Math.round((aim * 8) / Math.PI) + 16) % 16;
    c.drawImage(pic.turret, (i % 4) * 144, (i >> 2) * 144, 144, 144, x - s * 0.5, y - s * 0.69, s, s);
  } else sprite(c, t === HQ ? "hq" : t, x, y, s, !!u.turn);
  if (!ghost) activity(u, x, y, s);
  if (ghost) return;
  const col = u.hp < hpMax(u) * 0.32 ? "#ff7059" : u.active ? "#68eac7" : "#ffaf58";
  if (t === HQ) return;
  else if (!u.active || u.hp < hpMax(u) || selected === u || hovered === u) {
    const v = y - s * 0.55;
    c.fillStyle = "#111820";
    c.fillRect(x - 19, v, 38, 5);
    c.fillStyle = col;
    c.fillRect(x - 18, v + 1, (36 * u.hp) / hpMax(u), 3);
    if (!u.active) label(x, v - 10, u.online ? "STROM" : "OFFLINE", col);
  }
}
const enemySprites = ["infected", "runner", "brute", "spitter", "infected", "bomber", "runner", "brute"];
function draw(time) {
  const z = cam.k;
  if (redraw) drawGround();
  if (territoryDirty) territory();
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.drawImage(ground, 0, 0, W, H);
  if (z > 0.24) for (const p of flames) if (visible(p, 75)) fire(sx(p), sy(p), z, time);
  c.drawImage(overlay, 0, 0, W, H);
  const active = selected || hovered;
  if (active && active.type !== 0 && reach(active) > 0)
    circles(c, active, "#ffcc6314", "#fdd174bd", [6, 5], 1.6);
  if (choice === 0)
    for (const a of network) {
      const size = (reach(a) + 220) * z;
      oval(c, sx(a), sy(a), size, size * SQUASH, "#ffca5310");
      c.setLineDash([6, 5]);
      c.strokeStyle = "#ffcc5e";
      c.stroke();
      c.setLineDash([]);
    }
  for (const s of g.sites) {
    if (!visible(s, 90) || (s.nest && !livingNest(s))) continue;
    const x = sx(s),
      y = sy(s),
      color = s.nest ? "#ff6953" : s.taken ? "#64f8d0" : "#ffd37b";
    if (z > 0.19) {
      if (s.nest && choice >= 0) circles(c, s, "#e14b3633", "#ff7358", [], 1, 145);
      shadow(c, x, y, z * 91);
      sprite(c, s.nest ? "nest" : "cache", x, y, (s.nest ? 120 : 90) * z);
      glow(c, x, y - 16 * z, 56 * z, color, 0.26 + 0.105 * Math.sin(time * 3.4 + s.id));
      if (s.taken && z > 0.5) flag(x + 10 * z, y - 10 * z, z, time * 4 + s.id);
      if ((s.control && !s.taken) || (s.hp < 310 && s.nest) || (pointer && dist(pointer, s) * z < 49))
        label(
          x,
          y + 38 * z,
          s.nest ? "NEST" : s.taken ? "GESICHERT" : "DEPOT",
          color,
          s.nest ? s.hp / 310 : s.control / 3
        );
    }
    marker(x, y - (z > 0.19 ? (s.nest ? 62 : 46) * z : 0), color, s.nest, z < 0.2);
  }
  if (active && active.type !== TEAM) {
    const size = spec(active.type)[5] * z + 6;
    oval(c, sx(active), sy(active), size, size * SQUASH, "#eab84336");
    c.strokeStyle = "#ffdb7f";
    c.lineWidth = 1.7;
    c.stroke();
  }
  for (const u of g.units) if (visible(u, 218 * z) || u.target) drawBuilding(u);
  if (z > 0.38)
    label(
      sx(hq()),
      sy(hq()) - 141 * z,
      "HQ   " + Math.ceil((hq().hp / hpMax(hq())) * 100) + " %",
      hq().hp < hpMax(hq()) * 0.32 ? "#ff6953" : "#68eac7",
      hq().hp / hpMax(hq())
    );
  if (z <= 0.11 && W > 840) {
    for (let i = 0; i < 25; i++) {
      const p = { x: ((i % 5) - 2) * 2400, y: (Math.floor(i / 5) - 2) * 2400 },
        w = 2400 * z;
      c.strokeStyle = "#c7e4ea38";
      c.strokeRect(sx(p) - w / 2, sy(p) - (w * SQUASH) / 2, w, w * SQUASH);
      if (w > 115) label(sx(p), sy(p) - w * SQUASH * 0.28, sectors[i].toUpperCase(), "#e0e5e6");
    }
  }
  for (const e of g.zombies) {
    if (!visible(e, 60)) continue;
    const x = sx(e),
      y = sy(e),
      s = infected[e.type][3] * z * 54;
    if (z < 0.25) {
      oval(c, x, y, 2.9, 2.9, "#fb523b");
      continue;
    }
    shadow(c, x, y, s * 0.6);
    const frame =
      e.stun > 0
        ? 0
        : g.time - e.strike < 0.29
          ? 9
          : e.walking
            ? 1 + (Math.floor(((e.stride || 0) / 44 + e.shift) * 8) % 8)
            : 0;
    drawActor(enemySprites[e.type], x, y, s, e.heading || 0, frame);
    if (e.type === 5) glow(c, x, y - s * 0.28, s * 0.38, "#ff5612", 0.46 + 0.33 * Math.sin(time * 7));
    if (e.burn > 0) fire(x, y, z * 0.57, time);
    c.fillStyle = "#511b19";
    c.fillRect(x - 9, y - s * 0.77, 18, 3);
    c.fillStyle = e.stun > 0 ? "#84d5ff" : "#ff5746";
    c.fillRect(x - 9, y - s * 0.77, (e.hp / e.max) * 18, 3);
    if (e.type > 1 && z > 0.65 && (e.type === 7 || (pointer && dist(pointer, e) < 40)))
      label(x, y - s * 0.77 - 10, enemyNames[e.type].toUpperCase(), "#ff9a76");
  }
  for (const shell of g.shells || []) {
    const t = 1 - shell.remaining / flightTime;
    const point = (v) => [
      sx(shell.from) * (1 - v) + sx(shell.target) * v,
      sy(shell.from) * (1 - v) + sy(shell.target) * v - (29 * (1 - v) + Math.sin(Math.PI * v) * 112) * z,
    ];
    const [x, y] = point(t);
    line("#feac58", 2.5 * z, [point(Math.max(0, t - 0.11)), [x, y]]);
    glow(c, x, y, 15 * z, "#ff7825", 0.8);
    oval(c, x, y, 3 * z, 3 * z, "#fff4c3");
    oval(c, sx(shell.target), sy(shell.target), 11 * z, 6 * z, "#ffad473b");
  }
  for (const e of effects) {
    const f = e.life / e.total,
      x = sx(e),
      y = sy(e);
    c.globalAlpha = f;
    if (e.to) {
      const tx = sx(e.to),
        ty = sy(e.to) - 12 * z;
      if (e.kind === "tracer") {
        const startY = y - 21 * z;
        const t = 1 - f;
        line("#ffe1a461", z * 1.4, [
          [x, startY],
          [tx, ty],
        ]);
        line(e.col, Math.max(1, 2.1 * z), [
          [x + (tx - x) * t, startY + (ty - startY) * t],
          [x + (tx - x) * Math.min(t + 0.42, 1), startY + (ty - startY) * Math.min(t + 0.42, 1)],
        ]);
        glow(c, x, startY, 16 * z, "#ffd080", 0.97);
        glow(c, tx, ty, 13 * z, "#ffad4d", 0.9);
        c.globalAlpha = 1;
        continue;
      }
      if (e.kind === "flame") {
        for (let j = 0; j < 10; j++) {
          const t = (j * 0.1 + 1 - f) % 1;
          glow(
            c,
            x + (tx - x) * t,
            y - 24 * z + (ty - y + 24 * z) * t + Math.sin(j * 31 + time * 8) * 7 * z,
            (10 + 21 * t) * z,
            j % 2 ? "#ff9b27" : "#ff4e12",
            0.87
          );
        }
        c.globalAlpha = 1;
        continue;
      }
      const pts = [[x, y - 28 * z]];
      if (e.kind === "arc")
        for (let j = 1; j < 6; j++)
          pts.push([
            x + ((tx - x) * j) / 6,
            y - 28 * z + ((ty - y + 28 * z) * j) / 6 + Math.sin(j * 3.6) * 11 * z,
          ]);
      pts.push([tx, ty]);
      line(e.col, e.kind === "arc" ? 3 : 1.75, pts);
      glow(c, tx, ty, 24 * z, e.col, 0.74);
    } else if (e.kind === "blood") oval(c, x, y, z * 11, z * 6, e.col);
    else {
      const r = (1 - f) * 112 * z;
      oval(c, x, y, r, r * SQUASH, e.col + "40");
      c.strokeStyle = e.col;
      c.lineWidth = 2;
      c.stroke();
      if (e.kind === "burst") {
        glow(c, x, y, 99 * z, e.col, 0.88);
        for (let i = 0; i < 14; i++) {
          const a = i * 2.39,
            d = r * (0.45 + (i % 5) * 0.16);
          const px = x + d * Math.cos(a),
            py = y + d * SQUASH * Math.sin(a) - Math.sin(f * Math.PI) * z * (17 + i * 3);
          oval(c, px, py, (2.3 + f) * z, 2 * z, i % 3 ? "#ffbb51" : "#ffeecd");
        }
      }
    }
    c.globalAlpha = 1;
  }
  if (z > 0.32) {
    for (let i = 0; i < 46; i++) {
      const drift = time * (6 + (i % 11));
      const x = (i * 391.7 + drift + W * 30 - cam.x * z * 0.24) % W;
      const y = (i * 171.83 - drift * 0.6 + 6 * Math.sin(i + time * 0.64) + H * 70 - cam.y * z * 0.19) % H;
      const opacity = 0.13 + 0.12 * Math.sin(i + time * 1.27);
      c.fillStyle = "rgba(255,215,148," + opacity + ")";
      c.fillRect(x, y, (i % 3) + 1, 1.3);
    }
  }
  if (choice >= 0 && pointer && cam.k !== minZoom) {
    const ghost = unit(choice, pointer.x, pointer.y, 0, turn),
      err = allowed(choice, pointer, moving),
      col = err ? "#ff6d54" : "#ffd16a";
    if (reach(ghost) > 0) circles(c, ghost, col + "1f", col, [7, 4], 2);
    const a = spec(choice)[5] * z;
    oval(c, sx(ghost), sy(ghost), a, a * SQUASH, col + "88");
    c.globalAlpha = 0.79;
    drawBuilding(ghost, true);
    c.globalAlpha = 1;
    label(sx(ghost), sy(ghost) + a * 0.7 + 22, err || plans[choice][0] + " platzieren", col);
  }
}
