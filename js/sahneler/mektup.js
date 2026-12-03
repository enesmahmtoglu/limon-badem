import * as THREE from 'three';
import { createEnvelope } from '../3d/zarf.js';

export function createMektupScene(ctx) {
  const env = createEnvelope(ctx.world, { variant: 'mektup' });
  // zarf Badem'in patileri arasında
  ctx.badem.group.add(env.group);
  env.group.position.set(0, .82, .5); env.group.rotation.set(-.15, 0, .06);
  const box = document.getElementById('mektup');
  let state = 'idle', pop = 0, gen = 0;
  const paras = ctx.METIN.mektup[ctx.mode === 'yarin' ? 'yarin' : 'dogumgunu'];

  async function openLetter() {
    if (state !== 'bekliyor') return;
    const my = gen;
    state = 'aciliyor';
    ctx.ses.play('whoosh');
    ctx.ui.clear();
    await env.open();
    if (my !== gen) return;            // bu arada sahneden çıkıldı
    ctx.ses.music.duck(true);
    await new Promise((r) => setTimeout(r, 200));
    if (my !== gen) return;
    await ctx.ui.showLetter(paras);
    if (my !== gen) return;
    // Hızlandırma dokunuşunun click'i bu okundu durumunu görmesin: bir sonraki görev döngüsünde aç.
    setTimeout(() => { if (my !== gen) return; state = 'okundu'; ctx.ui.hint('devam etmek için dokun'); }, 450);
  }
  const onBoxTap = () => { if (state === 'okundu') ctx.flow.next(); };

  return {
    id: 'mektup',
    get tapAdvances() { return false; },
    async enter() {
      const { ui, rig, badem, limon, metin, world } = ctx;
      gen++; env.reset(); env.show(true); pop = 0;
      badem.hold(true);
      badem.setLook(world.camera.position);
      limon.setLook(badem.head.getWorldPosition(new THREE.Vector3()));
      ui.setLines(metin.mektup, { delay: 600 });
      await rig.goTo('mektup', 2.2);
      state = 'bekliyor';
      box.addEventListener('click', onBoxTap);
    },
    async exit() {
      gen++; state = 'idle';
      box.removeEventListener('click', onBoxTap);
      ctx.ui.hideLetter(); ctx.ui.clear(); ctx.ses.music.duck(false);
      ctx.badem.hold(false); ctx.badem.setLook(null); ctx.limon.setLook(null);
      env.show(false);
    },
    onTap(raycaster) {
      if (state === 'bekliyor') { openLetter(); return true; }
      return true;   // mektup açılırken/okunurken sahne dokunuşla atlamaz
    },
    update(t, dt) {
      env.update(t, dt);
      if (env.group.visible) {
        pop = Math.min(1, pop + dt * 2.5);
        const s = pop < 1 ? Math.sin(pop * Math.PI * .5) * (1 + Math.sin(pop * Math.PI) * .15) : 1;
        env.group.scale.setScalar(Math.max(.001, s));
        if (state === 'bekliyor') env.group.rotation.z = .06 + Math.sin(t * 5) * .05;
      }
    },
  };
}
