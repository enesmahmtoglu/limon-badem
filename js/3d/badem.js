import * as THREE from 'three';
import { glossy } from './tuy.js';
import { blinker, looker, hopper, tube } from './canli.js';

// Badem: oturan gri-kahve rakun. Kök grubun önü +Z.
export function createBadem(fur) {
  const root = new THREE.Group(); root.name = 'badem';
  const body = new THREE.Group(); root.add(body);
  const sph = new THREE.SphereGeometry(1, 64, 48), small = new THREE.SphereGeometry(1, 32, 20);

  const torso = fur.furry(sph, '#8c7a6a', { len: .065, den: 80, mode: 3, tint: '#d8c8b6' });
  torso.scale.set(.52, .6, .46); torso.position.y = .62; body.add(torso);

  const arms = [];
  for (const sx of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(sx * .3, 1.0, .2); body.add(pivot);
    const arm = fur.furry(small, '#77685d', { len: .04, layers: 12, den: 40 });
    arm.scale.set(.12, .24, .12); arm.position.set(0, -.2, .08); pivot.add(arm);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 12), new THREE.MeshStandardMaterial({ color: '#3a302b', roughness: .9 }));
    paw.position.set(0, -.42, .1); pivot.add(paw);
    pivot.userData.sx = sx; arms.push(pivot);
    const foot = fur.furry(small, '#a79a8d', { len: .04, layers: 12, den: 40 });
    foot.scale.set(.15, .09, .2); foot.position.set(sx * .24, .07, .32); body.add(foot);
  }

  const tail = new THREE.Group(); tail.position.set(.22, .32, -.38); root.add(tail);
  const tl = fur.furry(small, '#9a8e83', { len: .07, layers: 16, den: 45, mode: 2 });
  tl.scale.set(.17, .62, .17); tl.position.y = .55; tail.add(tl);
  tail.rotation.set(-.95, 0, -.55);

  const head = new THREE.Group(); head.position.set(0, 1.42, .05); root.add(head);
  const R = .48, S = new THREE.Vector3(1.12, .92, .95);
  const hd = fur.furry(new THREE.SphereGeometry(R, 64, 48), '#957f6c', { len: .06, den: 60, mode: 1, tint: '#e6d7c6', c3: '#1e1816' });
  hd.scale.copy(S); head.add(hd);
  const dirOn = (x, y, z, ex = 0) => new THREE.Vector3(x, y, z).normalize().multiplyScalar(R + ex).multiply(S);

  const snout = fur.furry(small, '#efe7dc', { len: .03, layers: 10, den: 40 });
  snout.scale.set(.16, .11, .15); snout.position.copy(dirOn(0, -.28, 1, -.07)); head.add(snout);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(.055, 20, 14), glossy('#0d0d0d'));
  nose.scale.set(1.2, .8, .8); nose.position.copy(dirOn(0, -.16, 1, .11)); head.add(nose);
  const mouth = tube([[-.035, 0, 0], [-.015, -.018, .006], [0, -.01, .008], [.015, -.018, .006], [.035, 0, 0]], .005, '#4a403b');
  mouth.position.copy(dirOn(0, -.36, 1, .075)); head.add(mouth);

  for (const sx of [-1, 1]) {
    const ear = new THREE.Group(); ear.position.copy(dirOn(sx * .62, .78, -.05)); ear.rotation.z = sx * -.35; head.add(ear);
    const outer = fur.furry(small, '#6f6157', { len: .03, layers: 8, den: 30 });
    outer.scale.set(.15, .17, .07); ear.add(outer);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.105, .028, 8, 24), new THREE.MeshStandardMaterial({ color: '#f3ece4', roughness: 1 }));
    rim.position.z = .07; ear.add(rim);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(.085, 20), new THREE.MeshStandardMaterial({ color: '#cbb5a3', roughness: 1 }));
    inner.position.z = .075; ear.add(inner);
  }

  const eyes = [];
  const eyeM = glossy('#050505');
  for (const sx of [-1, 1]) {
    const eg = new THREE.Group();
    const e = new THREE.Mesh(new THREE.SphereGeometry(.072, 28, 20), eyeM); e.scale.z = .6; eg.add(e);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(.02, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.6) }));
    hl.position.set(.024, .028, .042); eg.add(hl);
    eg.position.copy(dirOn(sx * .36, .16, .92, .075)); eg.lookAt(eg.position.clone().multiplyScalar(2));
    head.add(eg); eyes.push(eg);
  }

  const blink = blinker(eyes, 2.6, 3);
  const look = looker(head, root, { yaw: .5, pitch: .25 });
  const hop = hopper(root, { dur: .8, height: .6, spin: true });
  let happyT = -10, waveT = -10, holdArms = false;
  const ray = [];

  return {
    group: root, head, arms,
    celebrate() { hop.start(); happyT = performance.now() / 1000; },
    wave() { waveT = performance.now() / 1000; },
    stopHop() { hop.stop(); },
    setLook(v) { look.set(v); },
    hold(on) { holdArms = on; },   // mektup/ışık taşırken kollar önde
    get hopping() { return hop.active; },
    hitTest(raycaster) { ray.length = 0; return raycaster.intersectObject(root, true, ray).length > 0; },
    update(t, dt, pointer) {
      const now = performance.now() / 1000;
      const b2 = Math.sin(t * 2.4 + 1) * .02;
      body.scale.set(1 + b2 * .4, 1 + b2, 1 + b2 * .4);
      head.position.y = 1.42 + b2 * .6;
      const happy = now - happyT < 1.6, waving = now - waveT < 1.4;
      look.update(pointer, Math.sin(t * .7 + 2) * .08 + (happy ? Math.sin((now - happyT) * 12) * .15 : 0));
      tail.rotation.z = -.55 + Math.sin(t * (happy ? 14 : 2.2)) * (happy ? .45 : .18);
      blink(t);
      for (const a of arms) {
        const sx = a.userData.sx;
        let z = .15 + Math.sin(t * 1.5 + sx) * .04, x = 0;
        if (happy) z = 1.9 + Math.sin(now * 16 + sx) * .3;
        else if (waving && sx > 0) z = 2.3 + Math.sin((now - waveT) * 11) * .4;
        if (holdArms) { x = -1.1; z = .25; }
        a.rotation.z += (sx * z - a.rotation.z) * .25;
        a.rotation.x += (x - a.rotation.x) * .2;
      }
      hop.update(dt);
    },
  };
}
