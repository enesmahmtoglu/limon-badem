import { createMemories } from '../3d/anilar.js';

export function createAnilarScene(ctx) {
  const mem = createMemories(ctx.world, ctx.METIN.fotolar);
  const center = mem.group.position.clone();
  return {
    id: 'anilar',
    canLeave: () => mem.selected < 0,
    async enter() {
      const { ui, rig, limon, badem, metin } = ctx;
      mem.show(true);
      mem.group.scale.setScalar(.01);
      limon.setLook(center); badem.setLook(center);
      ui.setLines(metin.anilar, { delay: 500 });
      await rig.goTo('anilar', 2.2);
    },
    async exit() {
      ctx.ui.clear(); ctx.ui.photoNote(null);
      ctx.limon.setLook(null); ctx.badem.setLook(null);
      await new Promise((r) => setTimeout(r, 250));
      mem.show(false);
    },
    onBack() {
      if (mem.selected < 0) return false;
      mem.select(-1); ctx.ui.photoNote(null); ctx.ui.setLines(ctx.metin.anilar);
      return true;
    },
    onDrag(dx) { mem.rotateBy(dx); },
    onDragEnd() { mem.release(); },
    onTap(raycaster) {
      const i = mem.hit(raycaster);
      if (mem.selected >= 0 && (i < 0 || i === mem.selected)) {   // açık fotoğrafa ya da boşluğa dokunuş: kapat
        mem.select(-1); ctx.ui.photoNote(null); ctx.ui.setLines(ctx.metin.anilar); return true;
      }
      if (i < 0) return false;
      const was = mem.selected;
      mem.select(i); ctx.ses.play('pop');                          // kapalıyken aç, açıkken diğerine geç
      if (was < 0) ctx.ui.clear();
      ctx.ui.photoNote(ctx.METIN.fotolar[i]);
      return true;
    },
    update(t, dt, active) {
      if (!mem.group.visible) return;
      const s = mem.group.scale.x; mem.group.scale.setScalar(s + ((active ? 1 : 0) - s) * Math.min(1, dt * 3));
      mem.update(t, dt, ctx.world.camera);
    },
  };
}
