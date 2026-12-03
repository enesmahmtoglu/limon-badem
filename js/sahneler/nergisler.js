import * as THREE from 'three';
import { createDaffodils } from '../3d/nergis.js';

// Nergisler: İpek'in en sevdiği çiçekler karın içinden dalga dalga açar, ekranın her yanını doldurur.
// İlk üç dokunuş dokunulan yerde yeni bir demet açar; sonra dokunuş sahneyi ilerletir.
const ADET = { 18: 220, 12: 140, 7: 80 };
const DEMET = 3;

export function createNergislerScene(ctx) {
  const garden = createDaffodils(ctx.world, { count: ADET[ctx.world.tier.fur] ?? 140 });
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  let taps = 0, active = false, gen = 0;

  const yanina = (c, dx, dz) => c.group.position.clone().add(new THREE.Vector3(dx, 0, dz));

  return {
    id: 'nergisler',
    get tapAdvances() { return taps >= DEMET; },
    async enter() {
      const { ui, rig, limon, badem, metin, world } = ctx;
      const my = ++gen; active = true; taps = 0;
      const shot = rig.shots.nergisler;
      // kadrajı kameranın varacağı yerden planla
      const cam = new THREE.PerspectiveCamera(world.camera.fov, world.camera.aspect, .1, 100);
      cam.position.copy(shot.pos); cam.lookAt(shot.look);
      garden.plantAround(cam, [
        { x: limon.group.position.x, z: limon.group.position.z, r: .75 },
        { x: badem.group.position.x, z: badem.group.position.z, r: .75 },
      ]);
      limon.setLook(null); badem.setLook(null);
      const moving = rig.goTo('nergisler', 2.4);
      setTimeout(() => {
        if (my !== gen) return;
        garden.bloomAll(); ctx.ses.play('shimmer');
      }, 500);
      // Limon ile Badem'in yanında birer küçük demet
      setTimeout(() => {
        if (my !== gen) return;
        garden.bloomAt(yanina(limon, .45, .5), 3); garden.bloomAt(yanina(badem, -.1, .6), 3);
        limon.celebrate(); badem.celebrate(); ctx.ses.play('pop');
      }, 2600);
      ui.setLines({ ...metin.nergisler, hint: '' }, { delay: 1400 });
      setTimeout(() => { if (my === gen) ui.hint(metin.nergisler.hint); }, 4200);
      await moving;
    },
    async exit() {
      gen++; active = false;
      garden.closeAll();
      ctx.ui.clear();
    },
    onTap(raycaster) {
      if (taps >= DEMET) return false;
      if (!raycaster.ray.intersectPlane(ground, hit)) return true;
      hit.y = ctx.world.hillH(hit.x, hit.z);
      garden.bloomAt(hit, 6); ctx.ses.play('shimmer');
      if (++taps >= DEMET) ctx.ui.hint('devam etmek için dokun');
      return true;
    },
    update(t, dt) { garden.update(t, dt); },
    garden,
  };
}
