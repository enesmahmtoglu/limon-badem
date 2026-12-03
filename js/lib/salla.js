// Telefon sallamayı algılar: eşik üstü "vuruş"lar (aralarında en az 120 ms) windowMs içinde `hits` sayısına ulaşınca bir kez true.
export function createShakeDetector({ threshold = 14, hits = 3, windowMs = 900 } = {}) {
  let times = [], last = -Infinity, fired = false;
  return {
    push(mag, tMs) {
      if (fired || mag < threshold || tMs - last < 120) return false;
      last = tMs;
      times = times.filter((t) => tMs - t <= windowMs); times.push(tMs);
      if (times.length >= hits) { fired = true; return true; }
      return false;
    },
    reset() { times = []; last = -Infinity; fired = false; },
  };
}
