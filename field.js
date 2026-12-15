"use strict";
let drag = null,
  held = new Set(),
  last = 0,
  lastSync = 0;
function resize() {
  W = innerWidth;
  H = innerHeight;
  dpr = Math.min(devicePixelRatio, 1.7);
  for (const el of [canvas, ground, overlay]) {
    el.width = Math.round(W * dpr);
    el.height = Math.round(H * dpr);
  }
  const top = document.querySelector("header").offsetHeight,
    view = H - top - document.querySelector("footer").offsetHeight;
  mid.x = W / 2;
  mid.y = top + view / 2 - 5;
  homeZoom = Math.max(0.48, Math.min(W / 1240, view / 570));
  minZoom = Math.min(W / (LIMIT * 2.12), view / (LIMIT * 2.12 * SQUASH));
  if (!terrainReady) cam.k = homeZoom;
  constrain();
}
function constrain() {
  const mx = Math.max(0, LIMIT - (W * 0.36) / cam.k),
    my = Math.max(0, LIMIT * 1.01 - ((mid.y - 60) * 0.7) / cam.k / SQUASH);
  cam.x = clamp(cam.x, -mx, mx);
  cam.y = clamp(cam.y, -my, my);
  if (cam.k <= minZoom + 0.00001) cam.x = cam.y = 0;
  redraw = true;
}
function center() {
  focusPoint(hq());
}
function focusPoint(p) {
  cam.x = p.x;
  cam.y = p.y;
  cam.k = homeZoom;
  constrain();
}
function zoom(f, x = mid.x, y = mid.y) {
  const p = world(x, y);
  cam.k = clamp(cam.k * f, minZoom, homeZoom * 2.65);
  const q = world(x, y);
  cam.x += p.x - q.x;
  cam.y += p.y - q.y;
  constrain();
  pointer = null;
  hovered = null;
}
function overview() {
  if (cam.k <= minZoom + 0.0001) center();
  else zoom(0.001);
}
function hit(p) {
  let match = null,
    best = Infinity;
  for (const u of g.units) {
    const h = u.type === HQ ? 20 : u.type === TEAM ? 10 : 14;
    const d =
      u.type === TEAM
        ? Math.min(
            ...formation.map((_, i) => {
              const member = soldier(u, i);
              return Math.hypot(member.x - p.x, (member.y - p.y) * SQUASH - 14);
            })
          )
        : Math.hypot(u.x - p.x, (u.y - p.y) * SQUASH - h);
    if (d < best && d < Math.max(14 / cam.k, spec(u.type)[5] * 0.93)) {
      match = u;
      best = d;
    }
  }
  return match;
}
function use(e) {
  const p = world(e.clientX, e.clientY);
  if (cam.k === minZoom) {
    focusPoint(p);
    return;
  }
  if (choice >= 0) {
    const t = choice;
    if (build(t, p, turn, moving)) {
      redraw = true;
      if (!e.shiftKey || moving) cancel();
      sync();
    }
    return;
  }
  const u = hit(p);
  if (u) {
    select(u);
    return;
  }
  if (selected?.type === TEAM) {
    order(selected, p);
    save();
    if (g.phase === "plan") notify("Marschbefehl erteilt · Bewegung ab Spielstart");
    return;
  }
  const site = g.sites.find((s) => dist(s, p) < Math.max(64, 12 / cam.k));
  if (site) {
    notify(
      site.nest ? "Nest · Schicke einen Trupp zum Räumen" : "Depot · Mit Trupp oder Außenposten sichern"
    );
    return;
  }
  cancel();
}
canvas.onpointerdown = (e) => {
  if (e.button === 2) return;
  drag = { a: e.clientX, b: e.clientY, x: cam.x, y: cam.y, moved: false };
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (drag) {
    const dx = e.clientX - drag.a,
      dy = e.clientY - drag.b;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.moved = true;
    if (drag.moved) {
      cam.x = drag.x - dx / cam.k;
      cam.y = drag.y - dy / (cam.k * SQUASH);
      constrain();
      pointer = hovered = null;
      return;
    }
  }
  pointer = world(e.clientX, e.clientY);
  hovered = choice < 0 ? hit(pointer) : null;
  canvas.style.cursor = choice >= 0 || selected?.type === TEAM ? "crosshair" : hovered ? "pointer" : "grab";
};
canvas.onpointerup = (e) => {
  if (drag && !drag.moved) use(e);
  drag = null;
};
canvas.onpointerleave = () => (pointer = hovered = null);
canvas.onpointercancel = () => (drag = null);
canvas.oncontextmenu = (e) => {
  e.preventDefault();
  if (selected?.type === TEAM) {
    order(selected, world(e.clientX, e.clientY));
    save();
  } else cancel();
};
canvas.onwheel = (e) => {
  e.preventDefault();
  zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY);
};
function navigate(e) {
  const b = mini.getBoundingClientRect();
  cam.x = ((e.clientX - b.left) / b.width - 0.5) * 2 * LIMIT;
  cam.y = ((e.clientY - b.top) / b.height - 0.5) * 2 * LIMIT;
  cam.k = Math.max(homeZoom * 0.57, cam.k);
  constrain();
}
mini.onpointerdown = (e) => {
  mini.setPointerCapture(e.pointerId);
  navigate(e);
};
mini.onpointermove = (e) => {
  if (e.buttons === 1) navigate(e);
};
$("home").onclick = center;
$("full").onclick = overview;
$("plus").onclick = () => zoom(1.3);
$("minus").onclick = () => zoom(0.769);
window.onresize = resize;
window.addEventListener("keydown", (e) => {
  const k = e.key.toUpperCase();
  if (k === " ") {
    e.preventDefault();
    if (!e.repeat) pause();
    return;
  }
  if (k === "ESCAPE") {
    if (dialog) closeModal();
    else cancel();
    return;
  }
  if (dialog) return;
  held.add(k);
  if (e.repeat) return;
  if (k === "H") help();
  if (k === "HOME") center();
  if (k === "M") overview();
  if (k === "R") turn = 1 - turn;
  if (keys.includes(k)) choose(slotOrder[keys.indexOf(k)]);
});
window.addEventListener("keyup", (e) => held.delete(e.key.toUpperCase()));
window.onblur = () => held.clear();
window.addEventListener("pagehide", save);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && g.phase === "live" && !dialog) pause();
});
function frame(now) {
  const dt = Math.min(0.18, (now - last) / 1000);
  last = now;
  if (!dialog) {
    const dx = Number(held.has("D")) - Number(held.has("A")),
      dy = Number(held.has("S")) - Number(held.has("W"));
    if (dx || dy) {
      cam.x += (dx * dt * 615) / cam.k;
      cam.y += (dy * dt * 615) / cam.k / SQUASH;
      constrain();
      hovered = pointer = null;
    }
    anim += dt;
    for (let rest = dt * speed; rest > 0; rest -= 0.04) tick(Math.min(rest, 0.04));
    if (g.phase === "over") gameOver();
    if (now - lastSync > 110) {
      sync();
      radar();
      lastSync = now;
    }
    draw(anim);
  }
  requestAnimationFrame(frame);
}
resize();
sync();
volume("master", mix.master);
prepare()
  .then(() => {
    scatter();
    terrainReady = true;
    last = performance.now();
    radar();
    draw(0);
    requestAnimationFrame(frame);
  })
  .catch((err) => {
    console.error(err);
    notify("Grafiken fehlen. Bitte den gesamten Spielordner entpacken.");
  });
