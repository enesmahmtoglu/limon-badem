// Mikrofon RMS değerlerinden "üfleme" algılar: eşik üstünde holdMs kadar kesintisiz kalırsa bir kez true döner.
export function createBlowDetector({ threshold = 0.18, holdMs = 350 } = {}) {
  let since = null, fired = false;
  return {
    push(rms, tMs) {
      if (rms < threshold) { since = null; fired = false; return false; }
      if (since === null) since = tMs;
      if (!fired && tMs - since >= holdMs) { fired = true; return true; }
      return false;
    },
  };
}
