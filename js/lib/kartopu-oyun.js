// Kartopu savaşının skoru ve süresi. Kaybetmek yok: 5 isabet ya da süre bitince oyun biter.
export function createSnowballGame({ hitsToWin = 5, durationS = 20 } = {}) {
  let hits = 0, left = durationS;
  const g = {
    get hits() { return hits; },
    get timeLeft() { return left; },
    get done() { return hits >= hitsToWin || left <= 0; },
    hit() { if (!g.done) hits++; },
    tick(dt) { if (!g.done) left = Math.max(0, left - dt); },
  };
  return g;
}
