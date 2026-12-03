import * as THREE from 'three';

function sealTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const g = x.createRadialGradient(110, 100, 10, 128, 128, 128);
  g.addColorStop(0, '#fff2a0'); g.addColorStop(.6, '#ffd84a'); g.addColorStop(1, '#d9a91c');
  x.fillStyle = g; x.beginPath();
  for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, r = 118 + (i % 2 ? 6 : -4); x.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); }
  x.fill();
  x.strokeStyle = 'rgba(150,105,10,.55)'; x.lineWidth = 5; x.beginPath(); x.arc(128, 128, 88, 0, Math.PI * 2); x.stroke();
  x.fillStyle = '#9a6a08'; x.font = 'italic 600 74px Fraunces, Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.save(); x.translate(128, 128); x.scale(1, -1); x.fillText('L&B', 0, -6); x.restore();   // silindir kapağının UV'si dikeyde ters çevirir
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.center.set(.5, .5); t.rotation = Math.PI / 2; return t;
}

function paperTexture(lines) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 360; const x = c.getContext('2d');
  x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 512, 360);
  x.strokeStyle = 'rgba(212,167,44,.9)'; x.lineWidth = 6; x.strokeRect(14, 14, 484, 332);
  x.fillStyle = '#162a52'; x.textAlign = 'center';
  lines.forEach(([txt, font, y]) => { x.font = font; x.fillText(txt, 256, y); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// variant 'mektup': küçük kraft zarf · 'davet': büyük krem zarf + mum mühür
export function createEnvelope(world, { variant = 'mektup' } = {}) {
  const big = variant === 'davet';
  const W = big ? 1.3 : .46, H = big ? .86 : .32, D = big ? .05 : .02;
  const color = big ? '#f6eedc' : '#c9a27a';
  const group = new THREE.Group(); group.visible = false;
  const mat = new THREE.MeshStandardMaterial({ color, roughness: .9, emissive: big ? '#8a8170' : '#3a2a1a' });
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), mat); body.castShadow = true; group.add(body);
  // ön yüzdeki V kıvrımları
  const lineM = new THREE.LineBasicMaterial({ color: big ? '#d8c7a6' : '#9c7752' });
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-W / 2, -H / 2, D / 2 + .001), new THREE.Vector3(0, 0, D / 2 + .001), new THREE.Vector3(W / 2, -H / 2, D / 2 + .001)]), lineM));
  // kapak: üst kenardan menteşeli üçgen
  const hinge = new THREE.Group(); hinge.position.set(0, H / 2, D / 2); group.add(hinge);
  const flapShape = new THREE.Shape(); flapShape.moveTo(-W / 2, 0); flapShape.lineTo(W / 2, 0); flapShape.lineTo(0, -H * .62); flapShape.closePath();
  const flap = new THREE.Mesh(new THREE.ShapeGeometry(flapShape), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(big ? .86 : .72), side: THREE.DoubleSide }));
  flap.position.z = .002; hinge.add(flap);
  // içerideki kâğıt / kart
  const cardAnchor = new THREE.Group(); group.add(cardAnchor);
  const paperTex = big ? paperTexture([['Limon & Badem', 'italic 600 44px Fraunces, Georgia, serif', 150], ['🤍', '40px serif', 230]]) : null;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(W * .9, H * .9), new THREE.MeshBasicMaterial({ color: '#fffaf0', map: paperTex, toneMapped: false }));
  paper.position.z = -.003; cardAnchor.add(paper);

  // mum mühür (yalnızca davet)
  let sealL, sealR;
  if (big) {
    const tex = sealTexture();
    const half = (start) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .035, 32, 1, false, start, Math.PI),
        [new THREE.MeshStandardMaterial({ color: '#e8b923', roughness: .35, metalness: .1 }), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })]);
      m.rotation.x = Math.PI / 2; m.position.set(0, .02, D / 2 + .03); return m;
    };
    // CylinderGeometry kapakları UV'yi tüm diske yayar, iki yarım birlikte tam mührü oluşturur
    sealL = half(0); sealR = half(Math.PI);
    hinge.add(sealL, sealR);
    sealL.position.set(0, -H * .5, .03); sealR.position.set(0, -H * .5, .03);
  }

  const anim = [];
  const tween = (dur, fn) => new Promise((res) => anim.push({ t: 0, dur, fn, res }));
  const ease = (k) => 1 - Math.pow(1 - k, 3);
  let pulse = big;

  return {
    group, cardAnchor, paper, seal: big ? [sealL, sealR] : [],
    show(v) { group.visible = v; },
    reset() { for (const a of anim.splice(0)) a.res(); hinge.rotation.x = 0; cardAnchor.position.set(0, 0, 0); if (big) { sealL.visible = sealR.visible = true; sealL.position.x = sealR.position.x = 0; sealL.rotation.z = sealR.rotation.z = 0; pulse = true; } },
    async crackSeal() {
      pulse = false;
      await tween(.5, (k) => {
        const e = ease(k);
        sealL.position.x = -e * .14; sealR.position.x = e * .14;
        sealL.rotation.y = -e * .6; sealR.rotation.y = e * .6;
        sealL.position.y = sealR.position.y = -H * .5 - e * e * .3;
      });
      sealL.visible = sealR.visible = false;
    },
    async open() {
      await tween(.8, (k) => { hinge.rotation.x = -ease(k) * Math.PI * .62; });
      await tween(1.0, (k) => { cardAnchor.position.y = ease(k) * H * (big ? .95 : .8); cardAnchor.position.z = ease(k) * .02; });
    },
    hit(raycaster) { return group.visible && raycaster.intersectObject(group, true).length > 0; },
    update(t, dt) {
      for (let i = anim.length - 1; i >= 0; i--) {
        const a = anim[i]; a.t += dt; const k = Math.min(1, a.t / a.dur); a.fn(k);
        if (k >= 1) { anim.splice(i, 1); a.res(); }
      }
      if (pulse && big) { const s = 1 + Math.sin(t * 4) * .06; sealL.scale.set(s, 1, s); sealR.scale.set(s, 1, s); }
    },
  };
}
