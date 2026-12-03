import * as THREE from 'three';
import { createCake } from '../3d/pasta.js';
import { createBlowDetector } from '../lib/ufleme.js';

export function createPastaScene(ctx) {
  const cake = createCake(ctx.world);
  cake.group.position.set(.25, 0, 1.35);
  ctx.world.scene.add(cake.group);
  const micBtn = document.getElementById('mikrofon');
  let stream = null, analyser = null, buf = null, detector = createBlowDetector(), done = false, active = false;

  function finish() {
    if (done) return; done = true;
    stopMic(); micBtn.classList.add('gizli');
    const { fx, limon, badem, ui, metin, ses } = ctx;
    setTimeout(() => {
      fx.fireworks(6, 3500); fx.confetti(new THREE.Vector3(.25, 1, 1.4), 220);
      limon.celebrate(); badem.celebrate(); ses.play('shimmer');
      ui.setLines({ title: metin.pasta.bitti, sub: 'Bugün senin günün 🤍', hint: 'devam etmek için dokun' });
    }, 500);
  }
  function blowOut(i) { if (cake.extinguish(i)) { ctx.ses.play('blow'); if (cake.allOut()) finish(); } }

  async function startMic() {
    micBtn.classList.add('gizli');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('mikrofon yok');
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (done || !active) { stream.getTracks().forEach((t) => t.stop()); stream = null; return; }   // izin beklenirken sahne bitti
      const ac = ctx.ses.context || new (window.AudioContext || window.webkitAudioContext)();
      const src = ac.createMediaStreamSource(stream);
      analyser = ac.createAnalyser(); analyser.fftSize = 1024; buf = new Float32Array(analyser.fftSize);
      src.connect(analyser);
      ctx.ui.hint('mumlara doğru üfle 🌬️');
    } catch {
      ctx.ui.hint(ctx.METIN.ui.mikrofonYok);
    }
  }
  function stopMic() { stream?.getTracks().forEach((t) => t.stop()); stream = null; analyser = null; }
  micBtn.textContent = '🎂 ' + ctx.METIN.ui.mikrofon;
  micBtn.addEventListener('click', (e) => { e.stopPropagation(); startMic(); });

  return {
    id: 'pasta',
    get tapAdvances() { return done; },
    async enter() {
      const { ui, rig, limon, badem, metin } = ctx;
      active = true;
      cake.group.visible = true;
      const look = cake.group.position.clone().setY(.8);
      limon.setLook(look); badem.setLook(look);
      if (!done) {
        ui.setLines({ title: metin.pasta.title, sub: metin.pasta.sub, hint: '' }, { delay: 1800 });
        await (ctx.skipIntro ? rig.goTo('pasta', 1.5) : rig.intro('pasta'));
        micBtn.classList.remove('gizli');
        ui.hint('ya da mumlara dokun');
      } else {
        ui.setLines({ title: metin.pasta.bitti, sub: 'Bugün senin günün 🤍', hint: 'devam etmek için dokun' }, { delay: 300 });
        await rig.goTo('pasta', 2);
      }
    },
    async exit() {
      active = false;
      stopMic(); micBtn.classList.add('gizli'); ctx.ui.clear();
      ctx.limon.setLook(null); ctx.badem.setLook(null);
    },
    onTap(raycaster) {
      if (done) return false;
      const i = cake.hitIndex(raycaster);
      if (i >= 0) blowOut(i);
      return true;
    },
    update(t, dt, isCurrent) {
      cake.update(t, dt, ctx.world.camera);
      // pasta kendi sahnesinde ve hemen ardından gelen karşılamada görünür kalır
      cake.group.visible = active || ctx.flow?.current?.id === 'karsilama';
      if (analyser && !done) {
        analyser.getFloatTimeDomainData(buf);
        let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
        if (detector.push(Math.sqrt(s / buf.length), performance.now())) { blowOut(); blowOut(); }
      }
    },
  };
}
