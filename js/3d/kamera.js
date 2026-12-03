import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// Dikey telefon kadrajı için yazıldı; yatay ekranda mesafe kısalır.
// lift: uzun ekranlarda (20:9 gibi) kamera ve bakış noktası birlikte bu kadar yükselir, kahramanlar aşağı iner ve
// ekranın altı boş kar olarak kalmaz; tall: aynı ekranlarda kamera bu oranda yaklaşır.
export const SHOTS = {
  gok: { pos: V(6.5, 7.5, 5.2), look: V(.15, 1.2, 0) },
  karsilama: { pos: V(0, 1.9, 8.2), look: V(.15, 1.2, 0), lift: .75, tall: .86 },
  hazirlik: { pos: V(-1.0, 2.1, 9.6), look: V(.2, 1.7, -2.5), lift: .9, tall: .88 },
  kartopu: { pos: V(.2, 2.3, 6.2), look: V(.3, .85, -1.6), lift: .55, tall: .9 },
  anilar: { pos: V(0, 2.1, 7.6), look: V(0, 2.0, 1.2), lift: .35, tall: .92 },
  sarkilar: { pos: V(.5, 3.0, 9.0), look: V(.25, -.5, .4) },
  karkuresi: { pos: V(0, 9.5, 37), look: V(0, 3.4, 0) },
  nergisler: { pos: V(0, 1.5, 6.4), look: V(.1, 1.0, 0) },
  mektup: { pos: V(1.9, 1.55, 4.6), look: V(.8, 1.05, .2), lift: .3, tall: .9 },
  davetiye: { pos: V(-.2, 3.0, 7.9), look: V(.1, .85, 1.2), lift: .8, tall: .86 },
  pasta: { pos: V(0, 1.7, 6.6), look: V(0, .95, 1.3), lift: .3, tall: .95 },
};

const easeInOut = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createRig(camera) {
  const pos = SHOTS.gok.pos.clone(), look = SHOTS.gok.look.clone();
  let lift = 0, tall = 1;
  let tween = null;
  const tilt = new THREE.Vector2(), tiltT = new THREE.Vector2();
  let hasTilt = false;
  addEventListener('deviceorientation', (e) => {
    if (e.gamma == null) return; hasTilt = true;
    tiltT.set(THREE.MathUtils.clamp(e.gamma / 35, -1, 1), THREE.MathUtils.clamp((50 - e.beta) / 35, -1, 1));
  });

  function goTo(name, dur = 2.2, ease = easeInOut) {
    const s = SHOTS[name];
    if (reduced) dur = Math.min(dur, 1.2);
    return new Promise((resolve) => {
      tween?.resolve();
      tween = { fromP: pos.clone(), fromL: look.clone(), toP: s.pos.clone(), toL: s.look.clone(), fromLift: lift, toLift: s.lift || 0, fromTall: tall, toTall: s.tall || 1, t: 0, dur, ease, resolve };
    });
  }

  const off = new THREE.Vector3(), target = new THREE.Vector3(), lookAt = new THREE.Vector3();
  return {
    shots: SHOTS,
    goTo,
    // perde arkasında anında konum değiştir (tween yok)
    jump(name) { const s = SHOTS[name]; tween?.resolve(); tween = null; pos.copy(s.pos); look.copy(s.look); lift = s.lift || 0; tall = s.tall || 1; },
    intro(name = 'karsilama') { pos.copy(SHOTS.gok.pos); look.copy(SHOTS.gok.look); lift = 0; tall = 1; return goTo(name, reduced ? 1.5 : 4.5, easeOut); },
    update(t, dt, pointer) {
      if (tween) {
        tween.t += dt;
        const k = tween.ease(Math.min(tween.t / tween.dur, 1));
        pos.lerpVectors(tween.fromP, tween.toP, k);
        look.lerpVectors(tween.fromL, tween.toL, k);
        lift = tween.fromLift + (tween.toLift - tween.fromLift) * k; tall = tween.fromTall + (tween.toTall - tween.fromTall) * k;
        // yolda hafif kavis: ortada biraz yüksel
        pos.y += Math.sin(k * Math.PI) * .35 * Math.min(tween.fromP.distanceTo(tween.toP) / 4, 1);
        if (tween.t >= tween.dur) { const r = tween.resolve; tween = null; r(); }
      }
      tilt.lerp(hasTilt ? tiltT : pointer, .05);
      // yatayda biraz yakınlaş
      // uzun dikey ekran (20:9 ≈ .45) → 1, 16:9 (.56) → ~.25, daha geniş → 0
      const tallK = THREE.MathUtils.clamp((.6 - camera.aspect) / .15, 0, 1);
      const k = camera.aspect < 1 ? 1 - (1 - tall) * tallK : .72;
      off.subVectors(pos, look).multiplyScalar(k);
      const amp = reduced ? .3 : 1;
      off.applyAxisAngle(THREE.Object3D.DEFAULT_UP, (tilt.x * .16 + Math.sin(t * .15) * .05) * amp);
      const up = lift * tallK;
      target.copy(look).add(off); target.y += up;
      target.y += (tilt.y * .22 + Math.sin(t * .3) * .04) * amp;
      camera.position.copy(target);
      lookAt.copy(look); lookAt.y += up;
      camera.lookAt(lookAt);
    },
  };
}
