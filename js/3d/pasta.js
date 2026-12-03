import * as THREE from 'three';

const FLAME_VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const FLAME_FRAG = `uniform float uT,uSeed,uOn; varying vec2 vUv;
  void main(){
    vec2 p=vUv-vec2(.5,.25);
    p.x+=sin(uT*13.+uSeed*7.+vUv.y*6.)*.04*vUv.y;
    float w=mix(.22,.02,clamp(p.y/.7,0.,1.));
    float d=length(vec2(p.x/w,(p.y<0.?p.y*4.:p.y*1.3)));
    float a=smoothstep(1.,.3,d)*uOn;
    vec3 c=mix(vec3(1.,.42,.06),vec3(1.,.9,.55),smoothstep(.75,.05,d));
    gl_FragColor=vec4(c*2.3,a);   // fazla parlak olunca ton eşleme beyaza çeviriyordu
  }`;

export function createCake(world, { candles = 5 } = {}) {
  const group = new THREE.Group(); group.visible = false;
  const cream = new THREE.MeshStandardMaterial({ color: '#fff4e6', emissive: '#5e574c', roughness: .6 });
  const pink = new THREE.MeshStandardMaterial({ color: '#ffc6d3', emissive: '#6e4650', roughness: .55 });
  const plateM = new THREE.MeshStandardMaterial({ color: '#e8eef8', roughness: .3, metalness: .2 });
  const add = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = true; m.receiveShadow = true; group.add(m); return m; };
  add(new THREE.CylinderGeometry(.62, .66, .04, 48), plateM, .02);
  add(new THREE.CylinderGeometry(.5, .5, .34, 48), pink, .21);
  add(new THREE.TorusGeometry(.5, .045, 12, 48), cream, .38).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(.36, .36, .28, 48), cream, .52);
  add(new THREE.TorusGeometry(.36, .04, 12, 48), pink, .66).rotation.x = Math.PI / 2;
  // krema damlaları
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2, d = add(new THREE.CapsuleGeometry(.03, .06 + (i % 3) * .03, 4, 8), cream, .33 - (i % 3) * .02);
    d.position.x = Math.cos(a) * .5; d.position.z = Math.sin(a) * .5;
  }
  // üstte limon dilimleri ve bademler (isimlere selam)
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + .3;
    const m = i % 2 ? add(new THREE.SphereGeometry(.045, 12, 8), new THREE.MeshStandardMaterial({ color: '#b07a4f', roughness: .7 }), .68)
      : add(new THREE.CylinderGeometry(.05, .05, .015, 16, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#ffe36e', roughness: .4, emissive: '#3a3000' }), .69);
    if (i % 2) m.scale.set(1, .55, 1.5);
    m.position.x = Math.cos(a) * .25; m.position.z = Math.sin(a) * .25; m.rotation.y = -a;
  }

  const items = [];
  const stripe = (() => {
    const c = document.createElement('canvas'); c.width = 16; c.height = 64; const x = c.getContext('2d');
    for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#9fd3ff'; x.fillRect(0, i * 8, 16, 8); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 1); return t;
  })();
  for (let i = 0; i < candles; i++) {
    const a = i / candles * Math.PI * 2 + Math.PI / 2;
    const c = new THREE.Group(); c.position.set(Math.cos(a) * .2, .66, Math.sin(a) * .2); group.add(c);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .22, 12), new THREE.MeshStandardMaterial({ map: stripe, roughness: .5 }));
    stick.position.y = .11; c.add(stick);
    const wick = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .03, 4), new THREE.MeshBasicMaterial({ color: '#222' })); wick.position.y = .235; c.add(wick);
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uSeed: { value: i }, uOn: { value: 1 } }, vertexShader: FLAME_VERT, fragmentShader: FLAME_FRAG });
    const flame = new THREE.Mesh(new THREE.PlaneGeometry(.12, .2), mat); flame.position.y = .3; c.add(flame);
    // dokunma alanı
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .4, 8), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = .2; c.add(hit);
    items.push({ c, flame, mat, hit, on: true, offAt: 0, smoke: [] });
  }
  const light = new THREE.PointLight('#ffb35a', 3.5, 4, 1.5); light.position.y = 1.1; group.add(light);

  const smokeTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(220,225,235,.8)'); g.addColorStop(1, 'rgba(220,225,235,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  })();
  let simT = 0;
  const camPos = new THREE.Vector3();

  return {
    group, items,
    get lit() { return items.filter((i) => i.on).length; },
    allOut() { return items.every((i) => !i.on); },
    reset() { for (const it of items) { it.on = true; it.mat.uniforms.uOn.value = 1; } },
    extinguish(i) {
      const it = i == null ? items.find((x) => x.on) : items[i];
      if (!it || !it.on) return false;
      it.on = false; it.offAt = simT;
      for (let k = 0; k < 4; k++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: .7 }));
        s.position.set(0, .3, 0); s.scale.setScalar(.06); s.userData = { d: k * .12, vx: (Math.random() - .5) * .08 };
        it.c.add(s); it.smoke.push(s);
      }
      return true;
    },
    hitIndex(raycaster) {
      const hits = raycaster.intersectObjects(items.map((i) => i.hit), false);
      return hits.length ? items.findIndex((i) => i.hit === hits[0].object) : -1;
    },
    update(t, dt, camera) {
      simT = t;
      if (!group.visible) return;
      camera.getWorldPosition(camPos);
      let on = 0;
      for (const it of items) {
        it.mat.uniforms.uT.value = t;
        // alev her zaman kameraya döner (yalnız Y ekseninde)
        const wp = it.flame.getWorldPosition(new THREE.Vector3());
        it.flame.rotation.y = Math.atan2(camPos.x - wp.x, camPos.z - wp.z) - group.rotation.y;
        if (!it.on) it.mat.uniforms.uOn.value = Math.max(0, it.mat.uniforms.uOn.value - dt * 6); else on++;
        for (let k = it.smoke.length - 1; k >= 0; k--) {
          const s = it.smoke[k], age = t - it.offAt - s.userData.d;
          if (age < 0) { s.visible = false; continue; }
          s.visible = true; s.position.y = .3 + age * .35; s.position.x = s.userData.vx * age * 3 + Math.sin(age * 4) * .02;
          s.scale.setScalar(.06 + age * .12); s.material.opacity = Math.max(0, .7 - age * .45);
          if (age > 1.6) { it.c.remove(s); it.smoke.splice(k, 1); }
        }
      }
      light.intensity = (on / items.length) * (3.2 + Math.sin(t * 9) * .25 + Math.sin(t * 17) * .15);
    },
  };
}
