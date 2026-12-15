"use strict";
const LIMIT = 6000,
  ROUND = 50,
  HQ = -1,
  TEAM = 10;
const plans = [
  // Name, price, power, range, HP, footprint, role
  [
    "Außenposten",
    80,
    0,
    320,
    430,
    33,
    "Erweitert dein Gebiet. Reichweite bis 220 m jenseits der Grenze. Kostet eine Expansion.",
  ],
  ["Geschütz", 110, 2, 245, 245, 33, "Automatischer Schutz. Verbraucht Munition."],
  ["Barrikade", 25, 0, 0, 520, 26, "Fängt Angreifer ab. Mit R drehen, mit Umschalt mehrfach bauen."],
  ["Generator", 90, -6, 0, 200, 38, "Versorgt sechs weitere Energieeinheiten."],
  ["Verwerter", 115, 2, 190, 195, 39, "Erzeugt Schrott. Doppelter Ertrag an gesicherten Depots."],
  ["Tesla", 160, 4, 185, 210, 29, "Kettenblitze lähmen bis zu vier Angreifer."],
  ["Flammenturm", 125, 3, 155, 210, 31, "Entzündet Gruppen in der Nähe."],
  ["Mörser", 185, 3, 365, 185, 32, "Flächenschaden auf Distanz. Kostet vier Munition."],
  ["Mine", 30, 0, 94, 1, 16, "Löst bei Kontakt eine einmalige Explosion aus."],
  ["Werkstatt", 135, 2, 220, 235, 38, "Repariert und heilt im Umkreis. Erzeugt Munition."],
  [
    "Trupp",
    120,
    0,
    205,
    250,
    24,
    "Vier Soldaten sichern Depots und räumen Nester. Jeder feuert einmal pro Salve.",
  ],
];
const command = [
  "Hauptquartier",
  0,
  -10,
  325,
  1600,
  85,
  "Deine Operationsbasis. Hält das Gebiet und liefert Grundversorgung.",
];
const spec = (t) => (t === HQ ? command : plans[t]);
const enemyNames = ["Wandler", "Läufer", "Brecher", "Speier", "Schreier", "Sprenger", "Gräber", "Titan"];
const infected = [
  // HP, speed, damage, weight
  [48, 30, 9, 1],
  [36, 56, 8, 0.95],
  [198, 21, 26, 1.42],
  [76, 29, 12, 1.07],
  [92, 28, 12, 1.12],
  [69, 43, 82, 1.14],
  [99, 36, 13, 1.08],
  [1020, 19, 66, 2.25],
];
const perks = [
  ["Verbrannte Erde", "Feuer springt auf benachbarte Infizierte über."],
  ["Sanitätsdienst", "Trupps heilen außerhalb des Kampfs."],
  ["Sammler", "Zusätzlicher Schrott für jeden Abschuss."],
  ["Übertaktung", "25 % höhere Feuerrate aller Anlagen."],
  ["Aufklärung", "20 % größere Reichweite für Trupps und Anlagen."],
];
const sectors = [
  "Nordhafen",
  "Kühlwerk",
  "Grenzposten",
  "Bruchwald",
  "Fernmeldeamt",
  "Werft",
  "Verladehof",
  "Wasserwerk",
  "Nordring",
  "Kaserne",
  "Containerhafen",
  "Westpark",
  "Riverside",
  "Altstadt",
  "Messe",
  "Güterbahnhof",
  "Westend",
  "Südring",
  "Klinikviertel",
  "Osttor",
  "Sägewerk",
  "Speicher",
  "Raffinerie",
  "Stadion",
  "Flugfeld",
];
const sector = (p) =>
  Math.max(0, Math.min(4, Math.floor((p.y + LIMIT) / 2400))) * 5 +
  Math.max(0, Math.min(4, Math.floor((p.x + LIMIT) / 2400)));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function generator(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function unit(type, x, y, id, turn = 0) {
  return { type, x, y, id, turn, hp: spec(type)[4], level: 1, cd: 0, active: true, online: true };
}
function newGame() {
  const random = generator(5023),
    sites = [];
  for (let y = -5700; y < 5900; y += 690)
    for (let x = -5700; x < 5900; x += 690) {
      const u = x + random() * 390,
        v = y + random() * 390;
      if (Math.hypot(u, v) > 930) sites.push({ x: u, y: v, nest: random() < 0.39 });
    }
  sites.push(
    { x: -437, y: -156 },
    { x: 407, y: 242 },
    { x: 518, y: -199, nest: true },
    { x: -558, y: 335, nest: true },
    { x: 91, y: -696, nest: true },
    { x: -66, y: 718 }
  );
  sites.forEach((s, id) => Object.assign(s, { id, hp: s.nest ? 310 : 0, control: 0 }));
  return {
    version: 2,
    seed: 53,
    phase: "plan",
    time: 0,
    round: 1,
    scrap: 620,
    ammo: 360,
    expansion: 1,
    science: 0,
    perks: [],
    kills: 0,
    next: 3,
    spawn: 0,
    units: [unit(HQ, 0, 0, 1), unit(TEAM, -125, 92, 2)],
    zombies: [],
    sites,
  };
}
const saveKey = "host-zero:frontier2";
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(saveKey));
    if (s?.version === 2) return s;
  } catch {}
  return newGame();
}
let g = load(),
  network = [],
  power = 0,
  used = 0,
  areaSize = 0,
  territoryDirty = true;
const hq = () => g.units[0];
const has = (i) => g.perks.includes(i);
const hpMax = (u) => spec(u.type)[4] * (1 + 0.52 * (u.level - 1));
const reach = (u) =>
  u.taken ? 165 : spec(u.type)[3] * (1 + (u.level - 1) * 0.14) * (u.type > 0 && has(4) ? 1.2 : 1);
const price = (t) => plans[t][1];
const livingNest = (s) => s.nest && s.hp > 0;
const frontier = (p) => network.reduce((v, r) => Math.min(v, dist(p, r) - reach(r)), Infinity);
const regenCost = (u) => Math.ceil(Math.max(0, hpMax(u) - u.hp) * 0.14);
const upgradeCost = (u) => Math.round((u.type === HQ ? 185 : price(u.type) * 0.75) * u.level);
function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(g));
  } catch {
    notify("Lokales Speichern nicht verfügbar");
  }
}
function reconnect() {
  network = [hq(), ...g.sites.filter((s) => s.taken)];
  const relays = g.units.filter((u) => u.type === 0);
  for (const a of network)
    for (const r of relays) {
      if (!network.includes(r) && dist(a, r) <= reach(a) + 220) network.push(r);
    }
  power = 0;
  used = 0;
  for (const u of g.units) {
    u.online = u.type === TEAM || (u.type === 0 ? network.includes(u) : frontier(u) <= 0);
    if (u.online && spec(u.type)[2] < 0) power += -spec(u.type)[2] + 2 * (u.level - 1);
  }
  for (const u of g.units) {
    const load = Math.max(0, spec(u.type)[2]);
    u.active = u.online && used + load <= power;
    if (u.active) used += load;
  }
  // Compute a union rather than charging overlapping land twice.
  const claimed = new Set();
  for (const r of network) {
    const size = reach(r);
    for (let i = Math.ceil((r.x - size) / 20); i <= (r.x + size) / 20; i++)
      for (let j = Math.ceil((r.y - size) / 20); j <= (r.y + size) / 20; j++) {
        if (Math.hypot(i * 20 - r.x, j * 20 - r.y) <= size && Math.max(Math.abs(i), Math.abs(j)) < 300)
          claimed.add(i * 1000 + j);
      }
  }
  areaSize = claimed.size * 0.0004;
  territoryDirty = true;
}
function allowed(t, p, ignore) {
  if (Math.max(Math.abs(p.x), Math.abs(p.y)) + spec(t)[5] > LIMIT) return "Außerhalb der Karte";
  if (!ignore && g.scrap < price(t)) return "Zu wenig Schrott";
  if (!ignore && t === 0 && g.expansion < 1) return "Nächste Expansion bei Rundenwechsel oder Nestzerstörung";
  if (!ignore && spec(t)[2] > power - used) return "Generator benötigt";
  const edge = frontier(p);
  if (edge > (t === 0 ? 220 : 0)) return t === 0 ? "Zu weit vom Gebiet entfernt" : "Außerhalb deines Gebiets";
  if (g.units.some((u) => u !== ignore && u.type !== TEAM && dist(u, p) < spec(t)[5] + spec(u.type)[5]))
    return "Baufläche belegt";
  if (g.sites.some((s) => livingNest(s) && dist(s, p) < 145)) return "Zuerst das Nest mit einem Trupp räumen";
  if (g.sites.some((s) => !s.nest && dist(s, p) < 45)) return "Depot freihalten";
  if (g.zombies.some((z) => dist(z, p) < 25)) return "Gebiet umkämpft";
  return "";
}
function build(t, p, turn = 0, moving = null) {
  const error = allowed(t, p, moving);
  if (error) {
    notify(error);
    cue("error");
    return null;
  }
  const u = moving || unit(t, p.x, p.y, g.next++, turn);
  if (!moving) {
    g.units.push(u);
    g.scrap -= price(t);
    if (t === 0) g.expansion--;
  } else Object.assign(u, { x: p.x, y: p.y, turn });
  reconnect();
  cue(t === 0 ? "expand" : t === TEAM ? "squad" : t === 2 ? "barricade" : t === 8 ? "latch" : "build", u);
  effect("pulse", u, null, "#89fbd1", 0.66);
  save();
  return u;
}
function order(u, pos) {
  u.target = { x: clamp(pos.x, -LIMIT + 10, LIMIT - 10), y: clamp(pos.y, -LIMIT + 10, LIMIT - 10) };
  cue("order", u);
  effect("pulse", u.target, null, "#ffcf74", 0.65);
}
function supplyRate() {
  return (
    0.85 +
    network.filter((s) => s.type === 0).length * 0.42 +
    g.sites.filter((s) => s.taken).length * 0.65 +
    g.units.reduce(
      (v, u) =>
        v +
        (u.active && u.type === 4
          ? u.level * 1.35 * (g.sites.some((s) => s.taken && dist(u, s) < reach(u)) ? 2 : 1)
          : 0),
      0
    )
  );
}
reconnect();
