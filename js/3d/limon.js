import * as THREE from 'three';
import { glossy } from './tuy.js';
import { blinker, looker, hopper, tube } from './canli.js';

const WHITE = '#dfe6f0';

// Limon: beyaz yavru fok. Kök grubun önü +Z.
export function createLimon(fur) {
  const root = new THREE.Group(); root.name = 'limon';
  const body = new THREE.Group(); root.add(body);
  const sph = new THREE.SphereGeometry(1, 64, 48), small = new THREE.SphereGeometry(1, 32, 20);

  const torso = fur.furry(sph, WHITE, { len: .07, den: 90 });
  torso.scale.set(.8, .56, 1.0); torso.position.set(0, .54, -.2); body.add(torso);
  const rear = fur.furry(sph, WHITE, { len: .065, den: 70, layers: 14 });
  rear.scale.set(.55, .4, .62); rear.position.set(0, .38, -1.0); body.add(rear);

  // kuyruk yüzgeçleri (V şeklinde, hafif kalkık)
  const tailFins = [];
  for (const sx of [-1, 1]) {
    const f = fur.furry(small, WHITE, { len: .035, layers: 10, den: 40 });
    f.scale.set(.3, .08, .2); f.position.set(sx * .2, .3, -1.6); f.rotation.set(-.25, sx * .6, sx * .15);
    body.add(f); tailFins.push(f);
  }
  // ön yüzgeçler
  const fins = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(sx * .55, .22, .3); body.add(pivot);
    const f = fur.furry(small, WHITE, { len: .035, layers: 10, den: 40 });
    f.scale.set(.36, .1, .2); f.position.set(sx * .22, -.05, .05); f.rotation.set(0, sx * -.5, 0);
    pivot.add(f); pivot.userData.sx = sx; fins.push(pivot);
  }

  // kafa
  const head = new THREE.Group(); head.position.set(0, .95, .55); root.add(head);
  const HR = .56;
  const hg = fur.furry(new THREE.SphereGeometry(HR, 64, 48), WHITE, { len: .07, den: 60 });
  hg.scale.set(1, .94, .96); head.add(hg);
  const onHead = (x, y, z, ex = 0) => new THREE.Vector3(x, y, z).normalize().multiplyScalar(HR + ex);

  const eyes = [];
  const eyeM = glossy('#050505');
  for (const sx of [-1, 1]) {
    const eg = new THREE.Group();
    const e = new THREE.Mesh(new THREE.SphereGeometry(.1, 32, 24), eyeM); e.scale.z = .62; eg.add(e);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(.026, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.6) }));
    hl.position.set(.032, .04, .06); eg.add(hl);
    const hl2 = new THREE.Mesh(new THREE.SphereGeometry(.012, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 1.2, 1.2) }));
    hl2.position.set(-.03, -.035, .062); eg.add(hl2);
    eg.position.copy(onHead(sx * .4, .2, .9, .072)); eg.lookAt(eg.position.clone().multiplyScalar(2));
    head.add(eg); eyes.push(eg);
    // gri kaş tutamı
    const brow = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 8), new THREE.MeshBasicMaterial({ color: '#aab4c2', transparent: true, opacity: .6, depthWrite: false }));
    brow.scale.set(1.5, .32, .3); brow.position.copy(onHead(sx * .37, .47, .8, .075)); brow.rotation.z = sx * -.45; head.add(brow);
    // pembe yanak
    const b = new THREE.Mesh(new THREE.CircleGeometry(.075, 24), new THREE.MeshBasicMaterial({ color: '#ffb3c2', transparent: true, opacity: .42, depthWrite: false }));
    b.position.copy(onHead(sx * .62, -.12, .78, .08)); b.lookAt(b.position.clone().multiplyScalar(2)); b.scale.y = .65; head.add(b);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.072, 24, 16), glossy('#0d0d0d'));
  nose.scale.set(1.15, .82, .7); nose.position.copy(onHead(0, -.08, 1, .085)); head.add(nose);
  const mouth = tube([[-.045, 0, 0], [-.02, -.022, .008], [0, -.012, .01], [.02, -.022, .008], [.045, 0, 0]], .0055, '#5a5a5a');
  mouth.position.copy(onHead(0, -.3, .95, .08)); head.add(mouth);
  const wM = new THREE.LineBasicMaterial({ color: '#7d8794', transparent: true, opacity: .75 });
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) {
    const a = onHead(sx * .14, -.16 - k * .03, 1, .07);
    head.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, a.clone().add(new THREE.Vector3(sx * .34, .05 - k * .06, -.08))]), wM));
  }

  const blink = blinker(eyes, 2.4, 3);
  const look = looker(head, root, { yaw: .45, pitch: .22 });
  const hop = hopper(root, { dur: .9, height: .7 });
  let happyT = -10, waveT = -10;
  const ray = [];

  return {
    group: root, head,
    celebrate() { hop.start(); happyT = performance.now() / 1000; },
    wave() { waveT = performance.now() / 1000; },
    stopHop() { hop.stop(); },
    get hopping() { return hop.active; },
    setLook(v) { look.set(v); },
    hitTest(raycaster) { ray.length = 0; return raycaster.intersectObject(root, true, ray).length > 0; },
    update(t, dt, pointer) {
      const now = performance.now() / 1000;
      const br = Math.sin(t * 2.1) * .018;
      body.scale.set(1 + br * .5, 1 + br, 1);
      const happy = now - happyT < 1.6, waving = now - waveT < 1.4;
      look.update(pointer, Math.sin(t * .9) * .05 + (happy ? Math.sin((now - happyT) * 14) * .12 : 0));
      blink(t);
      for (const f of fins) {
        const sx = f.userData.sx;
        let z = -.15 + Math.sin(t * 1.3) * .06;
        if (happy) z = .35 + Math.sin(now * 18) * .4;
        else if (waving && sx > 0) z = .9 + Math.sin((now - waveT) * 12) * .45;
        f.rotation.z += (sx * z - f.rotation.z) * .3;
      }
      for (const f of tailFins) f.rotation.x = -.25 + Math.sin(t * 1.7) * .12 + (happy ? Math.sin(now * 20) * .3 : 0);
      hop.update(dt);
    },
  };
}
