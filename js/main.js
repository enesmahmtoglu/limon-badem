import * as THREE from 'three';
import { createWorld } from './3d/dunya.js';
import { createRig } from './3d/kamera.js';
import { createFurKit } from './3d/tuy.js';
import { createLimon } from './3d/limon.js';
import { createBadem } from './3d/badem.js';
import { createFx } from './3d/efektler.js';
import { pickTier, createAdaptiveQuality, TIERS } from './lib/kalite.js';
import { getMode } from './lib/zaman.js';
import { createFlow } from './lib/sahne-akisi.js';
import { METIN } from './metinler.js';
import { createUI } from './ui.js';
import { SAHNE_SIRASI, SAHNELER } from './sahneler/index.js';
import { createSes } from './ses.js';

const params = new URLSearchParams(location.search);
const DEBUG = params.has('debug');
const mode = getMode(Date.now(), params.get('mod'));
const isMobile = matchMedia('(pointer:coarse)').matches || Math.min(innerWidth, innerHeight) < 700;
const tierName = params.get('kalite') in TIERS ? params.get('kalite') : pickTier({ isMobile, dpr: devicePixelRatio, cores: navigator.hardwareConcurrency || 4 });

const ui = createUI(METIN);
ui.loader.text(METIN.ui.yukleniyor);
ui.loader.progress(.08);

const canvas = document.getElementById('sahne');
const world = createWorld(canvas, tierName);
const rig = createRig(world.camera);
const fur = createFurKit(world, { layerScale: TIERS[tierName].fur / 18 });
const limon = createLimon(fur), badem = createBadem(fur);
limon.group.position.set(-.5, 0, -.1); limon.group.rotation.y = -.4;
badem.group.position.set(1.0, 0, .25); badem.group.rotation.y = -.45;
world.scene.add(limon.group, badem.group);
const fx = createFx(world);
const ses = createSes();
world.onBoom = () => ses.play('firework');
const pointer = new THREE.Vector2();
const raycaster = new THREE.Raycaster();

const ctx = { world, rig, fur, limon, badem, fx, ui, ses, pointer, raycaster, mode, METIN, metin: METIN[mode], skipIntro: false, preload: [] };
const scenes = SAHNE_SIRASI[mode].map((id) => SAHNELER[id](ctx));
const flow = createFlow(scenes);
ctx.flow = flow;
flow.onChange((i) => ui.back(i > 0));

const quality = createAdaptiveQuality({
  start: tierName,
  onChange: (t) => { world.setTier(t); fur.thin(TIERS[t].fur / TIERS[tierName].fur); if (DEBUG) console.info('kalite →', t); },
});

/* ---------- döngü ---------- */
const fpsEl = document.getElementById('fps');
if (DEBUG) fpsEl.classList.remove('gizli');
let fpsAcc = 0, fpsN = 0, simT = 0;
function frame(dt, sample = true) {
  simT += dt; const t = simT;
  rig.update(t, dt, pointer);
  world.update(t, dt, pointer);
  fur.update(t);
  limon.update(t, dt, pointer); badem.update(t, dt, pointer);
  for (const s of scenes) s.update(t, dt, s === flow.current);
  fx.update(t, dt);
  world.render();
  if (sample && !document.hidden) quality.sample(dt);
  if (DEBUG) { fpsAcc += dt; fpsN++; if (fpsAcc > 1) { fpsEl.textContent = `${Math.round(fpsN / fpsAcc)} fps · ${quality.tier} · ${mode}`; fpsAcc = fpsN = 0; } }
}
const clock = new THREE.Clock();
world.renderer.setAnimationLoop(() => frame(Math.min(clock.getDelta(), .05)));

// GPU bağlamı kaybolur ve 3 sn içinde geri gelmezse 2D yedeğe geç
let lostTimer = null;
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  lostTimer = setTimeout(() => { world.renderer.setAnimationLoop(null); import('./yedek.js').then((m) => m.renderYedek()); }, 3000);
});
canvas.addEventListener('webglcontextrestored', () => clearTimeout(lostTimer));

/* ---------- dokunma / kaydırma ---------- */
let down = null;
const ndc = (e) => new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now(), lastX: e.clientX }; pointer.copy(ndc(e)); });
addEventListener('pointermove', (e) => {
  pointer.copy(ndc(e));
  if (down && flow.current?.onDrag) { flow.current.onDrag(e.clientX - down.lastX); down.lastX = e.clientX; }
});
canvas.addEventListener('pointerup', (e) => {
  if (!down) return;
  const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dur = performance.now() - down.t;
  const d = down; down = null;
  if (flow.current?.onDragEnd && moved >= 12) flow.current.onDragEnd(e.clientX - d.x);
  if (moved < 12 && dur < 600) onTap(ndc(e));
});
canvas.addEventListener('pointercancel', () => { down = null; });

function onTap(p) {
  if (!flow.current || flow.busy) return;
  raycaster.setFromCamera(p, world.camera);
  if (flow.current.onTap?.(raycaster) === true) return;
  for (const c of [limon, badem]) {
    if (c.hitTest(raycaster)) {
      c.celebrate(); ses.play('hop');
      fx.hearts(new THREE.Vector3().setFromMatrixPosition(c.head.matrixWorld).add(new THREE.Vector3(0, .45, 0)));
      return;
    }
  }
  if (flow.current.tapAdvances !== false) { ses.play('whoosh'); flow.next(); }
}
// Geri: önce sahnenin kendi geri davranışı (ör. büyütülmüş fotoğrafı kapat), sonra önceki sahne.
async function goBack() {
  if (flow.busy) return false;
  if (flow.current?.onBack?.()) return true;
  return flow.prev();
}
// Geri ok da tarayıcı geçmişi üzerinden gider; böylece ok ve Android geri hareketi aynı yolu izler.
document.getElementById('geri').addEventListener('click', () => {
  if (flow.busy) return;
  if ((history.state?.lb ?? 0) > 0) history.back(); else goBack();
});
// Android geri hareketi siteden çıkmasın: her sahne bir geçmiş kaydı.
try { history.replaceState({ lb: 0 }, ''); } catch { /* yok say */ }
flow.onChange((i) => {
  try { if (i > (history.state?.lb ?? 0)) history.pushState({ lb: i }, ''); else history.replaceState({ lb: i }, ''); } catch { /* yok say */ }
});
addEventListener('popstate', async (e) => {
  const target = e.state?.lb ?? 0;
  if (target >= flow.index) { try { history.replaceState({ lb: flow.index }, ''); } catch { /* yok say */ } return; }
  const before = flow.index;
  await goBack();
  // sahne değişmediyse (fotoğraf kapandı ya da meşguldü) geçmiş kaydını geri koy
  if (flow.index === before) { try { history.pushState({ lb: flow.index }, ''); } catch { /* yok say */ } }
});
document.getElementById('ses').addEventListener('click', () => ses.toggleMute());

/* ---------- yükleme ---------- */
async function preload() {
  const jobs = [
    Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]),
    ...METIN.fotolar.map((f) => new Promise((r) => { const i = new Image(); i.onload = i.onerror = r; i.src = f.dosya; })),
    ...ctx.preload,
    new Promise((r) => setTimeout(r, 900)),
  ];
  let done = 0;
  await Promise.all(jobs.map((j) => j.then(() => ui.loader.progress(.08 + .82 * (++done / jobs.length)))));
  world.renderer.compile(world.scene, world.camera);
  ui.loader.progress(1);
}

async function boot() {
  await preload();
  if (params.has('hizli')) ctx.skipIntro = true;
  else await ui.loader.ready(METIN.ui.basla);
  await ses.unlock();
  ses.music.start();
  ui.loader.hide();
  await flow.start();
  const start = params.get('sahne');
  if (start) await flow.goto(start);
}
boot();

if (DEBUG) {
  window.__lb = {
    world, rig, fur, pointer, limon, badem, fx, flow, ui, ses, ctx, THREE,
    step(sec, fps = 30) { for (let i = 0; i < sec * fps; i++) frame(1 / fps, false); },
    tap(x, y) { onTap(new THREE.Vector2(x, y)); },
    async og(name = 'og') {
      // 1200x630 bağlantı önizlemesi
      const r = world.renderer, c = world.camera;
      r.setPixelRatio(1); r.setSize(1200, 630, false); world.composer.setPixelRatio(1); world.composer.setSize(1200, 630);
      c.aspect = 1200 / 630; c.fov = 34; c.updateProjectionMatrix();
      c.position.set(.15, 1.55, 5.4); c.lookAt(.25, 1.0, 0);
      world.render();
      const url = r.domElement.toDataURL('image/jpeg', .9);
      await fetch('http://127.0.0.1:5181/' + name, { method: 'POST', body: url });
      return name;
    },
    async shot(name = 'shot', cam) {
      frame(1 / 60, false);
      if (cam) { world.camera.position.set(...cam.pos); world.camera.lookAt(...cam.look); world.render(); }
      const url = world.renderer.domElement.toDataURL('image/jpeg', .8);
      await fetch('http://127.0.0.1:5181/' + name, { method: 'POST', body: url });
      return name;
    },
  };
}
