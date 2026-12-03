import * as THREE from 'three';

// İpek'in en sevdiği çiçek: nergis. Her parça (taç yapraklar, kupa, sap+yaprak) tek bir InstancedMesh;
// açılma ve rüzgâr vertex shader'da. Çiçek başına tek bir "büyüme" değeri (aG: 0 → 1) her şeyi sürer:
// önce karın içinden yükselir, sonra taç yapraklar açılır.

const H = .56;                                            // sap boyu (çiçek uzayında)
const HEAD = new THREE.Vector3(0, H, .045);               // çiçek başının merkezi
const F = new THREE.Vector3(0, -.22, 1).normalize();      // başın baktığı yön (hafif eğik — nergis başını eğer)
const A = new THREE.Vector3(1, 0, 0);
const B = new THREE.Vector3().crossVectors(F, A).normalize();
const v3 = (v) => `vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`;

const COMMON = /* glsl */`
  attribute float aG; attribute float aPh;
  uniform float uT;
  varying float vOpen;
  float emergeOf(float g){ float s = smoothstep(0., .45, g); return s * (1. + .12 * sin(s * 3.14159)); }
  float openOf(float g){ return smoothstep(.32, 1., g); }
  vec3 sway(vec3 p){
    float k = clamp(p.y / ${H.toFixed(3)}, 0., 1.4); k *= k;
    float w = sin(uT * 1.25 + aPh) * .045 + sin(uT * 2.7 + aPh * 1.7) * .015;
    p.x += w * k; p.z += cos(uT * 1.05 + aPh) * .02 * k;
    return p;
  }
`;

function patch(mat, { name, vertex, fragment = '', uniforms }) {
  // her parçanın shader'ı farklı: three, onBeforeCompile metni aynı olunca programı paylaştırır
  mat.customProgramCacheKey = () => 'nergis-' + name;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + COMMON + (vertex.decl || ''))
      .replace('#include <beginnormal_vertex>', vertex.normal)
      .replace('#include <begin_vertex>', vertex.begin);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vOpen;\n' + (fragment.decl || ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (fragment.emissive || ''));
  };
  return mat;
}

/* ---------- geometri ---------- */

// 6 taç yaprak (3 dış + 3 iç), "yaprak uzayında" tutulur; açılma açısı shader'da uygulanır.
function perianthGeometry() {
  const COLS = 7, ROWS = 7, L0 = .118, W0 = .05;
  const pos = [], pet = [], ang = [], inner = [], idx = [];
  for (let p = 0; p < 6; p++) {
    const isIn = p % 2, L = isIn ? L0 * .9 : L0, W = isIn ? W0 * .86 : W0;
    const base = pos.length / 3;
    for (let r = 0; r <= ROWS; r++) {
      const v = r / ROWS;
      const w = W * Math.max(.2 * (1 - v), Math.pow(Math.sin(Math.PI * Math.pow(v, .72)), .62));
      for (let c = 0; c <= COLS; c++) {
        const u = c / COLS * 2 - 1;
        const cup = .2 * W * u * u * (1 - v * .4) + .012 * Math.sin(v * Math.PI);   // kenarlar hafif öne kıvrık
        pos.push(u * w, v * L, cup); pet.push(u, v); ang.push(p * Math.PI / 3); inner.push(isIn);
      }
    }
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const a = base + r * (COLS + 1) + c, b = a + 1, d = a + COLS + 1, e = d + 1;
      idx.push(a, d, b, b, d, e);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0), 3));
  g.setAttribute('aPet', new THREE.Float32BufferAttribute(pet, 2));
  g.setAttribute('aAng', new THREE.Float32BufferAttribute(ang, 1));
  g.setAttribute('aIn', new THREE.Float32BufferAttribute(inner, 1));
  return g;
}

// Fırfırlı kupa (corona): torna profili, ağzı dalgalı; kupa ekseni F yönüne çevrilip başa taşınır.
function coronaGeometry() {
  const prof = [[.006, -.006], [.02, 0], [.028, .012], [.031, .035], [.033, .058], [.038, .074], [.05, .083], [.058, .086]]
    .map(([r, h]) => new THREE.Vector2(r, h));
  const g = new THREE.LatheGeometry(prof, 30);
  const p = g.attributes.position, col = [];
  const cBase = new THREE.Color('#f7c623'), cRim = new THREE.Color('#ee7d12'), tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x);
    const rim = THREE.MathUtils.smoothstep(y, .06, .086);
    const k = 1 + rim * .13 * Math.sin(a * 13);
    p.setXYZ(i, x * k, y + rim * .006 * Math.cos(a * 13), z * k);
    tmp.copy(cBase).lerp(cRim, Math.pow(THREE.MathUtils.smoothstep(y, .03, .086), 1.4)); col.push(tmp.r, tmp.g, tmp.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), F);
  g.applyQuaternion(q); g.translate(HEAD.x - F.x * .012, HEAD.y - F.y * .012, HEAD.z - F.z * .012);
  return toInstanced(g);
}

// Sap + başın arkasındaki yeşil yumru + kâğıtsı kın + 3 kılıç yaprak — tek geometri, köşe renkli.
function stemGeometry() {
  const parts = [];
  const stemCol = new THREE.Color('#6f9a3e'), leafCol = new THREE.Color('#58833a'), spathe = new THREE.Color('#d8caa0');
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -.03, 0), new THREE.Vector3(.004, H * .45, 0), new THREE.Vector3(0, H * .88, -.004), new THREE.Vector3(0, H * .985, .02), HEAD.clone().addScaledVector(F, -.03),
  ]);
  parts.push([new THREE.TubeGeometry(curve, 14, .0085, 6), stemCol]);
  const knob = new THREE.SphereGeometry(.016, 10, 8); knob.scale(1, 1, 1.3);
  knob.translate(HEAD.x - F.x * .03, HEAD.y - F.y * .03, HEAD.z - F.z * .03); parts.push([knob, stemCol]);
  const sp = new THREE.ConeGeometry(.012, .06, 6, 1, true); sp.rotateX(-1.1); sp.translate(0, H * .96, -.02); parts.push([sp, spathe]);
  // kılıç yapraklar: dar şerit, dışa doğru kavis
  for (const [az, L, bend] of [[.4, .42, .12], [2.5, .36, .14], [4.4, .46, .1]]) {
    const SEG = 10, pos = [], idx = [];
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG, w = .016 * Math.sin(Math.PI * Math.min(1, t * .85 + .12));
      const r = bend * t * t, y = L * t - bend * .35 * t * t * t;
      const cx = Math.cos(az) * r, cz = Math.sin(az) * r, px = -Math.sin(az) * w, pz = Math.cos(az) * w;
      pos.push(cx - px, y, cz - pz, cx + px, y, cz + pz);
      if (i < SEG) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const lg = new THREE.BufferGeometry(); lg.setIndex(idx); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); lg.computeVertexNormals();
    parts.push([lg, leafCol]);
  }
  return toInstanced(merge(parts));
}

function merge(parts) {
  const pos = [], nor = [], col = [], idx = []; let off = 0;
  for (const [g0, c] of parts) {
    const g = g0; const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(c.r, c.g, c.b); }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + off);
    else for (let i = 0; i < p.count; i++) idx.push(i + off);
    off += p.count;
  }
  const g = new THREE.BufferGeometry(); g.setIndex(idx);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
const toInstanced = (g) => g;

function petalRainGeometry() {
  const s = new THREE.Shape(); s.moveTo(0, -.045); s.bezierCurveTo(.03, -.03, .028, .03, 0, .045); s.bezierCurveTo(-.028, .03, -.03, -.03, 0, -.045);
  return new THREE.ShapeGeometry(s, 6);
}

/* ---------- bahçe ---------- */
export function createDaffodils(world, { count = 160, extra = 40 } = {}) {
  const N = count + extra;
  const group = new THREE.Group(); group.visible = false; world.scene.add(group);
  const uT = { value: 0 };

  const aG = new THREE.InstancedBufferAttribute(new Float32Array(N), 1); aG.setUsage(THREE.DynamicDrawUsage);
  const aPh = new THREE.InstancedBufferAttribute(Float32Array.from({ length: N }, () => Math.random() * 6.283), 1);
  const share = (g) => { g.setAttribute('aG', aG); g.setAttribute('aPh', aPh); return g; };

  // taç yapraklar
  const petalMat = patch(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .62, side: THREE.DoubleSide, emissive: '#000000' }), {
    name: 'tac', uniforms: { uT },
    vertex: {
      decl: `attribute vec2 aPet; attribute float aAng; attribute float aIn; varying vec2 vPet; varying float vIn;
        const vec3 HEAD = ${v3(HEAD)}; const vec3 FF = ${v3(F)}; const vec3 AA = ${v3(A)}; const vec3 BB = ${v3(B)};
        vec3 petalPos; vec3 petalNrm;`,
      normal: `
        float g = aG, open = openOf(g), em = emergeOf(g);
        vOpen = open; vPet = aPet; vIn = aIn;
        float L = position.y;
        float th = mix(.16, aIn > .5 ? 1.2 : 1.42, open) + L * 2.6 * open * (aIn > .5 ? .5 : 1.);   // uca doğru hafif geriye kıvrılır
        float ph = aAng;
        vec3 radial = cos(ph) * AA + sin(ph) * BB;
        vec3 dir = cos(th) * FF + sin(th) * radial;
        vec3 across = -sin(ph) * AA + cos(ph) * BB;
        petalNrm = normalize(cross(across, dir));
        float sc = mix(.35, 1., smoothstep(0., .6, open));
        vec3 hinge = HEAD + FF * (aIn > .5 ? .004 : -.002);
        petalPos = hinge + (dir * L + across * position.x + petalNrm * position.z) * sc;
        vec3 objectNormal = petalNrm;
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3( tangent.xyz );
        #endif`,
      begin: `vec3 transformed = sway(petalPos * em);`,
    },
    fragment: {
      decl: 'varying vec2 vPet; varying float vIn;',
      emissive: `
        // krem-beyaz; dipte hafif sarı, ince damarlar, kenarda sedef ışıltısı
        float vein = pow(abs(sin(vPet.x * 7.5)), 10.) * .06 * (1. - vPet.y * .5);
        vec3 base = mix(vec3(.97,.9,.62), vec3(1.,.985,.94), smoothstep(.0, .35, vPet.y));
        base *= 1. - vein; base = mix(base, base * vec3(1.,.97,.9), vIn * .4);
        diffuseColor.rgb *= base;
        float rim = smoothstep(.55, 1., abs(vPet.x)) * .08;
        totalEmissiveRadiance += diffuseColor.rgb * (.46 + rim) * (.4 + .6 * vOpen);`,
    },
  });
  const petals = new THREE.InstancedMesh(share(perianthGeometry()), petalMat, N);

  // kupa
  const coronaMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: THREE.DoubleSide }), {
    name: 'kupa', uniforms: { uT },
    vertex: {
      decl: `const vec3 HEAD = ${v3(HEAD)};`,
      normal: `#include <beginnormal_vertex>\n float g = aG, open = openOf(g), em = emergeOf(g); vOpen = open;`,
      begin: `vec3 transformed = sway((HEAD + (position - HEAD) * mix(.3, 1., smoothstep(0., .7, open))) * em);`,
    },
    fragment: { emissive: 'totalEmissiveRadiance += diffuseColor.rgb * (.42 + .25 * vOpen);' },
  });
  const corona = new THREE.InstancedMesh(share(coronaGeometry()), coronaMat, N);

  // sap + yapraklar
  const stemMat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: THREE.DoubleSide }), {
    name: 'sap', uniforms: { uT },
    vertex: {
      decl: '',
      normal: `#include <beginnormal_vertex>\n float em = emergeOf(aG); vOpen = openOf(aG);`,
      begin: `vec3 transformed = sway(position * em);`,
    },
    fragment: { emissive: 'totalEmissiveRadiance += diffuseColor.rgb * .22;' },
  });
  const stems = new THREE.InstancedMesh(share(stemGeometry()), stemMat, N);
  for (const m of [petals, corona, stems]) { m.frustumCulled = false; m.count = N; group.add(m); }

  /* altın polen */
  const POL = 260;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(POL * 3), pSeed = Float32Array.from({ length: POL }, () => Math.random());
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('aS', new THREE.BufferAttribute(pSeed, 1));
  const pMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uT, uA: { value: 0 }, uPR: { value: world.renderer.getPixelRatio() } },
    vertexShader: `attribute float aS; uniform float uT, uPR; varying float vA;
      void main(){ vec3 p = position; float t = uT * (.12 + aS * .1) + aS * 10.;
        p.y = mod(position.y + t, 2.6) + .05; p.x += sin(uT * .6 + aS * 30.) * .25; p.z += cos(uT * .5 + aS * 17.) * .2;
        vA = (.45 + .55 * sin(uT * (2. + aS * 3.) + aS * 50.)) * smoothstep(0., .4, p.y) * (1. - smoothstep(2.1, 2.6, p.y));
        vec4 mv = modelViewMatrix * vec4(p, 1.); gl_PointSize = (1.6 + aS * 2.6) * uPR * (6. / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uA; varying float vA;
      void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .0, d); a *= a;
        gl_FragColor = vec4(vec3(1., .82, .38) * 1.6, a * vA * uA); }`,
  });
  const pollen = new THREE.Points(pGeo, pMat); pollen.frustumCulled = false; group.add(pollen);

  /* ekranın üstünden süzülen nergis yaprakları */
  const RAIN = 70;
  const rain = new THREE.InstancedMesh(petalRainGeometry(), new THREE.MeshStandardMaterial({ color: '#fff6dc', emissive: '#d8cba0', side: THREE.DoubleSide, roughness: .7 }), RAIN);
  rain.frustumCulled = false; group.add(rain);
  const drops = Array.from({ length: RAIN }, () => ({ p: new THREE.Vector3(), v: .18 + Math.random() * .2, r: new THREE.Euler(), s: .7 + Math.random() * .6, ph: Math.random() * 6.3, w: 1 + Math.random() * 2 }));

  /* yerleşim & animasyon durumu */
  const g = new Float32Array(N), target = new Float32Array(N), delay = new Float32Array(N), speed = new Float32Array(N);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const centers = new Array(N);
  let clock = 0, nextExtra = 0, rainA = 0, rainT = 0, anyAnim = false, closing = false;
  const camPos = new THREE.Vector3();

  function place(i, x, z, s, faceTo) {
    const y = world.hillH(x, z) - .02;
    const yaw = Math.atan2(faceTo.x - x, faceTo.z - z) + (Math.random() - .5) * 1.1;
    q.setFromAxisAngle(up, yaw);
    const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), (Math.random() - .5) * .18); q.multiply(tilt);
    sc.setScalar(s);
    m4.compose(new THREE.Vector3(x, y, z), q, sc);
    for (const m of [petals, corona, stems]) m.setMatrixAt(i, m4);
    centers[i] = new THREE.Vector3(x, y, z);
  }
  const flush = () => { for (const m of [petals, corona, stems]) m.instanceMatrix.needsUpdate = true; };

  function plantAround(camera, avoid = []) {
    camPos.copy(camera.position);
    const look = new THREE.Vector3(); camera.getWorldDirection(look);
    const right = new THREE.Vector3().crossVectors(look, up).normalize();
    const fwd = new THREE.Vector3(look.x, 0, look.z).normalize();
    // görüş açısına göre yerleştir (dikey telefonda yatay açı dardır)
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camera.aspect;
    let i = 0, tries = 0;
    while (i < count && tries++ < count * 60) {
      // yakın kenarlar ve köşeler yoğun, uzak tarla seyrek; karakterlerin önündeki şerit açık
      const d = 2.1 + Math.pow(Math.random(), 1.35) * 8.2;
      const half = d * tanH * 1.12 + .12;
      const lat = (Math.random() * 2 - 1) * half;
      const x = camPos.x + fwd.x * d + right.x * lat, z = camPos.z + fwd.z * d + right.z * lat;
      const edge = Math.abs(lat) / half;
      if (d < 4.6 && edge < .34 + (4.6 - d) * .08) continue;               // ortadan karakterlere giden yol açık
      if (avoid.some((a) => Math.hypot(a.x - x, a.z - z) < a.r)) continue;
      const near = 1 - Math.min(1, (d - 2.1) / 4);
      place(i, x, z, (.8 + Math.random() * .4) * (1 + near * .3), camPos);
      i++;
    }
    for (; i < count; i++) { place(i, 0, -40, .001, camPos); }
    for (let j = count; j < N; j++) { place(j, 0, -40, .001, camPos); g[j] = target[j] = 0; }
    flush();
    drops.forEach((d) => resetRain(d, false)); pollen.userData.placed = false;
  }

  function bloomAll() {
    group.visible = true; closing = false;
    let maxD = 0; for (let i = 0; i < count; i++) maxD = Math.max(maxD, centers[i].distanceTo(camPos));
    for (let i = 0; i < count; i++) {
      const d = centers[i].distanceTo(camPos) / maxD;
      g[i] = 0; target[i] = 1; speed[i] = 1 / (1.5 + Math.random() * .8);
      delay[i] = clock + d * 2.2 + Math.random() * .5;                       // yakından uzağa dalga dalga
    }
    anyAnim = true;
  }

  function bloomAt(point, n = 5) {
    for (let k = 0; k < n; k++) {
      const i = count + (nextExtra++ % extra);
      const a = Math.random() * 6.283, r = .12 + Math.random() * .38;
      place(i, point.x + Math.cos(a) * r, point.z + Math.sin(a) * r, .85 + Math.random() * .4, camPos);
      g[i] = 0; target[i] = 1; speed[i] = 1 / (1 + Math.random() * .5); delay[i] = clock + k * .08;
    }
    flush(); anyAnim = true;
  }

  function closeAll() {
    closing = true;
    for (let i = 0; i < N; i++) { target[i] = 0; speed[i] = 1 / .9; delay[i] = clock + Math.random() * .35; }
    anyAnim = true;
  }

  function resetRain(d, top) {
    d.p.set(camPos.x + (Math.random() - .5) * 5, top ? 3.2 + Math.random() * 2 : Math.random() * 4.5, camPos.z - 1 - Math.random() * 5);
  }
  drops.forEach((d) => resetRain(d, false));

  return {
    group,
    get visible() { return group.visible; },
    plantAround, bloomAll, bloomAt, closeAll,
    update(t, dt) {
      uT.value = t; clock = t;
      if (!group.visible) return;
      pMat.uniforms.uPR.value = world.renderer.getPixelRatio();
      if (anyAnim) {
        let moving = false, alive = false;
        for (let i = 0; i < N; i++) {
          if (t >= delay[i] && g[i] !== target[i]) {
            const s = dt * speed[i];
            g[i] = target[i] > g[i] ? Math.min(target[i], g[i] + s) : Math.max(target[i], g[i] - s);
            moving = true;
          }
          if (g[i] > 0) alive = true;
          aG.array[i] = g[i];
        }
        aG.needsUpdate = true;
        anyAnim = moving || alive && closing;
        if (closing && !alive) { group.visible = false; anyAnim = false; }
      }
      // polen ve yaprak yağmuru bahçeyle birlikte gelir/gider
      rainA += ((closing ? 0 : 1) - rainA) * Math.min(1, dt * 1.2);
      pMat.uniforms.uA.value = rainA;
      if (!pollen.userData.placed) {
        for (let i = 0; i < POL; i++) {
          const d = 1.5 + Math.random() * 6, lat = (Math.random() * 2 - 1) * (d * .6);
          pPos[i * 3] = camPos.x + lat; pPos[i * 3 + 1] = Math.random() * 2.6; pPos[i * 3 + 2] = camPos.z - d;
        }
        pGeo.attributes.position.needsUpdate = true; pollen.userData.placed = true;
      }
      rainT += dt;
      for (let i = 0; i < RAIN; i++) {
        const d = drops[i];
        d.p.y -= d.v * dt; d.p.x += Math.sin(t * .7 + d.ph) * .12 * dt;
        if (d.p.y < world.hillH(d.p.x, d.p.z)) resetRain(d, true);
        d.r.set(t * .9 * d.w + d.ph, t * .6 + d.ph * 2, Math.sin(t + d.ph) * .8);
        q.setFromEuler(d.r); sc.setScalar(d.s * rainA);
        m4.compose(d.p, q, sc); rain.setMatrixAt(i, m4);
      }
      rain.instanceMatrix.needsUpdate = true;
    },
  };
}
