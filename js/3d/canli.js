import * as THREE from 'three';

// Karakterlerin ortak "canlılık" parçaları: göz kırpma, bakış, zıplama.
export function blinker(eyes, min = 2.2, spread = 3) {
  let next = 1 + Math.random() * 2, at = -9;
  return (t) => {
    if (t > next) { at = t; next = t + min + Math.random() * spread; if (Math.random() < .2) next = t + .32; }
    const b = t - at;
    const s = b < .16 ? 1 - Math.sin(b / .16 * Math.PI) * .92 : 1;
    for (const e of eyes) e.scale.y = s;
  };
}

const tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion();
// head: döndürülecek grup; base: karakterin kök grubu. Hedef dünya noktasına ya da işaretçiye bakar.
export function looker(head, root, { yaw = .5, pitch = .25, baseYaw = 0 } = {}) {
  let target = null;
  return {
    set(v) { target = v; },
    update(pointer, extraZ = 0) {
      let ty, tp;
      if (target) {
        head.getWorldPosition(tmpV);
        const d = target.clone().sub(tmpV);
        root.getWorldQuaternion(tmpQ); d.applyQuaternion(tmpQ.invert());
        ty = THREE.MathUtils.clamp(Math.atan2(d.x, d.z), -yaw * 1.6, yaw * 1.6);
        tp = THREE.MathUtils.clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)), -pitch * 1.6, pitch * 1.6);
      } else { ty = pointer.x * yaw + baseYaw; tp = -pointer.y * pitch; }
      head.rotation.y += (ty - head.rotation.y) * .07;
      head.rotation.x += (tp - head.rotation.x) * .07;
      head.rotation.z = extraZ;
    },
  };
}

// Squash & stretch zıplama. spin: tam tur dönsün mü.
export function hopper(root, { dur = .9, height = .65, spin = false } = {}) {
  let t0 = -1, baseYaw = root.rotation.y;
  return {
    start() { if (t0 < 0) { t0 = 0; baseYaw = root.rotation.y; } },
    get active() { return t0 >= 0; },
    // zıplamayı anında bitir (sahne karakteri taşımadan önce; yoksa bitişte eski açıyı geri yazar)
    stop() { if (t0 < 0) return; t0 = -1; root.position.y = root.userData.baseY || 0; root.scale.set(1, 1, 1); root.rotation.y = baseYaw; },
    update(dt) {
      if (t0 < 0) return;
      t0 += dt; const j = t0 / dur;
      if (j >= 1) { t0 = -1; root.position.y = root.userData.baseY || 0; root.scale.set(1, 1, 1); root.rotation.y = baseYaw; return; }
      root.position.y = (root.userData.baseY || 0) + Math.sin(j * Math.PI) * height;
      const sq = j < .12 ? 1 - Math.sin(j / .12 * Math.PI) * .18 : j > .88 ? 1 - Math.sin((j - .88) / .12 * Math.PI) * .2 : 1 + Math.sin(j * Math.PI) * .09;
      root.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      root.rotation.y = baseYaw + (spin ? j * Math.PI * 2 : Math.sin(j * Math.PI * 2) * .25);
    },
  };
}

export function tube(points, r, color) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.Mesh(new THREE.TubeGeometry(c, 16, r, 6), new THREE.MeshBasicMaterial({ color }));
}
