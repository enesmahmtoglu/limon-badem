// Spotify küçük oynatıcıları (iFrame API). Biri çalınca diğerleri durur; "çalıyor mu" bilgisi onPlaying ile dışarı verilir.
// API yüklenemezse (internet yok / engellendi) şarkı adları + "Spotify'da aç" bağlantıları gösterilir.
const API = 'https://open.spotify.com/embed/iframe-api/v1';
const trackUrl = (id) => `https://open.spotify.com/track/${id}`;

let apiPromise = null;
function loadApi(timeoutMs) {
  if (!apiPromise) {
    apiPromise = new Promise((resolve) => {
      const done = (api) => resolve(api);
      const prev = window.onSpotifyIframeApiReady;
      window.onSpotifyIframeApiReady = (api) => { prev?.(api); done(api); };
      const s = document.createElement('script'); s.src = API; s.async = true;
      s.onerror = () => done(null);
      document.head.appendChild(s);
      setTimeout(() => done(null), timeoutMs);
    });
  }
  return apiPromise;
}

export function createSpotify(root, sarkilar, { ui, onPlaying = () => {}, timeoutMs = 6000, startDelayMs = 0 } = {}) {
  const liste = root.querySelector('.sarki-liste');
  const not = root.querySelector('.sarki-not');
  not.textContent = ui.not;
  const playing = new Map();          // index → çalıyor mu
  const controllers = [];
  let lastAny = false;

  const satirlar = sarkilar.map((s, i) => {
    const li = document.createElement('li'); li.className = 'sarki';
    li.innerHTML = `<div class="sarki-cerceve"><div class="sarki-yuva"></div>
        <div class="sarki-yedek"><b></b><span></span></div></div>
      <a class="sarki-ac" target="_blank" rel="noopener"></a>`;
    li.querySelector('.sarki-yedek b').textContent = s.ad;
    li.querySelector('.sarki-yedek span').textContent = s.sanatci;
    const a = li.querySelector('.sarki-ac'); a.href = trackUrl(s.id); a.textContent = ui.ac;
    liste.appendChild(li);
    return li;
  });

  function emit() {
    const any = [...playing.values()].some(Boolean);
    if (any !== lastAny) { lastAny = any; onPlaying(any); }
  }

  // 3D sahne yüklenirken bant genişliğini paylaşmasın: biraz bekle ya da sahneye girilince hemen başla
  let kick; const started = new Promise((r) => { kick = r; }); setTimeout(() => kick(), startDelayMs);
  const ready = started.then(() => loadApi(timeoutMs)).then((api) => {
    if (!api) { root.classList.add('yedekli'); return false; }
    sarkilar.forEach((s, i) => {
      const yuva = satirlar[i].querySelector('.sarki-yuva');
      api.createController(yuva, { uri: `spotify:track:${s.id}`, width: '100%', height: 80 }, (c) => {
        controllers[i] = c;
        c.addListener('ready', () => satirlar[i].classList.add('hazir'));
        c.addListener('playback_update', (e) => {
          const d = e?.data || {};
          const ended = d.duration > 0 && d.position >= d.duration - 400;
          const on = !d.isPaused && !ended;
          if (on && !playing.get(i)) controllers.forEach((o, j) => { if (o && j !== i && playing.get(j)) { o.pause(); playing.set(j, false); } });
          playing.set(i, on);
          emit();
        });
      });
    });
    return true;
  });

  return {
    ready, controllers,
    load() { kick(); },
    get playing() { return lastAny; },
    show() { root.classList.remove('gizli'); },
    hide() { root.classList.add('gizli'); },
    pauseAll() {
      // arabellek dolarken 'duraklatılmış' görünen ama birazdan başlayacak olanlar da dahil, hepsini durdur
      controllers.forEach((c, i) => { try { c?.pause(); } catch { /* yok say */ } playing.set(i, false); });
      emit();
    },
  };
}
