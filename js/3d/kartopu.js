import * as THREE from 'three';

// Kartopları (havuz) + kar patlaması parçacıkları.
export function createSnowballs(world) {
  const { scene } = world;
  const ballGeo = new THREE.IcosahedronGeometry(.085, 2);
  const ballMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .95, emissive: '#8f9bb3', flatShading: true });
  const balls = Array.from({ length: 8 }, () => {
    const m = new THREE.Mesh(ballGeo, ballMat); m.visible = false; m.castShadow = true; scene.add(m);
    m.userData = { live: false }; return m;
  });

  // kar patlaması: CPU'da güncellenen tek Points
  const PN = 360;
  const pPos = new Float32Array(PN * 3), pA = new Float32Array(PN), pS = Float32Array.from({ length: PN }, () => .6 + Math.random() * .8);
  const vel = Array.from({ length: PN }, () => new THREE.Vector3()), life = new Float32Array(PN).fill(9), max = new Float32Array(PN).fill(1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); g.setAttribute('aA', new THREE.BufferAttribute(pA, 1)); g.setAttribute('aS', new THREE.BufferAttribute(pS, 1));
  const pMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uPR: { value: world.renderer.getPixelRatio() } },
    vertexShader: `attribute float aA, aS; uniform float uPR; varying float vA;
      void main(){ vA = aA; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_PointSize = 7. * aS * uPR * (6. / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1.), smoothstep(.5, .15, d) * vA); }`,
  });
  const pts = new THREE.Points(g, pMat); pts.frustumCulled = false; scene.add(pts);
  let pIdx = 0;

  const tmp = new THREE.Vector3();
  return {
    // from → to arası kavisli uçuş. check(pos) true dönerse uçuş orada biter (isabet).
    throwTo(from, to, dur, { onLand, check } = {}) {
      const b = balls.find((x) => !x.userData.live); if (!b) return false;
      const d = from.distanceTo(to);
      b.userData = { live: true, from: from.clone(), to: to.clone(), t: 0, dur, arc: .25 + d * .09, onLand, check };
      b.position.copy(from); b.visible = true; return true;
    },
    puff(pos, n = 40, power = 1) {
      for (let k = 0; k < n; k++) {
        const i = pIdx++ % PN;
        pPos.set([pos.x, pos.y, pos.z], i * 3);
        vel[i].set(Math.random() - .5, Math.random() * .8 + .1, Math.random() - .5).normalize().multiplyScalar((.6 + Math.random() * 1.6) * power);
        life[i] = 0; max[i] = .5 + Math.random() * .5;
      }
    },
    update(dt) {
      pMat.uniforms.uPR.value = world.renderer.getPixelRatio();
      for (const b of balls) {
        const u = b.userData; if (!u.live) continue;
        u.t += dt; const k = Math.min(1, u.t / u.dur);
        b.position.lerpVectors(u.from, u.to, k); b.position.y += Math.sin(k * Math.PI) * u.arc;
        b.rotation.x += dt * 9; b.rotation.y += dt * 6;
        const hit = u.check?.(b.position);
        if (hit || k >= 1) { u.live = false; b.visible = false; u.onLand?.(tmp.copy(b.position), !!hit); }
      }
      for (let i = 0; i < PN; i++) {
        if (life[i] >= max[i]) { pA[i] = 0; continue; }
        life[i] += dt; vel[i].y -= 3.2 * dt; vel[i].multiplyScalar(1 - dt * 1.5);
        pPos[i * 3] += vel[i].x * dt; pPos[i * 3 + 1] += vel[i].y * dt; pPos[i * 3 + 2] += vel[i].z * dt;
        pA[i] = 1 - life[i] / max[i];
      }
      g.attributes.position.needsUpdate = true; g.attributes.aA.needsUpdate = true;
    },
    clear() {
      for (const b of balls) { b.userData.live = false; b.visible = false; }
      life.fill(9); pA.fill(0); g.attributes.aA.needsUpdate = true;
    },
  };
}
