import * as THREE from 'three';

// Katmanlı kabuk (shell) tüy: aynı geometri normal yönünde N kez şişirilir,
// her katmanda tel tel delikler açılır → peluş görünümü.
// mode: 0 düz · 1 rakun kafası (krem yüz, maske, kaşlar) · 2 halkalı kuyruk · 3 gövde (açık göğüs)
const FUR_VERT = `
  uniform float uShell,uLen,uT; varying vec2 vUv; varying vec3 vN,vWP,vON,vOP;
  void main(){
    vUv=uv; vON=normal; vOP=position;
    vec3 p=position+normal*uLen*uShell;
    vec4 wp=modelMatrix*vec4(p,1.);
    wp.y-=uLen*.45*uShell*uShell;
    wp.x+=sin(uT*1.7+wp.y*6.)*.004*uShell;
    vN=normalize(mat3(modelMatrix)*normal); vWP=wp.xyz;
    gl_Position=projectionMatrix*viewMatrix*wp;
  }`;

const FUR_FRAG = `
  uniform float uShell,uDen,uBright; uniform int uMode; uniform vec3 uColor,uC2,uC3,uTint,uL,uLC,uSky,uGnd,uWarm;
  varying vec2 vUv; varying vec3 vN,vWP,vON,vOP;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  vec3 coat(){
    vec3 n=normalize(vON);
    if(uMode==1){
      vec3 c=uColor;
      float ax=abs(n.x), front=smoothstep(.15,.45,n.z);
      // krem ağız/yanak bölgesi
      float face=smoothstep(.3,.62,n.z)*smoothstep(-.02,-.2,n.y);
      c=mix(c,uC2,face);
      // haydut maskesi: gözlerden dışa-aşağı eğimli bant, ortada burun köprüsü açık
      float bandY=.16-.32*ax*ax;
      float band=smoothstep(.18,.1,abs(n.y-bandY))*front*smoothstep(.05,.13,ax)*smoothstep(.85,.7,ax);
      c=mix(c,uC3,band);
      // bandın hemen üstünde beyaz kaş yayları
      float browY=bandY+.23;
      float brow=smoothstep(.06,.025,abs(n.y-browY))*front*smoothstep(.1,.18,ax)*smoothstep(.6,.45,ax);
      c=mix(c,uC2,brow);
      // alından buruna koyu ince çizgi
      float stripe=smoothstep(.06,.02,ax)*smoothstep(.12,.45,n.y)*front;
      c=mix(c,uC3*1.6,stripe*.8);
      return c;
    }
    if(uMode==2){
      float s=smoothstep(.42,.58,fract(vOP.y*2.2+.3));
      return mix(mix(uColor,uC3,s),uC3,smoothstep(.55,.85,vOP.y));
    }
    if(uMode==3){
      vec3 c=mix(uColor,uC2*.92,smoothstep(.45,.75,n.z)*smoothstep(.6,-.2,n.y));
      return mix(c*vec3(1.02,.92,.82),c,smoothstep(-.6,.3,n.y));
    }
    return uColor;
  }
  void main(){
    vec2 g=vUv*vec2(uDen*2.,uDen);
    vec2 id=floor(g); vec2 f=fract(g)*2.-1.;
    float r=h(id);
    if(uShell>0.){ float th=1.-uShell/(r*.6+.4); if(th<0. || length(f)>th*1.15) discard; }
    vec3 N=normalize(vN); vec3 V=normalize(cameraPosition-vWP);
    float wrap=max(dot(N,uL)*.55+.45,0.);
    vec3 hemi=mix(uGnd,uSky,N.y*.5+.5);
    vec3 Lw=uWarm-vWP; float dw=length(Lw); float warmI=max(dot(N,Lw/dw)*.5+.5,0.)*2.2/(1.+dw*dw*.35);
    float ao=mix(.55,1.,pow(uShell,.8));
    vec3 col=coat()*(wrap*uLC*.8+hemi*.38+vec3(1.,.8,.45)*warmI)*ao*uBright;
    col+=uTint*pow(1.-max(dot(N,V),0.),2.6)*.5*(.4+uShell);
    col*=.92+.16*r;
    gl_FragColor=vec4(min(col,vec3(.98)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function createFurKit(world, { maxLayers = 18, layerScale = 1 } = {}) {
  const mats = [];
  const shells = [];   // {mesh, i, L}
  const L_DIR = world.moonLight.position.clone().normalize();

  function furMaterial(color, shell, { len, den, tint, mode, c2, c3, bright }) {
    const m = new THREE.ShaderMaterial({
      transparent: shell > 0, depthWrite: shell === 0,
      uniforms: {
        uShell: { value: shell }, uLen: { value: len }, uDen: { value: den }, uMode: { value: mode }, uBright: { value: bright },
        uColor: { value: new THREE.Color(color) }, uC2: { value: new THREE.Color(c2) }, uC3: { value: new THREE.Color(c3) },
        uTint: { value: new THREE.Color(tint) }, uL: { value: L_DIR }, uLC: { value: new THREE.Color('#e4ecff') },
        uSky: { value: new THREE.Color('#8fb0ee') }, uGnd: { value: new THREE.Color('#e6eefc') },
        uWarm: { value: world.warmLight.position }, uT: { value: 0 },
      },
      vertexShader: FUR_VERT, fragmentShader: FUR_FRAG,
    });
    mats.push(m); return m;
  }

  function furry(geo, color, { len = .06, layers = 18, den = 70, tint = '#c9d8f0', mode = 0, c2 = '#efe7dc', c3 = '#231c19', bright = 1 } = {}) {
    const o = { len, den, tint, mode, c2, c3, bright };
    const grp = new THREE.Group();
    const base = new THREE.Mesh(geo, furMaterial(color, 0, o));
    base.castShadow = true; grp.add(base);
    const L = Math.max(4, Math.round(Math.min(layers, maxLayers) * layerScale));
    for (let i = 1; i <= L; i++) {
      const s = new THREE.Mesh(geo, furMaterial(color, i / L, o)); s.renderOrder = i; grp.add(s);
      shells.push({ mesh: s, i, L });
    }
    grp.userData.furMats = grp.children.map((c) => c.material);
    return grp;
  }

  return {
    furry,
    update(t) { for (const m of mats) m.uniforms.uT.value = t; },
    // Kalite düşünce katmanların bir kısmını gizle (f: 0..1 arası tutulacak oran)
    thin(f) { for (const s of shells) s.mesh.visible = s.i === s.L || Math.floor(s.i * f) !== Math.floor((s.i - 1) * f); },
  };
}

export function glossy(color) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: .12, clearcoat: 1, clearcoatRoughness: .05 });
}
