"use strict";
let scale = 1,
  zoom = 1,
  panX = 0,
  panY = 0,
  dpr = 1,
  pointer = null,
  drag = null,
  hover = null,
  W,
  H;
function resize() {
  W = canvas.clientWidth;
  H = canvas.clientHeight;
  dpr = Math.min(devicePixelRatio, 2);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  scale = Math.max(W / 1940, H / 980, Math.min(W / 1190, H / 510), W < 680 ? 0.68 : 0.5);
  limitCamera();
}
function limitCamera() {
  const maxX = Math.max(0, 1020 * scale * zoom - W / 2),
    maxY = Math.max(0, 510 * scale * zoom - H / 2);
  panX = Math.min(maxX, Math.max(-maxX, panX));
  panY = Math.min(maxY, Math.max(-maxY, panY));
}
function center() {
  zoom = 1;
  panX = panY = 0;
  limitCamera();
}
function magnify(f, x = W / 2, y = H / 2) {
  const prev = zoom;
  zoom = Math.max(1, Math.min(2.4, zoom * f));
  panX = ((panX + W / 2 - x) * zoom) / prev + x - W / 2;
  panY = ((panY + H / 2 - y) * zoom) / prev + y - H / 2;
  limitCamera();
}
let terrainZone = -1;
function resetBoard() {
  map = layout(game.zone);
  if (terrainZone !== game.zone) {
    makeTerrain();
    terrainZone = game.zone;
  }
  center();
  updateHUD();
  hover = null;
}
function world(e) {
  const b = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - b.left - W / 2 - panX) / (scale * zoom) + 640,
    y: (e.clientY - b.top - H / 2 - panY) / (scale * zoom) + 300,
  };
}
function hit(pos) {
  let best = 44,
    found = null;
  for (const p of map.pads) {
    const u = unitsAt(p);
    if (!u && p.lane !== street(selected)) continue;
    const d = Math.hypot(X(p.x, p.y) - pos.x, (Y(p.x, p.y) - pos.y - (u ? 11 : 0)) * 1.56);
    if (d < best) {
      found = p;
      best = d;
    }
  }
  return found;
}
canvas.onpointerdown = (e) => {
  if (e.button !== 0) return;
  drag = { x: e.clientX, y: e.clientY, a: panX, b: panY, moved: false };
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  pointer = world(e);
  if (drag) {
    if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 5) drag.moved = true;
    if (drag.moved) {
      panX = drag.a + e.clientX - drag.x;
      panY = drag.b + e.clientY - drag.y;
      limitCamera();
      hover = null;
      return;
    }
  }
  hover = hit(pointer);
  canvas.style.cursor = hover ? "pointer" : "grab";
};
canvas.onpointerup = (e) => {
  if (!drag) return;
  const moved = drag.moved;
  drag = null;
  if (moved) return;
  const pos = world(e);
  if (supply && Math.hypot(pos.x - 532, pos.y - 396) < 45) {
    game.scrap += 90;
    game.ammo += 90;
    supply = false;
    sound("build");
    notice("+90 Schrott · +90 Munition");
    return;
  }
  const p = hit(pos);
  if (p) place(p);
  else if (Math.hypot(pos.x - 1072, pos.y - 380) < 60) baseMenu();
  else cancel();
  hover = null;
};
canvas.onpointercancel = () => (drag = null);
canvas.onpointerleave = () => (hover = null);
canvas.oncontextmenu = (e) => {
  e.preventDefault();
  cancel();
};
canvas.onwheel = (e) => {
  e.preventDefault();
  magnify(e.deltaY < 0 ? 1.14 : 1 / 1.14, e.offsetX, e.offsetY);
};
$("plus").onclick = () => magnify(1.25);
$("minus").onclick = () => magnify(0.8);
$("center").onclick = center;
window.onresize = resize;
function baseMenu() {
  const cost = 100 - area().health;
  modal(
    "base",
    "Stützpunkt",
    "Integrität " + area().health + " %",
    '<p>Erreicht die Horde den Stützpunkt, verliert er Trefferpunkte. Bei null fällt dieser Bezirk.</p><button id="fix" ' +
      (!cost || game.scrap < cost ? "disabled" : "") +
      ">Reparieren " +
      price(cost) +
      "</button>"
  );
  $("fix").onclick = () => {
    game.scrap -= cost;
    area().health = 100;
    if (phase === "build") save();
    closeModal();
    stats();
  };
}
function pathsOnRoad(t) {
  const seen = new Set();
  for (const [lane, r] of map.routes.entries()) {
    if (lane === 2 && !diverted()) continue;
    if (lane === 1 && eventId() === 4 && !bridge && phase === "fight") continue;
    for (let n = 0; ; n++) {
      const a = point(r, n),
        b = point(r, n + 0.1);
      if (!a || !b) break;
      const key = a.x + "," + a.y;
      if (seen.has(key)) continue;
      seen.add(key);
      const dx = Math.sign(X(b.x, b.y) - X(a.x, a.y)),
        dy = Math.sign(Y(b.x, b.y) - Y(a.x, a.y));
      c.save();
      c.translate(X(a.x, a.y), Y(a.x, a.y));
      c.transform(dx, dy * 0.5, -dx, dy * 0.5, 0, 0);
      c.globalAlpha = phase === "fight" ? 0.35 : 0.85;
      rect("#ff534927", 0, -6, 54, 12);
      rect("#fb52475e", 0, -1, 54, 2);
      for (let j = 0; j < 2; j++) {
        const u = 20 + j * 8;
        c.globalAlpha *= 0.82 + 0.18 * Math.sin(n * 2 - t * 4);
        poly("#ff6857", u, -8, u + 5, -8, u + 12, 0, u + 5, 8, u, 8, u + 7, 0);
      }
      c.restore();
    }
    const [i, j] = r[0],
      x = X(i, j),
      y = Y(i, j);
    glow("#ff291d", x, y, 65, 0.4);
    rim("#ff5644", 2, x, y, 43);
    if (phase === "build")
      for (let k = 0; k < 8; k++)
        zombie(
          k === 0 ? 1 : 0,
          x + Math.sin(k * 41) * 25,
          y + Math.cos(k * 11) * 11 + 3,
          Math.sin(t * 3 + k)
        );
    c.save();
    c.translate(x, y - 48 + Math.sin(t * 2) * 2);
    glow("#ff301b", 0, 0, 35, 0.5);
    poly("#ff5c49", 0, -21, 21, 0, 0, 21, -21, 0);
    poly("#3d1619", 0, -18, 18, 0, 0, 18, -18, 0);
    dot("#ff7159", 0, -2, 8, 7);
    rect("#ff7159", -5, 1, 10, 7);
    rect("#31171c", -6, -3, 4, 4);
    rect("#31171c", 2, -3, 4, 4);
    rect("#31171c", -2, 5, 1, 4);
    rect("#31171c", 1, 5, 1, 4);
    c.restore();
  }
}
function drawPads(t) {
  for (const p of map.pads) {
    if (unitsAt(p) || p.lane !== street(selected)) continue;
    const x = X(p.x, p.y),
      y = Y(p.x, p.y),
      active = hover === p;
    const col = selected >= 0 ? "#ffb25d" : "#70dddf";
    c.globalAlpha = active || selected >= 0 ? 1 : phase === "fight" ? 0.48 : 0.93;
    diamond("#081925bc", x, y + 3, 39);
    diamond(active ? "#526563" : selected >= 0 ? "#523928cc" : "#173947c9", x, y, 38);
    rim(col + "9a", 1.3, x, y, 38);
    for (const s of [-1, 1]) {
      line(col, 2.4, x - 10, y + s * 14, x, y + s * 19, x + 10, y + s * 14);
      line(col, 2.4, x + 28 * s, y - 5, x + 38 * s, y, x + 28 * s, y + 5);
    }
    glow(col, x, y, 21, active ? 0.6 : 0.16 + 0.03 * Math.sin(t * 3));
    rect(active ? "white" : col, x - 8, y - 1.6, 16, 3);
    rect(active ? "white" : col, x - 1.5, y - 8, 3, 16);
    c.globalAlpha = 1;
  }
  if (hover) {
    const u = unitsAt(hover),
      i = u ? u.type : selected;
    if (i >= 0) {
      const x = X(hover.x, hover.y),
        y = Y(hover.x, hover.y),
        r = radius(i) * 76.37;
      if (r) {
        dot("#93e6ff18", x, y, r, r * 0.5);
        c.lineWidth = 1.5;
        c.strokeStyle = "#9cedff9c";
        c.stroke();
      }
      if (!u) {
        c.globalAlpha = 0.72;
        model(i, x, y);
        c.globalAlpha = 1;
      }
    }
  }
}
function draw(t) {
  c = screen;
  const s = scale * zoom;
  c.setTransform(s * dpr, 0, 0, s * dpr, (W / 2 + panX - 640 * s) * dpr, (H / 2 + panY - 300 * s) * dpr);
  c.imageSmoothingEnabled = false;
  c.drawImage(terrain, -384, -212);
  atmosphere(t);
  if (eventId() === 4) {
    const down = !bridge && phase === "fight";
    c.save();
    c.translate(X(0, -4), Y(0, -4));
    c.transform(-1, 0.5, -1, -0.5, 0, 0);
    rect(down ? "#070d14" : "#49555f", -45, -23, 90, 46);
    for (const a of [-24, 21]) {
      rect("#202931", -45, a, 90, 4);
      for (let v = -45; v < 45; v += 10) rect("#efaa3b", v, a, 6, 4);
    }
    c.restore();
  }
  pathsOnRoad(t);
  drawPads(t);
  if (eventId() === 2 && elapsed > 6 && elapsed < 21 && phase === "fight") {
    glow("#ff7114", 640, 300, 91, 0.7);
    for (let i = 0; i < 20; i++)
      rect("#ffac36", 640 + Math.sin(i) * 49, 285 + Math.cos(i * 13 + t) * 20, 4, 13);
  }
  if (supply) {
    glow("#ffb231", 532, 396, 47, 0.65);
    box(532, 408, 24, 24, "#ffcc51", "#bd7037", "#844339");
    rect("#fff7db", 529, 375, 6, 18);
    rect("#fff7db", 523, 381, 18, 6);
  }
  for (const u of area().units) {
    const x = X(u.x, u.y),
      y = Y(u.x, u.y);
    model(u.type, x, y, u.angle);
    if (u.hp < maxHP(u) || u.mod) {
      rect("#0a121b", x - 18, y + 13, 36, 5);
      rect(u.mod ? "#ffd06d" : "#56dcaa", x - 17, y + 14, (34 * u.hp) / maxHP(u), 3);
    }
  }
  for (const z of horde) {
    const x = X(z.x, z.y) + z.offset * 55,
      y = Y(z.x, z.y) - z.offset * 24;
    if (z.fire > 0) glow("#ff6b15", x, y - 8, 25, 0.75);
    zombie(z.type, x, y, Math.sin(t * 13 + z.age) * 2, z.dir);
    if (z.hp < z.max || z.type === 7) {
      const v = y - (z.type === 7 ? 56 : z.type === 2 ? 43 : 32);
      rect("#130d14", x - 11, v, 23, 4);
      rect(z.stun > 0 ? "#66f8ff" : "#ff6053", x - 10, v + 1, (21 * z.hp) / z.max, 2);
    }
  }
  for (const e of effects) {
    const x = X(e.x, e.y),
      y = Y(e.x, e.y),
      a = X(e.to.x, e.to.y),
      b = Y(e.to.x, e.to.y),
      k = e.life / e.total;
    c.globalAlpha = k;
    if (e.kind === "beam") {
      line(e.color, 2, x, y - 23, a, b - 12);
      glow(e.color, a, b - 12, 16);
    } else if (e.kind === "burst") glow(e.color, x, y - 10, 85 * (1 - k) + 13);
    else
      for (let j = 0; j < 7; j++)
        rect(e.color, x + Math.sin(j) * 18 * (1 - k), y - 6 + Math.cos(j) * 10 * (1 - k), 4, 4);
    c.globalAlpha = 1;
  }
  const x = 1072,
    y = 321,
    hp = area().health;
  rect("#081620f5", x - 50, y - 19, 100, 36);
  rect("#324952", x - 42, y + 6, 84, 5);
  rect(hp < 35 ? "#ff6551" : "#4ee6c4", x - 42, y + 6, (84 * hp) / 100, 5);
  c.fillStyle = "#f1fbff";
  c.font = "700 15px Cond";
  c.textAlign = "center";
  c.fillText("HQ   " + hp + " %", x, y + 1);
  poly("#68e2cb", x - 6, y + 17, x + 6, y + 17, x, y + 23);
}
let last = performance.now(),
  time = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!dialog) {
    time += dt;
    if (phase === "fight") {
      let remainder = dt * speed;
      while (remainder > 0 && phase === "fight") {
        const step = Math.min(remainder, 0.04);
        simulate(step);
        remainder -= step;
      }
      stats();
    }
    draw(time);
  }
  requestAnimationFrame(frame);
}
resize();
resetBoard();
draw(0);
if (game.done) endScreen();
requestAnimationFrame(frame);
