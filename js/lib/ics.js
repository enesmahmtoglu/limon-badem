export const MAPS_URL = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Süreyyapaşa Marmaray İstasyonu').replace(/%20/g, '+');

export function buildIcs() {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Limon & Badem//TR',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    'UID:limon-badem-20261205@limon-badem',
    'DTSTAMP:20261204T180000Z',
    'DTSTART:20261205T090000Z',
    'DTEND:20261205T120000Z',
    'SUMMARY:Limon & Badem ile buluşma 🤍',
    'LOCATION:Süreyyapaşa Marmaray İstasyonu\\, Maltepe/İstanbul',
    'DESCRIPTION:Seni oradan alacağım. Gerisi sürpriz 🤍',
    'BEGIN:VALARM',
    'TRIGGER:-PT1H',
    'ACTION:DISPLAY',
    'DESCRIPTION:Bir saat sonra buluşuyoruz 🤍',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n') + '\r\n';
}

export function downloadIcs(doc = document) {
  const blob = new Blob([buildIcs()], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = doc.createElement('a');
  a.href = url; a.download = 'bulusma.ics';
  doc.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
