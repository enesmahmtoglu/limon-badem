import * as THREE from 'three';
import { createDecor } from '../3d/susler.js';
import { PALET } from '../3d/efektler.js';

export function createHazirlikScene(ctx) {
  const decor = createDecor(ctx.world);
  let now = 0, glow = 0, glowTarget = 0, celebrated = false;
  const sky = ctx.world.sky.uniforms.uGlow;

  function light(i) {
    if (!decor.lightUp(i, now)) return;
    ctx.ses.play('shimmer');
    const L = decor.lights[i];
    // balon karakterlerin yanından yükselir
    const from = new THREE.Vector3((Math.random() - .5) * 2.4, .5, .6 + Math.random() * .6);
    ctx.fx.balloon(from, PALET[i % PALET.length]);
    ctx.badem.setLook(L.pine.position.clone().setY(1.6));
    if (decor.allLit() && !celebrated) {
      celebrated = true; glowTarget = 1;
      decor.bunting.visible = true;
      setTimeout(() => { ctx.limon.celebrate(); ctx.badem.celebrate(); ctx.ses.play('pop'); }, 500);
      ctx.ui.setLines({ title: ctx.metin.hazirlik.title, sub: ctx.METIN.ui.hepsiYandi, hint: 'devam etmek için dokun' });
    }
  }

  return {
    id: 'hazirlik',
    get tapAdvances() { return decor.allLit(); },
    async enter() {
      const { ui, rig, limon, badem, metin } = ctx;
      ui.setLines(metin.hazirlik, { delay: 400 });
      limon.setLook(decor.lights[3].pine.position.clone().setY(2));
      badem.hold(false);
      await rig.goTo('hazirlik', 2.4);
    },
    async exit() { ctx.ui.clear(); ctx.limon.setLook(null); ctx.badem.setLook(null); },
    onTap(raycaster) {
      if (decor.allLit()) return false;
      const i = decor.hitIndex(raycaster);
      light(i >= 0 && !decor.lights[i].lit ? i : decor.nextUnlit());
      return true;
    },
    update(t, dt) {
      now = t;
      decor.update(t);
      glow += (glowTarget - glow) * Math.min(1, dt * 1.5);
      sky.value = glow * (.75 + .25 * Math.sin(t * .8));
    },
  };
}
