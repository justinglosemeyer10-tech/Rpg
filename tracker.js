import { schedule } from "./tournament.js";
import { schoolAt, total } from "./progression.js?v=13";
import { mapView, mountMap } from "./map.js?v=10";
import icons from "./icons.js";
import {
  stats,
  weeklyBonus,
  applyLoss,
  types,
  points,
  amount,
  date,
  shift,
  monday,
  record,
  summary,
  validate,
  settle,
} from "./model.js?v=15";
const $ = (q) => document.querySelector(q),
  dialog = $("dialog"),
  view = $("#view");
const frag = location.hash.slice(1);
if (/^[a-f0-9-]{36}$/.test(frag)) location.replace("karte.html#" + frag);
const key = frag.startsWith("t=") ? frag.slice(2) : null;

window.onhashchange = () => location.reload();
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const icon = (n) =>
  '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  (Object.hasOwn(icons, n) ? icons[n] : icons.Star) +
  "</svg>";
const btn = (a, t, c = "", label = "") =>
  `<button type="button" class="${c}" data-action="${a}" ${label ? 'aria-label="' + esc(label) + '" title="' + esc(label) + '"' : ""}>${t}</button>`;
const labels = [
  "Heart",
  "Sword",
  "WandSparkles",
  "Brain",
  "Zap",
  "Activity",
  "Sparkles",
  "Flame",
];
const colors = [
  "#c8516a",
  "#c26d24",
  "#7b50c6",
  "#4a67bf",
  "#b17c13",
  "#238477",
  "#3185b3",
  "#9e5284",
];
const info = (h) =>
  points(h)
    .map((v, i) => (v ? "+" + v + " " + stats[i] : ""))
    .filter(Boolean)
    .join(" · ");
const pretty = (d) =>
  new Date(d + "T12:00Z").toLocaleDateString("de-DE", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
let page = 0,
  s,
  rev = 0,
  offset = 0,
  busy = false,
  day,
  tot,
  focusDay,
  toastTimeout,
  editing = false;
const now = () => Date.now() + offset;
function message(text) {
  (dialog.open ? dialog : document.body).append($("#toast"));
  $("#toast").textContent = text;
  $("#toast").hidden = false;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => ($("#toast").hidden = true), 3600);
}
let packages = [],
  quests = [];
async function rpc(replacement = null, redemption = {}) {
  const res = await request("rpg_journal", {
    known: rev,
    replacement,
    ...redemption,
  });
  const result = await res.json();
  if (!res.ok)
    throw Error(
      result.message === "conflict"
        ? "Konflikt"
        : result.message === "invalid access"
          ? "Link ungültig"
          : "Speichern fehlgeschlagen",
    );
  offset = Date.parse(result.stamp) - Date.now();
  if (result.state) {
    s = result.state;
    packages = result.packages;
    quests = result.quests;
    rev = result.rev;
  }
  return !!result.state;
}
async function sync(change, notice, redemption) {
  if (busy || !key) return;
  busy = true;
  $("#refresh").disabled = !!(change || redemption);
  const before = tot;
  try {
    let changed = false;
    if (!change) changed = await rpc(null, redemption);
    const next = structuredClone(s);
    const ended = !redemption && settle(next, now());
    if (change) change(next);
    if (change || ended) {
      if (!validate(next, date(now()))) throw Error("Eingaben prüfen");
      changed = await rpc(next);
    }
    if ($("#status").textContent) changed = true;
    $("#status").textContent = "";
    if (changed || day !== date(now()) || !tot) render();
    if (before && (change || ended || redemption)) {
      let gain = tot.xp - before.xp;
      message(
        (before.level < tot.level
          ? "Level " + tot.level + " erreicht! · "
          : "") +
          (notice || (ended ? "Lernziel erreicht" : "Gespeichert")) +
          (gain ? " · " + (gain > 0 ? "+" : "") + gain + " XP" : ""),
      );
    }
  } catch (e) {
    if (document.querySelector(".online"))
      document.querySelector(".online").textContent = "Prüfen";
    const conflict = e.message === "Konflikt";
    $("#status").textContent = conflict
      ? "Spielstand geändert. Bitte vor dem Wiederholen prüfen."
      : e.message === "Link ungültig"
        ? "Dieser Link ist ungültig."
        : (change || redemption ? "Speicherung unbestätigt. " : "") +
          "Verbindung prüfen. Automatischer Neuversuch zum Laden.";
    message($("#status").textContent);
    if (conflict) {
      try {
        await rpc();
        render();
      } catch {}
    }
  } finally {
    busy = false;
    $("#refresh").disabled = false;
  }
}
const display = (n) => n.toLocaleString("de-DE", { maximumFractionDigits: 8 });
const scale = () => Math.ceil(Math.max(2, ...tot.values.slice(0, 6)));
function radar(other = []) {
  const max = Math.max(scale(), ...other);
  const xy = (i, r) => [
    180 + Math.sin((i * Math.PI) / 3) * r,
    155 - Math.cos((i * Math.PI) / 3) * r,
  ];
  const poly = (r, cls) =>
    '<polygon class="' +
    cls +
    '" points="' +
    stats
      .slice(0, 6)
      .map((_, i) => xy(i, typeof r === "number" ? r : r[i]))
      .join(" ") +
    '"/>';
  let v = tot.values.slice(0, 6).map((n) => (108 * n) / max);
  return (
    '<svg class="radar" viewBox="0 0 360 310" role="img" aria-label="Sechseck der sechs Grundwerte">' +
    [108, 81, 54, 27].map((r) => poly(r, "ring")).join("") +
    stats
      .slice(0, 6)
      .map((name, i) => {
        const [x, y] = xy(i, 108),
          [a, b] = xy(i, 137);
        return `<path d="M180 155L${x} ${y}"/><text x="${a}" y="${b + 4}">${["Leben", "Stärke", "Magie", "Intelligenz", "Tempo", "Ausdauer"][i]}</text>`;
      })
      .join("") +
    (other.length
      ? poly(
          other.map((n) => (108 * n) / max),
          "opponent",
        )
      : "") +
    poly(v, "shape") +
    v
      .map((r, i) => {
        const [x, y] = xy(i, r);
        return `<circle cx="${x}" cy="${y}" r="4"/>`;
      })
      .join("") +
    "</svg>"
  );
}
const progress = (n, t) =>
  `<div class="track"><div style="width:${Math.min(100, (n * 100) / t)}%"></div></div>`;
const remaining = (pack) => pack.points - total(pack.spent);
function abilities() {
  const list = s.abilities ?? [];
  const rows = list
    .map(
      (a, i) =>
        `<details class="ability"><summary><small>${esc(a.type)}</small>${esc(a.name)}</summary><p>${esc(a.description)}</p>${btn("ability:" + i, "Bearbeiten")}</details>`,
    )
    .join("");
  return `<article><div class="line"><h2>Fähigkeiten</h2>${btn("ability:new", "+ Neu", "primary", "Fähigkeit hinzufügen")}</div>${rows || "<small>Noch keine Fähigkeiten eingetragen.</small>"}</article>`;
}
function editAbility(id) {
  const a = id === "new" ? null : s.abilities[+id];
  dialog.oninput = null;
  modal(
    a ? "Fähigkeit bearbeiten" : "Neue Fähigkeit",
    `<label>Name<input name="name" maxlength="80" required value="${esc(a?.name ?? "")}"></label>
 <label>Art<select name="type"><option>Aktiv</option><option ${a?.type === "Passiv" ? "selected" : ""}>Passiv</option></select></label>
 <label>Beschreibung<textarea rows="5" name="description" placeholder="Was kann die Fähigkeit?" required maxlength="4000">${esc(a?.description ?? "")}</textarea></label>`,
    (f, submitter) => {
      const remove = submitter?.value === "remove";
      if (remove && !confirm("Fähigkeit wirklich löschen?")) return;
      const entry = {
        name: f.name.trim(),
        type: f.type,
        description: f.description.trim(),
      };
      if (!remove && (!entry.name || !entry.description))
        return message("Bitte Name und Beschreibung ausfüllen.");
      dialog.close();
      sync(
        (x) => {
          const list = (x.abilities ??= []);
          if (remove) list.splice(+id, 1);
          else if (a) list[+id] = entry;
          else list.push(entry);
        },
        remove ? "Fähigkeit gelöscht" : "Fähigkeit gespeichert",
      );
    },
    a
      ? '<button class="red" value="remove" formnovalidate>Löschen</button>'
      : "",
  );
  if (a) dialog.querySelector(".red").before(dialog.querySelector(".primary"));
}
function inventory() {
  const rows = packages
    .map((pack, i) => {
      const left = remaining(pack);
      if (!left) return "";
      return `<div class="line reward"><div><strong>${esc(pack.name)}</strong><small>Quest · ${esc(pack.quest)}</small><small>${left} von ${pack.points} Punkten verfügbar</small></div>${btn("redeem:" + i, "Einsetzen", "primary")}</div>`;
    })
    .join("");
  return `<article><h2>Inventar</h2>${rows || "<small>Keine offenen Stat-Pakete.</small>"}</article>`;
}
function redeem(pack) {
  const left = remaining(pack);
  dialog.oninput = null;
  modal(
    "Statpunkte einsetzen",
    `<p>${esc(pack.name)} · ${left} verfügbar</p>
 <label>Attribut<select required name="stat"><option value="">Bitte wählen</option>${stats
   .slice(0, 6)
   .map(
     (name, i) =>
       `<option value="${i + 1}">${name} (${tot.values[i]})</option>`,
   )
   .join("")}</select></label>
 <label>Punkte<input name="amount" type="number" inputmode="numeric" min="1" max="${left}" step="1" value="1" required></label>
 <p>Die Auswahl ist endgültig. Übrige Punkte kannst du später verteilen.</p>`,
    (f) => {
      dialog.close();
      sync(null, `+${f.amount} ${stats[+f.stat - 1]}`, {
        quest_id: pack.quest,
        stat: +f.stat,
        amount: +f.amount,
      });
    },
  );
}
function character() {
  return `<div class="hero"><div class="crest">${icon("Compass")}</div><div class="grow"><div class="line"><h2>Level ${tot.level}</h2><strong>${tot.xp % 1000} / 1.000 XP</strong></div>${progress(tot.xp % 1000, 1000)}<div class="line"><span>${tot.xp} XP insgesamt</span><span>${tot.ap} AP</span></div></div></div>
 <div class="grid"><article><div class="line"><h2>Profil</h2><small>Skala bis ${display(scale())}</small></div>${radar()}</article>
 <article><h2>Werte</h2><table><thead><tr><th>Attribut</th><th>Aktuell</th></tr></thead><tbody>${stats.map((name, i) => `<tr><td><span style="color:${colors[i]}">${icon(labels[i])}</span>${name}</td><td>${display(tot.values[i])}</td></tr>`).join("")}</tbody></table></article></div>
 ${inventory()}
 ${abilities()}
 <article class="line"><div><h2>Heute</h2><small>${tot.days[day]?.xp || 0} XP verdient</small></div>${btn("nav:1", "Zu den Habits " + icon("ChevronRight"), "primary")}</article>
 <details><summary>Wie entstehen meine Werte?</summary><p>Jede Schwierigkeitsstufe bringt 5 XP, 1 Statpunkt und 1 AP. Alle 1.000 XP steigst du ein Level auf. Mana ist die abgerundete Summe von Magie und Intelligenz geteilt durch vier, mindestens 1. Die sechs Achsen teilen sich eine Skala. Tempo steht für Geschwindigkeit.</p></details>`;
}
function row(h) {
  const n = amount(s, h, day),
    id = h.id,
    t = h.target,
    done = n >= t,
    limit = h.type === "limit",
    week = h.type === "week",
    water = h.type === "water",
    timer = h.type === "timer",
    running = s.timer?.id === id;
  let controls = "",
    extra = "",
    state = "",
    streak = tot.streaks[id];
  const act = (a, i, label, cls = "square") =>
    btn(a + ":" + id, icon(i), cls, label + " · " + h.name);
  const check = act(
    "toggle",
    "Check",
    done ? "Rückgängig" : "Abhaken",
    "square " + (done ? "filled" : ""),
  );
  if (limit || week) {
    state = n + " / " + t;
    controls =
      act("minus", "Minus", "Einen abziehen") +
      (week && h.capped && done
        ? '<button class="square green" type="button" disabled aria-label="Wochenmaximum erreicht">' +
          icon("Check") +
          "</button>"
        : act("plus", "Plus", "Einen hinzufügen", "square tint"));
    if (limit)
      state +=
        " · " + (n > t ? "Überschritten" : n === t ? "Am Limit" : "Im Rahmen");
    if (week) {
      state += h.capped ? " · Maximum " + t : "";
      extra =
        progress(n, t) +
        '<small class="' +
        (done ? "green" : "") +
        '">' +
        (done ? "Wochenbonus erhalten" : "Beim " + t + ". Mal") +
        " · +" +
        weeklyBonus +
        " XP</small>";
    }
  } else if (water) {
    state = n + " / " + t + " ml";
    controls = act("water", "Pencil", "Menge korrigieren");
    extra =
      progress(n, t) +
      '<div class="buttons">' +
      s.bottles
        .map((b) => btn("drink:" + id + ":" + b, "+" + b + " ml", "tint"))
        .join("") +
      btn("custom:" + id, "Andere") +
      "</div>";
  } else if (timer && !done) {
    controls = running
      ? '<b id="clock"></b>' +
        act(
          "pause",
          s.timer.end ? "Pause" : "Play",
          s.timer.end ? "Pause" : "Fortsetzen",
          "square tint",
        ) +
        act("stop", "RotateCcw", "Zurücksetzen")
      : btn("start:" + id, icon("Play") + t + " Min.", "tint");
    extra = btn("toggle:" + id, "Manuell abschließen", "link");
  } else controls = check;
  const good = limit ? n <= t : done;
  return `<section class="${water ? "water" : ""}"><div class="row"><i>${icon(h.icon)}</i><div class="grow"><strong>${esc(h.name)}</strong>
 <small>${week ? "Pro Einheit sofort · +" : ""}${h.d * 5} XP · ${week ? "+" + h.d + " AP · " : ""}${info(h)}${streak && streak.d >= shift(day, -1) ? " · " + streak.n + " Tage" : ""}</small>
 ${state ? '<b class="' + (good ? "green" : limit ? "red" : "") + '">' + state + "</b>" : ""}</div>
 <div class="buttons">${editing ? act("edit", "Pencil", "Bearbeiten") : controls}</div></div>${editing ? "" : extra}</section>`;
}
function ruleCard() {
  if (!s.rule) return "";
  const events = s.rule.events,
    last = events.at(-1);
  return `<article><div class="line"><h2>${esc(s.rule.name)}</h2><small>Dauerhaft · Limit 0</small></div>
 <p>Jeder bestätigte Eintrag zieht sofort 10 % von jedem der sechs aktuellen Grundwerte ab. Der verbleibende Wert wird auf ganze Punkte gerundet (ab 0,5 aufwärts). Kein Wochenreset.</p>
 <div class="line rule"><small>${events.length} Einträge</small>${btn("loss", "Eintragen", "red")}</div>
 ${last ? btn("undoLoss", icon("Undo2") + " Letzten Eintrag korrigieren", "full") : ""}</article>`;
}
function habits() {
  const group = (title, filter, sub = "") => {
    let list = s.habits.filter((h) => filter(h.type));
    if (!list.length) return "";
    return (
      '<article><div class="line"><h2>' +
      title +
      "</h2><small>" +
      list.filter((h) =>
        h.type === "limit"
          ? amount(s, h, day) <= h.target
          : amount(s, h, day) >= h.target,
      ).length +
      " / " +
      list.length +
      "</small></div>" +
      (sub ? "<p>" + sub + "</p>" : "") +
      list.map(row).join("") +
      "</article>"
    );
  };
  return `<div class="line tools">${btn("editing", icon("Settings2") + (editing ? "Fertig" : "Bearbeiten"))}${btn("add", icon("Plus") + " Habit", "primary")}</div><div class="grid habitgrid"><div>${group("Heute", (t) => ["timer", "check"].includes(t))}${group("Tageslimits", (t) => t === "limit", "Gilt an Tagen mit Eintrag. Abrechnung um Mitternacht in Berlin.")}${ruleCard()}</div><div>${group("Trinken", (t) => t === "water")}${group("Diese Woche", (t) => t === "week", "Jede Einheit zählt sofort. Neue Woche ab Montag, 0 Uhr.")}<details><summary>Belohnungen und Serien</summary><p>Alle sieben Tage in Folge erhältst du je täglichem Habit 25 XP extra. Wöchentliche Einheiten zählen sofort. Mit − entfernst du die letzte Einheit der Woche. Limits zählen auch ohne eigenen Eintrag, wenn du an dem Tag etwas anderes erfasst hast.</p></details></div></div>`;
}
function history() {
  const keys = Object.keys(tot.days).sort().reverse();
  const d = focusDay || day,
    a = tot.days[d];
  let week = Array.from({ length: 7 }, (_, i) => shift(d, i - 6)),
    max = Math.max(1, ...week.map((k) => tot.days[k]?.xp || 0));
  return `<article><h2>7 Tage bis ${pretty(d)}</h2><div class="bars">${week
    .map((k) => {
      let n = tot.days[k]?.xp || 0;
      return btn(
        "date:" + k,
        "<small>" +
          n +
          '</small><b style="height:' +
          (4 + (96 * n) / max) +
          'px"></b>' +
          pretty(k).slice(0, 2),
        "",
        k + " · " + n + " XP",
      );
    })
    .join("")}</div></article>
 <div class="grid"><article><h2>Tage mit Einträgen</h2>${keys.map((k) => btn("date:" + k, pretty(k) + "<b>" + tot.days[k].xp + " XP</b>", k === d ? "line full tint" : "line full")).join("") || "<p>Noch keine Einträge.</p>"}</article>
 <article><h2>${pretty(d)}</h2><p>${a?.xp || 0} XP · ${a?.points || 0} AP · inkl. ${a?.bonus || 0} Bonus-XP</p>${a?.penalties ? '<section class="line">' + esc(s.rule.name) + "<b>" + a.penalties + " × −10 %</b></section>" : ""}${a?.items.map((h) => '<section class="line">' + esc(h.name) + " · " + h.n + (h.type === "water" ? " ml" : "") + "<b>" + (h.type === "limit" && d === day ? "Offen" : h.count * h.d * 5 + h.bonus + " XP") + "</b></section>").join("") || ""}</article></div>
 <article class="buttons">${btn("export", icon("Download") + " JSON sichern")}${btn("import", icon("Upload") + " Importieren")}<input hidden type="file" id="file" accept=".json"></article>`;
}
function request(name, args = {}) {
  return fetch("https://teiykpctpnjmxkmwoklu.supabase.co/rest/v1/rpc/" + name, {
    method: "POST",
    headers: {
      apikey: "sb_publishable_Sjsrp1OEO4y5mEAVxSU4Lg_2cYcz-q8",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ access_code: key, ...args }),
    signal: AbortSignal.timeout(12000),
  });
}

function comparisonTable(pair) {
  const row = (name, a, b) =>
    `<tr><td class="${a > b ? "ahead" : ""}">${academyFormat(a)}</td><th>${name}</th><td class="${b > a ? "ahead" : ""}">${academyFormat(b)}</td></tr>`;
  return `<table class="versus"><tbody>${stats
    .slice(0, 6)
    .map((name, i) => row(name, pair[0].values[i], pair[1].values[i]))
    .join(
      "",
    )}${row("Gesamt", ...pair.map((p) => p.sum))}${row("Mana", ...pair.map((p) => p.mana))}</tbody></table>`;
}
function questCard(q) {
  const fight = q.art === "kampf";
  const body = fight
    ? `<div class="fighters"><strong>Du</strong><small>VS</small><strong>${esc(q.gegner)}</strong></div>
 ${comparisonTable([
   { values: tot.values, sum: total(tot.values), mana: tot.values[6] },
   { values: q.werte, sum: total(q.werte), mana: q.werte[6] },
 ])}`
    : `<dl><dt>Ziel</dt><dd>${esc(q.ziel)}</dd><dt>Erfüllungsbedingung</dt><dd>${esc(q.bedingung)}</dd></dl>`;
  return `<article class="quest">
 <div class="line"><small>${fight ? "Kampf" : "Sammeln"} · Gildenrang ${esc(q.rang)}</small><b>${esc(q.status)}</b></div>
 <h2>${esc(q.name)}</h2><small>Gefahr · ${esc(q.gefahr)}</small>
 <p>${esc(q.beschreibung)}</p>${body}
 <footer><small>Belohnung</small>${esc(q.belohnung)}${q.punkte ? ` · ${q.punkte} ${q.punkte === 1 ? "Statpunkt" : "Statpunkte"}` : ""}</footer></article>`;
}
function journal() {
  const active = quests.filter((q) => q.status === "aktiv"),
    past = quests.filter((q) => q.status !== "aktiv");
  return `<section class="journal">${active.map(questCard).join("") || "<article><h2>Keine aktiven Quests</h2><p>Hier erscheinen Aufträge, die du beim Dungeon Master annimmst.</p></article>"}
 ${past.length ? `<details><summary>Archiv (${past.length})</summary>${past.map(questCard).join("")}</details>` : ""}</section>`;
}
function cup() {
  const { playerClass = 1, winners = [] } = s;
  const { ids, matches } = schedule(playerClass);
  const players = [
    {
      id: 0,
      name: "Du",
      values: tot.values,
      level: tot.level,
      mana: tot.values[6],
      sum: total(tot.values),
    },
    ...school(),
  ];
  const get = (id) => players.find((p) => p.id === id);
  const n = winners.length,
    current = matches[n];
  const scores = ids
    .map((id) => ({
      id,
      name: get(id).name,
      wins: winners.filter((w) => w === id).length,
      played: matches.slice(0, n).filter((m) => m.pair.includes(id)).length,
    }))
    .sort((a, b) => b.wins - a.wins);
  const leaders = scores
    .filter((p) => p.wins === scores[0].wins)
    .map((p) => p.name);
  let stage;
  if (current) {
    const pair = current.pair.map(get);
    stage = `<div class="line"><h2>Runde ${current.round}</h2><small>Kampf ${n + 1} von ${matches.length}</small></div>
 <div class="fighters">${pair.map((p) => `<div>${p.id ? `<img alt="" src="${p.portrait}">` : "<i>" + icon("UserRound") + "</i>"}<strong>${p.name}</strong><small>Level ${p.level}</small></div>`).join("<small>VS</small>")}</div>
 ${comparisonTable(pair)}
 <h3>Wer gewinnt?</h3><div class="pick">${pair.map((p) => btn("win:" + p.id + ":" + n, p.id ? p.name : "Ich", "primary")).join("")}</div>`;
  } else
    stage = `<small>Turnier beendet · ${n} Kämpfe</small><h2>${leaders.length === 1 ? "Turniersieg" : "Geteilter Sieg"}</h2><p>${leaders.join(" · ")} (${scores[0].wins} Siege)</p>${btn("restart", "Neues Turnier", "primary")}`;
  return `<section class="cup"><article><small>Klasse ${playerClass} · Jeder gegen jeden</small>${stage}
 ${n ? btn("undoWin", "Letzten Sieg zurücknehmen · " + get(winners.at(-1)).name, "undo") : ""}</article>
 <article><h2>Turnierstand</h2><table><thead><tr><th>Platz</th><th>Name</th><th>Kämpfe</th><th>Siege</th></tr></thead><tbody>${scores.map((p) => `<tr><td>${1 + scores.findIndex((q) => q.wins === p.wins)}</td><td>${p.name}</td><td>${p.played}</td><td>${p.wins}</td></tr>`).join("")}</tbody></table></article>
 <details><summary>Spielplan · ${n} von ${matches.length} entschieden</summary>${matches.map((m, i) => `<p class="line"><span>${m.round} · ${m.pair.map((id) => get(id).name).join(" – ")}</span><b>${i < n ? get(winners[i]).name : i === n ? "Jetzt" : "–"}</b></p>`).join("")}</details></section>`;
}
let faculty = false,
  tournament = false;
const academyFormat = (n) =>
  n.toLocaleString("de-DE", { maximumFractionDigits: 2 });
const school = () => schoolAt(s.start, day);
function rankings() {
  const me = total(tot.values);
  const people = school().filter((c) => (c.class === "Lehrer") === faculty);
  if (!faculty) people.push({ id: 0, name: "Du", sum: me });
  people.sort((a, b) => b.sum - a.sum || a.id - b.id);
  let rank = 0;
  const rows = people
    .map((c, i) => {
      if (!i || c.sum !== people[i - 1].sum) rank = i + 1;
      const gap = c.sum - me;
      const right = c.id
        ? "<small>" +
          (gap === 0
            ? "Gleichauf"
            : gap > 0
              ? academyFormat(gap) + " vor dir"
              : academyFormat(-gap) + " hinter dir") +
          "</small>"
        : "<small>Dein Stand</small>";
      return btn(
        c.id ? "profile:" + c.id : "nav:0",
        '<b class="position">' +
          rank +
          "</b>" +
          (c.id
            ? '<img alt="" src="' + c.portrait + '">'
            : "<i>" + icon("UserRound") + "</i>") +
          '<span class="rankname">' +
          c.name +
          "<small>" +
          (c.id
            ? c.class + " · +" + c.todayGain + " heute"
            : "Level " + tot.level) +
          '</small></span><span class="ranktotal">' +
          academyFormat(c.sum) +
          right +
          "</span>" +
          icon("ChevronRight"),
        "rankrow" + (!c.id ? " myself" : ""),
      );
    })
    .join("");
  const nav = `<div class="switcher">${btn("roster:0", "Schüler", !faculty && !tournament ? "active" : "")}${btn("roster:1", "Lehrkräfte", faculty ? "active" : "")}${btn("roster:2", "Turnier", tournament ? "active" : "")}</div>`;
  if (tournament) return nav + cup();
  return `${nav}
 <article class="ranking"><div class="line"><h2>Rangliste</h2><small>Gesamtpunkte</small></div>${rows}</article>
 ${
   faculty
     ? ""
     : `<details class="ranking"><summary>Meine Klasse · Klasse ${s.playerClass ?? 1}</summary><p>Beim Klassenwechsel beginnt ein neues Turnier.</p><div class="row">${[
         1, 2, 3,
       ]
         .filter((n) => n !== (s.playerClass ?? 1))
         .map((n) => btn("setClass:" + n, "Klasse " + n))
         .join("")}</div></details>`
 }
 <details><summary>Wie wird trainiert?</summary><p>Die Rangliste zählt die sechs Grundwerte. Ab dem zweiten Spieltag wird der Zuwachs täglich für jede Person ausgelost, auch wenn du pausierst. Innerhalb einer Klasse haben alle dieselben Chancen. Talente bestimmen, welche Werte häufiger steigen. Du sammelst Punkte durch deine Habits.</p><p>Die Level der Akademie entsprechen je 200 Statpunkten über dem Startwert 6 einer Stufe. Dein Level folgt weiterhin deinen XP.</p></details>`;
}
function profile(id) {
  const c = school().find((c) => c.id === id);
  if (!c) return;
  const gap = c.sum - total(tot.values);
  dialog.classList.add("comparison");
  dialog.innerHTML = `<div class="row"><img alt="" src="${c.portrait}"><div class="grow"><small>${c.class} · Level ${c.level}</small><h2>${c.name}</h2><small>${c.sum} Punkte · ${c.mana} Mana</small></div>${btn("close", icon("X"), "square", "Schließen")}</div>
 <p>${esc(c.statPreferences.notes)}</p>
 <div class="duel"><div><small>Letzte 7 Tage</small><b>+${c.gained}</b></div><div><small>Heute</small><b>+${c.todayGain}</b></div><div><small>${gap === 0 ? "Gleichauf" : gap > 0 ? "Vor dir" : "Hinter dir"}</small><b>${academyFormat(Math.abs(gap))}</b></div></div>
 <div class="legend"><span>Du</span><span>${c.name}</span></div>
 ${radar(c.values)}
 <table><thead><tr><th>Attribut</th><th>Du</th><th>${c.name}</th><th>Heute</th></tr></thead><tbody>${stats
   .slice(0, 6)
   .map(
     (name, i) =>
       `<tr><td>${name}</td><td>${academyFormat(tot.values[i])}</td><td>${c.values[i]}</td><td>+${c.growth[i]}</td></tr>`,
   )
   .join("")}</tbody></table>
 <small>Heutiger Zuwachs für ${c.name}.</small>`;
  dialog.onclose = () => {
    dialog.classList.remove("comparison");
    dialog.onclose = null;
  };
  dialog.showModal();
}

const tabs = [
  ["Charakter", "UserRound", character],
  ["Habits", "ListChecks", habits],
  ["Akademie", "GraduationCap", rankings],
  ["Verlauf", "History", history],
  ["Karte", "Compass", mapView],
  ["Quests", "Sword", journal],
];
function render() {
  day = date(now());
  tot = summary(s, day, packages);
  const nav = $("nav");
  nav.hidden = false;
  if (!nav.children.length)
    nav.innerHTML = tabs
      .map(([name, symbol], i) => btn("nav:" + i, icon(symbol) + name))
      .join("");
  Array.from(nav.children).forEach((el, i) => {
    el.classList.toggle("active", i === page);
    if (i === page) el.setAttribute("aria-current", "page");
    else el.removeAttribute("aria-current");
  });
  const refresh = $("#refresh");
  view.innerHTML =
    '<div class="line"><small class="date">' +
    pretty(day) +
    '</small><span class="online">' +
    icon("CloudCheck") +
    " Online</span></div><h1>" +
    tabs[page][0] +
    "</h1>" +
    tabs[page][2]();
  view.querySelector("h1").before(refresh);
  if ($(".world")) mountMap($(".world"), () => request("rpg_world"));
  tick();
}
function tick() {
  if (!s) return;
  if (s.timer && $("#clock")) {
    let t = Math.max(
      0,
      Math.ceil((s.timer.end ? s.timer.end - now() : s.timer.remaining) / 1000),
    );
    $("#clock").textContent =
      Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
  }
}
function modal(title, html, fn, extra = "") {
  document.body.append($("#toast"));
  const version = rev;
  dialog.innerHTML =
    '<form><div class="line"><h2>' +
    esc(title) +
    "</h2>" +
    btn("close", icon("X"), "square", "Schließen") +
    "</div>" +
    html +
    '<div class="line">' +
    extra +
    '<button class="primary">Speichern</button></div></form>';
  dialog.showModal();

  dialog.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    if (busy) return;
    if (rev !== version) {
      message("Stand geändert. Bitte erneut öffnen.");
      dialog.close();
      return;
    }
    fn(Object.fromEntries(new FormData(e.target)), e.submitter);
  };
}
function edit(h) {
  const opt = (items, v) =>
    Object.entries(items)
      .map(
        ([k, t]) =>
          '<option value="' +
          k +
          '" ' +
          (String(v) === k ? "selected" : "") +
          ">" +
          t +
          "</option>",
      )
      .join("");
  modal(
    h ? "Habit bearbeiten" : "Neues Habit",
    `
 <label>Name<input name="name" required maxlength="60" value="${esc(h?.name || "")}"></label>
 <label>Typ<select name="type" ${h ? "disabled" : ""}>${opt(types, h?.type)}</select></label>
 <label id="target"><span>Ziel</span><input name="target" required type="number" max="99999" value="${h?.target || 0}"></label>
 <label id="bottles">Trinkvorlagen in ml, durch Kommas getrennt<input name="bottles" value="${s.bottles.join(", ")}"></label>
 <label>Schwierigkeit<select name="d">${opt({ 1: "1 · Sehr leicht", 2: "2 · Leicht", 3: "3 · Mittel", 4: "4 · Schwer", 5: "5 · Sehr schwer" }, h?.d || 3)}</select></label>
 <div class="grid"><label>Hauptwert<select name="first">${opt(stats.slice(0, 6), h?.stats[0])}</select></label><label>Zweitwert<select name="second"><option value="">Keiner</option>${opt(
   stats.slice(0, 6),
   h?.stats.find((x) => x !== h.stats[0]),
 )}</select></label></div>
 <small id="preview"></small><p>Frühere Einträge behalten ihre Bewertung.</p>`,
    (f) => {
      const type = h?.type || f.type,
        name = f.name.trim(),
        target = type === "check" ? 1 : +f.target;
      const bottles = [...new Set(f.bottles.split(",").map(Number))];
      if (
        !name ||
        (type === "water" &&
          (bottles.length > 6 ||
            !bottles.every((n) => Number.isInteger(n) && n > 0 && n <= 9999)))
      )
        return message(
          "Name und bis zu sechs Mengen von 1 bis 9999 ml prüfen.",
        );
      let a = {
        id: h?.id || "h" + crypto.randomUUID(),
        type,
        target,
        name,
        ...(h?.capped ? { capped: true } : {}),
        d: +f.d,
        stats: distribution(),
        icon:
          h?.icon ||
          {
            water: "Droplets",
            timer: "Timer",
            week: "Activity",
            limit: "ShieldCheck",
            check: "Star",
          }[type],
      };
      if (s.timer?.id === a.id && a.target !== h.target)
        return message("Erst Timer beenden.");
      dialog.close();
      sync((x) => {
        if (type === "water") x.bottles = bottles;
        if (h) {
          x.habits[x.habits.findIndex((b) => b.id === h.id)] = a;
          const old = x.days[day]?.[a.id];
          if (old && type !== "week")
            x.days[day][a.id] = { ...a, n: type === "timer" ? target : old.n };
        } else x.habits.push(a);
      });
    },
    h ? btn("archive:" + h.id, "Archivieren", "red") : "",
  );
  const fields = dialog.querySelector("form").elements;
  function distribution() {
    let first = +fields.first.value,
      second = fields.second.value;
    if (
      h &&
      first === h.stats[0] &&
      String(h.stats.find((x) => x !== first) ?? "") === second
    )
      return h.stats;
    return second === "" || first === +second ? [first] : [first, +second];
  }
  function update() {
    let type = fields.type.value;
    $("#target").hidden = fields.target.disabled = type === "check";
    fields.target.min = type === "limit" ? 0 : 1;
    $("#target span").textContent =
      {
        timer: "Minuten",
        water: "Tagesziel in ml",
        limit: "Maximal pro Tag",
        week: h?.capped ? "Maximum pro Woche" : "Einheiten pro Woche",
      }[type] || "";
    $("#bottles").hidden = type !== "water";
    $("#preview").textContent =
      info({ d: +fields.d.value, stats: distribution() }) +
      " · " +
      fields.d.value * 5 +
      " XP";
  }
  fields.type.onchange = () => {
    fields.target.value = {
      timer: 30,
      water: 2000,
      week: 1,
      limit: 0,
      check: 1,
    }[fields.type.value];
    update();
  };
  dialog.oninput = update;
  update();
}
function numberInput(h, add) {
  modal(
    add ? "Menge hinzufügen" : "Menge korrigieren",
    '<label>Milliliter<input type="number" name="n" required min="0" max="99999" value="' +
      (add ? "" : amount(s, h, day)) +
      '"></label>',
    (f) => {
      dialog.close();
      sync((x) => record(x, h, day, +f.n + (add ? amount(x, h, day) : 0)));
    },
  );
  dialog.oninput = null;
}
document.onclick = (e) => {
  const a = e.target.closest("button")?.dataset.action;
  if (!a) return;
  if (a === "close") return dialog.close();
  if (!s) return;
  const [action, id, arg] = a.split(":"),
    h = s.habits.find((h) => h.id === id);
  if (action === "ability") return editAbility(id);
  if (action === "redeem") return redeem(packages[+id]);
  if (action === "profile") return profile(+id);
  if (action === "setClass") {
    if (
      confirm(
        "In Klasse " +
          id +
          " wechseln und den bisherigen Turnierstand löschen?",
      )
    )
      return sync((x) => {
        x.playerClass = +id;
        x.winners = [];
      }, "Klasse gewechselt");
    return;
  }
  if (action === "win" && +arg === (s.winners?.length ?? 0))
    return sync((x) => {
      (x.winners ??= []).push(+id);
    }, "Sieg eingetragen");
  if (action === "undoWin" && s.winners?.length)
    return sync((x) => x.winners.pop(), "Sieg zurückgenommen");
  if (
    action === "restart" &&
    confirm("Ergebnisse dieses Turniers löschen und neu starten?")
  )
    return sync((x) => {
      x.winners = [];
    }, "Neues Turnier");
  if (action === "roster") {
    tournament = id === "2";
    faculty = id === "1";
    render();
    return;
  }
  if (action === "nav") {
    window.scrollTo(0, 0);
    page = +id;
    focusDay = null;
    editing = false;
    render();
    return;
  }
  if (action === "date") {
    focusDay = id;
    render();
    return;
  }
  if (busy) return message("Datenabgleich läuft. Bitte erneut tippen.");
  if (action === "loss" || action === "undoLoss") {
    const undo = action === "undoLoss";
    if (undo && !s.rule.events.length) return;
    const question = undo
      ? "Letzten Eintrag rückgängig machen und die abgezogenen Punkte wiederherstellen?"
      : "Jetzt 10 % von allen sechs Grundwerten abziehen? Zukünftige Punkte zählen voll.";
    if (confirm(s.rule.name + " · " + question))
      sync(
        (x) => {
          if (undo) x.rule.events.pop();
          else applyLoss(x, date(now()), packages);
        },
        undo ? "Eintrag korrigiert" : "−10 % auf alle Grundwerte",
      );
    return;
  }
  if (action === "editing") {
    editing = !editing;
    render();
    return;
  }
  if (action === "export") {
    let link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(s, null, 2)], { type: "application/json" }),
    );
    link.download = "Tracker-" + day + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 3000);
    return;
  }
  if (action === "import") {
    const file = $("#file");
    file.onchange = async () => {
      if (!file.files[0]) return;
      try {
        if (file.files[0].size > 3900000) throw Error();
        let data = JSON.parse(await file.files[0].text());
        if (!validate(data, day)) throw Error();
        for (const entry of data.habits)
          if (
            entry.type === "week" &&
            s.habits.some((h) => h.id === entry.id && h.capped)
          )
            entry.capped = true;
        if (s.rule && !data.rule) {
          data.rule = { name: s.rule.name, events: [] };
          data.habits = data.habits.filter((h) => h.id !== "h8");
          for (const [d, entries] of Object.entries(data.days))
            if (entries.h8) {
              if (d === day) delete entries.h8;
              else entries.h8.name = "Früheres Limit";
            }
        }
        if (
          confirm(
            data.habits.length +
              " Habits, " +
              Object.keys(data.days).length +
              " Tage. Aktuellen Stand ersetzen? Bitte vorher sichern.",
          )
        )
          sync((x) => {
            for (let k of Object.keys(x)) delete x[k];
            Object.assign(x, data);
          }, "Importiert");
      } catch {
        message("Ungültige oder zu große Sicherung");
      }
      file.value = "";
    };
    file.click();
    return;
  }
  if (action === "add" || action === "edit") return edit(h);
  if (!h) return;
  if (action === "archive") {
    if (!confirm("Habit entfernen? Bisherige Erfolge bleiben erhalten."))
      return;
    dialog.close();
    return sync((x) => {
      x.habits = x.habits.filter((b) => b.id !== id);
      if (x.timer?.id === id) x.timer = null;
    });
  }
  if (action === "water" || action === "custom")
    return numberInput(h, action === "custom");
  if (day !== date(now())) {
    sync();
    return message("Neuer Tag. Bitte erneut tippen.");
  }
  if (action === "start" && s.timer)
    return message("Es läuft bereits ein Timer.");
  let n = amount(s, h, day);
  if (action === "plus" && h.type === "week" && h.capped && n >= h.target)
    return message("Wochenmaximum erreicht.");
  if (action === "minus" && !n) return message("Noch kein Eintrag.");
  if (action === "stop" && !confirm("Timer zurücksetzen?")) return;
  sync(
    (x) => {
      let t = x.timer;
      if (action === "start")
        x.timer = {
          id,
          end: now() + h.target * 60000,
          remaining: h.target * 60000,
        };
      if (action === "pause" && t) {
        if (t.end) {
          t.remaining = Math.max(1, t.end - now());
          t.end = null;
        } else t.end = now() + t.remaining;
      }
      if (action === "stop") x.timer = null;
      if (action === "toggle") {
        if (t?.id === id) x.timer = null;
        record(x, h, day, n ? 0 : h.target);
      }
      if (action === "drink") record(x, h, day, n + Number(arg));
      if (["plus", "minus"].includes(action)) {
        let d = day;
        if (h.type === "week" && action === "minus")
          while (d > monday(day) && !x.days[d]?.[id]?.n) d = shift(d, -1);
        record(
          x,
          h,
          d,
          (x.days[d]?.[id]?.n || 0) + (action === "plus" ? 1 : -1),
        );
      }
    },
    action === "plus" && h.type === "week"
      ? info(h) +
          " · +" +
          h.d +
          " AP" +
          (n + 1 === h.target ? " · Wochenbonus inklusive" : "")
      : undefined,
  );
};
if (key) {
  sync();
  setInterval(() => {
    tick();
    if (
      s &&
      !busy &&
      !document.hidden &&
      (date(now()) !== day || (s.timer?.end && s.timer.end <= now()))
    )
      sync();
  }, 1000);
  setInterval(() => {
    if (!document.hidden && !dialog.open) sync();
  }, 15000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) sync();
  });
  window.addEventListener("online", () => sync());
} else {
  $("#status").textContent = "";
  view.innerHTML =
    "<article><h2>Habit Tracker</h2><p>Öffne deinen persönlichen Tracker-Link aus dem Chat. Speichere ihn als Lesezeichen für den nächsten Besuch.</p></article>";
}
