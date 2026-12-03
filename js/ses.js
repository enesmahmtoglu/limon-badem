// Müzik: assets/ses/anasarki.mp3 (yoksa sessizce devam). Efektler Web Audio ile üretilir — dosya gerekmez.
import { musicTarget } from './lib/muzik-gecis.js';

const KEY = 'lb-sessiz';
const okuSessiz = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
const yazSessiz = (v) => { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* özel mod */ } };

export function createSes({ src = 'assets/ses/anasarki.mp3' } = {}) {
  let ac = null, master = null, sfxBus = null, musicGain = null, audio = null, musicOk = true, noiseBuf = null;
  let ducked = false, spotify = false, pauseTimer = null;
  // Yumuşak geçiş: hedef sese ~2 sn'de yaklaş (zaman sabiti .6 sn).
  const ramp = () => { if (!musicGain || !musicOk) return; const g = musicGain.gain, now = ac.currentTime;
    g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.setTargetAtTime(musicTarget({ ducked, spotify }), now, .6); };
  const btn = document.getElementById('ses');
  const ses = {
    muted: okuSessiz(),
    get context() { return ac; },
    // hata ayıklama: ana şarkının o anki durumu
    get musicState() { return { gain: musicGain?.gain.value ?? null, paused: audio?.paused ?? null, spotify, ducked, ok: musicOk }; },
    async unlock() {
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        if (ac.state === 'suspended') await ac.resume();
        master = ac.createGain(); master.gain.value = ses.muted ? 0 : 1; master.connect(ac.destination);
        sfxBus = ac.createGain(); sfxBus.gain.value = .55; sfxBus.connect(master);
        noiseBuf = ac.createBuffer(1, ac.sampleRate * 1.5, ac.sampleRate);
        const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      } catch { ac = null; }
    },
    music: {
      start() {
        if (!ac || audio) return;
        audio = new Audio(); audio.loop = true; audio.preload = 'auto'; audio.crossOrigin = 'anonymous';
        audio.addEventListener('error', () => { musicOk = false; }, { once: true });
        audio.src = src;
        try {
          const node = ac.createMediaElementSource(audio);
          musicGain = ac.createGain(); musicGain.gain.value = 0; node.connect(musicGain); musicGain.connect(master);
          audio.play().then(ramp).catch(() => { musicOk = false; });
        } catch { musicOk = false; }
      },
      duck(on) { ducked = !!on; ramp(); },
      // Spotify şarkısı başlayınca ana şarkı yavaşça susar ve durur; Spotify durunca kaldığı yerden yavaşça döner.
      spotify(on) {
        on = !!on; if (on === spotify) return; spotify = on; clearTimeout(pauseTimer);
        if (!audio || !musicOk) return;
        if (on) { ramp(); pauseTimer = setTimeout(() => { if (spotify) audio.pause(); }, 2200); }
        else { audio.play().catch(() => {}); ramp(); }
      },
    },
    toggleMute() {
      ses.muted = !ses.muted; yazSessiz(ses.muted);
      btn.classList.toggle('kapali', ses.muted); btn.setAttribute('aria-label', ses.muted ? 'Sesi aç' : 'Sesi kapat');
      if (master) master.gain.setTargetAtTime(ses.muted ? 0 : 1, ac.currentTime, .05);
    },
    play(name) {
      if (!ac || ses.muted) return;
      const t = ac.currentTime;
      const env = (g, a, peak, dur) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dur); };
      const osc = (type, f0, f1, dur, peak = .3, when = 0) => {
        const o = ac.createOscillator(), g = ac.createGain(); o.type = type;
        o.frequency.setValueAtTime(f0, t + when); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + when + dur * .8);
        g.gain.setValueAtTime(0, t + when); g.gain.linearRampToValueAtTime(peak, t + when + .01); g.gain.exponentialRampToValueAtTime(.0001, t + when + dur);
        o.connect(g); g.connect(sfxBus); o.start(t + when); o.stop(t + when + dur + .05);
      };
      const noise = (freq, q, dur, peak = .4, type = 'bandpass', when = 0) => {
        const s = ac.createBufferSource(); s.buffer = noiseBuf;
        const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
        const g = ac.createGain(); s.connect(f); f.connect(g); g.connect(sfxBus);
        g.gain.setValueAtTime(0, t + when); g.gain.linearRampToValueAtTime(peak, t + when + .005); g.gain.exponentialRampToValueAtTime(.0001, t + when + dur);
        s.start(t + when); s.stop(t + when + dur + .05);
      };
      switch (name) {
        case 'hop': osc('sine', 320, 760, .22, .25); break;
        case 'pop': noise(1400, 3, .09, .5); osc('triangle', 900, 300, .1, .15); break;
        case 'shimmer': [1046.5, 1318.5, 1568, 2093].forEach((f, i) => osc('sine', f, null, .9, .09, i * .07)); break;
        case 'crack': noise(2600, 1.5, .07, .7, 'highpass'); noise(700, 4, .18, .35, 'bandpass', .03); break;
        case 'whoosh': { const s = ac.createBufferSource(); s.buffer = noiseBuf; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
          f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2400, t + .35); const g = ac.createGain(); env(g, .12, .18, .45);
          s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t); s.stop(t + .5); break; }
        case 'firework': osc('sine', 120, 45, .5, .35); for (let i = 0; i < 9; i++) noise(3000 + Math.random() * 3000, 2, .05, .12, 'bandpass', .15 + Math.random() * .7); break;
        case 'splat': noise(500, .8, .25, .55, 'lowpass'); noise(2200, 1.2, .12, .25, 'bandpass', .02); osc('sine', 180, 60, .18, .3); break;
        case 'blow': noise(900, .6, .35, .25, 'lowpass'); break;
        default: break;
      }
    },
  };
  btn.classList.toggle('kapali', ses.muted);
  return ses;
}
