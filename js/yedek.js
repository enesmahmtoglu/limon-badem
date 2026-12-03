import { METIN } from './metinler.js';
import { createUI, zengin } from './ui.js';
import { getMode, countdownParts, formatCountdownTR, BULUSMA } from './lib/zaman.js';
import { MAPS_URL, downloadIcs } from './lib/ics.js';

// WebGL olmayan cihazlar için: başlık, fotoğraflar, mektup ve davetiye — hepsi tek sayfada.
export function renderYedek() {
  const mode = getMode(Date.now(), new URLSearchParams(location.search).get('mod'));
  const ui = createUI(METIN);
  document.documentElement.classList.add('yedek'); document.body.classList.add('yedek');
  document.getElementById('sahne').style.display = 'none';
  document.getElementById('yukleme').classList.add('bitti');
  for (const id of ['yazi', 'ipucu', 'geri', 'ses', 'mikrofon']) document.getElementById(id).style.display = 'none';

  const sayfa = document.createElement('main'); sayfa.className = 'yedek-sayfa';
  const baslik = mode === 'yarin' ? 'İpek…' : 'İyi ki doğdun İpek';
  sayfa.innerHTML = `<h1>${baslik}</h1>
    <div class="yedek-fotolar">${METIN.fotolar.map((f) => `<figure><img src="${f.dosya}" alt="${f.baslik}" loading="lazy"><figcaption>${f.baslik}</figcaption></figure>`).join('')}</div>
    <section class="yedek-bolum yedek-sarkilar"><h2>${METIN.yarin.sarkilar.title}</h2>
      <ul>${METIN.sarkilar.map((s) => `<li><a href="https://open.spotify.com/track/${s.id}" target="_blank" rel="noopener"><b>${s.ad}</b><span>${s.sanatci}</span><i>${METIN.sarkiUi.ac}</i></a></li>`).join('')}</ul></section>
    <section class="yedek-bolum yedek-nergis"><h2>${METIN.yarin.nergisler.title}</h2><p>${METIN.yarin.nergisler.sub}</p>
      <div class="nergis-dizi" aria-hidden="true">${Array.from({ length: 15 }, (_, i) => `<span style="--i:${i}">🌼</span>`).join('')}</div></section>`;
  document.body.appendChild(sayfa);

  const mektup = document.getElementById('mektup'), kart = document.getElementById('kart');
  const paras = METIN.mektup[mode === 'yarin' ? 'yarin' : 'dogumgunu'];
  mektup.querySelector('.icerik').innerHTML = paras.map((p, i) => `<p class="gorunur ${i >= paras.length - 2 ? 'imza' : ''}">${zengin(p)}</p>`).join('');
  mektup.classList.remove('gizli');
  sayfa.appendChild(mektup);

  ui.showCard({ kart: METIN.kart, mapsUrl: MAPS_URL, onIcs: () => downloadIcs() });
  sayfa.appendChild(kart);
  const tick = () => {
    const now = Date.now();
    ui.setCountdown(mode === 'hatira' ? METIN.kart.hatira : (mode === 'dogumgunu' && now < BULUSMA ? METIN.kart.bugun : '') + formatCountdownTR(countdownParts(now)));
  };
  tick(); setInterval(tick, 1000);
}
