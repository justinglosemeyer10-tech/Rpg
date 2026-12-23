import { schoolAt, total } from "./progression.js";
import assert from "node:assert/strict";
const start = "2026-12-22";
const at = (n) =>
  schoolAt(
    start,
    new Date(Date.parse(start) + n * 86400000).toISOString().slice(0, 10),
  );
const history = [at(0)];
assert.equal(history[0].length, 15);
assert.equal(schoolAt("2026-12-08", start)[0].sum, 373);
assert(history[0].every((c) => c.todayGain === 0));
for (let d = 1; d <= 90; d++) {
  const day = at(d);
  for (const [i, c] of day.entries()) {
    const min = { "Klasse 1": 5, "Klasse 2": 8, "Klasse 3": 13, Lehrer: 15 }[
      c.class
    ];
    assert(c.todayGain >= min && c.todayGain <= min + 20);
    assert.equal(total(c.growth), c.todayGain);
    assert.equal(c.gained, c.sum - history[Math.max(0, d - 7)][i].sum);
    assert(
      c.values.every(
        (v, j) => Number.isInteger(v) && v >= history[d - 1][i].values[j],
      ),
    );
  }
  history.push(day);
}
assert.deepEqual(at(90), history[90]);
assert(new Set(history.map((day) => day[0].gained)).size > 15);
assert(
  new Set(
    history.map((day) => day.slice(0, 5).sort((a, b) => b.sum - a.sum)[0].id),
  ).size > 1,
);
