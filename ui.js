"use strict";
const $ = (id) => document.getElementById(id);
const paths = {
  build: "M3 17 14 6l4 4L7 21H3z M9 5l4-3 6 1 4 5-4 4z M14 16l5 5 3-3-5-5",
  team: "M4 20v-3a5 5 0 0110 0v3 M12 7a3 3 0 11-6 0 3 3 0 016 0 M15 5a3 3 0 010 6 M16 13q5 0 5 6",
  expand: "M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6 M15 9l6-6 M9 15l-6 6",
  lab: "M9 3h6 M10 3v7L4 20q0 1 1 1h14q1 0 1-1L14 10V3 M8 15h8",
  horde: "M7 17l-3-3V8l4-5h8l4 5v6l-3 3v4H7z M8 10l2 2H8z M16 10l-2 2h2z M10 18v3 M14 18v3",
  land: "M12 3l10 9-10 9L2 12z M12 8v8 M8 12h8",
  clock: "M21 12a9 9 0 11-18 0 9 9 0 0118 0 M12 7v5l3 2",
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
let choice = -1,
  selected = null,
  moving = null,
  turn = 0,
  dialog = "",
  speed = 1;
let pointer = null,
  hovered = null,
  rosterOpen = false,
  anim = 0,
  timer;
const keys = "1234567890T",
  slotOrder = [0, TEAM, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const clock = (t) => pad(Math.floor(t / 60)) + ":" + pad(Math.floor(t % 60));
function notify(msg) {
  $("notice").textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => ($("notice").textContent = ""), 2900);
}
function insert(el, text) {
  if (el.innerHTML !== text) el.innerHTML = text;
}
function teamName(u) {
  const n = u.callSign ?? g.units.filter((a) => a.type === TEAM).indexOf(u);
  return (
    ["Alpha", "Bravo", "Charlie", "Delta", "Echo", "Foxtrot", "Golf", "Hotel"][n] || "Trupp " + pad(n + 1)
  );
}
function portrait(t) {
  return artSource(t === TEAM ? "operator" : t === HQ ? "hq" : t);
}
function menu() {
  $("baseImg").src = portrait(HQ);
  $("resources").innerHTML = ["Schrott", "Munition", "Energie", "Expansion", "Abschüsse"]
    .map(
      (name, i) =>
        `<div class="stat" title="${name}"><i>${icon(["scrap", "ammo", "power", "land", "horde"][i])}</i><div><small>${name}</small><span id="res${i}"></span></div></div>`
    )
    .join("");
  $("catalog").innerHTML = slotOrder
    .map(
      (t, i) =>
        `<button class="item" id="item${t}" aria-label="${plans[t][0]} für ${price(t)} Schrott"><kbd>${keys[i]}</kbd><img alt="" src="${portrait(t)}"><b>${plans[t][0]}</b><span class="price">${icon("scrap")}${price(t)}</span></button>`
    )
    .join("");
  for (const t of slotOrder) {
    const btn = $("item" + t);
    btn.onclick = () => choose(t);
    btn.onmouseenter = () => {
      cue("hover");
      if (!selected && choice < 0) hint(t);
    };
    btn.onmouseleave = () => {
      if (!selected && choice < 0) $("selection").hidden = true;
    };
  }
}
function setRoster(open) {
  rosterOpen = open;
  $("roster").hidden = !open;
  $("catalog").hidden = open;
  $("squad").classList.toggle("active", open);
  $("buildTab").classList.toggle("active", !open);
}
function refreshRoster(teams) {
  const assigned = new Set(teams.map((u) => u.callSign));
  for (const u of teams)
    if (u.callSign == null) {
      let n = 0;
      while (assigned.has(n)) n++;
      u.callSign = n;
      assigned.add(n);
    }
  $("count").textContent = pad(teams.length);
  if (!rosterOpen) return;
  if (!teams.length) {
    setRoster(false);
    return;
  }
  const roster = $("roster");
  if (roster.dataset.ids !== teams.map((a) => a.id).join(",")) {
    roster.dataset.ids = teams.map((a) => a.id).join(",");
    roster.innerHTML =
      teams
        .map(
          (u) =>
            `<button class="unit" id="unit${u.id}"><img alt="" src="${portrait(TEAM)}"><div><small>4 Soldaten</small><b>${teamName(u)}</b><span></span><div class="meter"><div></div></div><div class="members" title="Schüsse der vier Soldaten"><i></i><i></i><i></i><i></i></div></div></button>`
        )
        .join("") + '<button id="recruit">+ Trupp anfordern</button>';
    $("recruit").onclick = () => choose(TEAM);
  }
  for (const u of teams) {
    const el = $("unit" + u.id);
    el.onclick = () => {
      select(u);
      focusPoint(u);
    };
    el.classList.toggle("active", u === selected);
    el.querySelector("span").textContent =
      g.time - u.fired < 1
        ? "Im Gefecht"
        : u.target
          ? g.phase === "plan"
            ? "Marsch geplant"
            : "Unterwegs"
          : "Bereit";
    el.querySelectorAll(".members i").forEach((lamp, i) => {
      lamp.classList.toggle("firing", g.time - u.shots?.[i]?.at < 0.175);
    });
    el.querySelector(".meter div").style.width = (u.hp / hpMax(u)) * 100 + "%";
  }
}
function hint(t) {
  const p = plans[t],
    el = $("selection");
  el.hidden = false;
  el.innerHTML = `<div class="identity"><img src="${portrait(t)}" alt=""><div><small>${choice === t ? "Platzieren" : "Bauplan"}</small>
  <h2>${p[0]}</h2><div class="details">${icon("scrap")}${price(t)} ${p[2] ? icon("power") + (p[2] < 0 ? "+" : "−") + Math.abs(p[2]) : ""} ${p[3] ? icon("center") + Math.round(reach(unit(t, 0, 0))) + " m" : ""}</div></div></div>
  <p>${p[6]}</p>`;
}
function cancel() {
  $("selection").replaceChildren();
  selected = moving = null;
  choice = -1;
  turn = 0;
  $("selection").hidden = true;
  for (const t of slotOrder) $("item" + t).classList.remove("active");
}
function choose(t) {
  if (t === choice) {
    cancel();
    return;
  }
  cancel();
  setRoster(false);
  choice = t;
  cue("select");
  hint(t);
  $("item" + t).classList.add("active");
}
function select(u) {
  cancel();
  selected = u;
  if (!u) return;
  setRoster(u.type === TEAM);
  cue(u.type === TEAM ? "squad" : "select", u);
  const el = $("selection");
  el.hidden = false;
  const actions = [];
  if (u.level < 3 && u.type !== 8) actions.push(["upgrade", "Ausbau · " + upgradeCost(u)]);
  if (u.type !== 8) actions.push(["repair", u.type === TEAM ? "Heilen" : "Reparieren"]);
  if (u.type === TEAM) actions.push(["stop", "Halten"]);
  if (u.type > 0 && u.type !== TEAM) actions.push(["move", "Versetzen"]);
  if (u.type !== HQ) actions.push(["sell", "Verwerten"]);
  el.innerHTML = `<button class="close" aria-label="Auswahl aufheben" onclick="cancel()">×</button>
    <div class="identity"><img alt="" src="${portrait(u.type)}">
    <div><small>Stufe ${pad(u.level)}${u.type === TEAM ? " / 4 Soldaten" : ""}</small>
    <h2>${u.type === TEAM ? teamName(u) : spec(u.type)[0]}</h2><div id="hp"></div></div></div>
    <div class="row orders">${actions.map(([key, label]) => '<button id="' + key + '">' + label + "</button>").join("")}</div>`;
  function pay(value, fn) {
    if (g.scrap < value) {
      notify("Zu wenig Schrott");
      cue("error");
      return;
    }
    g.scrap -= value;
    fn();
    reconnect();
    redraw = true;
    save();
  }
  if ($("upgrade"))
    $("upgrade").onclick = () =>
      pay(upgradeCost(u), () => {
        u.level++;
        u.hp = hpMax(u);
        select(u);
        cue("upgrade", u);
      });
  if ($("repair"))
    $("repair").onclick = () =>
      pay(regenCost(u), () => {
        u.hp = hpMax(u);
        cue(u.type === TEAM ? "squad" : "repair", u);
      });
  if ($("stop"))
    $("stop").onclick = () => {
      u.target = null;
      cue("order", u);
      save();
      sync();
    };
  if ($("move"))
    $("move").onclick = () => {
      choose(u.type);
      moving = u;
      turn = u.turn;
    };
  if ($("sell"))
    $("sell").onclick = () =>
      pay(-Math.floor((price(u.type) * 0.6 * u.hp) / hpMax(u)), () => {
        if (u.type === 0) g.expansion++;
        g.units.splice(g.units.indexOf(u), 1);
        cue(u.type === TEAM ? "order" : "sell", u);
        cancel();
      });
  sync();
}
function sync() {
  const live = g.phase === "live";
  if ((selected && !g.units.includes(selected)) || (moving && !g.units.includes(moving))) cancel();
  if (selected) {
    const u = selected;
    $("hp").textContent =
      Math.ceil(u.hp) +
      " / " +
      Math.ceil(hpMax(u)) +
      " TP" +
      (reach(u) > 0 ? " · " + Math.round(reach(u)) + " m" : "") +
      (u.active ? "" : u.online ? " · Strom fehlt" : " · Ohne Verbindung");
    if ($("stop")) $("stop").disabled = !u.target;
    if ($("repair")) {
      $("repair").disabled = u.hp >= hpMax(u);
      $("repair").textContent =
        (u.type === TEAM ? "Heilen" : "Reparieren") + (regenCost(u) ? " · " + regenCost(u) : "");
    }
  }
  const resources = [Math.floor(g.scrap), g.ammo, used + "<em> / " + power + "</em>", g.expansion, g.kills];
  resources.forEach((v, i) => insert($("res" + i), String(v)));
  $("science").textContent = g.science;
  $("round").textContent = pad(g.round);
  $("phase").textContent = live ? "Ansturm" : "Vorbereitung";
  $("status").textContent = live ? g.zombies.length + " Infizierte" : "Gebiet sichern";
  $("timer").textContent = live ? clock(Math.ceil(ROUND * g.round - g.time)) : "";
  document.body.classList.toggle("live", live);
  $("baseLevel").textContent = "Stufe " + pad(hq().level);
  $("integrity").textContent = Math.ceil(hq().hp) + " / " + hpMax(hq()) + " TP";
  $("health").style.width = (hq().hp / hpMax(hq())) * 100 + "%";
  insert($("income"), icon("scrap") + " +" + supplyRate().toFixed(2).replace(".", ",") + " /s");
  $("track").firstElementChild.style.width = (live ? (100 * (g.time % ROUND)) / ROUND : 100) + "%";
  $("district").textContent = sectors[sector(cam)];
  $("area").textContent = areaSize.toFixed(2).replace(".", ",") + " km²";
  $("zoom").textContent = Math.round((cam.k / homeZoom) * 100) + " %";
  $("speed").textContent = speed + "×";
  $("go").classList.toggle("live", live);
  const action = live
    ? icon("ammo") + " +120 Munition " + icon("scrap") + " 35"
    : "Ansturm starten " + icon("start");
  if ($("go").dataset.mode !== g.phase) {
    $("go").innerHTML = action;
    $("go").dataset.mode = g.phase;
  }
  const teams = g.units.filter((u) => u.type === TEAM);
  $("squad").disabled = !teams.length;
  refreshRoster(teams);
  for (const t of slotOrder)
    $("item" + t).classList.toggle(
      "poor",
      g.scrap < price(t) || (t === 0 && !g.expansion) || plans[t][2] > power - used
    );
  const tip =
    cam.k === minZoom
      ? "Klick zum Hineinzoomen"
      : choice >= 0
        ? "Umschalt für Serie · Esc abbrechen"
        : selected?.type === TEAM
          ? "Ins Gelände klicken zum Bewegen"
          : live
            ? icon("clock") + " " + clock(g.time)
            : icon("mouse") + " Ziehen · Mausrad zum Zoomen";
  insert($("tips"), tip);
}
function modal(title, content) {
  held.clear();
  dialog = title;
  $("veil").hidden = false;
  $("modal").innerHTML =
    (g.phase === "over"
      ? ""
      : '<button class="close" aria-label="Schließen" onclick="closeModal()">×</button>') +
    '<h3>Host Zero</h3><h1 id="modalHeading">' +
    title +
    "</h1>" +
    content;
  document
    .querySelectorAll("body>button,header,aside,footer,.zoom,#selection")
    .forEach((el) => (el.inert = true));
}
function closeModal() {
  if (g.phase === "over") return;
  dialog = "";
  $("veil").hidden = true;
  document.querySelectorAll("[inert]").forEach((el) => (el.inert = false));
}
function help() {
  modal(
    "Einsatzleitung",
    '<p>Erweitere dein Gebiet und halte dein HQ so lange wie möglich. Nach dem Start strömen die Infizierten pausenlos heran. Alle 50 Sekunden wird der Ansturm stärker.</p><p><b>Gebiet</b> · Der türkise Kreis ist dein Bauland. Setze einen Außenposten an den Rand oder bis zu 220 m darüber hinaus. Jede Runde und jedes zerstörte Nest bringen eine Expansion. Verlorene Verbindungen legen Bauten still.</p><p><b>Trupps</b> · Wähle unter Trupps ein Team und klicke ins Gelände. Die vier Anzeigen leuchten bei den einzelnen Schüssen auf. Halten bricht den Marsch ab. Sichere goldene Depots für 165 m neues Bauland und Einkommen und greife rote Nester für Forschung und Schrott an. Einheiten bewegen sich nach dem Start.</p><p><b>Steuerung</b> · WASD oder Ziehen verschiebt die Karte. M zeigt die ganze Welt. Pos1 zentriert das HQ. Mit 1–0 und T wählst du Bauoptionen. R spiegelt die Vorschau. Umschalt platziert mehrfach. Esc bricht ab. Leertaste pausiert.</p><button class="primary" onclick="closeModal()">Verstanden</button>'
  );
}
function research() {
  modal(
    "Forschung · " + g.science + " Punkte",
    '<p>Räume Nester, sichere Depots und überlebe weitere Runden.</p><div class="stack">' +
      perks
        .map(
          ([name, desc], i) =>
            '<button onclick="learn(' +
            i +
            ')" ' +
            (has(i) || g.science < 3 ? "disabled" : "") +
            "><span>" +
            name +
            "<small>" +
            desc +
            "</small></span><b>" +
            (has(i) ? "Aktiv" : "3 P") +
            "</b></button>"
        )
        .join("") +
      "</div>"
  );
}
function learn(i) {
  g.science -= 3;
  g.perks.push(i);
  save();
  cue("upgrade");
  research();
}
function options() {
  const rows = Object.entries({
    master: "Gesamt",
    music: "Musik",
    effects: "Effekte",
    ambient: "Atmosphäre",
    radio: "Funk",
  }).map(([key, title]) => {
    const percent = Math.round(mix[key] * 100);
    return `<label class="channel"><span>${title}</span><input aria-label="${title}" type="range" min="0" max="100" value="${percent}" oninput="volume('${key}',this.value/100)"><output id="level-${key}">${percent} %</output></label>`;
  });
  modal(
    "Ton & Musik",
    `<div class="record">
 <div><small>EPIDEMIC SOUND</small><span id="now-playing"></span></div>
 <button aria-label="Nächster Titel" title="Nächster Titel" onclick="nextSong()">${icon("start")}</button></div>
 ${rows.join("")}
 <div class="row sound-actions">
 <button id="mix-toggle" onclick="volume('master',mix.master?0:lastMaster);options()">${icon(mix.master ? "volume" : "mute")}${mix.master ? "Stumm" : "Ton an"}</button>
 <button onclick="cue('squad')">Funk testen</button>
 <button onclick="cue('growl')">Zombie testen</button></div>`
  );
  $("now-playing").textContent = nowPlaying();
}
function pause() {
  if (dialog) {
    if (dialog === "Pause") closeModal();
    return;
  }
  save();
  modal(
    "Pause",
    "<p>Runde " +
      g.round +
      " · " +
      clock(g.time) +
      " überlebt · " +
      g.kills +
      ' Abschüsse</p><p>Beim Neuladen bleibt dein aktueller Spielstand in diesem Browser erhalten.</p><div class="row"><button class="primary" onclick="closeModal()">Fortsetzen</button><button onclick="confirmReset()">Neustart</button></div>'
  );
}
function confirmReset() {
  modal(
    "Einsatz beenden?",
    '<p>Der aktuelle Spielstand geht verloren.</p><div class="row"><button onclick="closeModal()">Abbrechen</button><button class="danger" onclick="restart()">Neu starten</button></div>'
  );
}
function gameOver() {
  modal(
    "HQ gefallen",
    "<p>Runde " +
      g.round +
      " · " +
      clock(g.time) +
      " überlebt · " +
      g.kills +
      " Abschüsse</p><p>" +
      g.sites.filter((s) => s.taken).length +
      " Depots gesichert · " +
      g.sites.filter((s) => s.nest && s.hp <= 0).length +
      ' Nester geräumt</p><button class="primary" onclick="restart()">Neuer Einsatz</button>'
  );
}
function restart() {
  clearTimeout(timer);
  $("notice").textContent = "";
  g = newGame();
  reconnect();
  cancel();
  closeModal();
  speed = 1;
  setRoster(false);
  effects = [];
  center();
  save();
  sync();
}
$("go").onclick = () => {
  if (g.phase === "plan") {
    if (!rosterOpen) cancel();
    start();
    sync();
    return;
  }
  if (g.scrap < 35) return notify("35 Schrott benötigt");
  g.ammo += 120;
  g.scrap -= 35;
  cue("supply");
  save();
};
$("speed").onclick = () => {
  speed = speed === 1 ? 2 : speed === 2 ? 3 : 1;
  cue("select");
  sync();
};
$("info").onclick = help;
$("audio").onclick = options;
$("pause").onclick = pause;
$("tech").onclick = research;
$("manage").onclick = () => {
  select(hq());
  center();
};
$("buildTab").onclick = () => {
  cancel();
  setRoster(false);
};
$("squad").onclick = () => {
  const units = g.units.filter((u) => u.type === TEAM);
  if (!units.length) return;
  const u = units[(units.indexOf(selected) + 1) % units.length];
  select(u);
  focusPoint(u);
};
$("veil").onclick = (e) => {
  if (e.target === $("veil")) closeModal();
};
menu();
