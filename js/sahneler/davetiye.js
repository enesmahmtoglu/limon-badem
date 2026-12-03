import * as THREE from 'three';
import { createEnvelope } from '../3d/zarf.js';
import { countdownParts, formatCountdownTR, BULUSMA } from '../lib/zaman.js';
import { MAPS_URL, downloadIcs } from '../lib/ics.js';

const START = new THREE.Vector3(-2.1, 0, 1.4), END = new THREE.Vector3(.2, 0, 2.0);

export function createDavetiyeScene(ctx) {
  const env = createEnvelope(ctx.world, { variant: 'davet' });
  ctx.world.scene.add(env.group);
  const H = .86;
  // kar üstünde bıraktığı iz
  const groove = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.1), new THREE.MeshStandardMaterial({ color: '#b9c6dc', roughness: 1, transparent: true, opacity: .55 }));
  groove.rotation.x = -Math.PI / 2; groove.position.y = .012; groove.visible = false; ctx.world.scene.add(groove);
  const cardBox = document.getElementById('kart');
  let state = 'idle', slide = 0, timer = null, gen = 0;
  const limonHome = new THREE.Vector3();

  function countdownText() {
    const now = Date.now(), k = ctx.METIN.kart;
    if (ctx.mode === 'hatira') return k.hatira;
    const txt = formatCountdownTR(countdownParts(now));
    return ctx.mode === 'dogumgunu' && now < BULUSMA ? k.bugun + txt : txt;
  }
  function showCard() {
    ctx.ui.showCard({ kart: ctx.METIN.kart, mapsUrl: MAPS_URL, onIcs: () => downloadIcs() });
    ctx.ui.setCountdown(countdownText());
    clearInterval(timer); timer = setInterval(() => ctx.ui.setCountdown(countdownText()), 1000);
  }
  const onCardSky = (e) => {
    if (e.target === cardBox) { ctx.fx.fireworks(3, 1500); ctx.limon.celebrate(); ctx.badem.celebrate(); }
  };

  async function reveal() {
    if (state !== 'bekliyor') return;
    const my = gen;
    state = 'aciliyor';
    const { ui, ses, fx, limon, badem } = ctx;
    ui.clear(); ses.play('crack');
    await env.crackSeal();
    if (my !== gen) return;           // bu arada sahneden çıkıldı
    ses.play('whoosh');
    await env.open();
    if (my !== gen) return;
    ses.play('shimmer');
    fx.fireworks(7, 4500);
    fx.confetti(env.group.position.clone().add(new THREE.Vector3(0, 1, 0)), 260);
    limon.celebrate(); badem.celebrate();
    let n = 0; const loop = setInterval(() => { if (++n > 3 || state !== 'aciliyor') return clearInterval(loop); limon.celebrate(); badem.celebrate(); }, 1100);
    await new Promise((r) => setTimeout(r, 1800));
    if (my !== gen) return;
    state = 'acik';
    showCard();
  }

  return {
    id: 'davetiye',
    tapAdvances: false,
    async enter() {
      const { ui, rig, limon, metin } = ctx;
      gen++; env.reset(); env.show(true); env.group.scale.setScalar(.85);
      slide = 0; state = 'geliyor';
      limonHome.copy(limon.group.position);
      env.group.position.copy(START); env.group.position.y = H * .85 / 2 + .02; env.group.rotation.set(-.22, .35, 0);
      groove.visible = true;
      ui.setLines(metin.davetiye, { delay: 900 });
      ctx.badem.setLook(END.clone().setY(.6));
      cardBox.addEventListener('click', onCardSky);
      await rig.goTo('davetiye', 2.4);
    },
    async exit() {
      gen++; state = 'idle'; clearInterval(timer);
      cardBox.removeEventListener('click', onCardSky);
      ctx.ui.hideCard(); ctx.ui.clear();
      env.show(false); groove.visible = false;
      ctx.limon.group.position.copy(limonHome); ctx.badem.setLook(null); ctx.limon.setLook(null);
    },
    onTap(raycaster) {
      if (state === 'bekliyor') { reveal(); return true; }
      return true;
    },
    update(t, dt) {
      env.update(t, dt);
      if (state === 'geliyor') {
        slide = Math.min(1, slide + dt / 2.6);
        const k = slide < .5 ? 2 * slide * slide : 1 - Math.pow(-2 * slide + 2, 2) / 2;
        env.group.position.lerpVectors(START, END, k); env.group.position.y = H * .85 / 2 + .02;
        env.group.rotation.y = .35 * (1 - k);
        // Limon zarfı arkadan iter: zarfın sol-arkasında, itme ritmiyle
        const L = ctx.limon.group;
        L.position.set(env.group.position.x - 1.4, 0, env.group.position.z - .8);
        L.rotation.y = .9;
        ctx.limon.setLook(env.group.position.clone().setY(.6));
        L.position.y = Math.abs(Math.sin(t * 9)) * .05 * (1 - k);
        const len = START.distanceTo(env.group.position);
        groove.scale.set(Math.max(.01, len), 1, 1);
        groove.position.set((START.x + env.group.position.x) / 2, .012, (START.z + env.group.position.z) / 2);
        groove.rotation.z = -Math.atan2(END.z - START.z, END.x - START.x);
        if (slide >= 1) { state = 'bekliyor'; ctx.limon.celebrate(); ctx.ui.hint(ctx.metin.davetiye.hint); }
      } else if (state !== 'idle' && ctx.limon.group.position.distanceTo(limonHome) > .01) {
        ctx.limon.group.position.lerp(limonHome, Math.min(1, dt * 2));
        ctx.limon.group.rotation.y += (-.4 - ctx.limon.group.rotation.y) * Math.min(1, dt * 2);
      }
    },
  };
}
