import * as THREE from 'three';

// Plak etiketi + oluklar (tek doku)
function recordTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#121216'; x.beginPath(); x.arc(256, 256, 256, 0, Math.PI * 2); x.fill();
  for (let r = 100; r < 250; r += 3) { x.strokeStyle = `rgba(255,255,255,${.035 + (r % 9 === 0 ? .04 : 0)})`; x.lineWidth = 1; x.beginPath(); x.arc(256, 256, r, 0, Math.PI * 2); x.stroke(); }
  // ışık yansıması (dönerken parlak kama)
  const g = x.createConicGradient ? x.createConicGradient(0, 256, 256) : null;
  if (g) { g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.08, 'rgba(255,255,255,.12)'); g.addColorStop(.16, 'rgba(255,255,255,0)');
    g.addColorStop(.5, 'rgba(255,255,255,0)'); g.addColorStop(.58, 'rgba(255,255,255,.1)'); g.addColorStop(.66, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(256, 256, 250, 0, Math.PI * 2); x.arc(256, 256, 96, 0, Math.PI * 2, true); x.fill(); }
  const lg = x.createRadialGradient(240, 240, 10, 256, 256, 92);
  lg.addColorStop(0, '#fff2a0'); lg.addColorStop(1, '#ffd84a');
  x.fillStyle = lg; x.beginPath(); x.arc(256, 256, 92, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#9a6a08'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = 'italic 600 46px Fraunces, Georgia, serif'; x.fillText('L&B', 256, 236);
  x.font = '600 18px Nunito, sans-serif'; x.fillText('bizim şarkılar', 256, 284);
  x.fillStyle = '#121216'; x.beginPath(); x.arc(256, 256, 7, 0, Math.PI * 2); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function noteTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '96px serif';
  x.shadowColor = 'rgba(255,227,110,.9)'; x.shadowBlur = 16; x.fillText('♪', 64, 70);
  return new THREE.CanvasTexture(c);
}

export function createPikap() {
  const group = new THREE.Group(); group.visible = false;
  const wood = new THREE.MeshStandardMaterial({ color: '#8a5a3c', roughness: .55, emissive: '#2a160c' });
  const woodDark = new THREE.MeshStandardMaterial({ color: '#5e3b27', roughness: .6, emissive: '#1a0d06' });
  const metal = new THREE.MeshStandardMaterial({ color: '#d9d4c8', metalness: .8, roughness: .3, emissive: '#3a3630' });

  // gövde
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.05, .2, .8), wood); body.position.y = .1; body.castShadow = true; body.receiveShadow = true;
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.0, .012, .75), woodDark); top.position.y = .206;
  group.add(body, top);
  for (const [x, z] of [[-.44, -.32], [.44, -.32], [-.44, .32], [.44, .32]]) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(.035, .04, .04, 12), metal); foot.position.set(x, -.01, z); group.add(foot);
  }
  // tabla + plak
  const platter = new THREE.Mesh(new THREE.CylinderGeometry(.33, .33, .025, 48), metal); platter.position.set(-.12, .225, 0); group.add(platter);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(.31, .31, .008, 64),
    [new THREE.MeshStandardMaterial({ color: '#111', roughness: .4 }),
     new THREE.MeshStandardMaterial({ map: recordTexture(), roughness: .3, metalness: .15, emissive: '#ffffff', emissiveMap: null, emissiveIntensity: .08 }),
     new THREE.MeshStandardMaterial({ color: '#111' })]);
  disc.material[1].emissiveMap = disc.material[1].map; disc.position.set(-.12, .242, 0); group.add(disc);
  const spindle = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .03, 8), metal); spindle.position.set(-.12, .255, 0); group.add(spindle);
  // kol
  const armBase = new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, .06, 20), metal); armBase.position.set(.36, .24, -.24); group.add(armBase);
  const armPivot = new THREE.Group(); armPivot.position.set(.36, .29, -.24); group.add(armPivot);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(.009, .009, .46, 10), metal);
  arm.rotation.z = Math.PI / 2; arm.position.x = -.23; armPivot.add(arm);
  const head = new THREE.Mesh(new THREE.BoxGeometry(.06, .025, .04), woodDark); head.position.set(-.46, -.012, 0); armPivot.add(head);
  const REST = .55, PLAY = .95;          // kol açısı (y ekseni): dinlenme / plak üstünde
  armPivot.rotation.y = REST;
  // ön düğmeler
  for (const x of [.3, .4]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .02, 16), metal); k.rotation.x = Math.PI / 2; k.position.set(x, .1, .405); group.add(k); }
  // sıcak küçük ışık (çalarken parlar)
  const glow = new THREE.PointLight('#ffcf7a', 0, 2.2, 2); glow.position.set(-.1, .6, .2); group.add(glow);

  // notalar
  const ntex = noteTexture();
  const notes = Array.from({ length: 12 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ntex, color: '#ffe9a8', transparent: true, depthWrite: false, opacity: 0 }));
    s.scale.setScalar(.14); s.userData = { life: 0, alive: false, vx: 0, ph: 0 }; group.add(s); return s;
  });
  let playing = false, speed = 0, spawn = 0, armT = 0;

  return {
    group,
    setPlaying(on) { playing = !!on; },
    update(t, dt) {
      if (!group.visible) return;
      speed += ((playing ? 1 : 0) - speed) * Math.min(1, dt * 1.5);
      disc.rotation.y -= speed * dt * 3.5;      // ~33 devir hissi
      armT += ((playing ? 1 : 0) - armT) * Math.min(1, dt * 2);
      armPivot.rotation.y = REST + (PLAY - REST) * armT;
      glow.intensity = speed * 1.4;
      spawn -= dt;
      if (playing && spawn <= 0) {
        spawn = .45 + Math.random() * .35;
        const n = notes.find((s) => !s.userData.alive);
        if (n) { n.userData = { life: 0, alive: true, vx: (Math.random() - .5) * .25, ph: Math.random() * 6 };
          n.position.set(-.12 + (Math.random() - .5) * .3, .3, (Math.random() - .5) * .2); }
      }
      for (const n of notes) {
        const u = n.userData; if (!u.alive) continue;
        u.life += dt; const k = u.life / 3.2;
        if (k >= 1) { u.alive = false; n.material.opacity = 0; continue; }
        n.position.y += dt * .32; n.position.x += (u.vx + Math.sin(t * 2 + u.ph) * .12) * dt;
        n.material.opacity = Math.min(1, k * 6) * (1 - k);
        n.material.rotation = Math.sin(t * 2.5 + u.ph) * .3;
      }
    },
  };
}
