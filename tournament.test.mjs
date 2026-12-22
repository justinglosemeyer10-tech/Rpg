import assert from "node:assert/strict";
import { schedule, validTournament } from "./tournament.js";
assert(validTournament({}));
for (const [playerClass, expected] of [
  [1, [0, 1, 2, 3, 4, 5]],
  [2, [0, 6, 7, 8, 9]],
  [3, [0, 10, 11, 12]],
]) {
  const { ids, matches } = schedule(playerClass);
  assert.deepEqual(ids, expected);
  const pairs = new Set(),
    appearances = new Set();
  for (const { round, pair } of matches) {
    assert.notEqual(pair[0], pair[1]);
    for (const id of pair) {
      assert(ids.includes(id));
      assert(!appearances.has(round + "-" + id));
      appearances.add(round + "-" + id);
    }
    pairs.add([...pair].sort().join());
  }
  assert.equal(pairs.size, matches.length);
  assert.equal(matches.length, (ids.length * (ids.length - 1)) / 2);
  const winners = matches.map((m) => m.pair[0]);
  assert(validTournament({ playerClass, winners }));
  assert(!validTournament({ playerClass, winners: [...winners, 0] }));
  assert(!validTournament({ playerClass, winners: [13] }));
}
