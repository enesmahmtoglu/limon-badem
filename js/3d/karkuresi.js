import * as THREE from 'three';

// Kar küresi: cam kubbe + ahşap kaide + kaideyle zemin arasını kapatan karlı etek + sıcak oda (masa, bokeh ışıklar).
export const KURE = { C: new THREE.Vector3(0, 2.2, 0), R: 7.7, CLIP: 7.3, TOP: -.22 };

function plaqueTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 192); g.addColorStop(0, '#f3d27a'); g.addColorStop(.5, '#d9a63a'); g.addColorStop(1, '#a8741c');
  x.fillStyle = g; x.beginPath(); x.roundRect(8, 8, 1008, 176, 40); x.fill();
  x.strokeStyle = 'rgba(90,55,10,.6)'; x.lineWidth = 6; x.beginPath(); x.roundRect(26, 26, 972, 140, 28); x.stroke();
  x.fillStyle = '#5a3708'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'italic 600 96px Fraunces, Georgia, serif';
  x.fillText('Limon & Badem', 512, 100);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function createGlobe(world) {
  const group = new THREE.Group(); group.visible = false; world.scene.add(group);
  const { C, R, CLIP, TOP } = KURE;

  /* cam: kenarda parlayan fresnel + iki yumuşak pencere yansıması */
  const glassMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uT: { value: 0 }, uGlint: { value: 0 } },
    vertexShader: `varying vec3 vN, vV, vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz;
      vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uT, uGlint; varying vec3 vN, vV, vW;
      void main(){
        float f = pow(1. - max(dot(vN, vV), 0.), 3.);
        vec3 n = normalize(vN);
        // pencere yansımaları (sol üst) ve sıcak oda ışığı (sağ)
        // yumuşak, kavisli pencere parıltısı (sol üst) + ince dikey çizgi (sağ)
        float win = smoothstep(.5, .6, -n.x) * (1. - smoothstep(.74, .84, -n.x)) * smoothstep(.18, .3, n.y) * (1. - smoothstep(.5, .62, n.y)) * step(0., n.z);
        float win2 = 0.;
        float warm = smoothstep(.75, .98, dot(n, normalize(vec3(.8, .25, .55)))) * .5;
        float sweep = smoothstep(.06, 0., abs(dot(n, normalize(vec3(1., .4, .3))) - (uGlint * 2. - 1.))) * uGlint * (1. - uGlint) * 4.;
        vec3 col = vec3(.92, .96, 1.) * (f * .9 + win * 1. + win2 * 1.2 + sweep * .8) + vec3(1., .75, .45) * warm * .35;
        float a = .03 + f * .42 + win * .16 + win2 * .3 + warm * .12 + sweep * .4;
        gl_FragColor = vec4(col, clamp(a, 0., .85));
      }`,
  });
  const glass = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 40, 0, Math.PI * 2, 0, Math.acos((TOP - C.y) / R)), glassMat);
  glass.position.copy(C); glass.renderOrder = 10; group.add(glass);
  const backMat = new THREE.MeshBasicMaterial({ color: '#cfe0f7', transparent: true, opacity: .05, side: THREE.BackSide, depthWrite: false });
  const back = new THREE.Mesh(glass.geometry, backMat); back.position.copy(C); back.renderOrder = 9; group.add(back);

  /* ahşap kaide (torna profili) + altın şerit + plaka */
  const wood = new THREE.MeshStandardMaterial({ color: '#5a3322', roughness: .45, metalness: .05, emissive: '#1c0d06' });
  const gold = new THREE.MeshStandardMaterial({ color: '#e0b04a', roughness: .3, metalness: .85, emissive: '#3a2608' });
  const prof = [[CLIP + .05, TOP + .02], [8.05, TOP + .02], [8.15, TOP - .15], [8.0, TOP - .4], [8.2, TOP - .8], [8.55, TOP - 1.6], [8.8, TOP - 2.4], [8.95, TOP - 2.55], [8.95, TOP - 2.75], [0, TOP - 2.75]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const base = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), wood); base.receiveShadow = true; group.add(base);
  const band = new THREE.Mesh(new THREE.TorusGeometry(8.12, .07, 10, 120), gold); band.rotation.x = Math.PI / 2; band.position.y = TOP - .5; group.add(band);
  const band2 = band.clone(); band2.scale.setScalar(8.9 / 8.12); band2.position.y = TOP - 2.45; group.add(band2);
  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(4.2, .79), new THREE.MeshStandardMaterial({ map: plaqueTexture(), roughness: .35, metalness: .6, emissive: '#ffffff', emissiveIntensity: .12 }));
  plaque.material.emissiveMap = plaque.material.map;
  plaque.position.set(0, TOP - 1.45, 8.72); plaque.rotation.x = -.29; group.add(plaque);

  /* kesilen zeminin kenarını kapatan karlı etek */
  {
    const SEG = 160, pos = [], idx = [];
    for (let i = 0; i <= SEG; i++) {
      const a = i / SEG * Math.PI * 2, x = Math.cos(a) * CLIP, z = Math.sin(a) * CLIP;
      pos.push(x, TOP, z, x, world.hillH(x, z) + .02, z);
      if (i < SEG) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setIndex(idx); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    group.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#e9f1ff', roughness: .95, side: THREE.DoubleSide, emissive: '#3a4660' })));
  }

  /* oda: koyu ahşap masa + sıcak bokeh ışıkları + sıcak lamba */
  const table = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.MeshStandardMaterial({ color: '#2a1810', roughness: .6, metalness: .1 }));
  table.rotation.x = -Math.PI / 2; table.position.y = TOP - 2.76; table.receiveShadow = true; group.add(table);
  const BN = 46, bp = new Float32Array(BN * 3), bs = new Float32Array(BN), bc = new Float32Array(BN * 3);
  const warmCols = ['#ffcf7a', '#ffb36b', '#ffd9a8', '#ff9f6b', '#fff1c9'].map((h) => new THREE.Color(h));
  for (let i = 0; i < BN; i++) {
    const a = (Math.random() - .5) * 2.6, r = 45 + Math.random() * 30;
    bp.set([Math.sin(a) * r, -2 + Math.random() * 26, -Math.cos(a) * r], i * 3); bs[i] = Math.random();
    const c = warmCols[i % warmCols.length]; bc.set([c.r, c.g, c.b], i * 3);
  }
  const bg = new THREE.BufferGeometry();
  bg.setAttribute('position', new THREE.BufferAttribute(bp, 3)); bg.setAttribute('aS', new THREE.BufferAttribute(bs, 1)); bg.setAttribute('color', new THREE.BufferAttribute(bc, 3));
  const bokehMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, fog: false,
    uniforms: { uT: { value: 0 }, uPR: { value: 1 } },
    vertexShader: `attribute float aS; uniform float uT, uPR; varying float vA; varying vec3 vC;
      void main(){ vC = color; vA = .25 + .2 * sin(uT * (.4 + aS) + aS * 20.);
        vec4 mv = modelViewMatrix * vec4(position, 1.); gl_PointSize = (40. + aS * 70.) * uPR * (40. / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vA; varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5);
      float a = smoothstep(.5, .42, d) * (.55 + .45 * smoothstep(.0, .5, d)); gl_FragColor = vec4(vC, a * vA); }`,
  });
  const bokeh = new THREE.Points(bg, bokehMat); bokeh.frustumCulled = false; group.add(bokeh);
  const lamp = new THREE.PointLight('#ffb070', 0, 70, 1.2); lamp.position.set(16, 14, 18); world.scene.add(lamp);   // hep sahnede: ışık sayısı değişip bütün shader'lar yeniden derlenmesin

  /* kürenin kendi kar taneleri: sakinken yavaşça düşer, sallanınca girdap olur */
  const FN = 700, fp = new Float32Array(FN * 3), fr = new Float32Array(FN * 4);
  for (let i = 0; i < FN; i++) {
    let x, y, z; do { x = (Math.random() * 2 - 1) * R; y = Math.random() * R; z = (Math.random() * 2 - 1) * R; } while (Math.hypot(x, y, z) > R * .92);
    fp.set([x, y, z], i * 3); fr.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
  }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('aR', new THREE.BufferAttribute(fr, 4));
  const flakeMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uT: { value: 0 }, uPR: { value: 1 }, uStorm: { value: 0 }, uC: { value: C }, uR: { value: R * .93 } },
    vertexShader: `attribute vec4 aR; uniform float uT, uPR, uStorm, uR; uniform vec3 uC; varying float vA;
      void main(){
        vec3 p = position;
        float calm = 1. - uStorm;
        // sakin: tabana doğru yavaşça düşer (döngü), taban yakınında birikmiş gibi yavaşlar
        float h = mod(p.y - uT * (.12 + aR.x * .18), uR) ;
        p.y = mix(h * .9 - 1.6, p.y + 2.5 * sin(uT * 2. + aR.y * 6.28), uStorm);
        float a = uStorm * (uT * (1.4 + aR.z * 1.8) + aR.w * 6.28);
        p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz * (1. - .25 * uStorm * aR.y);
        p.x += sin(uT * .8 + aR.w * 9.) * .35 * calm;
        vec3 w = p + uC;
        if (length(p) > uR) w = vec3(0., -60., 0.);
        vec4 mv = modelViewMatrix * vec4(w, 1.);
        gl_PointSize = (2.4 + aR.y * 3.2 + uStorm * 1.5) * uPR * (36. / -mv.z);
        vA = (.45 + aR.x * .5) * (.7 + .3 * uStorm);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1.), smoothstep(.5, .1, d) * vA); }`,
  });
  const flakes = new THREE.Points(fg, flakeMat); flakes.frustumCulled = false; flakes.renderOrder = 8; group.add(flakes);

  let glint = -1, shakeT = -1;
  return {
    group,
    show(on) { group.visible = on; lamp.intensity = on ? 260 : 0; },
    shake() { glint = 0; shakeT = 0; },
    // kameraya eklenecek sarsıntı (dünya birimi)
    shakeOffset(out) {
      if (shakeT < 0) return out.set(0, 0, 0);
      const k = Math.max(0, 1 - shakeT / .9);
      return out.set(Math.sin(shakeT * 47) * .55 * k, Math.sin(shakeT * 31 + 1) * .3 * k, 0);
    },
    setStorm(k) { flakeMat.uniforms.uStorm.value = k; },
    update(t, dt) {
      if (!group.visible) return;
      flakeMat.uniforms.uT.value = t; flakeMat.uniforms.uPR.value = world.renderer.getPixelRatio();
      bokehMat.uniforms.uT.value = t; bokehMat.uniforms.uPR.value = world.renderer.getPixelRatio();
      if (shakeT >= 0) { shakeT += dt; if (shakeT > 1) shakeT = -1; }
      if (glint >= 0) { glint += dt / 1.6; if (glint > 1) glint = -1; }
      glassMat.uniforms.uGlint.value = Math.max(0, glint);
    },
  };
}
