import * as THREE from 'three';

// Havada süzülen polaroidlerden dönen bir halka. Kaydırınca döner, dokununca seçilen kameraya gelir.
export function createMemories(world, fotolar, { center = new THREE.Vector3(0, 2.35, 1.2), radius = 1.35 } = {}) {
  const group = new THREE.Group(); group.position.copy(center); group.visible = false;
  world.scene.add(group);
  const loader = new THREE.TextureLoader();
  const items = [];
  const frameM = new THREE.MeshStandardMaterial({ color: '#fdfbf6', emissive: '#d9d3c6', emissiveIntensity: .72, roughness: .85 });
  const W = .92, H = 1.08, P = .8;  // polaroid ölçüleri, kare fotoğraf alanı

  fotolar.forEach((f, i) => {
    const pivot = new THREE.Group();                 // halkadaki yer
    const a = (i / fotolar.length) * Math.PI * 2;
    pivot.rotation.y = a;
    const card = new THREE.Group();                  // seçilince dünyada serbest kalan kart
    card.position.set(0, 0, radius);
    const back = new THREE.Mesh(new THREE.BoxGeometry(W, H, .012), frameM); back.castShadow = true; card.add(back);
    const tex = loader.load(f.dosya, (t) => {
      const asp = t.image.width / t.image.height;    // kareye kırp (cover)
      if (asp > 1) { t.repeat.set(1 / asp, 1); t.offset.set((1 - 1 / asp) / 2, 0); }
      else { t.repeat.set(1, asp); t.offset.set(0, (1 - asp) / 2 + (1 - asp) * .15); }
    });
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const photo = new THREE.Mesh(new THREE.PlaneGeometry(P, P), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    photo.position.set(0, (H - W) / 2 + .02, .008); card.add(photo);
    // yukarı uzanan ince ip
    card.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, H / 2, 0), new THREE.Vector3(0, H / 2 + 3, 0)]),
      new THREE.LineBasicMaterial({ color: '#dfe7f3', transparent: true, opacity: .5 })));
    card.rotation.z = (i % 2 ? 1 : -1) * (.04 + .03 * i);
    pivot.add(card); group.add(pivot);
    items.push({ pivot, card, home: { p: card.position.clone(), q: card.quaternion.clone(), s: 1 }, idx: i, k: 0 });
  });

  let angle = 0, vel = 0, dragging = false, selected = -1, selAngle = 0;
  const step = (Math.PI * 2) / fotolar.length;
  const tmpP = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), fwd = new THREE.Vector3(), wq = new THREE.Quaternion(), invQ = new THREE.Quaternion();

  return {
    group,
    get selected() { return selected; },
    get front() { return ((Math.round(-angle / step) % items.length) + items.length) % items.length; },
    show(v) { group.visible = v; },
    rotateBy(dxPx) { if (selected < 0) { dragging = true; angle += dxPx * .006; vel = dxPx * .006 * 60; } },
    release() { dragging = false; },
    hit(raycaster) {
      const hits = raycaster.intersectObjects(items.map((it) => it.card), true);
      if (!hits.length) return -1;
      let o = hits[0].object; while (o && !items.some((it) => it.card === o)) o = o.parent;
      return items.findIndex((it) => it.card === o);
    },
    // Seçilen kart kameraya gelir; halka da onu öne alacak şekilde döner (açıkken başka karta geçiş yumuşak olur).
    select(i) {
      selected = i; vel = 0;
      if (i >= 0) { const tgt = -i * step; selAngle = tgt + Math.PI * 2 * Math.round((angle - tgt) / (Math.PI * 2)); }
    },
    update(t, dt, camera) {
      if (!group.visible) return;
      if (selected >= 0) angle += (selAngle - angle) * Math.min(1, dt * 4);
      else if (!dragging) {
        angle += vel * dt; vel *= Math.pow(.04, dt);
        if (Math.abs(vel) < .4) { const target = Math.round(angle / step) * step; angle += (target - angle) * Math.min(1, dt * 4); }
      }
      group.rotation.y = angle;
      group.position.y = 2.35 + Math.sin(t * .8) * .05;
      items.forEach((it, i) => {
        it.k += ((i === selected ? 1 : 0) - it.k) * Math.min(1, dt * 5);
        if (it.k < .003) it.k = 0;
        const k = it.k * it.k * (3 - 2 * it.k);      // yumuşak giriş-çıkış
        it.card.position.y = it.home.p.y + Math.sin(t * 1.3 + i * 1.7) * .04;
        it.card.renderOrder = k > 0 ? 2 + k : 0;
        if (k === 0) { it.card.position.set(it.home.p.x, it.card.position.y, it.home.p.z); it.card.quaternion.copy(it.home.q); it.card.scale.setScalar(1); return; }
        // kameranın 2.1 birim önü, pivot'un yerel uzayına çevrilir
        camera.getWorldDirection(fwd);
        tmpP.copy(camera.position).addScaledVector(fwd, 3.0).add(new THREE.Vector3(0, .12, 0));
        it.pivot.worldToLocal(tmpP);
        it.pivot.getWorldQuaternion(wq); invQ.copy(wq).invert();
        tmpQ.copy(invQ).multiply(camera.quaternion);
        it.card.position.lerpVectors(new THREE.Vector3(it.home.p.x, it.card.position.y, it.home.p.z), tmpP, k);
        it.card.quaternion.slerpQuaternions(it.home.q, tmpQ, k);
        it.card.scale.setScalar(1 + k * .12);
      });
    },
  };
}
