import { summary, settle, record, validate, shift, amount } from "./model.js";
import assert from "node:assert/strict";
const habit = (id, type, target) => ({
  id,
  name: "A",
  type,
  target,
  d: 5,
  stats: [0, 1],
});
const [daily, limit, weekly, timer] = ["check", "limit", "week", "timer"].map(
  (t, i) => habit("h" + i, t, [1, 1, 3, 30][i]),
);
const s = {
  habits: [daily, limit, weekly, timer],
  days: {},
  version: 1,
  bottles: [500],
  start: null,
};
let d = "2026-03-23";
assert.deepEqual(summary(s, d).values, [1, 1, 1, 1, 1, 1, 1, 0]);
record(s, daily, d, 1);
assert.equal(summary(s, d).xp, 25);
assert.equal(summary(s, shift(d, 1)).xp, 50);
record(s, limit, d, 2);
assert.equal(summary(s, shift(d, 1)).xp, 25);
for (let i = 1; i < 7; i++) record(s, daily, shift(d, i), 1);
assert.equal(summary(s, shift(d, 6)).days[shift(d, 6)].bonus, 25);
for (let i = 0; i < 3; i++) record(s, weekly, shift(d, i), 1);
assert.equal(summary(s, shift(d, 6)).days[shift(d, 2)].bonus, 25);
assert.equal(amount(s, weekly, shift(d, 6)), 3);
assert.equal(amount(s, weekly, shift(d, 7)), 0);
let time = Date.parse("2026-03-29T22:02:00Z");
s.timer = { id: timer.id, end: time, remaining: 1800000 };
assert(!settle(s, time - 1));
assert(settle(s, time + 1));
assert(!settle(s, time + 2));
assert.equal(amount(s, timer, "2026-03-30"), 30);
assert(validate(s, "2026-03-30"));
record(s, weekly, "2026-03-30", 45);
assert(summary(s, "2026-03-30").level > 1);
console.log("OK");
import { applyLoss } from "./model.js";
const test = {
  version: 1,
  days: {},
  habits: [daily],
  rule: { name: "Test", events: [] },
  bottles: [250],
};
applyLoss(test, d);
assert.deepEqual(summary(test, d).values, [1, 1, 1, 1, 1, 1, 1, 0]);
applyLoss(test, d);
assert.equal(summary(test, d).values[0], 1);
record(test, daily, shift(d, 8), 1);
assert.deepEqual(summary(test, shift(d, 8)).values, [4, 3, 1, 1, 1, 1, 1, 5]);
assert.equal(summary(test, shift(d, 8)).xp, 25);
assert(validate(test, shift(d, 8)));
test.rule.events.pop();
assert.equal(summary(test, shift(d, 8)).values[0], 4);
const capped = { ...weekly, capped: true, target: 3, d: 3, stats: [4, 5] };
const sessions = { days: {}, habits: [capped] };
for (const [i, n, xp, p] of [
  [0, 1, 15, 1],
  [0, 2, 30, 2],
  [5, 1, 70, 3],
  [6, 1, 70, 3],
  [5, 0, 30, 2],
  [6, 1, 70, 3],
  [7, 1, 85, 4],
]) {
  const current = shift(d, i);
  record(sessions, capped, current, n);
  const result = summary(sessions, current);
  assert.equal(result.xp, xp);
  assert.deepEqual(result.values.slice(4, 6), [1 + 2 * p, 1 + p]);
  assert.equal(result.ap, p * 3);
}
assert.equal(amount(sessions, capped, shift(d, 7)), 1);

const rounding = {
  days: {},
  habits: [daily],
  rule: { name: "Test", events: [] },
};
for (let i = 0; i < 7; i++) record(rounding, daily, shift(d, i), 1);
const today = shift(d, 6);
assert.deepEqual(summary(rounding, today).values.slice(0, 2), [22, 15]);
applyLoss(rounding, today);
assert.deepEqual(summary(rounding, today).values.slice(0, 2), [20, 14]);
applyLoss(rounding, today);
assert.deepEqual(summary(rounding, today).values.slice(0, 2), [18, 13]);
rounding.rule.events = [{ date: today, loss: [9.9, 2.4, 0, 0, 0, 0] }];
assert.deepEqual(summary(rounding, today).values.slice(0, 2), [12, 13]);

const rewards = [{ spent: [1, 2, 3, 4, 5, 6] }, { spent: [0, 0, 1, 0, 0, 0] }];
const original = summary(test, shift(d, 8));
const boosted = summary(test, shift(d, 8), rewards);
assert.deepEqual(boosted.values, [5, 5, 5, 5, 6, 7, 2, 5]);
assert.equal(boosted.xp, original.xp);
assert.equal(boosted.ap, original.ap);
assert.deepEqual(summary(test, shift(d, 8)), original);

const withAbility = {
  ...test,
  abilities: [{ name: "Licht", type: "Aktiv", description: "+5 Magie" }],
};
assert(validate(withAbility, shift(d, 8)));
assert.deepEqual(summary(withAbility, shift(d, 8)), original);
assert(!validate({ ...test, abilities: [{}] }, shift(d, 8)));
