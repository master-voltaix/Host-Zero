"use strict";
const districts = [
  // Name, salvage, population, neighbors, terrain effect
  ["Innenstadt", 25, 340, [1, 2, 3], "Dachstellungen erhöhen die Reichweite um 15 %."],
  ["Industriehafen", 55, 85, [0, 4], "Brennstoffdepots verstärken Brandschaden um 60 %."],
  ["Westvorstadt", 20, 650, [0, 5], "Breite Straßen beschleunigen Infizierte um 15 %."],
  [
    "Klinikviertel",
    35,
    430,
    [0, 4, 5, 6],
    "Medizinische Versorgung heilt den Stützpunkt nach der Welle vollständig. Zusätzliche Speier.",
  ],
  ["Kontrollpunkt", 40, 120, [1, 3, 7], "Doppelte Munitionslieferung, zusätzliche Brecher."],
  [
    "Metro",
    30,
    210,
    [2, 3, 7],
    "Tunnelzugänge hinter der Front. Nach Sicherung sind alle Bezirke erreichbar.",
  ],
  ["Kraftwerk", 45, 70, [3, 7], "Sechs zusätzliche Energieeinheiten vor Ort."],
  ["Zitadelle", 35, 290, [4, 5, 6], "Der gepanzerte Zugang reduziert Durchbruchschaden um 35 %."],
];
const equipment = [
  // name, cost, power, range, cooldown, damage, description, branch upgrades
  [
    "MG-Nest",
    100,
    2,
    2.7,
    0.34,
    12,
    "Schnelles Einzelfeuer. Verbraucht Munition.",
    ["Sperrfeuer", "Bremst getroffene Gegner"],
    ["Panzerbruch", "Dreifach gegen schwere Ziele"],
  ],
  [
    "Barrikade",
    45,
    0,
    0,
    0,
    0,
    "Blockiert eine Straße bis zur Zerstörung.",
    ["Stahlwand", "Dreifache Haltbarkeit"],
    ["Stacheln", "Schädigt Angreifer"],
  ],
  ["Mine", 35, 0, 1.3, 0, 115, "Einmalige Explosion mit Flächenschaden."],
  [
    "Flammenturm",
    125,
    3,
    2.2,
    0.65,
    9,
    "Setzt Gruppen in Brand.",
    ["Glut", "Doppelte Branddauer"],
    ["Feuerwalze", "Größerer Flächenradius"],
  ],
  [
    "Tesla",
    150,
    4,
    2.35,
    1.3,
    20,
    "Kettenblitze lähmen bis zu drei Ziele.",
    ["Netz", "Trifft fünf Ziele"],
    ["Impuls", "Längere Lähmung"],
  ],
  [
    "Mörser",
    175,
    3,
    4.2,
    2.6,
    58,
    "Flächenschaden auf Distanz. Kostet 4 Munition.",
    ["Splitter", "Größere Trefferfläche"],
    ["Einschlag", "Doppelter Direktschaden"],
  ],
  [
    "Drohne",
    90,
    2,
    2.8,
    1,
    13,
    "Repariert beschädigte Anlagen in Reichweite.",
    ["Verbund", "Repariert alle Anlagen im Radius"],
    ["Relais", "Verstärkt Schaden in Reichweite"],
  ],
];
const enemies = [
  // name, hp, speed, gate damage, color, behavior
  ["Wandler", 48, 0.42, 8, "#a4bc84", "Langsam, meist in Gruppen."],
  ["Läufer", 36, 0.88, 7, "#ff935e", "Sehr schnell und leicht verwundbar."],
  ["Brecher", 245, 0.32, 23, "#b5bbc9", "Gepanzert gegen normales MG-Feuer."],
  ["Speier", 76, 0.43, 11, "#b5ec47", "Beschädigt Anlagen aus der Ferne."],
  ["Schreier", 84, 0.49, 12, "#cb95e6", "Ruft nach acht Sekunden drei Wandler."],
  ["Sprenger", 70, 0.62, 14, "#ee6451", "Explodiert an Barrikaden."],
  ["Gräber", 98, 0.55, 13, "#af9681", "Umgeht Sperren und Minen unter der Erde."],
  ["Titan", 900, 0.28, 50, "#fb5541", "Gepanzert. Erschüttert alle Anlagen in der Nähe."],
];
const perks = [
  ["Verbrannte Erde", "Feuer springt auf benachbarte Infizierte über."],
  ["Letztes Gefecht", "Doppelter Schaden für 15 Sekunden nach einem Durchbruch."],
  ["Sammler", "Zerstörte Barrikaden erstatten die Hälfte der Baukosten."],
  ["Übertaktung", "50 % höhere Feuerrate, nach 10 Schüssen 2 Sekunden Kühlung."],
  ["Nachtwache", "In geraden Wellen 30 % mehr Reichweite, aber zusätzliche Speier."],
];
const waves = [
  [16, 4],
  [20, 7, 1],
  [12, 3, 0, 2],
  [20, 6, 2, 1, 2],
  [25, 8, 2, 3, 1, 2, 0, 1],
  [19, 8, 3, 2, 1, 0, 4],
  [26, 12, 4, 4, 3, 4, 1],
  [17, 9, 2, 2, 2, 3, 2],
  [30, 12, 5, 4, 4, 4, 3],
  [38, 16, 6, 5, 4, 5, 5, 2],
];
const events = ["", "Nachschubabwurf", "Leitungsbrand", "Umleitung", "Brückensprengung"];
const intensities = ["Mittel", "Schwer", "Leicht", "Mittel", "Boss"];
const storeKey = "host-zero:campaign-1";
function newCampaign(archive = 0) {
  return {
    wave: 1,
    zone: 0,
    anchor: 0,
    threat: -1,
    scrap: 450,
    ammo: 320,
    req: 0,
    perks: [],
    kills: 0,
    archive,
    plans: archive,
    done: false,
    areas: districts.map(() => ({ status: 0, health: 100, units: [] })),
  };
}
function loadCampaign() {
  try {
    return JSON.parse(localStorage.getItem(storeKey)) || newCampaign();
  } catch {
    return newCampaign();
  }
}
let game = loadCampaign();
function save() {
  try {
    localStorage.setItem(storeKey, JSON.stringify(game));
  } catch {}
}
const area = () => game.areas[game.zone];
const controlled = () => game.areas.reduce((n, a) => n + (a.status === 1), 0);
const income = () => game.areas.reduce((n, a, i) => n + (a.status === 1 ? districts[i][1] : 0), 0);
const population = () => game.areas.reduce((n, a, i) => n + (a.status === 1 ? districts[i][2] : 0), 0);
const energy = () => 12 + game.plans + (game.zone === 6 ? 6 : 0);
const used = () => area().units.reduce((s, u) => s + equipment[u.type][2], 0);
const perk = (i) => game.perks.includes(i);
const unlocked = (i) => i < 5 || game.plans >= i - 4;
const street = (i) => i === 1 || i === 2;
const maxHP = (u) => (u.type === 1 ? (u.mod === 1 ? 630 : 210) : 100);
const X = (x, y) => 640 + (x - y) * 54,
  Y = (x, y) => 300 + (x + y) * 27;
const eventId = () => (game.wave - 1) % 5;
function reachable(i) {
  if (game.areas[i].status < 0) return false;
  return (
    i === game.anchor ||
    game.areas[i].status === 1 ||
    game.areas[5].status === 1 ||
    districts[i][3].some((j) => j === game.anchor || game.areas[j].status === 1)
  );
}
function pickThreat() {
  // In even waves a second front can fall if the player fights elsewhere.
  if (game.wave % 2) return -1;
  const options = game.areas.map((a, i) => i).filter((i) => reachable(i) && i !== game.anchor);
  options.sort((a, b) => game.areas[a].status - game.areas[b].status || districts[b][2] - districts[a][2]);
  return options[0] ?? -1;
}
function composition() {
  const counts = Array.from({ length: 8 }, (_, i) => waves[game.wave - 1][i] || 0);
  if (game.zone === 3) counts[3] += 2;
  if (game.zone === 4) counts[2] += 2;
  if (perk(4) && game.wave % 2 === 0) counts[3] += 2;
  return counts;
}
function radius(type) {
  return equipment[type][3] * (game.zone === 0 ? 1.15 : 1) * (perk(4) && game.wave % 2 === 0 ? 1.3 : 1);
}
// All points are in street-grid coordinates. Lanes share a final stretch.
function layout(zone) {
  const bent = [0, 3, 5, 7].includes(zone);
  const flank = [1, 3, 4, 6].includes(zone);
  const end = [2, 4, 7].includes(zone);
  const left = bent
    ? [
        [-5, 2],
        [-2, 2],
        [-2, 0],
        [0, 0],
      ]
    : [
        [-5, 2],
        [-4, 2],
        [-4, 0],
        [0, 0],
      ];
  const right = flank
    ? [
        [0, -5],
        [0, -3],
        [-2, -3],
        [-2, 0],
        [0, 0],
      ]
    : [
        [0, -5],
        [0, 0],
      ];
  const tail = end
    ? [
        [1, 0],
        [1, -2],
        [6, -2],
      ]
    : [
        [3, 0],
        [3, -2],
        [6, -2],
      ];
  const routes = [left.concat(tail), right.concat(tail)];
  routes.push([[1, 4], [1, 0], ...tail.slice(end ? 1 : 0)]);
  const pads = [];
  function add(x, y, lane) {
    if (!pads.some((p) => p.x === x && p.y === y)) pads.push({ x, y, lane });
  }
  const bend = bent ? -2 : -4;
  for (const [x, y] of [
    [-5, 1],
    [bend + 1, 3],
    [bend + 1, 1],
    [-1, -1],
    [2, 1],
    [1, -3],
    [3, -4],
    [5, -1],
    [0, 3],
    [-3, -2],
    [3, 2],
    [2, -1],
    [4, 0],
  ]) {
    if (
      !routes.some((r) =>
        r.some(
          ([a, b], i) =>
            i &&
            x >= Math.min(a, r[i - 1][0]) &&
            x <= Math.max(a, r[i - 1][0]) &&
            y >= Math.min(b, r[i - 1][1]) &&
            y <= Math.max(b, r[i - 1][1])
        )
      )
    )
      add(x, y, false);
  }
  for (const r of routes)
    for (let i = 1; i < r.length; i++) {
      const [a, b] = r[i - 1],
        [c, d] = r[i],
        n = Math.abs(a - c) + Math.abs(b - d);
      for (let k = i === 1 ? 1 : 0; k < n; k++) add(a + ((c - a) * k) / n, b + ((d - b) * k) / n, true);
    }
  return { routes, pads };
}
function point(route, d) {
  for (let i = 1; i < route.length; i++) {
    const [x, y] = route[i - 1],
      [a, b] = route[i],
      len = Math.abs(x - a) + Math.abs(y - b);
    if (d < len) return { x: x + ((a - x) * d) / len, y: y + ((b - y) * d) / len };
    d -= len;
  }
  return null;
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
