import * as THREE from 'three';
import { createPikap } from '../3d/pikap.js';
import { createSpotify } from '../spotify.js';

// Şarkılarımız: karın üstünde bir pikap, altta üç Spotify oynatıcısı.
// Bir Spotify şarkısı çalarken ana şarkı yavaşça susar, durunca yavaşça geri gelir.
export function createSarkilarScene(ctx) {
  const pikap = createPikap();
  const P = new THREE.Vector3(.2, 0, 1.05);
  pikap.group.position.set(P.x, ctx.world.hillH(P.x, P.z) + .32, P.z);
  pikap.group.rotation.y = -.18;
  // pikabın durduğu küçük ahşap sandık
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.15, .34, .86),
    new THREE.MeshStandardMaterial({ color: '#a8754e', roughness: .85, emissive: '#2a1608' }));
  crate.position.y = -.17; crate.castShadow = true; crate.receiveShadow = true; pikap.group.add(crate);
  ctx.world.scene.add(pikap.group);

  let active = false, playing = false, beat = 0, who = 0;
  const spotify = createSpotify(document.getElementById('sarkilar'), ctx.METIN.sarkilar, {
    ui: ctx.METIN.sarkiUi, startDelayMs: 8000,
    onPlaying(on) {
      if (on && !active) { spotify.pauseAll(); return; }   // sahneden çıktıktan sonra başlayan şarkı (arabellek) hemen durur
      playing = on && active;
      pikap.setPlaying(playing);
      ctx.ses.music.spotify(playing);
    },
  });
  const look = P.clone().setY(.5);

  return {
    id: 'sarkilar',
    spotify, pikap,
    async enter() {
      const { ui, rig, limon, badem, metin } = ctx;
      active = true; spotify.load();
      if (spotify.playing) { playing = true; pikap.setPlaying(true); ctx.ses.music.spotify(true); }
      pikap.group.visible = true;
      limon.setLook(look); badem.setLook(look);
      ui.setLines(metin.sarkilar, { delay: 500 });
      setTimeout(() => { if (active) spotify.show(); }, 900);
      await rig.goTo('sarkilar', 2.2);
    },
    async exit() {
      active = false;
      spotify.pauseAll(); spotify.hide();
      playing = false; pikap.setPlaying(false); ctx.ses.music.spotify(false);
      ctx.ui.clear(); ctx.limon.setLook(null); ctx.badem.setLook(null);
      await new Promise((r) => setTimeout(r, 300));
      pikap.group.visible = false;
    },
    update(t, dt) {
      pikap.update(t, dt);
      // müzik çalarken Limon ile Badem sırayla ritme zıplar
      if (playing) { beat -= dt; if (beat <= 0) { beat = 2.2 + Math.random(); (who++ % 2 ? ctx.badem : ctx.limon).celebrate(); } }
    },
  };
}
