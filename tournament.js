import { roster } from "./academy.js";

export function schedule(playerClass = 1) {
  const ids = [
    0,
    ...roster.characters
      .filter((c) => c.class === "Klasse " + playerClass)
      .map((c) => c.id)
      .sort((a, b) => a - b),
  ];
  const ring = [...ids],
    matches = [];
  if (ring.length % 2) ring.push(null);
  for (let round = 1; round < ring.length; round++) {
    for (let i = 0; i < ring.length / 2; i++) {
      const pair = [ring[i], ring.at(-1 - i)];
      if (!pair.includes(null)) matches.push({ round, pair });
    }
    ring.splice(1, 0, ring.pop());
  }
  return { ids, matches };
}
export function validTournament({ playerClass = 1, winners = [] }) {
  if (![1, 2, 3].includes(playerClass) || !Array.isArray(winners)) return false;
  const { matches } = schedule(playerClass);
  return (
    winners.length <= matches.length &&
    winners.every((id, i) => matches[i].pair.includes(id))
  );
}
