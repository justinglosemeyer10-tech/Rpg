import { validTournament } from "./tournament.js";
export const stats = [
  "Leben",
  "Stärke",
  "Magie",
  "Intelligenz",
  "Geschwindigkeit",
  "Ausdauer",
  "Mana",
  "Aktionspunkte",
];
export const types = {
  check: "Abhaken",
  timer: "Lernzeit",
  water: "Trinkmenge",
  limit: "Tageslimit",
  week: "Pro Woche",
};
const fmt = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" });
export const date = (t) => fmt.format(new Date(t));
export const shift = (d, i) =>
  new Date(Date.parse(d) + 86400000 * i).toISOString().slice(0, 10);
export const monday = (d) => shift(d, -((new Date(d).getUTCDay() + 6) % 7));
export function amount(state, h, d) {
  if (h.type !== "week") return state.days[d]?.[h.id]?.n || 0;
  let total = 0;
  for (let k = monday(d); k <= d; k = shift(k, 1))
    total += state.days[k]?.[h.id]?.n || 0;
  return total;
}
export function points(h) {
  let p = Array(6).fill(0);
  for (let i = 0; i < h.d; i++) p[h.stats[i % h.stats.length]]++;
  return p;
}
export const weeklyBonus = 25;
export function record(s, h, d, n) {
  if (h.type === "week" && h.capped) {
    const previous = s.days[d]?.[h.id]?.n || 0;
    if (n > previous && amount(s, h, d) + n - previous > h.target) return;
  }
  s.start ??= d;
  let day = (s.days[d] ??= {});
  for (let a of s.habits)
    if (a.type === "limit" && !day[a.id]) day[a.id] = { ...a, n: 0 };
  if (!n && h.type !== "limit") delete day[h.id];
  else day[h.id] = { ...h, n };
}
export function summary(s, today, packages = []) {
  let values = Array(6).fill(1),
    xp = 0,
    ap = 0,
    days = {},
    weeks = {},
    streaks = {};
  for (let d of Object.keys(s.days).sort()) {
    let day = (days[d] = { xp: 0, items: [], bonus: 0, points: 0 });
    for (let h of Object.values(s.days[d])) {
      let weekly = h.type === "week",
        limit = h.type === "limit";
      let count = weekly
        ? h.n
        : Number(limit ? d < today && h.n <= h.target : h.n >= h.target);
      let bonus = 0;
      if (weekly) {
        const key = monday(d) + h.id;
        const w = (weeks[key] ??= { n: 0, paid: false });
        w.n += h.n;
        if (w.n >= h.target && !w.paid) {
          bonus = weeklyBonus;
          w.paid = true;
        }
      } else if (count) {
        let prev = streaks[h.id],
          n = prev?.d === shift(d, -1) ? prev.n + 1 : 1;
        streaks[h.id] = { d, n };
        if (n % 7 === 0) bonus = 25;
      }
      points(h).forEach((p, i) => (values[i] += p * count));
      day.points += h.d * count;
      day.bonus += bonus;
      day.items.push({ ...h, count, bonus });
    }
    ap += day.points;
    day.xp = day.points * 5 + day.bonus;
    xp += day.xp;
  }
  for (const entry of s.rule?.events ?? []) {
    const day = (days[entry.date] ??= {
      xp: 0,
      items: [],
      bonus: 0,
      points: 0,
    });
    day.penalties = (day.penalties || 0) + 1;
    values = values.map((v, i) => Math.max(0, round(v - entry.loss[i])));
  }
  values = values.map(Math.round);
  for (const pack of packages) {
    values = values.map((v, i) => v + pack.spent[i]);
  }
  values.push(Math.max(1, Math.floor((values[2] + values[3]) / 4)), ap);
  return { values, xp, ap, level: Math.floor(xp / 1000) + 1, days, streaks };
}
export function settle(s, now) {
  let t = s.timer;
  if (t?.end && t.end <= now) {
    const h = s.habits.find((h) => h.id === t.id);
    if (h) record(s, h, date(t.end), h.target);
    s.timer = null;
    return true;
  }
  return false;
}
const round = (v) => Math.round(v * 1e8) / 1e8;
export function applyLoss(s, d, packages = []) {
  const loss = summary(s, d, packages)
    .values.slice(0, 6)
    .map((v) => v - Math.round((v * 9) / 10));
  s.rule.events.push({ date: d, loss });
  s.start ??= d;
}
export function validate(s, today) {
  const valid = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
  if (
    s.rule !== undefined &&
    (!s.rule ||
      typeof s.rule.name !== "string" ||
      !s.rule.name.trim() ||
      s.rule.name.length > 60 ||
      !Array.isArray(s.rule.events) ||
      !s.rule.events.every(
        (e) =>
          typeof e.date === "string" &&
          /^\d{4}-\d\d-\d\d$/.test(e.date) &&
          e.date <= today &&
          shift(e.date, 0) === e.date &&
          Array.isArray(e.loss) &&
          e.loss.length === 6 &&
          e.loss.every((n) => Number.isFinite(n) && n >= 0),
      ))
  )
    return false;
  function habit(h) {
    return (
      typeof h.id === "string" &&
      typeof h.type === "string" &&
      /^h[a-z0-9-]{1,60}$/.test(h.id) &&
      typeof h.name === "string" &&
      h.name.trim() &&
      h.name.length <= 60 &&
      Object.hasOwn(types, h.type) &&
      valid(h.d, 1, 5) &&
      valid(h.target, h.type === "limit" ? 0 : 1, 99999) &&
      Array.isArray(h.stats) &&
      valid(h.stats.length, 1, 6) &&
      h.stats.every((i) => valid(i, 0, 5))
    );
  }
  if (
    s.version !== 1 ||
    !validTournament(s) ||
    (s.abilities !== undefined &&
      (!Array.isArray(s.abilities) ||
        !s.abilities.every(
          (a) =>
            a &&
            ["Aktiv", "Passiv"].includes(a.type) &&
            typeof a.name === "string" &&
            a.name.trim() &&
            a.name.length <= 80 &&
            typeof a.description === "string" &&
            a.description.trim() &&
            a.description.length <= 4000,
        ))) ||
    !Array.isArray(s.habits) ||
    !s.habits.every(habit) ||
    new Set(s.habits.map((h) => h.id)).size !== s.habits.length ||
    !Array.isArray(s.bottles) ||
    !valid(s.bottles.length, 1, 6) ||
    !s.bottles.every((n) => valid(n, 1, 9999)) ||
    !s.days ||
    Object.getPrototypeOf(s.days) !== Object.prototype
  )
    return false;
  for (let [d, day] of Object.entries(s.days)) {
    if (
      !/^\d{4}-\d\d-\d\d$/.test(d) ||
      shift(d, 0) !== d ||
      d > today ||
      Object.getPrototypeOf(day) !== Object.prototype
    )
      return false;
    for (let [id, h] of Object.entries(day))
      if (!habit(h) || id !== h.id || !valid(h.n, 0, 999999)) return false;
  }
  return (
    !s.timer ||
    (s.habits.some((h) => h.type === "timer" && h.id === s.timer.id) &&
      valid(s.timer.remaining, 1, 6000000000) &&
      (s.timer.end === null || valid(s.timer.end, 1, 8640000000000000)))
  );
}
