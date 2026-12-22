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
