export function createKarsilamaScene(ctx) {
  let first = true;
  return {
    id: 'karsilama',
    async enter() {
      const { rig, ui, limon, badem, metin } = ctx;
      limon.setLook(null); badem.setLook(null);
      if (first && !ctx.skipIntro && ctx.mode === 'yarin') {
        first = false;
        const intro = rig.intro();
        setTimeout(() => { limon.wave(); }, 3600);
        setTimeout(() => { badem.wave(); }, 4300);
        ui.setLines(metin.karsilama, { delay: 2200 });
        await intro;
      } else {
        first = false;
        ui.setLines(metin.karsilama, { delay: 300 });
        await rig.goTo('karsilama', 2);
        limon.wave(); badem.wave();
      }
    },
    async exit() { ctx.ui.clear(); },
    update() {},
  };
}
