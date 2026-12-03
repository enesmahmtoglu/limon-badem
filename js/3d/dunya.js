import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { TIERS } from '../lib/kalite.js';

// Tekrarlanabilir rastgelelik: her açılışta aynı manzara.
export function rng(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

export function hillH(x, z) {
  const r = Math.hypot(x, z);
  const flat = THREE.MathUtils.smoothstep(r, 3.5, 11);
  return flat * (Math.sin(x * .33) * 1.1 + Math.cos(z * .27 + 1.3) * 1.3 + Math.sin((x + z) * .7) * .35 + .4) + .015 * Math.sin(x * 2.7) * Math.cos(z * 3.1);
}

const SNOW_MAX = 4000;

export function createWorld(canvas, tierName) {
  let tier = TIERS[tierName];
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, tier.pr));
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#13244a', 0.04);
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);
  const tickers = [];

  // gökyüzü
  {
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color('#050a1c') }, bot: { value: new THREE.Color('#2a4a82') }, glow: { value: new THREE.Color('#ff7fb0') }, uGlow: { value: 0 } },
      vertexShader: 'varying vec3 vP; void main(){ vP=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform vec3 top,bot,glow; uniform float uGlow; varying vec3 vP;
        void main(){ float h=clamp(vP.y*1.6+.15,0.,1.); vec3 c=mix(bot,top,pow(h,.7));
          c+=glow*uGlow*pow(1.-h,2.)*.22;
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), m); scene.add(skyMesh);
    scene.userData.sky = m; scene.userData.skyMesh = skyMesh;
  }

  // yıldızlar
  {
    const R = rng(7), n = 1000, p = new Float32Array(n * 3), s = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const th = R() * Math.PI * 2, ph = R() * 1.25 + .1;
      p.set([Math.cos(th) * Math.cos(ph) * 80, Math.sin(ph) * 80, Math.sin(th) * Math.cos(ph) * 80], i * 3); s[i] = R();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
      uniforms: { uT: { value: 0 }, uPR: { value: renderer.getPixelRatio() } },
      vertexShader: `attribute float aS; uniform float uT,uPR; varying float vA;
        void main(){ vA=.35+.65*(.5+.5*sin(uT*(1.+aS*2.)+aS*40.)); gl_PointSize=(1.+aS*2.2)*uPR; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.97,.9)*1.3, smoothstep(.5,0.,d)*vA); }',
    });
    const stars = new THREE.Points(g, m); scene.add(stars); scene.userData.stars = stars;
    tickers.push((t) => { m.uniforms.uT.value = t; m.uniforms.uPR.value = renderer.getPixelRatio(); });
  }

  // ay
  const moon = new THREE.Mesh(new THREE.SphereGeometry(2.5, 48, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.05, 1.5), fog: false }));
  moon.position.set(10.5, 22.5, -60); scene.add(moon);

  // ışıklar
  scene.add(new THREE.HemisphereLight('#9fbfff', '#1b2a4a', .9));
  const moonLight = new THREE.DirectionalLight('#dbe7ff', 2.4);
  moonLight.position.set(6, 9, 4); moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(tier.shadow, tier.shadow);
  Object.assign(moonLight.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
  moonLight.shadow.radius = 6; moonLight.shadow.bias = -.0005;
  scene.add(moonLight);
  const warmLight = new THREE.PointLight('#ffd27a', 6, 7, 1.6); scene.add(warmLight);

  // karlı zemin (parıltılı) — kar küresi modunda küre dışı kesilir
  const clipR = { value: 1e4 };
  {
    const g = new THREE.PlaneGeometry(120, 120, 220, 220); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, hillH(pos.getX(i), pos.getZ(i)));
    g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ color: '#e9f1ff', roughness: .92 });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uT = { value: 0 }; sh.uniforms.uClipR = clipR; m.userData.sh = sh;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n  if (length(vWP.xz) > uClipR) discard;')
        .replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform float uT; uniform float uClipR;\nfloat h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}')
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
          vec2 c=floor(vWP.xz*28.); float r=h21(c); vec2 f=fract(vWP.xz*28.)-.5;
          float tw=pow(max(0.,sin(uT*2.+r*60.)),18.);
          gl_FragColor.rgb+=vec3(.9,.95,1.)*step(.985,r)*smoothstep(.22,0.,length(f))*tw*2.;`);
    };
    const ground = new THREE.Mesh(g, m); ground.receiveShadow = true; ground.name = 'zemin'; scene.add(ground);
    tickers.push((t) => { if (m.userData.sh) m.userData.sh.uniforms.uT.value = t; });
  }

  // çamlar: arkadaki yarım halka (süslenecek olanlar) + uzak orman
  const pines = [], forest = [];
  {
    const trunkM = new THREE.MeshStandardMaterial({ color: '#3a2a22', roughness: 1 });
    const leafM = new THREE.MeshStandardMaterial({ color: '#1d3b45', roughness: .9, flatShading: true });
    const snowM = new THREE.MeshStandardMaterial({ color: '#f2f7ff', roughness: .9, flatShading: true });
    const makePine = (x, z, s, rot) => {
      const t = new THREE.Group();
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(.08, .12, .6, 6), trunkM); tr.position.y = .3; t.add(tr);
      for (let k = 0; k < 3; k++) {
        const rad = .9 - k * .22, h = 1.1 - k * .15, y = .55 + k * .55;
        const c = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), leafM); c.position.y = y + h / 2; c.castShadow = true; t.add(c);
        const sc = new THREE.Mesh(new THREE.ConeGeometry(rad * .62, h * .45, 7), snowM); sc.position.y = y + h * .78; t.add(sc);
      }
      t.scale.setScalar(s); t.position.set(x, hillH(x, z) - .05, z); t.rotation.y = rot;
      t.userData.height = 2.75 * s;
      scene.add(t); return t;
    };
    const R = rng(42);
    for (let i = 0; i < 7; i++) {
      const a = THREE.MathUtils.degToRad(-160 + i * 23 + (R() - .5) * 8), r = 5 + R() * 1.2;
      pines.push(makePine(Math.cos(a) * r, Math.sin(a) * r - .5, 1.05 + R() * .35, R() * 6));
    }
    for (let i = 0; i < 60; i++) {
      const a = R() * Math.PI * 2, r = 8 + R() * 22, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (z > 3 && Math.abs(x) < 7) continue;   // kameranın önünü boş bırak
      forest.push(makePine(x, z, .7 + R() * .9, R() * 6));
    }
  }

  // fener
  const lantern = new THREE.Group();
  {
    const metal = new THREE.MeshStandardMaterial({ color: '#2b2422', roughness: .5, metalness: .6 });
    const add = (geo, y, rot) => { const m = new THREE.Mesh(geo, metal); m.position.y = y; if (rot) m.rotation.y = rot; m.castShadow = true; lantern.add(m); };
    add(new THREE.CylinderGeometry(.03, .045, 1.35, 8), .67);
    add(new THREE.ConeGeometry(.17, .12, 4), 1.86, Math.PI / 4);
    add(new THREE.BoxGeometry(.22, .03, .22), 1.4);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(.085, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.6, 1.1) }));
    glow.position.y = 1.6; lantern.add(glow);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(.2, .36, .2), new THREE.MeshPhysicalMaterial({ color: '#ffe2a8', transparent: true, opacity: .25, roughness: .1 }));
    glass.position.y = 1.6; lantern.add(glass);
    lantern.position.set(-1.8, hillH(-1.8, -1.5), -1.5); scene.add(lantern);
    warmLight.position.set(-1.8, lantern.position.y + 1.6, -1.5);
    tickers.push((t) => { warmLight.intensity = 6 + Math.sin(t * 3.1) * .4 + Math.sin(t * 7.3) * .25; });
  }

  // kar yağışı
  const snowMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uT: { value: 0 }, uPR: { value: renderer.getPixelRatio() }, uH: { value: 14 }, uWind: { value: new THREE.Vector2() }, uSpeed: { value: matchMedia('(prefers-reduced-motion: reduce)').matches ? .5 : 1 },
      uGlobe: { value: 0 }, uStorm: { value: 0 }, uC: { value: new THREE.Vector3(0, 2.2, 0) }, uR: { value: 7.5 } },
    vertexShader: `attribute vec4 aR; uniform float uT,uPR,uH,uSpeed,uGlobe,uStorm,uR; uniform vec3 uC; uniform vec2 uWind; varying float vA;
      void main(){
        vec3 p=position; float t=uT*uSpeed;
        p.y=mod(p.y-t*(.35+aR.x*.55),uH)-2.;
        p.x+=sin(t*(.4+aR.y)+aR.z*6.28)*.45+uWind.x*(p.y+2.)*.15;
        p.z+=cos(t*(.3+aR.z)+aR.y*6.28)*.35;
        // kar küresi sallanınca: kar girdap gibi döner ve yükselir
        if (uStorm > 0.) {
          float a = uStorm * (uT * (1.2 + aR.y * 1.6) + aR.z * 6.28) * .9;
          p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
          p.y += uStorm * (2.5 + 2.5 * sin(uT * 2.3 + aR.x * 6.28));
        }
        if (uGlobe > .5 && length(p - uC) > uR) p = vec3(0., -50., 0.);   // küre dışındaki kar görünmez
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_PointSize=(4.+aR.w*9.)*uPR*(6./-mv.z);
        vA=smoothstep(40.,4.,-mv.z)*smoothstep(.3,1.2,-mv.z)*(.55+aR.w*.45);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: 'varying float vA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.),smoothstep(.5,.1,d)*vA); }',
  });
  const snowGeo = new THREE.BufferGeometry();
  {
    const R = rng(3), p = new Float32Array(SNOW_MAX * 3), r = new Float32Array(SNOW_MAX * 4);
    for (let i = 0; i < SNOW_MAX; i++) {
      p.set([(R() - .5) * 26, R() * 14, (R() - .5) * 26], i * 3);
      for (let k = 0; k < 4; k++) r[i * 4 + k] = R();
    }
    snowGeo.setAttribute('position', new THREE.BufferAttribute(p, 3)); snowGeo.setAttribute('aR', new THREE.BufferAttribute(r, 4));
    snowGeo.setDrawRange(0, tier.snow);
    const snow = new THREE.Points(snowGeo, snowMat); snow.frustumCulled = false; scene.add(snow);
  }

  // post-process
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), .6, .7, 1.05);
  bloom.enabled = tier.bloom;
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    composer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect < 1 ? 52 : 40;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();

  return {
    renderer, scene, camera, composer, warmLight, moonLight, lantern, pines, forest, hillH, tickers,
    sky: scene.userData.sky,
    get tier() { return tier; },
    update(t, dt, pointer) {
      snowMat.uniforms.uT.value = t;
      snowMat.uniforms.uWind.value.set(pointer.x * .6, 0);
      for (const f of tickers) f(t, dt);
    },
    render() { composer.render(); },
    // Kar küresi modu: dünya cam bir kürenin içinde kalır; dışarısı (orman, gök, ay, yıldız, dış zemin) gizlenir.
    get globe() { return snowMat.uniforms.uGlobe.value > .5; },
    setGlobe(on, { radius = 7.3, room = '#140e0b' } = {}) {
      const { skyMesh, stars } = scene.userData;
      skyMesh.visible = stars.visible = moon.visible = !on;
      for (const f of forest) f.visible = !on;
      clipR.value = on ? radius : 1e4;
      snowMat.uniforms.uGlobe.value = on ? 1 : 0;
      scene.fog.density = on ? .006 : .04;
      scene.fog.color.set(on ? room : '#13244a');
      scene.background = on ? new THREE.Color(room) : null;
    },
    setStorm(k) { snowMat.uniforms.uStorm.value = k; },
    setTier(name) {
      tier = TIERS[name];
      renderer.setPixelRatio(Math.min(devicePixelRatio, tier.pr));
      composer.setPixelRatio?.(renderer.getPixelRatio());
      resize();
      snowGeo.setDrawRange(0, tier.snow);
      snowMat.uniforms.uPR.value = renderer.getPixelRatio();
      bloom.enabled = tier.bloom;
    },
  };
}
