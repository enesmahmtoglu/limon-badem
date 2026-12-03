import * as THREE from 'three';
import { createSnowballs } from '../3d/kartopu.js';
import { createSnowballGame } from '../lib/kartopu-oyun.js';

// Kartopu savaşı: İpek dokunduğu yere kartopu atar, Limon kaçar ve arada geri atar; Badem kenarda hakem. Kaybetmek yok.
const FIELD = new THREE.Vector3(.45, 0, -2.2);
const HAKEM = new THREE.Vector3(-1.05, 0, .9);   // Badem oyun boyunca kenarda hakem
const GOVDE = new THREE.Vector3(0, .6, -.15);     // fokun gövde merkezi (isabet noktası)
const GERI_AT = [6, 12, 16];            // Limon'un geri attığı saniyeler

export function createKartopuScene(ctx) {
  const snow = createSnowballs(ctx.world);
  const skor = document.getElementById('skor');
  const leke = document.getElementById('kar-lekesi');
  const plane = new THREE.Plane(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const v = new THREE.Vector3(), w = new THREE.Vector3();
  let game = null, state = 'idle', gen = 0, played = 0, nextMove = 0, targetX = FIELD.x, hitT = -9, canAdvanceAt = Infinity, backs = 0;
  const home = { pos: new THREE.Vector3(), rotY: 0, baseY: 0 }, hhome = { pos: new THREE.Vector3(), rotY: 0, baseY: 0 };
  const save = (h, g) => { h.pos.copy(g.position); h.rotY = g.rotation.y; h.baseY = g.userData.baseY || 0; };
  const restore = (h, g) => { g.position.copy(h.pos); g.rotation.set(0, h.rotY, 0); g.userData.baseY = h.baseY; };

  const rakip = () => ctx.limon, hakem = () => ctx.badem;
  const body = () => w.copy(GOVDE).applyQuaternion(rakip().group.quaternion).add(rakip().group.position);
  function showScore() { skor.textContent = `❄ ${game.hits}  ·  ${Math.ceil(game.timeLeft)} sn`; }

  function splat() {
    // ekranın bir köşesine kar çarpar, sonra erir
    leke.innerHTML = Array.from({ length: 4 }, () => {
      const x = Math.random() < .5 ? 5 + Math.random() * 25 : 70 + Math.random() * 25, y = 15 + Math.random() * 65, s = 90 + Math.random() * 110;
      return `<i style="left:${x}%;top:${y}%;width:${s}px;height:${s * (.8 + Math.random() * .3)}px"></i>`;
    }).join('');
    leke.classList.remove('eri'); leke.classList.add('acik');
    void leke.offsetWidth;
    setTimeout(() => leke.classList.add('eri'), 60);
    ctx.ses.play('splat');
  }

  function finish(my) {
    state = 'bitti'; canAdvanceAt = performance.now() + 1200;   // hızlı dokunurken "Kazanan" ekranı atlanmasın
    const { ui, fx, ses, METIN } = ctx;
    ui.setLines(METIN.kartopuBitis);
    fx.confetti(body().clone().add(v.set(0, .5, 0)), 180);
    ses.play('shimmer'); hakem().celebrate();
    setTimeout(() => { if (my === gen) rakip().wave(); }, 500);
    setTimeout(() => { if (my === gen) skor.classList.add('gizli'); }, 2500);
  }

  function throwBack(my) {
    const { world } = ctx;
    rakip().wave();
    const from = body().clone().add(v.set(.25, .45, .3));
    const cam = world.camera.position.clone(), dir = new THREE.Vector3(); world.camera.getWorldDirection(dir);
    const to = cam.addScaledVector(dir, .45);
    setTimeout(() => {
      if (my !== gen || state !== 'oyun') return;
      snow.throwTo(from, to, .75, { onLand: () => { if (my === gen) splat(); } });
      ctx.ses.play('whoosh');
    }, 250);
  }

  return {
    id: 'kartopu',
    get tapAdvances() { return state === 'bitti' && performance.now() > canAdvanceAt; },
    async enter() {
      const { ui, rig, metin } = ctx;
      const r = rakip(), h = hakem();
      const my = ++gen;
      game = createSnowballGame(); played = 0; backs = 0; hitT = -9; canAdvanceAt = Infinity; state = 'hazir';
      r.stopHop(); h.stopHop();
      save(home, r.group); save(hhome, h.group);
      const ly = ctx.world.hillH(HAKEM.x, HAKEM.z);
      h.group.position.set(HAKEM.x, ly, HAKEM.z); h.group.userData.baseY = ly; h.group.rotation.y = .75;
      const y = ctx.world.hillH(FIELD.x, FIELD.z);
      r.group.position.set(FIELD.x, y, FIELD.z); r.group.userData.baseY = y; r.group.rotation.y = .15; targetX = FIELD.x;
      plane.set(new THREE.Vector3(0, 0, 1), -FIELD.z);
      h.setLook(body().clone()); r.setLook(null);
      ui.setLines(metin.kartopu, { delay: 400 });
      showScore(); skor.classList.remove('gizli');
      await rig.goTo('kartopu', 2);
      if (my === gen) { state = 'oyun'; r.setLook(ctx.world.camera.position); }
    },
    async exit() {
      gen++; state = 'idle';
      snow.clear(); skor.classList.add('gizli'); leke.classList.remove('acik', 'eri');
      const { ui } = ctx;
      const r = rakip(), h = hakem();
      r.stopHop(); h.stopHop();
      restore(home, r.group); restore(hhome, h.group);
      r.setLook(null); h.setLook(null); ui.clear();
    },
    onTap(raycaster) {
      if (state === 'bitti') return false;
      if (state !== 'oyun') return true;
      const my = gen;
      const ray = raycaster.ray;
      let to = ray.intersectPlane(ground, new THREE.Vector3());
      if (!to || to.z < FIELD.z - 3) to = ray.at(9, new THREE.Vector3()).setY(0);
      const cam = ctx.world.camera.position;
      const from = new THREE.Vector3().copy(cam).addScaledVector(ray.direction, .6).add(v.set(.12, -.38, 0));
      const ok = snow.throwTo(from, to, .65, {
        check: (p) => p.distanceTo(body()) < .55,
        onLand: (p, hit) => {
          if (my !== gen) return;
          if (hit && state === 'oyun') {
            snow.puff(p, 60, 1.2); ctx.ses.play('pop'); hitT = performance.now() / 1000;
            game.hit(); showScore(); hakem().celebrate();
            if (game.done) finish(my);
          } else snow.puff(p.setY(Math.max(p.y, ctx.world.hillH(p.x, p.z) + .05)), 22, .7);
        },
      });
      if (ok) ctx.ses.play('hop');
      return true;
    },
    update(t, dt) {
      snow.update(dt);
      if (state !== 'oyun' && state !== 'bitti') return;
      const b = rakip().group;
      if (state === 'oyun') {
        played += dt; game.tick(dt); showScore();
        if (backs < GERI_AT.length && played >= GERI_AT[backs]) { backs++; throwBack(gen); }
        // kaçış: belirsiz aralıklarla yeni bir yere koş
        nextMove -= dt;
        if (nextMove <= 0) { nextMove = .8 + Math.random() * .7; targetX = -.3 + Math.random() * 1.8; }
        if (game.done) finish(gen);
      } else targetX = FIELD.x;
      const dx = targetX - b.position.x;
      b.position.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * 2.2);
      b.position.z = FIELD.z;
      b.userData.baseY = ctx.world.hillH(b.position.x, FIELD.z);
      // koşarken hafif zıplama ve yana yatma; isabet alınca sendeleme
      const run = Math.min(1, Math.abs(dx) * 2);
      if (!rakip().hopping) b.position.y = b.userData.baseY + Math.abs(Math.sin(t * 14)) * .06 * run;
      const since = performance.now() / 1000 - hitT;
      b.rotation.z = -Math.sign(dx) * .12 * run + (since < 1.2 ? Math.sin(since * 22) * .28 * (1 - since / 1.2) : 0);
    },
  };
}
