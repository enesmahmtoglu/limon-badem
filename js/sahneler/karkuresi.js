import * as THREE from 'three';
import { createGlobe } from '../3d/karkuresi.js';
import { createShakeDetector } from '../lib/salla.js';

// Kar küresi: kamera geri çekilir, bütün dünyanın bir kar küresinin içinde olduğu ortaya çıkar.
// Telefonu sallayınca (ya da hızlı kaydırma / üç hızlı dokunuş) kar fırtınası kopar, kar inince mesaj belirir.
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function createKarkuresiScene(ctx) {
  const globe = createGlobe(ctx.world);
  const perde = document.getElementById('perde');
  const yazi = document.getElementById('kure-yazi');
  yazi.textContent = ctx.METIN.kureMesaj;
  const detector = createShakeDetector({ threshold: 12 });
  let state = 'idle', gen = 0, storm = 0, stormT = -1, canAdvanceAt = Infinity, dragSum = 0, dragT = 0, taps = [];
  const off = new THREE.Vector3();

  const onMotion = (e) => {
    if (state !== 'bekliyor') return;
    const a = e.acceleration, g = e.accelerationIncludingGravity;
    const mag = a && a.x != null ? Math.hypot(a.x, a.y, a.z) : g && g.x != null ? Math.abs(Math.hypot(g.x, g.y, g.z) - 9.81) : 0;
    if (detector.push(mag, performance.now())) doShake();
  };

  function doShake() {
    if (state !== 'bekliyor') return;
    const my = gen;
    state = 'firtina'; stormT = 0;
    globe.shake(); ctx.ses.play('whoosh'); ctx.ses.play('shimmer');
    ctx.ui.clear();
    try { navigator.vibrate?.(60); } catch { /* yok say */ }
    setTimeout(() => {
      if (my !== gen) return;
      yazi.classList.add('acik');
      ctx.ses.play('shimmer');
      state = 'bitti'; canAdvanceAt = performance.now() + 900;
      setTimeout(() => { if (my === gen) ctx.ui.hint('devam etmek için dokun'); }, 1800);
    }, 4300);
  }

  async function cover(on) { perde.classList.toggle('acik', on); await wait(480); }

  return {
    id: 'karkuresi',
    get tapAdvances() { return state === 'bitti' && performance.now() > canAdvanceAt; },
    async enter() {
      const { ui, rig, world, limon, badem, metin } = ctx;
      const my = ++gen; state = 'giris'; storm = 0; stormT = -1; detector.reset(); taps = []; dragSum = 0;
      yazi.classList.remove('acik');
      ui.clear();
      await cover(true);
      if (my !== gen) return;
      world.setGlobe(true); globe.show(true);
      // yeni shader'ları perde inikken derle; perde kalkınca takılma olmasın
      world.renderer.compile(world.scene, world.camera);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      if (my !== gen) return;
      limon.setLook(world.camera.position); badem.setLook(world.camera.position);
      rig.jump('nergisler');
      perde.classList.remove('acik');
      ui.setLines({ ...metin.karkuresi, hint: '' }, { delay: 3200 });
      await rig.goTo('karkuresi', 5.5);
      if (my !== gen) return;
      state = 'bekliyor';
      ui.hint(metin.karkuresi.hint);
      addEventListener('devicemotion', onMotion);
    },
    async exit() {
      gen++; state = 'idle'; stormT = -1; storm = 0; ctx.world.setStorm(0); globe.setStorm(0);
      removeEventListener('devicemotion', onMotion);
      // mesaj sonraki sahnenin üstünde sönmesin: geçişsiz kapat
      yazi.style.transition = 'none'; yazi.classList.remove('acik'); void yazi.offsetWidth; yazi.style.transition = '';
      ctx.ui.clear();
      ctx.limon.setLook(null); ctx.badem.setLook(null);
      if (ctx.world.globe) {
        await cover(true);
        ctx.world.setGlobe(false); ctx.world.setStorm(0); globe.setStorm(0); globe.show(false);
        ctx.rig.jump('nergisler');
      }
      perde.classList.remove('acik');
    },
    onTap() {
      if (state === 'bitti') return false;
      if (state === 'bekliyor') {
        const now = performance.now(); taps = taps.filter((t) => now - t < 1200); taps.push(now);
        if (taps.length >= 3) doShake();
      }
      return true;
    },
    onDrag(dx) {
      if (state !== 'bekliyor') return;
      const now = performance.now();
      if (now - dragT > 1000) dragSum = 0;
      dragT = now; dragSum += Math.abs(dx);
      if (dragSum > 350) doShake();
    },
    update(t, dt) {
      globe.update(t, dt);
      if (stormT >= 0) {
        stormT += dt;
        // .4 sn'de yüksel, 1.2 sn tut, 3 sn'de yavaşça çök
        storm = stormT < .4 ? stormT / .4 : stormT < 1.6 ? 1 : Math.max(0, 1 - (stormT - 1.6) / 3);
        storm = storm * storm * (3 - 2 * storm);
        if (stormT > 4.6) stormT = -1;
        ctx.world.setStorm(storm); globe.setStorm(storm);
      }
      if (ctx.world.globe) ctx.world.camera.position.add(globe.shakeOffset(off));
    },
  };
}
