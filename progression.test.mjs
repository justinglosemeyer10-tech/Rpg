import { schoolAt, valuesAt, total } from "./progression.js";
import assert from "node:assert/strict";
const initial = schoolAt("2026-12-22", "2026-12-22");
assert.equal(initial.length, 15);
for (const person of initial) {
  for (let d = 0; d < 365; d++) {
    const a = valuesAt(person.id, d),
      b = valuesAt(person.id, d + 1);
    assert(a.every((v, i) => v <= b[i]));
    if (!(d % 7))
      assert.deepEqual(
        a,
        person.values.map((n, i) => n + (d / 7) * person.growth[i]),
      );
  }
}
let caught = [];
for (let d = 1; d <= 182; d++) {
  const k = total(valuesAt(12, d)),
    p = 13 + Math.floor((d * 180) / 7);
  if (p >= k) caught.push(d);
}
console.log(
  "First catch-up / last day behind",
  caught[0],
  Math.max(
    ...Array.from({ length: 182 }, (_, i) => i + 1).filter(
      (d) => !caught.includes(d),
    ),
  ),
);
assert.equal(total(valuesAt(12, 168)), 4331);
assert.equal(total(valuesAt(12, 161)), 4162);
assert.equal(initial.filter((c) => c.class === "Lehrer").length, 3);

// Compare equal daily effort from a 13-point player against each training plan.
function firstDay(id, rate) {
  for (let d = 0; d <= 850; d++) {
    if (13 + Math.floor((d * rate) / 7) >= total(valuesAt(id, d))) return d;
  }
  return Infinity;
}
assert.equal(firstDay(1, 180), 14);
assert.equal(total(valuesAt(1, 14)), 373);
assert.equal(firstDay(1, 220), 10);
assert.equal(firstDay(12, 180), 166);
assert.equal(firstDay(12, 200), 58);
assert.equal(firstDay(15, 180), Infinity);
assert.equal(firstDay(15, 220), 418);
