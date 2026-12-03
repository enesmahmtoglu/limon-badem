import * as THREE from 'three';

export const PALET = ['#ffe36e', '#cfe0f7', '#ffb3c2', '#f3f7ff', '#9fd3ff', '#ffd6a5'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

function heartTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.translate(64, 70); x.scale(3.2, 3.2);
  x.beginPath(); x.moveTo(0, 12); x.bezierCurveTo(-18, 0, -14, -16, 0, -8); x.bezierCurveTo(14, -16, 18, 0, 0, 12);
  const gr = x.createLinearGradient(0, -14, 0, 12); gr.addColorStop(0, '#ffd1dc'); gr.addColorStop(1, '#ff6f91');
  x.fillStyle = gr; x.shadowColor = '#ff9fb6'; x.shadowBlur = 6; x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createFx(world) {
  const { scene } = world;

  /* ---- kalpler (havuzlu sprite) ---- */
  const hTex = heartTexture(), hearts = [];
  for (let i = 0; i < 70; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: hTex, transparent: true, depthWrite: false }));
    s.visible = false; s.userData = { v: new THREE.Vector3(), life: 0, max: 0, s: 0, spin: 0 }; scene.add(s); hearts.push(s);
  }
  let hIdx = 0;

  /* ---- konfeti (tek InstancedMesh) ---- */
  const CN = 400;
  const conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(.055, .09), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), CN);
  conf.frustumCulled = false; conf.count = CN; scene.add(conf);
  const cd = Array.from({ length: CN }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), life: 99, max: 1 }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), zero = new THREE.Vector3();
  const col = new THREE.Color();
  for (let i = 0; i < CN; i++) { conf.setColorAt(i, col.set(PALET[i % PALET.length])); conf.setMatrixAt(i, m4.makeScale(0, 0, 0)); }
  let cIdx = 0;

  /* ---- havai fişek (tek Points) ---- */
  const FN = 2400;
  const fPos = new Float32Array(FN * 3), fCol = new Float32Array(FN * 3), fA = new Float32Array(FN);
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  fGeo.setAttribute('color', new THREE.BufferAttribute(fCol, 3));
  fGeo.setAttribute('aA', new THREE.BufferAttribute(fA, 1));
  const fMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
    uniforms: { uPR: { value: world.renderer.getPixelRatio() } },
    vertexShader: `attribute float aA; varying vec3 vC; varying float vA; uniform float uPR;
      void main(){ vC=color; vA=aA; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=(2.+aA*5.)*uPR*(14./-mv.z); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: 'varying vec3 vC; varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vC*2.2, smoothstep(.5,0.,d)*vA); }',
  });
  const fw = new THREE.Points(fGeo, fMat); fw.frustumCulled = false; scene.add(fw);
  const parts = Array.from({ length: FN }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), c: new THREE.Color(), life: 99, max: 1, rocket: false }));
  let fIdx = 0;
  const rockets = [];   // {t0, at:Vector3, color}

  function spark(p, v, c, max, rocket = false) {
    const s = parts[fIdx]; fIdx = (fIdx + 1) % FN;
    s.p.copy(p); s.v.copy(v); s.c.copy(c); s.life = 0; s.max = max; s.rocket = rocket;
    return s;
  }
  function explode(at, color) {
    const c = new THREE.Color(color), c2 = new THREE.Color(pick(PALET));
    const n = 140 + Math.floor(Math.random() * 60), sp = 2.4 + Math.random() * 1.2;
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u);
      const v = new THREE.Vector3(r * Math.cos(th), u, r * Math.sin(th)).multiplyScalar(sp * (.85 + Math.random() * .3));
      spark(at, v, i % 4 ? c : c2, 1.6 + Math.random() * .8);
    }
    world.onBoom?.();
  }

  /* ---- balonlar ---- */
  const balloons = [];
  const strM = new THREE.LineBasicMaterial({ color: '#e8eef8', transparent: true, opacity: .7 });

  let simT = 0;
  return {
    hearts(origin, n = 26) {
      for (let i = 0; i < n; i++) {
        const s = hearts[hIdx]; hIdx = (hIdx + 1) % hearts.length;
        const a = Math.random() * Math.PI * 2;
        Object.assign(s.userData, { life: 0, max: 1.6 + Math.random() * .8, s: .09 + Math.random() * .12, spin: (Math.random() - .5) * 4 });
        s.userData.v.set(Math.cos(a) * (.6 + Math.random()), 1.6 + Math.random() * 2.2, Math.sin(a) * (.6 + Math.random()) + .4);
        s.position.copy(origin); s.visible = true; s.material.color.set(i % 3 ? '#ffffff' : '#fff2a8');
      }
    },
    confetti(origin, n = 160) {
      for (let i = 0; i < n; i++) {
        const d = cd[cIdx]; cIdx = (cIdx + 1) % CN;
        d.p.copy(origin).add(new THREE.Vector3((Math.random() - .5) * .4, 0, (Math.random() - .5) * .4));
        const a = Math.random() * Math.PI * 2, up = 3 + Math.random() * 3.5;
        d.v.set(Math.cos(a) * (.5 + Math.random() * 1.6), up, Math.sin(a) * (.5 + Math.random() * 1.6) + .5);
        d.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
        d.w.set((Math.random() - .5) * 14, (Math.random() - .5) * 14, (Math.random() - .5) * 14);
        d.life = 0; d.max = 3.2 + Math.random() * 1.5;
      }
    },
    fireworks(count = 5, durationMs = 4000) {
      for (let i = 0; i < count; i++) {
        rockets.push({ t0: simT + (i / count) * durationMs / 1000 + Math.random() * .3, launched: false,
          at: new THREE.Vector3((Math.random() - .5) * 10, 4.2 + Math.random() * 2.4, -9 - Math.random() * 4), color: pick(PALET) });
      }
    },
    balloon(origin, color) {
      const g = new THREE.Group();
      const mat = new THREE.MeshPhysicalMaterial({ color, emissive: new THREE.Color(color).multiplyScalar(.28), roughness: .25, clearcoat: 1, clearcoatRoughness: .15, sheen: .6, sheenColor: new THREE.Color('#ffffff') });
      const b = new THREE.Mesh(new THREE.SphereGeometry(.22, 32, 24), mat); b.scale.set(1, 1.18, 1); b.castShadow = true; g.add(b);
      const k = new THREE.Mesh(new THREE.ConeGeometry(.035, .06, 10), mat); k.position.y = -.27; k.rotation.x = Math.PI; g.add(k);
      const pts = []; for (let i = 0; i <= 12; i++) pts.push(new THREE.Vector3(Math.sin(i * .9) * .03, -.3 - i * .07, 0));
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), strM));
      g.position.copy(origin); g.scale.setScalar(.01);
      g.userData = { t: 0, ph: Math.random() * 6, up: .55 + Math.random() * .35 };
      scene.add(g); balloons.push(g); return g;
    },
    update(t, dt) {
      simT = t;
      for (const s of hearts) {
        if (!s.visible) continue;
        const u = s.userData; u.life += dt;
        u.v.y -= 2.4 * dt; u.v.multiplyScalar(.985); s.position.addScaledVector(u.v, dt);
        const k = u.life / u.max;
        s.scale.setScalar(u.s * (k < .15 ? k / .15 : 1));
        s.material.rotation += u.spin * dt; s.material.opacity = 1 - Math.max(0, (k - .6) / .4);
        if (k >= 1) s.visible = false;
      }
      let any = false;
      for (let i = 0; i < CN; i++) {
        const d = cd[i];
        if (d.life >= d.max) { if (d.life < 98) { conf.setMatrixAt(i, m4.makeScale(0, 0, 0)); d.life = 99; any = true; } continue; }
        d.life += dt; any = true;
        d.v.y -= 4.5 * dt; d.v.x *= .985; d.v.z *= .985;
        if (d.v.y < -1.1) d.v.y = -1.1;                    // havada süzülür
        d.p.addScaledVector(d.v, dt);
        d.p.x += Math.sin(t * 3 + i) * .004;
        d.r.x += d.w.x * dt; d.r.y += d.w.y * dt; d.r.z += d.w.z * dt;
        const fade = d.life > d.max - .5 ? (d.max - d.life) / .5 : 1;
        q.setFromEuler(d.r); m4.compose(d.p, q, one.clone().multiplyScalar(fade));
        conf.setMatrixAt(i, m4);
      }
      if (any) conf.instanceMatrix.needsUpdate = true;
      if (conf.instanceColor) conf.instanceColor.needsUpdate = false;

      for (const r of rockets) {
        if (r.launched || t < r.t0) continue;
        r.launched = true;
        const start = new THREE.Vector3(r.at.x * .7, 0, r.at.z);
        const s = spark(start, r.at.clone().sub(start).divideScalar(.9), new THREE.Color('#fff1c2'), .9, true);
        s.target = r.at; s.color = r.color;
      }
      for (let i = rockets.length - 1; i >= 0; i--) if (rockets[i].launched) rockets.splice(i, 1);
      for (let i = 0; i < FN; i++) {
        const s = parts[i];
        if (s.life >= s.max) { if (fA[i] !== 0) fA[i] = 0; continue; }
        s.life += dt;
        if (s.rocket) {
          s.p.addScaledVector(s.v, dt);
          if (Math.random() < .7) spark(s.p, new THREE.Vector3((Math.random() - .5) * .3, -.6, (Math.random() - .5) * .3), new THREE.Color('#ffcf7a'), .45);
          if (s.life >= s.max) { explode(s.target, s.color); }
        } else {
          s.v.y -= 1.6 * dt; s.v.multiplyScalar(.975); s.p.addScaledVector(s.v, dt);
        }
        const k = s.life / s.max;
        fPos[i * 3] = s.p.x; fPos[i * 3 + 1] = s.p.y; fPos[i * 3 + 2] = s.p.z;
        fCol[i * 3] = s.c.r; fCol[i * 3 + 1] = s.c.g; fCol[i * 3 + 2] = s.c.b;
        fA[i] = s.rocket ? 1 : Math.max(0, 1 - k * k) * (k > .7 ? .6 + .4 * Math.sin(t * 40 + i) : 1);
      }
      fGeo.attributes.position.needsUpdate = fGeo.attributes.color.needsUpdate = fGeo.attributes.aA.needsUpdate = true;
      fMat.uniforms.uPR.value = world.renderer.getPixelRatio();

      for (let i = balloons.length - 1; i >= 0; i--) {
        const g = balloons[i], u = g.userData; u.t += dt;
        g.scale.setScalar(Math.min(1, u.t / .5) * (1 + Math.sin(u.t * 8) * .02 * Math.max(0, 1 - u.t)));
        g.position.y += u.up * dt * Math.min(1, u.t);
        g.position.x += Math.sin(t * .8 + u.ph) * .004;
        g.rotation.z = Math.sin(t * 1.1 + u.ph) * .12;
        if (g.position.y > 14) { scene.remove(g); balloons.splice(i, 1); }
      }
    },
  };
}
