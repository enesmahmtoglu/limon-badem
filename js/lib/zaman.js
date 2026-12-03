// Tüm hesaplar UTC anları üzerinden — telefonun saat dilimi sonucu etkilemez.
// İstanbul = UTC+3 (yaz saati yok).
export const BULUSMA = Date.UTC(2026, 11, 5, 9, 0, 0);            // 5 Aralık 12:00 İstanbul
export const DOGUMGUNU_BASLA = Date.UTC(2026, 11, 4, 21, 0, 0);   // 5 Aralık 00:00 İstanbul
export const DOGUMGUNU_BITIS = Date.UTC(2026, 11, 5, 21, 0, 0);   // 6 Aralık 00:00 İstanbul
const MODLAR = ['yarin', 'dogumgunu', 'hatira'];

export function getMode(nowMs, override = null) {
  if (override && MODLAR.includes(override)) return override;
  if (nowMs < DOGUMGUNU_BASLA) return 'yarin';
  if (nowMs < DOGUMGUNU_BITIS) return 'dogumgunu';
  return 'hatira';
}

export function countdownParts(nowMs) {
  const kalan = BULUSMA - nowMs;
  if (kalan <= 0) return { gun: 0, saat: 0, dakika: 0, saniye: 0, bitti: true };
  const s = Math.floor(kalan / 1000);
  return { gun: Math.floor(s / 86400), saat: Math.floor(s / 3600) % 24, dakika: Math.floor(s / 60) % 60, saniye: s % 60, bitti: false };
}

const iki = (n) => String(n).padStart(2, '0');
export function formatCountdownTR(p) {
  if (p.bitti) return 'Şu an! 🤍';
  return `${p.gun > 0 ? p.gun + ' gün ' : ''}${iki(p.saat)} saat ${iki(p.dakika)} dakika ${iki(p.saniye)} saniye`;
}
