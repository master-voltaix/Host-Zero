"use strict";
const $ = (id) => document.getElementById(id);
const paths = {
  scrap: "M3 6l6-4 5 3-6 4v7l-5-3z M10 10l6-4 5 3-6 4v7l-5-3z M17 14l5-3v7l-5 3z M2 15l6 3 5 3-4 2-7-4z",
  power: "M14 1L4 14h7l-1 9 10-14h-7z",
  ammo: "M2 19V7l2-4 2 4v12z M9 19V7l2-4 2 4v12z M16 19V7l2-4 2 4v12z M2 20h18v2H2z",
  req: "M3 2h7v6l-4 2z M13 2h8l-3 8-5-2z M12 8l7 4v7l-7 4-7-4v-7z M12 12l-3 5h6z",
  pause: "M5 4h5v16H5z M14 4h5v16h-5z",
  play: "M5 3v18l15-9z",
  start: "M2 4l8 8-8 8h6l8-8-8-8z M11 4l8 8-8 8h5l8-8-8-8z",
  map: "M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2z M9 3v15 M15 6v15",
  arrow: "M9 5l7 7-7 7",
  center: "M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6 M9 12h6 M12 9v6",
  plan: "M5 3h16v16H6a3 3 0 010-6h1V3a4 4 0 00-4 4v9 M10 7h7v8 M11 14l6-7",
  volume: "M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14",
  mute: "M3 9h4l5-5v16l-5-5H3z M16 9l6 6 M16 15l6-6",
  help: "M22 12a10 10 0 11-20 0 10 10 0 0120 0 M9 9a3 3 0 116 0c0 3-3 2-3 5 M12 17v.2",
  lock: "M5 10h14v11H5z M8 10V7a4 4 0 018 0v3 M12 14v3",
  mouse: "M5 10a7 7 0 0114 0v5a7 7 0 01-14 0z M12 7v3",
  flag: "M5 22V3l14 3-14 7",
};
function icon(k) {
  const solid = ["scrap", "ammo", "req", "power", "pause", "start", "play"].includes(k);
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill-rule="evenodd" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ' +
    (solid ? 'fill="currentColor"' : 'fill="none" stroke="currentColor"') +
    '><path d="' +
    paths[k] +
    '"/></svg>'
  );
}
for (const el of document.querySelectorAll("[data-icon]")) el.innerHTML = icon(el.dataset.icon);
const pad = (n) => String(n).padStart(2, "0");
const price = (n) => '<span class="price">' + icon("scrap") + n + "</span>";
const models = equipment.map((_, i) => sprite(i)),
  faces = enemies.map((_, i) => sprite(i, true));
let muted = false,
  ctx;
function sound(soundName) {
  if (muted || !window.AudioContext) return;
  if (!ctx) {
    if (!navigator.userActivation.hasBeenActive) return;
    ctx = new AudioContext();
  }
  const [f, end, d, vol] = {
    shot: [145, 33, 0.06, 0.045],
    blast: [95, 25, 0.35, 0.12],
    zap: [700, 80, 0.11, 0.025],
    wave: [220, 110, 0.48, 0.07],
    win: [260, 650, 0.35, 0.08],
    breach: [140, 55, 0.6, 0.1],
    build: [360, 160, 0.12, 0.08],
  }[soundName] || [450, 350, 0.06, 0.03];
  const o = ctx.createOscillator(),
    v = ctx.createGain(),
    t = ctx.currentTime;
  o.type = soundName === "shot" ? "sawtooth" : "triangle";
  o.frequency.value = f;
  o.frequency.exponentialRampToValueAtTime(end, t + d);
  v.gain.value = vol;
  v.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(v);
  v.connect(ctx.destination);
  o.start();
  o.stop(t + d);
}
let selected = -1,
  moving = null,
  focusPad = null,
  timer,
  dialog = "",
  lastState = "";
const show = (id, html) => {
  if ($(id).innerHTML !== html) $(id).innerHTML = html;
};
function notice(text) {
  $("toast").textContent = text;
  clearTimeout(timer);
  timer = setTimeout(() => ($("toast").textContent = ""), 2900);
}
function clearChoice() {
  selected = -1;
  moving = focusPad = null;
  lastState = "";
}
function cancel() {
  clearChoice();
  updateHUD();
}
const unitsAt = (p) => area().units.find((u) => dist(u, p) < 0.01);
function stats() {
  const nums = [
    game.scrap,
    game.ammo,
    used(),
    game.req,
    phase,
    queue.length + horde.length,
    selected,
    speed,
    game.wave,
    game.zone,
    bridge,
    game.plans,
    Math.ceil(stand),
  ].join("-");
  if (lastState === nums) return;
  lastState = nums;
  const values = [
    ["scrap", "Schrott", game.scrap, "#ffca68"],
    ["ammo", "Munition", game.ammo, "#ffa572"],
    ["power", "Energie", used() + "<i> / " + energy() + "</i>", "#6cceff"],
    ["req", "Anforderung", game.req, "#c1a0ff"],
  ];
  show(
    "resources",
    values
      .map(
        ([k, label, value, color]) =>
          '<div class="stat"><span style="color:' +
          color +
          '">' +
          icon(k) +
          "</span><div><small>" +
          label +
          "</small>" +
          value +
          "</div></div>"
      )
      .join("")
  );
  $("speed").textContent = speed + "×";
  $("techDot").textContent = game.req >= 3 && (game.perks.length < 5 || game.archive < game.plans) ? "●" : "";
  const fight = phase === "fight";
  const count = composition()
    .map((n, i) => [n, i])
    .filter(([n]) => n);
  show(
    "forecast",
    '<div class="between"><h2>Welle ' +
      pad(game.wave) +
      '<small> / 10</small></h2><span class="phase" style="' +
      (fight ? "color:#ff774e" : "") +
      '">' +
      (fight ? "Angriff" : "Bauphase") +
      '</span></div><div class="row">' +
      (fight
        ? '<span class="danger">' + (horde.length + queue.length) + "</span> Infizierte"
        : count
            .slice(0, 3)
            .map(([n, i]) => '<img alt="' + enemies[i][0] + '" src="' + faces[i] + '">' + n)
            .join("") + (count.length > 3 ? " +" + (count.length - 3) : "")) +
      icon("arrow") +
      "</div>"
  );
  show(
    "activity",
    !fight && game.threat >= 0 && game.threat !== game.zone
      ? '<button class="danger" onclick="city(game.threat)">Bedroht · ' +
          districts[game.threat][0] +
          "</button>"
      : stand > 0
        ? "Letztes Gefecht · " + Math.ceil(stand) + " s"
        : bridge
          ? '<button onclick="collapse()">Brücke sprengen</button>'
          : eventId()
            ? events[eventId()]
            : ""
  );
  $("go").classList.toggle("fighting", fight);
  show(
    "go",
    fight
      ? game.ammo < 320
        ? icon("ammo") + " +100 · " + price(30)
        : "Angriff läuft"
      : icon("start") + " Welle starten"
  );
  if (fight && game.ammo === 0) show("tips", "Munition leer · Nachschub unten rechts kaufen");
}
function updateHUD() {
  lastState = "";
  stats();
  show(
    "district",
    '<div class="label">Bezirk ' + pad(game.zone + 1) + "</div><h2>" + districts[game.zone][0] + "</h2>"
  );
  $("catalog").innerHTML = equipment
    .map(
      ([name, cost], i) =>
        '<button class="item ' +
        (selected === i ? "active " : "") +
        (unlocked(i) ? "" : "locked") +
        '" title="' +
        equipment[i][6] +
        '" onclick="choose(' +
        i +
        ')"><small>' +
        (i + 1) +
        '</small><img alt="" src="' +
        models[i] +
        '">' +
        (unlocked(i) ? "" : icon("lock")) +
        "<b>" +
        name +
        "</b>" +
        price(cost) +
        "</button>"
    )
    .join("");
  show(
    "tips",
    selected >= 0
      ? equipment[selected][0] +
          " · " +
          (street(selected) ? "Straßenfeld" : "Bauplatz") +
          ' wählen <button onclick="cancel()">Abbrechen</button>'
      : phase === "build"
        ? icon("mouse") +
          (area().units.length
            ? "Anlage für Ausbau oder Reparatur wählen"
            : W < 680
              ? "Karte ziehen · Anlage wählen und auf + setzen"
              : "Verteidigung wählen und auf einem + platzieren")
        : ""
  );
}
function choose(i) {
  if (!unlocked(i)) return notice("Bauplan fehlt · Sichere " + (i - 4) + " verschiedene Bezirke.");
  if (selected === i) return cancel();
  if (game.scrap < equipment[i][1]) return notice("Zu wenig Schrott");
  if (used() + equipment[i][2] > energy()) return notice("Zu wenig Energie · Weitere Bezirke sichern");
  selected = i;
  moving = null;
  sound();
  updateHUD();
  if (focusPad) {
    if (focusPad.lane === street(i)) place(focusPad);
    else focusPad = null;
  }
}
function place(p) {
  const u = unitsAt(p);
  if (u) {
    manage(u);
    return;
  }
  if (selected < 0) {
    focusPad = p;
    modal(
      "build",
      "Bauplatz",
      "Verteidigung wählen",
      '<div class="stack">' +
        equipment
          .map(([n, cost, pow, , , , desc], i) =>
            street(i) === p.lane
              ? '<button onclick="buildHere(' +
                i +
                ')"><img width="52" alt="" src="' +
                models[i] +
                '"><span>' +
                n +
                " · " +
                pow +
                " Energie<small>" +
                desc +
                "</small></span><b>" +
                (unlocked(i) ? price(cost) : "Gesperrt") +
                "</b></button>"
              : ""
          )
          .join("") +
        "</div>"
    );
    return;
  }
  if (p.lane !== street(selected))
    return notice(street(selected) ? "Auf der Straße platzieren" : "Neben der Straße platzieren");
  const cost = moving ? 0 : equipment[selected][1];
  if (game.scrap < cost) return notice("Zu wenig Schrott");
  game.scrap -= cost;
  if (moving) Object.assign(moving, p);
  else {
    const fresh = { ...p, type: selected, mod: 0, cd: 0, heat: 0 };
    fresh.hp = maxHP(fresh);
    area().units.push(fresh);
  }
  sound("build");
  cancel();
  if (phase === "build") save();
}
function buildHere(i) {
  const p = focusPad;
  closeModal();
  focusPad = p;
  choose(i);
  focusPad = null;
}
function manage(u) {
  clearChoice();
  updateHUD();
  const [name, cost, pow, , , , desc, ...mods] = equipment[u.type],
    repair = Math.ceil(((maxHP(u) - u.hp) / maxHP(u)) * cost * 0.5);
  const resell = Math.floor((cost * 0.65 * u.hp) / maxHP(u));
  modal(
    "manage",
    "Anlage · " + Math.ceil(u.hp) + " / " + maxHP(u) + " TP",
    name + (u.mod ? " · " + mods[u.mod - 1][0] : ""),
    "<p>" +
      desc +
      " Benötigt " +
      pow +
      ' Energie.</p><div class="stack">' +
      (!u.mod
        ? mods
            .map(
              ([title, text], i) =>
                '<button id="mod' +
                i +
                '" ' +
                (game.scrap < 65 ? "disabled" : "") +
                "><span>" +
                title +
                "<small>" +
                text +
                "</small></span><b>" +
                price(65) +
                "</b></button>"
            )
            .join("")
        : "") +
      '</div><div class="row">' +
      (repair
        ? '<button id="repair" ' +
          (game.scrap < repair ? "disabled" : "") +
          ">Reparieren " +
          price(repair) +
          "</button>"
        : "") +
      (phase === "build" ? '<button id="move">Versetzen</button>' : "") +
      '<button id="sell">Verwerten +' +
      price(resell) +
      "</button></div>"
  );
  function change(amount, action) {
    game.scrap += amount;
    action();
    closeModal();
    if (phase === "build") save();
    updateHUD();
  }
  if ($("move"))
    $("move").onclick = () =>
      change(0, () => {
        moving = u;
        selected = u.type;
      });
  if (repair) $("repair").onclick = () => change(-repair, () => (u.hp = maxHP(u)));
  $("sell").onclick = () => change(resell, () => area().units.splice(area().units.indexOf(u), 1));
  if (!u.mod)
    mods.forEach(
      (_, i) =>
        ($("mod" + i).onclick = () =>
          change(-65, () => {
            u.mod = i + 1;
            if (u.type === 1) u.hp *= 3;
          }))
    );
}
function modal(id, label, title, html, wide = false) {
  dialog = id;
  document.querySelectorAll("header, main, footer").forEach((el) => (el.inert = true));
  $("veil").hidden = false;
  $("modal").className = wide ? "wide" : "";
  $("modal").innerHTML =
    '<button class="close" aria-label="Schließen" onclick="closeModal()">×</button><div class="label">' +
    label +
    '</div><h1 id="modalHeading">' +
    title +
    "</h1>" +
    html;
  $("modal").scrollTop = 0;
}
function closeModal() {
  if (game.done) {
    endScreen();
    return;
  }
  dialog = "";
  document.querySelectorAll("header, main, footer").forEach((el) => (el.inert = false));
  $("veil").hidden = true;
  focusPad = null;
}
function help() {
  modal(
    "help",
    "Einsatzleitung",
    "Die Stadt halten",
    '<p>Überstehe zehn Wellen. Rote Pfeile zeigen die Wege der Horde zum Stützpunkt. Jeder Durchbruch kostet Trefferpunkte. Bei null fällt der Bezirk.</p><p>Wähle unten eine Anlage und dann ein Plusfeld. Minen und Barrikaden kommen auf die Straße. Klicke gebaute Anlagen zum Ausbauen, Reparieren oder Verwerten an.</p><p>MG und Mörser verbrauchen Munition. Kaufe im Angriff rechts unten Nachschub. Die ersten beiden Baupläne geben je eine zusätzliche Energieeinheit. Gesicherte Bezirke liefern Schrott. In der Forschung kannst du Anforderungspunkte ausgeben.</p><p>1–7 Auswahl · Esc Abbrechen · Leertaste Pause · Mausrad Zoom · Ziehen zum Verschieben. Ein Spielstand wird vor jeder Welle lokal gespeichert.</p><button class="primary" onclick="closeModal()">Verstanden</button>'
  );
}
function scout() {
  modal(
    "scout",
    "Aufklärung · " + intensities[eventId()],
    "Welle " + pad(game.wave),
    "<p>" +
      districts[game.zone][4] +
      '</p><div class="stack">' +
      composition()
        .map((n, i) =>
          n
            ? '<article><img alt="" src="' +
              faces[i] +
              '"><span>' +
              n +
              " × " +
              enemies[i][0] +
              "<small>" +
              enemies[i][5] +
              "</small></span></article>"
            : ""
        )
        .join("") +
      "</div><p>" +
      [
        "",
        "Klicke die gelbe Nachschubkiste während des Angriffs an.",
        "Eine geborstene Leitung setzt die Kreuzung kurzzeitig in Brand.",
        "Ein Teil der Horde kommt durch die Metro aus dem Süden.",
        "Sprenge die Brücke während des Angriffs. Nachrücker weichen auf den Westzugang aus.",
      ][eventId()] +
      '</p><button onclick="closeModal()">Zurück</button>'
  );
}
function research() {
  modal(
    "tech",
    game.req + " Anforderungspunkte · " + game.plans + "/2 Baupläne",
    "Forschung",
    '<p>Doktrinen gelten bis zum Ende dieser Kampagne. Jeder neu gesicherte Bezirk bringt 3 Punkte. Sichere die ersten beiden Bezirke für neue Baupläne.</p><div class="stack">' +
      perks
        .map(
          ([name, desc], i) =>
            '<button onclick="learn(' +
            i +
            ')" ' +
            (perk(i) || game.req < 3 || phase === "fight" ? "disabled" : "") +
            "><span>" +
            name +
            "<small>" +
            desc +
            '</small></span><b class="' +
            (perk(i) ? "good" : "") +
            '">' +
            (perk(i) ? "Aktiv" : "3 AP") +
            "</b></button>"
        )
        .join("") +
      "</div>" +
      (game.archive < game.plans
        ? '<button onclick="archivePlan()" ' +
          (game.req < 3 || phase === "fight" ? "disabled" : "") +
          ">" +
          equipment[game.archive + 5][0] +
          " dauerhaft freischalten · 3 AP</button><p>Archivierte Baupläne bleiben bei einem Neustart in diesem Browser erhalten.</p>"
        : "") +
      (phase === "fight" ? "Forschung nur in der Bauphase möglich." : "")
  );
}
function archivePlan() {
  game.req -= 3;
  game.archive++;
  save();
  research();
  updateHUD();
}
function learn(i) {
  game.req -= 3;
  game.perks.push(i);
  save();
  research();
  updateHUD();
}
function city(i = game.zone) {
  const pos = [
    [39, 49],
    [15, 16],
    [15, 83],
    [62, 49],
    [52, 16],
    [52, 83],
    [85, 49],
    [85, 83],
  ];
  const d = districts[i],
    a = game.areas[i];
  const lines = districts
    .map((v, k) =>
      v[3]
        .filter((j) => j > k)
        .map(
          (j) =>
            '<line x1="' +
            pos[k][0] +
            '%" y1="' +
            pos[k][1] +
            '%" x2="' +
            pos[j][0] +
            '%" y2="' +
            pos[j][1] +
            '%" stroke="#688298" stroke-width="2" stroke-dasharray="6 4"/>'
        )
        .join("")
    )
    .join("");
  modal(
    "city",
    "Stadtkarte · " + controlled() + " / 8 gesichert",
    "Einsatzgebiet",
    (game.threat >= 0
      ? '<p><span class="danger">' +
        districts[game.threat][0] +
        " fällt, wenn du Welle " +
        game.wave +
        " in einem anderen Bezirk abwehrst.</span></p>"
      : "") +
      "<p>Versorgung +" +
      income() +
      " Schrott pro Welle · " +
      population() +
      ' geschützte Zivilisten</p><div class="network"><svg>' +
      lines +
      "</svg>" +
      pos
        .map(
          ([x, y], j) =>
            '<button class="node ' +
            (j === i ? "selected " : "") +
            (j === game.zone ? "current " : "") +
            (game.areas[j].status === 1 ? "held" : "") +
            '" style="left:' +
            x +
            "%;top:" +
            y +
            '%" onclick="city(' +
            j +
            ')">' +
            districts[j][0] +
            "<small>" +
            (game.areas[j].status < 0
              ? "Gefallen"
              : j === game.zone
                ? "Standort"
                : j === game.threat
                  ? "⚠ Bedroht"
                  : game.areas[j].status
                    ? "Gesichert"
                    : reachable(j)
                      ? "Erreichbar"
                      : "Isoliert") +
            "</small></button>"
        )
        .join("") +
      "</div><h3>" +
      d[0] +
      "</h3><p>" +
      d[4] +
      "<br>" +
      a.units.length +
      " Anlagen · " +
      a.health +
      " TP · +" +
      d[1] +
      " Schrott · " +
      d[2] +
      ' Zivilisten</p><div class="row"><button class="primary" onclick="travel(' +
      i +
      ')" ' +
      (!reachable(i) || phase === "fight" ? "disabled" : "") +
      ">" +
      (phase === "fight"
        ? "Angriff läuft"
        : i === game.zone
          ? "Zurück zum Bezirk"
          : !reachable(i)
            ? "Nicht erreichbar"
            : "Bezirk betreten") +
      "</button></div>",
    true
  );
}
function travel(i) {
  game.zone = i;
  closeModal();
  clearChoice();
  resetBoard();
  save();
}
function report(r) {
  if (game.done) return endScreen();
  modal(
    "report",
    r.lost ? "Rückzug" : "Welle " + pad(r.wave) + " überstanden",
    r.lost ? r.lost + " gefallen" : "Bezirk gehalten",
    "<p>" +
      (r.lost
        ? "Die Versorgung ist abgebrochen. Halte die nächste Linie in " + districts[game.zone][0] + "."
        : waveKills +
          " Infizierte gestoppt · " +
          (r.pay >= 0 ? "+" : "") +
          r.pay +
          " Schrott netto · +" +
          r.req +
          " AP") +
      "</p>" +
      (r.abandoned ? '<p class="danger">' + r.abandoned + " ist gefallen.</p>" : "") +
      (game.threat >= 0
        ? "<p>Nächste Welle · " +
          districts[game.threat][0] +
          " ist bedroht. Wechsle dorthin, um den Bezirk zu retten.</p>"
        : "") +
      (r.plan ? '<p class="good">Bauplan gefunden · ' + r.plan + " verfügbar</p>" : "") +
      '<div class="row"><button onclick="city()">Stadtkarte</button><button class="primary" onclick="closeModal()">Weiter</button></div>'
  );
}
function endScreen() {
  modal(
    "end",
    "Host Zero · Einsatzbericht",
    game.done === true ? "Belagerung überstanden" : "Stadt gefallen",
    "<p>" +
      controlled() +
      " Bezirke gesichert · " +
      population() +
      " Zivilisten gerettet · " +
      game.kills +
      ' Infizierte gestoppt</p><button class="primary" onclick="restart()">Neue Kampagne</button>'
  );
}
function restart() {
  game = newCampaign(game.archive);
  cleanup();
  closeModal();
  save();
  resetBoard();
}
function pause() {
  if (dialog) return closeModal();
  modal(
    "pause",
    "Kampagne · Welle " + pad(game.wave),
    "Pause",
    '<p>Deine Bauphase wird automatisch gespeichert. Beim Neuladen beginnt ein laufender Angriff wieder vor der Welle.</p><div class="row"><button class="primary" onclick="closeModal()">Fortsetzen</button><button onclick="confirmReset()">Neu starten</button></div>'
  );
}
function confirmReset() {
  modal(
    "reset",
    "Neustart",
    "Kampagne zurücksetzen?",
    '<p>Der aktuelle Spielstand geht verloren.</p><div class="row"><button onclick="closeModal()">Abbrechen</button><button class="danger" onclick="restart()">Zurücksetzen</button></div>'
  );
}
$("fallback").onclick = () =>
  modal(
    "retreat",
    "Rückzug",
    "Bezirk aufgeben?",
    '<p>Alle Anlagen und die Versorgung dieses Bezirks gehen dauerhaft verloren. Die aktuelle Welle greift die nächste Linie an.</p><div class="row"><button onclick="closeModal()">Bleiben</button><button class="danger" onclick="retreat()">Aufgeben</button></div>'
  );
$("go").onclick = () => {
  if (phase === "build") {
    if (game.threat >= 0 && game.threat !== game.zone)
      return modal(
        "threat",
        "Zweite Front",
        districts[game.threat][0] + " aufgeben?",
        '<p>Wenn du hier kämpfst, fällt der bedrohte Bezirk am Ende der Welle.</p><div class="row"><button onclick="city(game.threat)">Stadtkarte</button><button class="danger" onclick="closeModal();begin()">Hier kämpfen</button></div>'
      );
    return begin();
  }
  if (game.ammo >= 320) return notice("Genug Munition vorhanden");
  if (game.scrap < 30) return notice("30 Schrott für Nachschub nötig");
  game.ammo += 100;
  game.scrap -= 30;
  updateHUD();
};
$("speed").onclick = () => {
  speed = speed === 1 ? 2 : speed === 2 ? 3 : 1;
  stats();
};
$("audio").onclick = () => {
  muted = !muted;
  $("audio").innerHTML = icon(muted ? "mute" : "volume");
  sound();
};
$("info").onclick = help;
$("city").onclick = () => city();
$("tech").onclick = research;
$("pause").onclick = pause;
$("forecast").onclick = scout;
$("veil").onclick = (e) => {
  if (e.target === $("veil")) closeModal();
};
window.addEventListener("keydown", (e) => {
  if (e.repeat) return;
  if (e.key === "Escape") return dialog ? closeModal() : cancel();
  if (e.key === " ") {
    e.preventDefault();
    if (!dialog || dialog === "pause") pause();
    return;
  }
  if (dialog) return;
  if (e.key === "h") help();
  if (/^[1-7]$/.test(e.key)) choose(+e.key - 1);
});
