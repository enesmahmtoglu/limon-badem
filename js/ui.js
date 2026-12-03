// HTML katmanı: sahne yazıları, ipucu, mektup, davetiye kartı, yükleme ekranı.
const $ = (s) => document.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const zengin = (s) => esc(s).replace(/\*(.+?)\*/g, '<em>$1</em>');

export function createUI(METIN) {
  const yazi = $('#yazi'), baslik = $('#baslik'), alt = $('#alt'), ipucu = $('#ipucu'), ipucuS = ipucu.querySelector('span');
  let lineToken = 0;

  const ui = {
    async setLines({ title = '', sub = '', hint = '' } = {}, { delay = 0 } = {}) {
      const tok = ++lineToken;
      yazi.classList.remove('acik'); ipucu.classList.remove('acik');
      await wait(yazi.dataset.dolu ? 650 : 0);
      if (delay) await wait(delay);
      if (tok !== lineToken) return;
      // sondaki emoji tek başına alt satıra düşmesin
      const NBSP = String.fromCharCode(160);
      const yapis = (t) => t.replace(/ (\p{Extended_Pictographic}\S*)$/u, NBSP + '$1');
      baslik.textContent = yapis(title); alt.textContent = yapis(sub); ipucuS.textContent = hint;
      yazi.dataset.dolu = title || sub ? '1' : '';
      requestAnimationFrame(() => { yazi.classList.add('acik'); });
      if (hint) setTimeout(() => tok === lineToken && ipucu.classList.add('acik'), 1600);
    },
    hint(text) { ipucuS.textContent = text; ipucu.classList.toggle('acik', !!text); },
    clear() { lineToken++; yazi.classList.remove('acik'); ipucu.classList.remove('acik'); yazi.dataset.dolu = ''; },

    // Mektup: paragraflar sırayla belirir; dokunuş hepsini açar. Tümü görününce çözülür.
    showLetter(paras) {
      const box = $('#mektup'), ic = box.querySelector('.icerik');
      ic.innerHTML = paras.map((p, i) => `<p class="${i >= paras.length - 2 ? 'imza' : ''}">${zengin(p)}</p>`).join('');
      box.querySelector('.kagit').scrollTop = 0;
      box.classList.remove('gizli');
      const ps = [...ic.children];
      return new Promise((resolve) => {
        let i = 0, timer;
        const kagit = box.querySelector('.kagit');
        const reveal = () => {
          if (i >= ps.length) { done(); return; }
          ps[i].classList.add('gorunur');
          if (ps[i].offsetTop + ps[i].offsetHeight > kagit.scrollTop + kagit.clientHeight - 10)
            kagit.scrollTo({ top: ps[i].offsetTop - 40, behavior: 'smooth' });
          i++; timer = setTimeout(reveal, i === 1 ? 900 : 1500);
        };
        const skip = () => { clearTimeout(timer); ps.forEach((p) => p.classList.add('gorunur')); i = ps.length; done(); };
        const done = () => { box.removeEventListener('pointerup', onTap); resolve(); };
        let downY = 0;
        const onDown = (e) => { downY = e.clientY; };
        const onTap = (e) => { if (Math.abs(e.clientY - downY) < 10 && i < ps.length) skip(); };
        box.addEventListener('pointerdown', onDown);
        box.addEventListener('pointerup', onTap);
        setTimeout(reveal, 700);
      });
    },
    hideLetter() { $('#mektup').classList.add('gizli'); },

    showCard({ kart, mapsUrl, onIcs }) {
      const box = $('#kart');
      box.querySelector('.kart-ust').textContent = kart.ust;
      box.querySelector('.kart-baslik').textContent = kart.baslik;
      box.querySelector('.kart-tarih').textContent = kart.tarih;
      box.querySelector('.kart-saat').textContent = kart.saat;
      box.querySelector('.kart-yer').textContent = kart.yer;
      box.querySelector('.kart-not').textContent = kart.not;
      box.querySelector('.kart-sonrasi').textContent = kart.sonrasi;
      const h = box.querySelector('.harita'); h.textContent = ' ' + kart.harita; h.href = mapsUrl;
      const t = box.querySelector('.takvim'); t.textContent = ' ' + kart.takvim; t.onclick = (e) => { e.stopPropagation(); onIcs(); };
      h.onclick = (e) => e.stopPropagation();
      box.classList.remove('gizli');
    },
    setCountdown(text) { $('#kart .kart-geri-sayim').textContent = text; },
    hideCard() { $('#kart').classList.add('gizli'); },

    photoNote(foto) {
      const n = $('#foto-not');
      if (!foto) { n.classList.add('gizli'); return; }
      n.querySelector('b').textContent = foto.baslik; n.querySelector('span').textContent = foto.not;
      n.classList.remove('gizli');
    },

    back(visible) { $('#geri').classList.toggle('gizli', !visible); },

    loader: {
      progress(f) { $('#dolum-rect').setAttribute('y', String(100 - Math.round(f * 100))); },
      ready(label) {
        $('.yukleme-yazi').textContent = '';
        const b = $('.basla'); b.textContent = label; b.classList.remove('gizli');
        return new Promise((r) => b.addEventListener('click', r, { once: true }));
      },
      hide() { $('#yukleme').classList.add('bitti'); },
      text(s) { $('.yukleme-yazi').textContent = s; },
    },
  };
  return ui;
}
