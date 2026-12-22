import "./world-map.js";
import { roster } from "./academy.js";
let map;
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
function academy() {
  const { characters, statLabels } = roster;
  return [...new Set(characters.map((c) => c.class))]
    .map((group) => {
      const cards = characters
        .filter((c) => c.class === group)
        .map((c) => {
          const pref = c.statPreferences;
          const describe = (title, keys) =>
            keys.length
              ? "<p><b>" +
                title +
                "</b> " +
                keys.map((k) => statLabels[k]).join(" · ") +
                "</p>"
              : "";
          return `<button class="portrait" data-person="${c.id}"><img src="${c.portrait}" alt="" loading="lazy">${c.name}</button>
 <dialog id="person-${c.id}" aria-label="${c.name}"><button type="button" class="dismiss" aria-label="Schließen">×</button><img src="${c.portrait}" loading="lazy" alt="${c.name}"><small>${group}</small><h2>${c.name}</h2>
 ${describe("Stärken", pref.primary)}${describe("Weitere Schwerpunkte", pref.secondary)}${describe("Geringere Priorität", pref.lowerPriority)}
 <p>${pref.notes}</p></dialog>`;
        })
        .join("");
      return `<h3>${group === "Lehrer" ? "Lehrkräfte" : group}</h3><div class="portraits">${cards}</div>`;
    })
    .join("");
}
export function mapView() {
  return `<article class="world">
 <div class="maphead"><h2>Die neun Reiche</h2><div><button data-zoom="out" aria-label="Verkleinern">−</button><button data-zoom="reset" aria-label="Gesamtansicht">100 %</button><button data-zoom="in" aria-label="Vergrößern">+</button></div></div>
 <div class="mapframe" aria-label="Weltkarte"><div class="land"></div></div>
 <div class="mapinfo"><div><strong>Hauptstadt · Akademie</strong><small>Zentrum · X 50 · Y 50</small><p class="eventdescription" hidden></p></div></div>
 <p class="eventstatus" role="status">Weltereignisse werden geladen …</p>
 <details class="school"><summary>Akademie · 12 Schüler und 3 Lehrkräfte</summary>${academy()}</details>
 </article>`;
}
export function mountMap(root, fetchEvents) {
  map ??= window.FantasyWorldMap.create();
  const q = (s) => root.querySelector(s),
    frame = q(".mapframe"),
    land = q(".land"),
    school = q(".school");
  land.append(map.canvas);
  let scale = 1,
    tx = 0,
    ty = 0;
  const markers = map.cities.map((city, i) => {
    const b = document.createElement("button");
    b.className = "town" + (i === 0 ? " capital" : "");
    b.style.setProperty("--flag", city.color);
    b.dataset.edge = city.x < 15 ? "west" : city.x > 85 ? "east" : "mid";
    b.dataset.side = city.y > 85 ? "above" : "below";
    b.innerHTML = "<span>" + (i === 0 ? "Akademie" : city.name) + "</span>";
    b.setAttribute(
      "aria-label",
      i === 0 ? "Hauptstadt · Akademie" : city.name,
    );
    b.onclick = () => select(city.x, city.y, city);
    frame.append(b);
    return b;
  });
  let eventMarkers = [], eventsSignature = null, selectedEvent = null;
  function select(x, y, city, event = null) {
    selectedEvent = event;
    const type = map.terrainNames[map.terrainAt(x, y)];
    q(".mapinfo strong").textContent =
      event?.title || (city?.kind === "Hauptstadt"
        ? "Hauptstadt · Akademie"
        : city?.name || type);
    q(".mapinfo small").textContent =
      (event ? "Weltereignis" : city?.kind === "Hauptstadt"
        ? "Zentrum"
        : city?.kind || map.terrainNames[map.biomeAt(x, y)]) +
      " · X " +
      x +
      " · Y " +
      y;
    const desc = q(".eventdescription");
    desc.textContent = event?.description || "";
    desc.hidden = !event;
    markers.forEach((b, i) =>
      b.classList.toggle("chosen", map.cities[i] === city),
    );
    eventMarkers.forEach(({button, data}) => button.classList.toggle("chosen", event === data));
    if (city === map.cities[0]) school.open = true;
  }
  function draw() {
    tx = clamp(tx, 1 - scale, 0);
    ty = clamp(ty, 1 - scale, 0);
    land.style.transform =
      "translate(" + tx * 100 + "%," + ty * 100 + "%) scale(" + scale + ")";
    const place = (el, x, y) => {
      el.style.left = tx * 100 + x * scale + "%";
      el.style.top = ty * 100 + y * scale + "%";
    };
    markers.forEach((el, i) =>
      place(el, map.cities[i].x + 0.5, map.cities[i].y + 0.5),
    );
    eventMarkers.forEach(({button, data}) => place(button, data.x + 0.5, data.y + 0.5));
    q("[data-zoom=reset]").textContent = Math.round(scale * 100) + " %";
    q("[data-zoom=out]").disabled = scale <= 1;
    q("[data-zoom=in]").disabled = scale >= 8;
  }
  function zoom(z, x = 0.5, y = 0.5) {
    const next = clamp(z, 1, 8);
    tx = x - ((x - tx) * next) / scale;
    ty = y - ((y - ty) * next) / scale;
    scale = next;
    draw();
  }
  for (let b of root.querySelectorAll("[data-zoom]"))
    b.onclick = () =>
      zoom(
        b.dataset.zoom === "reset"
          ? 1
          : scale * (b.dataset.zoom === "in" ? 1.5 : 1 / 1.5),
      );
  const active = new Map();
  let moved = false,
    origin;
  const point = (e) => {
    const r = frame.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };
  const pair = () => {
    const [a, b] = active.values();
    return [
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      Math.hypot(a[0] - b[0], a[1] - b[1]),
    ];
  };
  frame.onpointerdown = (e) => {
    if (active.size >= 2 || e.button !== 0) return;
    if (!active.size) {
      moved = false;
      origin = point(e);
    }
    active.set(e.pointerId, point(e));
    if (active.size === 2) moved = true;
  };
  frame.onpointermove = (e) => {
    const prev = active.get(e.pointerId);
    if (!prev) return;
    const p = point(e);
    if (
      !moved &&
      Math.hypot(p[0] - origin[0], p[1] - origin[1]) * frame.offsetWidth < 5
    )
      return;
    moved = true;
    frame.setPointerCapture(e.pointerId);
    const before = active.size === 2 ? pair() : prev;
    active.set(e.pointerId, p);
    const after = active.size === 2 ? pair() : p;
    if (before[2]) zoom((scale * after[2]) / before[2], before[0], before[1]);
    tx += after[0] - before[0];
    ty += after[1] - before[1];
    draw();
  };
  frame.onpointercancel = frame.onpointerup = (e) => active.delete(e.pointerId);
  frame.onpointerleave = (e) => {
    if (!frame.hasPointerCapture(e.pointerId) && e.pointerType === "mouse")
      active.delete(e.pointerId);
  };
  frame.addEventListener(
    "click",
    (e) => {
      if (moved && e.detail) {
        e.stopPropagation();
        return;
      }
      if (e.target.closest("button")) return;
      const [px, py] = point(e);
      const x = clamp(Math.floor((100 * (px - tx)) / scale), 0, 99),
        y = clamp(Math.floor((100 * (py - ty)) / scale), 0, 99);
      select(
        x,
        y,
        map.cities.find((c) => c.x === x && c.y === y),
      );
    },
    true,
  );
  frame.onwheel = (e) => {
    if (e.ctrlKey || e.shiftKey) {
      e.preventDefault();
      zoom(scale * Math.exp(-e.deltaY * 0.01), ...point(e));
    }
  };
  school.onclick = (e) => {
    const b = e.target.closest("button");
    if (b?.dataset.person) q("#person-" + b.dataset.person).showModal();
    if (b?.classList.contains("dismiss")) b.closest("dialog").close();
  };
  async function loadEvents() {
    if (!root.isConnected) return;
    if (!fetchEvents) {
      q(".eventstatus").textContent = "Weltereignisse nicht verfügbar.";
      return;
    }
    try {
      const response = await fetchEvents();
      if (!response.ok) throw Error("Weltereignisse konnten nicht geladen werden");
      const rows = await response.json();
      if (!Array.isArray(rows)) throw Error("Ungültige Weltereignisse");
      const events = rows.filter(e =>
        e && typeof e.title === "string" && typeof e.description === "string" &&
        Number.isInteger(e.x) && e.x >= 0 && e.x <= 99 &&
        Number.isInteger(e.y) && e.y >= 0 && e.y <= 99
      );
      if (!root.isConnected) return;
      const signature = JSON.stringify(events);
      if (signature !== eventsSignature) {
        const previous = selectedEvent && JSON.stringify(selectedEvent);
        eventMarkers.forEach(({button}) => button.remove());
        eventMarkers = events.map(data => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "town world-event";
          button.style.setProperty("--flag", "#bd353b");
          button.dataset.edge = data.x < 15 ? "west" : data.x > 85 ? "east" : "mid";
          button.dataset.side = data.y > 85 ? "above" : "below";
          const caption = document.createElement("span");
          caption.textContent = data.title;
          button.append(caption);
          button.setAttribute("aria-label", "Weltereignis: " + data.title);
          button.onclick = () => select(data.x, data.y, null, data);
          frame.append(button);
          return {button, data};
        });
        eventsSignature = signature;
        if (previous) {
          const match = events.find(e => JSON.stringify(e) === previous);
          if (match) select(match.x, match.y, null, match);
          else select(50, 50, map.cities[0]);
        }
        draw();
      }
      q(".eventstatus").textContent = events.length
        ? events.length + (events.length === 1 ? " aktives Weltereignis" : " aktive Weltereignisse") + " · Marker antippen"
        : "Keine aktiven Weltereignisse.";
    } catch {
      if (root.isConnected) q(".eventstatus").textContent =
        "Weltereignisse konnten nicht aktualisiert werden. Neuer Versuch folgt.";
    }
  }
  select(50, 50, map.cities[0]);
  school.open = false;
  draw();
  async function pollEvents() {
    if (!root.isConnected) return;
    await loadEvents();
    if (root.isConnected) setTimeout(pollEvents, 30000);
  }
  void pollEvents();
}
