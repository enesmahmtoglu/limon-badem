import * as THREE from 'three';
import { PALET } from './efektler.js';

const OFF = new THREE.Color('#3b3326'), ON = new THREE.Color(3.2, 2.5, 1.1);
const ON_ALT = [new THREE.Color(3.2, 2.5, 1.1), new THREE.Color(2.4, 2.8, 3.4), new THREE.Color(3.4, 2.0, 2.4)];

// Arka yarım halkadaki çamlara spiral ışık zinciri + çamlar arasında flama.
export function createDecor(world) {
  const lights = [];
  const bulbGeo = new THREE.SphereGeometry(.045, 10, 8);
  const wireM = new THREE.LineBasicMaterial({ color: '#1a1410' });

  world.pines.forEach((pine, pi) => {
    const h = pine.userData.height, s = pine.scale.x;
    const N = 26, turns = 3.2, pts = [];
    for (let i = 0; i <= 120; i++) {
      const k = i / 120, y = .55 * s + k * (h - .8 * s), r = (.95 - k * .78) * s + .04;
      const a = k * turns * Math.PI * 2 + pi;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const g = new THREE.Group(); g.position.copy(pine.position);
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(160)), wireM));
    const mesh = new THREE.InstancedMesh(bulbGeo, new THREE.MeshBasicMaterial({ toneMapped: false }), N);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < N; i++) {
      m4.makeTranslation(curve.getPoint((i + .5) / N)); mesh.setMatrixAt(i, m4); mesh.setColorAt(i, OFF);
    }
    g.add(mesh);
    // dokunma için görünmez, ağacı saran silindir
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(.9 * s, 1.1 * s, h, 8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = h / 2; g.add(hit);
    world.scene.add(g);
    lights.push({ mesh, hit, lit: false, litAt: -1, n: N, col: ON_ALT[pi % 3], pine });
  });

  // flamalar: komşu çamlar arasında sarkan üçgen bayraklar
  const bunting = new THREE.Group();
  const flagGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-.07, 0, 0), new THREE.Vector3(.07, 0, 0), new THREE.Vector3(0, -.16, 0)]);
  flagGeo.computeVertexNormals();
  for (let i = 0; i < world.pines.length - 1; i++) {
    const a = world.pines[i].position.clone().setY(world.pines[i].position.y + 1.9), b = world.pines[i + 1].position.clone().setY(world.pines[i + 1].position.y + 1.9);
    const mid = a.clone().lerp(b, .5).add(new THREE.Vector3(0, -.45, 0));
    const c = new THREE.QuadraticBezierCurve3(a, mid, b);
    bunting.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(30)), new THREE.LineBasicMaterial({ color: '#e9dcc8' })));
    const n = Math.round(a.distanceTo(b) / .32);
    for (let k = 1; k < n; k++) {
      const f = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ color: PALET[(k + i) % PALET.length], side: THREE.DoubleSide, roughness: .8 }));
      f.position.copy(c.getPoint(k / n));
      f.lookAt(f.position.clone().add(new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3(0, 1, 0))));
      f.userData.ph = k + i * 3;
      bunting.add(f);
    }
  }
  bunting.visible = false; world.scene.add(bunting);

  const col = new THREE.Color();
  return {
    lights, bunting,
    lightUp(i, t) { const L = lights[i]; if (!L || L.lit) return false; L.lit = true; L.litAt = t; return true; },
    nextUnlit() { return lights.findIndex((l) => !l.lit); },
    allLit() { return lights.every((l) => l.lit); },
    hitIndex(raycaster) {
      const hits = raycaster.intersectObjects(lights.map((l) => l.hit), false);
      return hits.length ? lights.findIndex((l) => l.hit === hits[0].object) : -1;
    },
    update(t) {
      for (const L of lights) {
        if (!L.lit) continue;
        const age = t - L.litAt;
        for (let i = 0; i < L.n; i++) {
          const k = THREE.MathUtils.clamp((age - i * .035) / .25, 0, 1);
          const tw = .8 + .2 * Math.sin(t * 3 + i * 1.7);
          col.copy(OFF).lerp(i % 4 === 3 ? ON_ALT[(i >> 2) % 3] : L.col, k).multiplyScalar(k < 1 ? 1 + (1 - k) * 1.5 : tw);
          L.mesh.setColorAt(i, col);
        }
        L.mesh.instanceColor.needsUpdate = true;
      }
      if (bunting.visible) for (const f of bunting.children) if (f.isMesh) f.rotation.z = Math.sin(t * 2 + f.userData.ph) * .15;
    },
  };
}
