"use strict";
const canvas = document.querySelector("#field"),
  screen = canvas.getContext("2d");
const terrain = document.createElement("canvas");
terrain.width = 2048;
terrain.height = 1024;
let c = screen,
  seed,
  fires = [],
  lights = [];
const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const pick = (a) => a[Math.floor(rand() * a.length)];

function poly(color, ...p) {
  c.beginPath();
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
function line(col, w, ...p) {
  c.beginPath();
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.strokeStyle = col;
  c.lineWidth = w;
  c.stroke();
}
function rect(col, x, y, w, h) {
  c.fillStyle = col;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function dot(col, x, y, r, ry = r) {
  c.beginPath();
  c.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
  c.fillStyle = col;
  c.fill();
}
function glow(col, x, y, r, alpha = 1) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, col);
  g.addColorStop(1, col.slice(0, 7) + "00");
  c.save();
  c.globalAlpha *= alpha;
  c.globalCompositeOperation = "lighter";
  rect(g, x - r, y - r, 2 * r, 2 * r);
  c.restore();
}
function diamond(col, x, y, r) {
  poly(col, x - r, y, x, y - r / 2, x + r, y, x, y + r / 2);
}
function rim(col, w, x, y, r) {
  line(col, w, x - r, y, x, y - r / 2, x + r, y, x, y + r / 2, x - r, y);
}
function box(x, y, r, h, top, l = "#202d37", rgt = "#121e29") {
  poly(l, x - r, y - h, x, y - h + r / 2, x, y + r / 2, x - r, y);
  poly(rgt, x + r, y - h, x, y - h + r / 2, x, y + r / 2, x + r, y);
  diamond(top, x, y - h, r);
}
function wall(x, y, sign, fun) {
  c.save();
  c.translate(x, y);
  c.transform(sign, -0.5, 0, 1, 0, 0);
  fun();
  c.restore();
}
function building(x, y, r, h) {
  const type = Math.floor(rand() * 4);
  const left = ["#2a3944", "#37424e", "#443b40", "#293643"][type];
  const right = ["#151f2c", "#212e3b", "#241f29", "#192532"][type];
  diamond("#060d18a8", x + 8, y + 7, r + 11);
  box(x, y, r, h, "#41505b", left, right);
  for (const side of [-1, 1])
    wall(x, y + r * 0.5, side, () => {
      rect("#09142399", 0, -9, r, 10);
      for (let i = 0; i < r; i += 11) rect("#00081733", i, -h, Math.floor(rand() * 7 + 1), h);
      for (let j = 12; j < h - 5; j += 16) {
        rect("#0a111d80", 0, -j + 3, r, 2);
        rect("#808e992e", 0, -j + 2, r, 1);
        for (let i = 4; i < r - 6; i += 11) {
          rect("#61728466", i, -j - 6, 7, 10);
          rect("#081422", i, -j - 7, 7, 9);
          const lit = rand();
          if (lit < 0.21) {
            const warm = rand() < 0.72;
            const color = warm
              ? pick(["#fcb565", "#f38246", "#a85835", "#fdda92"])
              : pick(["#6094a5", "#7fc6d7", "#3f637d"]);
            rect(color, i, -j - 7, 6, rand() < 0.5 ? 7 : 4);
            if (lit < 0.12) glow(warm ? "#ff7925" : "#489fda", i + 3, -j - 4, 14, 0.32);
          }
          if (type !== 1) rect("#0b19278f", i + 3, -j - 7, 1, 8);
          if (rand() < 0.18) rect("#09172770", i, -j + 1, 4, rand() * 13);
        }
      }
      rect("#9aaabb35", 0, -h, 2, h);
      rect("#0d172299", r - 4, -h, 3, h);
      rect("#111c29", 0, -h, r, 4);
      if (rand() < 0.48) {
        rect("#17212c", r / 2, -h, 4, h);
        rect("#68717a", r / 2, -h, 1, h);
        for (let k = 6; k < h; k += 14) rect("#0b151a", r / 2 - 1, -k, 6, 2);
      }
      rect("#0b1621", 7, -13, 13, 13);
      rect("#8d704f", 7, -14, 13, 2);
    });
  const roof = y - h;
  rim("#6c7781", 2, x, roof, r - 1);
  diamond("#141e2a", x, roof, r - 5);
  diamond("#303e4b", x, roof + 2, r - 9);
  for (let i = 0; i < r; i++)
    rect(
      pick(["#0c182355", "#77819244"]),
      x + (rand() - 0.5) * r,
      roof + (rand() - 0.5) * r * 0.43,
      rand() * 7,
      2
    );
  box(x - r * 0.28, roof, r * 0.24, 11, "#525e68");
  if (rand() < 0.55) {
    for (let i = 0; i < 3; i++) {
      const u = x + i * 10,
        v = roof + r * 0.19 - i * 5;
      box(u, v, 8, 7, "#72808b", "#435365", "#17212e");
      dot("#162434", u, v - 7, 5, 2);
    }
  } else {
    rect("#101b2a", x + 7, roof - 28, 2, 31);
    rect("#0c1726", x + 1, roof - 22, 15, 2);
    lights.push([x + 8, roof - 29, "#ff4632"]);
  }
  if (type === 1) {
    const v = roof + 2;
    for (const a of [-9, 9]) rect("#111b27", x + a, v - 18, 3, 20);
    rect("#283541", x - 14, v - 31, 28, 21);
    dot("#29343d", x, v - 10, 14, 6);
    rect("#3f4851", x - 12, v - 30, 7, 21);
    rect("#555862", x - 10, v - 30, 3, 21);
    for (const a of [14, 23]) line("#0f1d28", 2, x - 14, v - a, x, v - a + 3, x + 14, v - a);
    dot("#66727c", x, v - 31, 14, 6);
    poly("#516070", x - 15, v - 31, x, v - 43, x + 15, v - 31);
  } else if (type === 2) {
    box(x, roof, 22, 18, "#525f68");
    box(x, roof - 18, 16, 6, "#65747f");
    rect("#141f28", x - 1, roof - 52, 3, 30);
    lights.push([x, roof - 53, "#ff4422"]);
  }
  if (h > 100 && rand() < 0.09) {
    const u = x - r * 0.6,
      v = roof + r * 0.23;
    rect("#111422", u - 10, v, 20, 71);
    rect("#8b3e31", u - 8, v + 2, 16, 67);
    c.fillStyle = "#ffb57d";
    c.font = "bold 13px monospace";
    [..."HOTEL"].forEach((a, i) => c.fillText(a, u - 4, v + 15 + i * 12));
    glow("#ff4723", u, v + 30, 52, 0.35);
  }
}
function car(x, y, dir, burn) {
  c.save();
  c.translate(x, y);
  c.scale(dir, 1);
  const col = burn ? "#684439" : pick(["#8b633d", "#465663", "#778089", "#794443", "#546054"]);
  poly("#091421aa", -31, -5, -9, -17, 34, 6, 11, 20);
  for (const i of [-14, 12]) dot("#09101b", i - 5, i * 0.48 + 6, 5, 6);
  poly("#111c25", -28, -5, -28, -14, 10, 5, 10, 13);
  poly("#273443", 10, 5, 30, -5, 30, 4, 10, 14);
  poly(col, -28, -14, -9, -23, 30, -4, 10, 6);
  poly("#102030", -21, -14, -7, -22, 19, -9, 3, -1);
  poly("#1a2934", -21, -14, -15, -19, 0, -12, 4, -2);
  poly(col, -16, -20, -2, -26, 13, -19, -1, -12);
  line("#899ca57d", 2, -1, -11, 4, -2, 19, -9);
  rect("#dda863", 12, 5, 5, 3);
  rect("#dda863", 24, 0, 4, 3);
  c.restore();
  if (burn) fires.push([x + dir * 11, y - 6, 1]);
}
function lamp(x, y, dir) {
  line("#101925", 4, x, y, x, y - 46, x + dir * 13, y - 52);
  line("#65717a", 1, x - 1, y, x - 1, y - 46, x + dir * 13, y - 52);
  rect("#ffe2a8", x + dir * 13 - 4, y - 53, 9, 3);
  glow("#ffa250", x + dir * 13, y - 52, 23, 0.68);
  poly(
    "#ffd2840c",
    x + dir * 13 - 4,
    y - 51,
    x + dir * 13 + 4,
    y - 51,
    x + dir * 13 + 30,
    y,
    x + dir * 13 - 30,
    y
  );
  glow("#faae5a", x + dir * 13, y, 48, 0.22);
}
function road(x, y, dirs) {
  for (const [a, b] of dirs) {
    c.save();
    c.translate(x, y);
    c.transform(a, 0.5 * b, -a, b * 0.5, 0, 0);
    rect("#101a24", 0, -31, 28, 62);
    rect("#3c4853", 0, -30, 28, 60);
    rect("#28323d", 0, -27, 28, 54);
    rect("#111e2a", 0, -28, 28, 2);
    rect("#111e2a", 0, 26, 28, 2);
    rect("#8a929452", 0, -25, 28, 1);
    rect("#8a929452", 0, 24, 28, 1);
    c.restore();
  }
  diamond("#293441", x, y, 51);
  for (const [a, b] of dirs) {
    c.save();
    c.translate(x, y);
    c.transform(a, 0.5 * b, -a, b * 0.5, 0, 0);
    rect("#af966588", 12, -1, 12, 2);
    if (dirs.length === 2 && dirs[0][0] + dirs[1][0] === 0 && dirs[0][1] + dirs[1][1] === 0) {
      for (const i of [-24, 23]) rect("#929a9c62", 0, i, 28, 1);
    } else if (dirs.length > 1) {
      for (let i = -21; i <= 21; i += 5) rect("#929da464", 19, i, 6, 3);
    }
    c.restore();
  }
}
function landmark(x, y, h) {
  const zone = game.zone;
  if (zone === 1) {
    for (const s of [-1, 1])
      for (let i = -1; i <= 1; i++) {
        const u = x + i * 15 - 16 * s,
          v = y + i * 7 + 8 * s;
        box(u, v, 14, 18, s > 0 ? "#c06640" : "#43747f", s > 0 ? "#894130" : "#275668", "#142738");
      }
    if (h > 115) {
      line("#172533", 12, x - 15, y, x, y - 80, x + 17, y);
      line("#cd8839", 4, x - 15, y, x, y - 80, x + 17, y);
      line("#152338", 9, x - 39, y - 86, x + 60, y - 64);
      line("#d49440", 5, x - 39, y - 86, x + 60, y - 64);
      line("#252b32", 2, x - 34, y - 86, x, y - 109, x + 52, y - 67, x + 52, y - 35);
      box(x, y - 71, 10, 15, "#eca557", "#965430");
    }
  } else if (zone === 2) {
    box(x, y, 38, 25, "#774932", "#74605a", "#463942");
    poly("#874d3e", x - 40, y - 24, x, y - 5, x, y - 55);
    poly("#503738", x + 40, y - 24, x, y - 5, x, y - 55);
    for (const i of [-24, -12, 12, 24]) rect("#fec076", x + i - 3, y - 4 - Math.abs(i) * 0.45, 7, 9);
    rect("#23282d", x + 29, y - 19, 4, 30);
    for (let i = 0; i < 5; i++)
      dot(i % 2 ? "#364743" : "#243c3c", x + 30 + Math.cos(i) * 8, y - 18 + Math.sin(i) * 10, 13);
  } else if (zone === 4 || zone === 7) {
    box(x, y, 43, 20, "#556060", "#384140", "#242e32");
    box(x, y - 21, 28, 21, "#687574", "#414b4a", "#27333b");
    for (const s of [-1, 1])
      wall(x, y - 8, s, () => {
        rect("#1a2934", 1, -16, 26, 10);
        for (let i = 2; i < 26; i += 6) rect("#b6cba8", i, -14, 4, 5);
        for (let i = 3; i < 40; i += 10) rect("#e19e46", i, 16, 6, 6);
      });
    rect("#152532", x - 1, y - 66, 3, 25);
    rect(zone === 7 ? "#48d2bb" : "#e78047", x + 2, y - 66, 16, 10);
  } else if (zone === 6) {
    for (const s of [-1, 1]) {
      const u = x + s * 19;
      rect("#243240", u - 12, y - 89, 24, 90);
      for (let j = 0; j < 4; j++) rect("#994439", u - 12, y - 86 + j * 21, 24, 11);
      rect("#dce3db33", u - 10, y - 89, 6, 90);
      dot("#8b9397", u, y - 89, 13, 6);
      dot("#101d28", u, y - 89, 10, 4);
      lights.push([u, y - 95, "#ff4726"]);
    }
  } else {
    building(x, y, 49, Math.min(79, h));
    const top = y - Math.min(79, h);
    if (zone === 3) {
      rect("#edf1e8", x - 17, top - 29, 34, 32);
      rect("#ef4539", x - 5, top - 25, 10, 24);
      rect("#ef4539", x - 12, top - 18, 24, 10);
    } else if (zone === 5) {
      rect("#1a496f", x - 13, top - 29, 26, 26);
      c.fillStyle = "#bef0ff";
      c.font = "700 23px Cond";
      c.textAlign = "center";
      c.fillText("M", x, top - 8);
    }
  }
}
function makeTerrain() {
  seed = 463 + game.zone * 79;
  fires = [];
  lights = [];
  c = terrain.getContext("2d");
  c.setTransform(1, 0, 0, 1, 384, 212);
  rect("#152330", -384, -212, 2048, 1024);
  const cells = [],
    roads = new Set(),
    reserved = new Set();
  const key = (a, b) => a + "," + b;
  const around = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (const p of map.pads) if (!p.lane) reserved.add(key(p.x, p.y));
  for (const route of map.routes) for (let k = 0, p; (p = point(route, k)); k++) roads.add(key(p.x, p.y));
  roads.add("6,-2");
  for (let i = -21; i <= 21; i++)
    for (let j = -21; j <= 21; j++) {
      const x = X(i, j),
        y = Y(i, j);
      if (x < -465 || x > 1745 || y < -260 || y > 1100) continue;
      cells.push({ x, y, i, j });
      diamond(pick(["#303d48", "#2d3946", "#33404a", "#263440"]), x, y, 55);
      rim("#14222f", 1, x, y, 53);
      rim("#66788744", 2, x, y, 50);
      for (let k = 0; k < 6; k++)
        line("#121c2955", 1, x - 54 + k * 9, y + k * 4.5, x + k * 9, y - 27 + k * 4.5);
    }
  cells.sort((a, b) => a.y - b.y);
  for (const { x, y, i, j } of cells) {
    if (roads.has(key(i, j)))
      road(
        x,
        y,
        around.filter(([a, b]) => roads.has(key(i + a, j + b))).map(([a, b]) => [a - b, a + b])
      );
  }
  for (let i = 0; i < 27500; i++) {
    const x = rand() * 2048 - 384,
      y = rand() * 1024 - 212;
    rect(pick(["#04101e44", "#74879626", "#0d142050"]), x, y, rand() * 5 + 1, rand() * 2 + 1);
    if (i % 70 === 0) line("#07152488", 1, x, y, x + 4, y - 4, x + 11, y - 3, x + 14, y - 7, x + 23, y - 8);
  }
  for (const { x, y, i, j } of cells) {
    if (roads.has(key(i, j)) || reserved.has(key(i, j))) continue;
    const nearby = map.pads.filter((p) => Math.abs(X(p.x, p.y) - x) < 88 && Y(p.x, p.y) < y);
    const height = Math.min(...nearby.map((p) => y - Y(p.x, p.y) - 45), 235);
    const near = around.some(([a, b]) => roads.has(key(i + a, j + b)));
    if (game.zone && height > (game.zone === 6 ? 100 : 62) && rand() < (game.zone === 2 ? 0.77 : 0.32)) {
      landmark(x, y, height);
    } else if (height > 38 && rand() < (game.zone === 1 || game.zone === 2 ? 0.52 : 0.83)) {
      let h = Math.min(height, game.zone === 2 ? 55 : 48 + rand() * 177);
      building(x, y, 46 + rand() * 7, Math.floor(h));
    } else if (rand() < 0.21) car(x, y, pick([-1, 1]), rand() < 0.18);
    else {
      for (let k = 0; k < 11; k++) {
        const u = x + rand() * 45 - 23,
          v = y + rand() * 22 - 11;
        box(u, v, rand() * 9 + 2, rand() * 7 + 2, pick(["#444f56", "#55606a", "#3e4851", "#554643"]));
      }
      if (rand() < 0.045) fires.push([x, y, 0.7]);
    }
    if (near && rand() < 0.33 && height > 15) lamp(x + 32, y + 13, 1);
  }
  for (const [i, j, dir] of [
    [-5, 3, 1],
    [2, 3, -1],
    [3, -5, 1],
    [-4, -3, 1],
  ])
    car(X(i, j), Y(i, j), dir, true);
  // Armored shelter at the end of the evacuation corridor.
  const u = X(6, -2),
    v = Y(6, -2);
  box(u, v, 55, 31, "#657684", "#354a5b", "#1c2936");
  box(u, v - 32, 49, 6, "#53616a", "#192837", "#112632");
  box(u, v - 38, 35, 15, "#586b76", "#344656", "#273b48");
  for (const sign of [-1, 1])
    wall(u, v + 27, sign, () => {
      rect("#101e2b", 7, -29, 40, 28);
      rect("#48808a", 9, -26, 35, 26);
      for (let k = 0; k < 5; k++) rect("#1a3540", 9, -24 + k * 5, 35, 3);
      rect("#83fff1", 10, -29, 35, 3);
    });
  for (const s of [-1, 1]) {
    box(u + s * 44, v + 6, 10, 44, "#688392");
    rect("#7ffff8", u + s * 44 - 4, v - 43, 9, 7);
    glow("#24ffea", u + s * 44, v - 40, 24, 0.6);
  }
  glow("#36dec9", u, v, 78, 0.32);
  const haze = c.createLinearGradient(0, -75, 0, 200);
  haze.addColorStop(0, "#294765ad");
  haze.addColorStop(1, "#335b7600");
  rect(haze, -384, -212, 2048, 430);
  for (const [x, y] of fires) glow("#ff6321", x, y, 75, 0.38);
  const vignette = c.createRadialGradient(640, 291, 205, 640, 291, 790);
  vignette.addColorStop(0, "#03142808");
  vignette.addColorStop(0.68, "#05101e42");
  vignette.addColorStop(1, "#010710c9");
  rect(vignette, -384, -212, 2048, 1024);
  c = screen;
}
function atmosphere(t) {
  for (const [x, y, col] of lights) glow(col, x, y, 6, 0.5 + 0.38 * Math.sin(t * 3 + x));
  for (const [x, y, s] of fires) {
    glow("#ff5814", x, y - 8, 43 * s, 0.5 + 0.15 * Math.sin(t * 15 + x));
    for (let k = 0; k < 19; k++) {
      const f = (t * 1.6 + k * 0.352) % 1;
      const u = x + Math.sin(k * 14 + x + f * 3) * (1 - f) * 12 * s;
      rect(
        f < 0.25 ? "#fff1a1" : f < 0.53 ? "#ffad32" : "#f55a1c",
        u,
        y - f * 26 * s,
        5 * s * (1 - f) + 1,
        9 * s * (1 - f) + 1
      );
      if (k % 2 === 0) rect("#ff8b38", x + Math.cos(k) * 11 + f * 15, y - f * 52, 2, 2);
    }
    for (let k = 0; k < 8; k++) {
      const f = (t * 0.35 + k / 8) % 1;
      dot("#0c111b57", x + f * 21 + Math.sin(k + t) * 5, y - 25 - f * 62, 5 + f * 12);
    }
  }
}
// The same miniature models are used on the board and in the build menu.
function model(type, x, y, angle = -0.45) {
  c.save();
  c.translate(x, y);
  dot("#080f19a6", 1, 3, 33, 12);
  if (type === 1) {
    for (const s of [-1, 0, 1]) {
      const u = s * 19,
        v = -s * 9;
      box(u, v, 13, 16, "#a3afb4", "#616b71", "#38414a");
      wall(u, v + 6, -1, () => {
        rect("#101923", 0, -13, 13, 9);
        poly("#f4ac39", 0, -4, 5, -13, 12, -13, 7, -4);
      });
      rect("#ff733b", u - 2, v - 20, 5, 4);
    }
  } else if (type === 2) {
    for (const [u, v] of [
      [-13, -8],
      [13, -13],
      [3, 4],
    ]) {
      dot("#18202a", u, v, 15, 8);
      dot("#677066", u, v - 4, 14, 7);
      dot("#2b3637", u, v - 4, 9, 5);
      rect("#e35a43", u - 4, v - 8, 8, 5);
      rect("#ffcf9b", u - 3, v - 8, 5, 2);
      glow("#ff2e1b", u, v - 6, 13, 0.65);
    }
  } else if (type === 6) {
    for (const u of [-21, 21])
      for (const v of [-27, -12]) {
        line("#8697a1", 4, 0, -18, u, v);
        dot("#233744", u, v, 13, 5);
        dot("#93acb6", u, v - 3, 13, 4);
        dot("#20313e", u, v - 3, 10, 3);
      }
    box(0, -12, 16, 14, "#d1dce0", "#929fa2", "#435D64");
    rect("#26e6bc", -6, -26, 12, 4);
    rect("#26e6bc", -2, -30, 4, 12);
    glow("#19c197", 0, -16, 20, 0.6);
  } else {
    box(0, 4, 27, 9, "#77878e", "#475761", "#253343");
    box(0, -5, 21, 6, "#445769");
    for (let i = -1; i <= 1; i++) rect("#db9f43", i * 6 - 3, -2 + Math.abs(i) * -3, 4, 4);
    if (type === 4) {
      rect("#627b96", -5, -46, 10, 36);
      for (let j = 0; j < 4; j++) {
        dot("#263949", 0, -18 - j * 7, 12 - j, 5);
        dot("#68ccff", 0, -21 - j * 7, 12 - j, 4);
      }
      dot("#b7edff", 0, -46, 6);
      glow("#2b9aff", 0, -40, 26);
      line("#e6feff", 2, -2, -46, -12, -55, -16, -48, -21, -52);
    } else {
      box(0, -12, 14, 14, "#839293", "#556871", "#2d4047");
      if (type === 3) {
        for (const i of [-14, -3]) {
          rect("#a13d20", i - 4, -35, 9, 21);
          rect("#ff833d", i - 3, -33, 4, 17);
          rect("#f7b347", i - 3, -38, 7, 4);
        }
      }
      c.save();
      c.translate(1, -24);
      c.rotate(angle);
      const length = type === 5 ? 26 : 35,
        h = type === 5 ? 14 : 7;
      rect("#101b25", 2, -h / 2, length, h + 3);
      rect("#596b73", 2, -h / 2, length, h - 1);
      rect("#9eabb0", 3, -h / 2, length, 2);
      rect("#263341", length - 4, -h / 2 - 2, 7, h + 4);
      rect(type === 3 ? "#ff8b3e" : "#8999a0", length, -h / 2 - 2, 3, h + 4);
      c.restore();
      if (type !== 3) box(-5, -19, 14, 12, "#93a2a3", "#566567", "#394950");
      rect("#ffbe4a", -10, -25, 6, 3);
    }
  }
  c.restore();
}
function zombie(type, x, y, step = 0, dir = 1, face = false) {
  const color = enemies[type][4],
    big = type === 7 ? 1.95 : type === 2 ? 1.45 : 1;
  c.save();
  c.translate(x, y);
  c.scale(dir * (face ? 2 : big), face ? 2 : big);
  if (!face) {
    dot("#050d19a8", 0, 1, 8, 4);
    rect("#13212b", -4, -8, 3, 9 + step);
    rect("#28303a", 2, -8, 3, 9 - step);
    rect("#121820", -6, -16, 12, 11);
    rect(type === 2 ? "#637584" : "#6c4240", -5, -15, 10, 7);
    rect(color, 4, -14, 7, 3);
    rect(color, -5, -11, 3, 5);
  } else {
    rect("#592e2f", -9, -9, 18, 8);
    rect(color, -6, -10, 12, 6);
    rect("#121a23", -4, -8, 8, 6);
    c.translate(-1, 7);
  }
  rect("#101520", -5, -24, 11, 11);
  rect(color, -4, -23, 10, 8);
  rect("#26353a77", -4, -22, 3, 7);
  rect("#161c26", 0, -20, 6, 3);
  rect("#ff402c", 1, -20, 2, 2);
  rect("#ff6842", 5, -20, 2, 2);
  rect("#241b23", 2, -16, 4, 2);
  if (type === 1) rect("#782c21", -6, -24, 9, 3);
  if (type === 2 || type === 7) rect("#424c56", -6, -25, 13, 5);
  c.restore();
}
function sprite(i, enemy = false) {
  const el = document.createElement("canvas");
  el.width = 88;
  el.height = 64;
  c = el.getContext("2d");
  if (enemy) {
    c.scale(1.6, 1.6);
    zombie(i, 27, 38, 0, 1, true);
  } else model(i, 43, 48, i === 5 ? -0.95 : -0.46);
  c = screen;
  return el.toDataURL();
}
