export const TIERS = {
  yuksek: { pr: 2, fur: 18, snow: 4000, shadow: 2048, bloom: true },
  orta: { pr: 1.75, fur: 12, snow: 1800, shadow: 1024, bloom: true },
  dusuk: { pr: 1.25, fur: 7, snow: 900, shadow: 512, bloom: false },
};
const SIRA = ['yuksek', 'orta', 'dusuk'];

export function pickTier({ isMobile, dpr, cores }) {
  if (!isMobile) return 'yuksek';
  return cores >= 6 ? 'orta' : 'dusuk';
}

// Açılıştaki ilk 3 sn yok sayılır; 1.5 sn'lik pencerelerde ortalama fps art arda iki kez 42'nin altındaysa bir kademe düşer.
export function createAdaptiveQuality({ start, onChange }) {
  let elapsed = 0, winT = 0, winN = 0, slow = 0;
  const q = {
    tier: start,
    sample(dt) {
      elapsed += dt;
      if (elapsed < 3) return;
      winT += dt; winN++;
      if (winT < 1.5) return;
      slow = winN / winT < 42 ? slow + 1 : 0;
      winT = 0; winN = 0;
      if (slow >= 2) {
        slow = 0;
        const i = SIRA.indexOf(q.tier);
        if (i < SIRA.length - 1) { q.tier = SIRA[i + 1]; onChange(q.tier); }
      }
    },
  };
  return q;
}
