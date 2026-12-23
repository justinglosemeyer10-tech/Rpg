import { roster } from "./academy.js";

// Leben, Stärke, Magie, Intelligenz, Geschwindigkeit, Ausdauer.
// Each row holds starting values followed by a legacy weekly gains, now used as talent weights.
const plans = {
  1: [
    [19, 28, 36, 21, 38, 19],
    [10, 18, 26, 12, 27, 13],
  ],
  2: [
    [21, 32, 30, 17, 32, 21],
    [12, 25, 23, 9, 24, 12],
  ],
  3: [
    [26, 8, 35, 33, 14, 16],
    [20, 5, 29, 27, 9, 10],
  ],
  4: [
    [38, 33, 13, 15, 8, 35],
    [27, 25, 8, 10, 6, 27],
  ],
  5: [
    [17, 11, 25, 27, 51, 17],
    [10, 7, 17, 18, 43, 10],
  ],
  6: [
    [27, 44, 33, 31, 43, 27],
    [15, 30, 20, 18, 29, 13],
  ],
  7: [
    [28, 49, 53, 31, 56, 28],
    [12, 28, 30, 17, 33, 12],
  ],
  8: [
    [53, 49, 46, 23, 14, 45],
    [30, 28, 27, 12, 7, 26],
  ],
  9: [
    [24, 27, 53, 41, 50, 23],
    [12, 14, 32, 27, 31, 12],
  ],
  10: [
    [43, 28, 39, 25, 82, 42],
    [28, 14, 28, 13, 55, 14],
  ],
  11: [
    [34, 54, 52, 43, 56, 34],
    [15, 34, 33, 26, 37, 15],
  ],
  12: [
    [27, 46, 53, 36, 86, 27],
    [12, 34, 39, 18, 55, 11],
  ],
  13: [
    [450, 420, 170, 190, 130, 440],
    [47, 43, 14, 16, 10, 45],
  ],
  14: [
    [250, 110, 610, 580, 230, 220],
    [17, 9, 56, 54, 24, 18],
  ],
  15: [
    [310, 320, 390, 340, 760, 280],
    [17, 32, 25, 16, 77, 13],
  ],
};
export const total = (values) =>
  Math.round(values.slice(0, 6).reduce((a, b) => a + b, 0) * 1e8) / 1e8;
export const elapsed = (start, today) =>
  start ? Math.max(0, (Date.parse(today) - Date.parse(start)) / 86400000) : 0;

// Preserve all training before the daily rolls were introduced.
function legacyValues(id, days) {
  const [base, growth] = plans[id];
  const weeks = Math.floor(days / 7),
    part = days % 7;
  const result = base.map((v, i) => v + weeks * growth[i]);
  if (!part) return result;
  // Rotate the order of the six training focuses and a lighter day.
  const order = [0, 1, 2, 3, 4, 5];
  let seed = (id * 9013 + weeks * 1741) >>> 0;
  for (let i = 5; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  const rest = (id + weeks * 3) % 7;
  const light = id >= 10 ? Math.floor(total(growth) / 9) : 0;
  const active = part - (part > rest ? 1 : 0);
  let remaining =
    Math.floor((active * (total(growth) - light)) / 6) +
    (part > rest ? light : 0);
  for (const i of order) {
    const n = Math.min(remaining, growth[i]);
    result[i] += n;
    remaining -= n;
  }
  return result;
}
const firstRoll = "2026-12-23";
const minimum = { "Klasse 1": 5, "Klasse 2": 8, "Klasse 3": 13, Lehrer: 15 };

// One reproducible random stream per character and calendar date (Mulberry32).
function training(values, id, group, day) {
  let seed = day * 256 + id;
  function roll(limit) {
    let n = (seed += 0x6d2b79f5);
    n = Math.imul(n ^ (n >>> 15), n | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return Math.floor((((n ^ (n >>> 14)) >>> 0) / 4294967296) * limit);
  }
  const weights = plans[id][1],
    weight = total(weights);
  const points = minimum[group] + roll(21);
  for (let p = 0; p < points; p++) {
    let ticket = roll(weight);
    const index = weights.findIndex((w) => (ticket -= w) < 0);
    values[index]++;
  }
}

export function schoolAt(start, today) {
  const days = elapsed(start, today);
  const rolls = Math.min(days, elapsed(firstRoll, today) + 1);
  const legacy = today < firstRoll ? days : days - rolls;
  const epoch = Date.parse(start) / 86400000;
  return roster.characters.map((c) => {
    const values = legacyValues(c.id, legacy);
    let yesterday = legacyValues(c.id, Math.max(0, legacy - 1));
    let previous = total(legacyValues(c.id, Math.max(0, days - 7)));
    for (let d = legacy + 1; d <= days; d++) {
      if (d === days) yesterday = values.slice();
      if (d === days - 6) previous = total(values);
      training(values, c.id, c.class, epoch + d);
    }
    const sum = total(values);
    return {
      ...c,
      values,
      sum,
      level: 1 + Math.floor((sum - 6) / 200),
      mana: Math.max(1, Math.floor((values[2] + values[3]) / 4)),
      growth: values.map((v, i) => v - yesterday[i]),
      todayGain: sum - total(yesterday),
      gained: sum - previous,
      base: total(plans[c.id][0]),
    };
  });
}
