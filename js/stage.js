import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export { THREE };

export const P_COL = ["#ffc53d", "#35e0d0"];
const D = 5 / Math.tan(Math.PI / 8); // the z=0 plane is exactly 10 units tall
let renderer, camera, envMap;
export const scene = new THREE.Scene();
export const view = { w: 10, h: 10, u: 1 };
export let group = new THREE.Group();

const BACK = `
precision highp float; varying vec2 v; uniform float t,a,asp,beat,cold; uniform int st;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,m=.5;for(int i=0;i<4;i++){s+=m*n(p);p=p*2.03+7.;m*=.5;}return s;}
void main(){
  vec2 q=vec2((v.x-.5)*asp,v.y-.5); vec3 c=vec3(0.); float al=a;
  if(st==1){ // lagoon
    c=mix(vec3(.0,.13,.24),vec3(.05,.62,.66),pow(v.y,1.3));
    float r=0.;for(int i=0;i<4;i++){float k=float(i);r+=smoothstep(.12,.0,abs(q.x*(1.2-.5*v.y)+.35*sin(k*2.1+t*.12)-(k-1.5)*.24*asp));}
    c+=vec3(.25,.6,.5)*r*.28*v.y*v.y; c+=vec3(.5,1.,.9)*pow(n(q*9.+t*.4)*n(q*7.-t*.3),2.)*.35*v.y;
  } else if(st==2){ // dance hall
    c=mix(vec3(.10,.02,.12),vec3(.30,.04,.20),v.y); float hz=.38;
    if(v.y<hz){float z=.12/(hz-v.y+.02);vec2 g=vec2(q.x*z*5.,z*4.);vec2 id=floor(g);float on=step(.55,h(id+floor(t*1.8)));
      vec3 k=mix(vec3(1.,.25,.35),mix(vec3(1.,.75,.2),vec3(.1,.85,.8),step(.5,h(id+3.))),step(.33,h(id+9.)));
      vec2 f=abs(fract(g)-.5);c=mix(c,k*(.45+.7*(1.-beat)),on*smoothstep(.5,.44,max(f.x,f.y))*smoothstep(4.5,.5,z));}
    c=mix(c,vec3(.55,.82,.95)*(.55+.5*fbm(q*5.)),cold*.8); al=a;
  } else if(st==3){ // stadium at night
    float hz=.56; c=mix(vec3(.04,.10,.20),vec3(.01,.03,.09),(v.y-hz)*2.4);
    if(v.y>hz&&v.y<hz+.13){float s=h(floor(vec2(q.x*90.,v.y*150.)));c=mix(vec3(.05,.07,.14),mix(vec3(.85,.2,.2),vec3(.95,.9,.8),h(floor(vec2(q.x*90.,v.y*150.))+4.)),step(.62,s)*.7)*(.75+.25*sin(t*6.+s*20.));}
    for(int i=0;i<4;i++){vec2 l=vec2((float(i)-1.5)*.36*max(asp,.55),.40);c+=vec3(.9,.97,1.)*(.0035/(dot(q-l,q-l)+.0025));}
    if(v.y<hz){float z=.1/(hz-v.y+.004);c=mix(vec3(.07,.36,.14),vec3(.10,.46,.18),step(.5,fract(z*1.6)))*(.55+.9*(hz-v.y));
      float x=q.x*z*9.;c=mix(c,vec3(.9),smoothstep(.05*z+.03,.0,abs(abs(x)-3.4))*step(z,3.)*.8);}
  } else if(st==4){ // deep space
    float f=fbm(q*2.6+vec2(t*.02,0.));c=mix(vec3(.01,.015,.05),vec3(.16,.05,.24),smoothstep(.35,.8,f));
    c+=vec3(.0,.28,.34)*smoothstep(.5,.9,fbm(q*3.4-4.-t*.015)); vec2 g=q*46.;c+=vec3(1.)*step(.985,h(floor(g)))*smoothstep(.45,.0,length(fract(g)-.5))*(.5+.5*sin(t*2.+h(floor(g)+2.)*40.));
  } else if(st==5){ // khayameya tent
    float r=length(q),an=atan(q.y,q.x)+t*.05; float k=abs(fract(an/6.2832*8.)-.5)*2.; float ring=fract(r*5.-t*.06);
    c=mix(vec3(.55,.07,.09),vec3(.09,.14,.32),step(.5,fract(floor(r*5.-t*.06)*.5)));
    c=mix(c,vec3(.93,.66,.16),smoothstep(.06,.02,abs(ring-.25-k*.5))); c=mix(c,vec3(.95,.90,.78),smoothstep(.05,.02,abs(ring-.97))); c*=.42+.3*(1.-beat)*smoothstep(.9,.1,r);
  } else if(st==6){ // desert night
    c=mix(vec3(.42,.20,.30),vec3(.03,.05,.17),smoothstep(.2,.85,v.y)); vec2 g=q*40.;c+=step(.982,h(floor(g)))*smoothstep(.4,.0,length(fract(g)-.5))*smoothstep(.3,.6,v.y);
    for(int i=0;i<3;i++){float k=float(i);float y=.26-k*.085+.05*sin(q.x*(3.+k)+k*2.)+.02*sin(q.x*9.+k);c=mix(c,mix(vec3(.38,.17,.20),vec3(.13,.05,.11),k*.5),smoothstep(.0,.004,y-v.y));}
  } else if(st==7){ // studio
    c=mix(vec3(.62,.20,.08),vec3(.90,.50,.10),smoothstep(.9,.1,length(q-vec2(0.,.05)))); float k=step(.5,fract((atan(q.y+.1,q.x)+t*.04)/6.2832*12.)); c*=.72+.12*k;
  } else { // sky
    c=mix(vec3(.55,.83,.94),vec3(.13,.45,.80),v.y); float f=fbm(q*vec2(2.2,3.6)+vec2(t*.03,0.)); c=mix(c,vec3(1.),smoothstep(.5,.78,f)*.85);
  }
  al=max(al,smoothstep(.25,.75,length(q/vec2(max(asp,.6),1.)))*.75*step(.01,a)); // vignette keeps edges readable over the camera
  gl_FragColor=vec4(clamp(c,0.,1.)*al,al); // premultiplied: drawn first, straight into the canvas
}`;
const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: { t: { value: 0 }, a: { value: 1 }, asp: { value: 1 }, beat: { value: 0 }, cold: { value: 0 }, st: { value: 1 } },
  vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}",
  fragmentShader: BACK, blending: THREE.NoBlending, depthWrite: false, depthTest: false,
}));
back.renderOrder = -10; back.frustumCulled = false;
export const backdrop = back.material.uniforms;

// ---------- particles ----------
const N = 700, pp = new Float32Array(N * 3), pc = new Float32Array(N * 4), ps = new Float32Array(N), parts = [];
const pg = new THREE.BufferGeometry();
pg.setAttribute("position", new THREE.BufferAttribute(pp, 3)); pg.setAttribute("col", new THREE.BufferAttribute(pc, 4)); pg.setAttribute("size", new THREE.BufferAttribute(ps, 1));
const pm = new THREE.ShaderMaterial({
  uniforms: { k: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: "attribute vec4 col;attribute float size;varying vec4 c;uniform float k;void main(){c=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=size*k/-p.z;}",
  fragmentShader: "varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.0,d);gl_FragColor=vec4(mix(c.rgb,vec3(1.),smoothstep(.45,.0,d)*.7),c.a*a);}",
});
const points = new THREE.Points(pg, pm); points.frustumCulled = false; points.renderOrder = 8;
const _c = new THREE.Color();
export function spark(x, y, z, { color = "#fff", n = 1, speed = 0, size = .3, life = .6, g = 0, vx = 0, vy = 0 } = {}) {
  _c.set(color);
  for (let i = 0; i < n; i++) {
    if (parts.length >= N) parts.shift();
    const a = Math.random() * 6.283, s = speed * (.35 + Math.random() * .65);
    parts.push({ x, y, z, vx: vx + Math.cos(a) * s, vy: vy + Math.sin(a) * s, vz: (Math.random() - .5) * s, g, size: size * (.5 + Math.random()), life: life * (.6 + Math.random() * .6), t: 0, r: _c.r, gg: _c.g, b: _c.b });
  }
}
export const burst = (x, y, color, n = 26, z = 0) => {
  spark(x, y, z, { color, n, speed: 7 * view.u, size: .34 * view.u, life: .7, g: 6 });
  spark(x, y, z, { color, n: 1, size: 2.6 * view.u, life: .22 });
};

// ---------- materials and shapes ----------
const mats = new Map();
export function mat(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: .32, metalness: .05, ...o }));
  return mats.get(k);
}
export const flat = (color, opacity = 1) => {
  const k = "b" + color + opacity;
  if (!mats.has(k)) mats.set(k, new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 }));
  return mats.get(k);
};
export const mesh = (g, m) => new THREE.Mesh(g, m);
export const G = {
  sphere: new THREE.SphereGeometry(1, 40, 28), box: new THREE.BoxGeometry(1, 1, 1), ring: new THREE.TorusGeometry(1, .07, 12, 56),
  thin: new THREE.TorusGeometry(1, .035, 8, 56), cyl: new THREE.CylinderGeometry(1, 1, 1, 36), cone: new THREE.ConeGeometry(1, 1, 24),
  gem: new THREE.OctahedronGeometry(1, 0), cap: new THREE.CapsuleGeometry(.5, 1, 6, 16),
};
G.thorn = (() => {
  const list = [new THREE.SphereGeometry(.78, 28, 20)], up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3();
  for (let i = 0; i < 30; i++) {
    const y = 1 - 2 * (i + .5) / 30, r = Math.sqrt(1 - y * y), a = i * 2.39996; v.set(Math.cos(a) * r, y, Math.sin(a) * r);
    const c = new THREE.ConeGeometry(.16, .5, 8); c.translate(0, .95, 0); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, v)); list.push(c);
  }
  return mergeGeometries(list);
})();
G.ball = G.sphere;
// football panels drawn per pixel: dark pentagons at the 12 icosahedron vertices, seams between them
export function footballMat(color = "#fff") {
  const k = "football" + color; if (mats.has(k)) return mats.get(k);
  const gold = color !== "#fff", m = new THREE.MeshStandardMaterial({ color, roughness: gold ? .2 : .42, metalness: gold ? .85 : 0 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vO;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvO=position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vO;").replace("#include <color_fragment>", `#include <color_fragment>
      vec3 q=normalize(vO);float a=-1.,b=-1.,c=-1.;
      for(int i=0;i<12;i++){float s1=mod(float(i),2.)*2.-1.,s2=mod(floor(float(i)/2.),2.)*2.-1.;vec3 v=vec3(0.,s1,s2*1.618);int g=i/4;if(g==1)v=v.yzx;if(g==2)v=v.zxy;float d=dot(q,v/1.9021);
        if(d>a){c=b;b=a;a=d;}else if(d>b){c=b;b=d;}else if(d>c)c=d;}
      float w=fwidth(a)*1.2+.002;float pent=smoothstep(.0-w,w,a-.944);float seam=smoothstep(.012,.004,a-b)*(1.-pent);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.025),max(pent,seam*.75));`);
  };
  mats.set(k, m); return m;
}
G.rocks = [0, 1, 2].map(s => {
  const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = .82 + .14 * Math.sin(v.x * 4 + s * 3) * Math.cos(v.y * 5 + s) + .09 * Math.sin(v.z * 9 + s * 7); p.setXYZ(i, v.x * k, v.y * k, v.z * k); }
  g.computeVertexNormals(); return g;
});
G.balloon = (() => {
  const pts = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI; pts.push(new THREE.Vector2(Math.sin(a) * (1 - .16 * Math.max(0, Math.cos(a))), -Math.cos(a) * (Math.cos(a) > 0 ? 1.22 : 1))); }
  const b = new THREE.LatheGeometry(pts, 36), k = new THREE.ConeGeometry(.13, .2, 12); k.translate(0, -1.3, 0); b.rotateX(Math.PI);
  return mergeGeometries([b.toNonIndexed(), k.toNonIndexed()]);
})();
G.drum = (() => { const p = [[.0, -1], [.62, -1], [.5, -.75], [.42, -.3], [.55, .05], [.95, .45], [1, .62], [1, .8]].map(a => new THREE.Vector2(...a)); return new THREE.LatheGeometry(p, 40); })();
G.star = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .46 : 1; s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: .22, bevelEnabled: true, bevelSize: .1, bevelThickness: .1, bevelSegments: 4 }); g.center(); return g; })();

const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.25, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
export function glow(color, size, opacity = .8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size); return s;
}
const digits = new Map();
export function digit(n, color = "#14213d") {
  const k = n + color;
  if (!digits.has(k)) {
    const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d");
    x.font = "96px Lalezar, Tahoma"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = color; x.fillText(n.toLocaleString("ar-EG"), 64, 70);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; digits.set(k, t);
  }
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: digits.get(k), transparent: true, depthWrite: false, depthTest: false }));
}
const bubbleU = { t: { value: 0 } };
export const overCam = { value: 0 }; // 1 while the player sees the camera picture: pieces get stronger colours and dark rims instead of a dimmed picture
const RIM = new THREE.TorusGeometry(1, .1, 10, 56);
export const rim = () => { const m = new THREE.Mesh(RIM, flat("#14213d", .75)); m.position.z = -.3; m.renderOrder = -1; m.visible = !!overCam.value; return m; };
export function bubbleMat(color, body = .16) {
  return new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Color(color) }, t: bubbleU.t, b: { value: body }, cam: overCam }, transparent: true, depthWrite: false,
    vertexShader: "varying vec3 n,p,o;void main(){o=position;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position*(1.+.025*sin(position.y*5.+position.x*4.)),1.);p=q.xyz;gl_Position=projectionMatrix*q;}",
    fragmentShader: `varying vec3 n,p,o;uniform vec3 c;uniform float t,b,cam;void main(){vec3 N=normalize(n),V=normalize(-p);float f=pow(1.-max(dot(N,V),0.),2.2);
      vec3 ir=.5+.5*cos(6.283*(f*1.1+N.y*.35+t*.12+vec3(0.,.33,.67)));vec3 L=normalize(vec3(-.5,.8,.7));vec3 R=reflect(-L,N);float s=pow(max(dot(R,V),0.),70.);float s2=pow(max(dot(reflect(-normalize(vec3(.6,-.7,.5)),N),V),0.),26.);
      vec3 k=mix(mix(c,ir,.35+.3*f),c*(1.-.55*f),cam*.65)+s*1.6+s2*.35;gl_FragColor=vec4(k,clamp(b+cam*.3+f*.95+s+s2*.4,0.,1.));}`,
  });
}

// ---------- hands and avatar ----------
const BONES = [[11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28]]; // four arm bones, then legs
const avatars = P_COL.map(c => {
  const g = new THREE.Group(), m = mat(c, { emissive: c, emissiveIntensity: .35 });
  const skin = mat("#c98a5a", { roughness: .55 }), navy = mat("#1d2c50", { roughness: .6 }), shirt = mat(c, { roughness: .5 }), white = mat("#fff4dc");
  const bones = BONES.map((_, i) => { const b = mesh(G.cyl, i === 0 || i === 2 ? shirt : i < 4 ? skin : i % 2 ? skin : navy); g.add(b); return b; });
  const joints = [[11, shirt], [12, shirt], [13, shirt], [14, shirt], [25, navy], [26, navy], [27, white], [28, white], [15, white], [16, white]].map(([i, k]) => { const b = mesh(G.sphere, k); b.userData = { i, k: i > 26 || i === 15 || i === 16 ? 1.45 : 1.02 }; g.add(b); return b; });
  const torso = mesh(G.cap, shirt), hips = mesh(G.cap, navy); g.add(torso, hips);
  const head = new THREE.Group(), eye = mat("#14213d"); head.add(mesh(G.sphere, skin));
  const hair = mesh(new THREE.SphereGeometry(1.06, 28, 14, 0, 6.2832, 0, 1.25), mat("#2a1a14", { roughness: .8 })); hair.rotation.x = -.35; const smile = mesh(new THREE.TorusGeometry(.32, .05, 8, 20, Math.PI), eye); smile.position.set(0, -.22, .9); smile.rotation.z = Math.PI; head.add(hair, smile);
  for (const s of [-1, 1]) { const e = mesh(G.sphere, eye); e.scale.setScalar(.13); e.position.set(s * .33, .1, .93); head.add(e); }
  g.add(head);
  const hands = [0, 1, 2, 3].map(() => { const h = new THREE.Group(), r = mesh(G.ring, m); h.add(glow(c, 3.4, .5), r, rim()); h.visible = false; return h; });
  g.scale.z = .3; g.position.z = -.5; scene.add(g, ...hands); return { g, bones, joints, torso, hips, head, hands, c };
});
const Y = new THREE.Vector3(0, 1, 0), dv = new THREE.Vector3();
export function drawPlayers(T, dt, show, world) {
  avatars.forEach((a, p) => {
    const b = T.bodies[p], hs = show && p < T.players ? T.hands(p) : [];
    a.hands.forEach((m, i) => {
      const h = hs[i]; m.visible = !!h; if (!h) return; m.children[2].visible = !!overCam.value;
      m.position.set(h.x, h.y, .3); m.scale.setScalar(h.r * .8); m.rotation.z += dt * 2;
      const sp = Math.hypot(h.vx, h.vy);
      if (sp > 4 * view.u) spark(h.x, h.y, .2, { color: a.c, size: h.r * 1.1, life: .28 });
    });
    a.g.visible = !!(show && world && b.present && p < T.players); if (!a.g.visible) return;
    const w = b.scale * .17, j = b.j;
    a.bones.forEach((m, i) => {
      const [s, e] = [j[BONES[i][0]], j[BONES[i][1]]]; m.visible = s.v > .4 && e.v > .4; if (!m.visible) return;
      dv.set(e.x - s.x, e.y - s.y, 0); const l = dv.length() || .01; m.position.set((s.x + e.x) / 2, (s.y + e.y) / 2, -.6); m.scale.set(w, l, w); m.quaternion.setFromUnitVectors(Y, dv.divideScalar(l));
    });
    a.joints.forEach(m => { const q = j[m.userData.i]; m.visible = q.v > .4; m.position.set(q.x, q.y, -.6); m.scale.setScalar(w * m.userData.k); });
    const mx = (s, e, k) => (j[s][k] + j[e][k]) / 2, sx = mx(11, 12, "x"), sy = mx(11, 12, "y"), seen = j[23].v > .3, hx = seen ? mx(23, 24, "x") : sx, hy = seen ? mx(23, 24, "y") : sy - b.scale * 1.7, len = Math.hypot(sx - hx, sy - hy) + w, tilt = Math.atan2(sy - hy, sx - hx) - Math.PI / 2;
    a.torso.position.set((sx + hx) / 2, (sy + hy) / 2, -.75); a.torso.scale.set(b.scale * 1.02, len / 2 + w * .5, b.scale * .5); a.torso.rotation.z = tilt;
    a.hips.position.set(hx, hy, -.76); a.hips.scale.set(b.scale * .78, b.scale * .3, b.scale * .48); a.hips.rotation.z = tilt;
    a.head.position.set(b.head.x, b.head.y, -.5); a.head.scale.setScalar(b.head.r); a.head.rotation.set(0, (j[0].x - (j[7].x + j[8].x) / 2) / b.head.r * .8, 0);
  });
}

// ---------- lifecycle ----------
export function init(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
  camera = new THREE.PerspectiveCamera(45, 1, .5, 120); camera.position.z = D;
  const pr = new THREE.PMREMGenerator(renderer); envMap = pr.fromScene(new RoomEnvironment(), .04).texture;
  scene.environment = envMap; scene.environmentIntensity = .55;
  const k = new THREE.DirectionalLight("#fff3da", 2); k.position.set(-4, 7, 9); const r = new THREE.DirectionalLight("#7fe6ff", 1.1); r.position.set(6, -3, 4);
  scene.add(k, r, back, points, group); resize();
}
let maxDpr = 1.75;
export function lowerQuality() { if (maxDpr > .9) { maxDpr -= .4; resize(); } } // called when a phone can't keep up
export function resize() {
  const W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio || 1, maxDpr);
  renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
  view.h = 10; view.w = 10 * W / H; view.u = Math.min(1, .3 + Math.min(view.w, view.h) * .07); backdrop.asp.value = W / H;
  pm.uniforms.k.value = H * dpr / (2 * Math.tan(Math.PI / 8));
}
export function clear() { scene.remove(group); group = new THREE.Group(); scene.add(group); parts.length = 0; shakeAmt = 0; }
let shakeAmt = 0; export const shake = k => { shakeAmt = Math.max(shakeAmt, k); };
export function render(dt, beat) {
  backdrop.t.value += dt; bubbleU.t.value += dt; backdrop.beat.value = beat;
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.t > p.life) { parts.splice(i, 1); continue; } p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
  parts.forEach((p, i) => { const f = 1 - p.t / p.life; pp.set([p.x, p.y, p.z], i * 3); pc.set([p.r, p.gg, p.b, f], i * 4); ps[i] = p.size * (.4 + .6 * f); });
  pg.setDrawRange(0, parts.length); for (const k in pg.attributes) pg.attributes[k].needsUpdate = true;
  shakeAmt *= Math.exp(-dt * 8); camera.position.set((Math.random() - .5) * shakeAmt, (Math.random() - .5) * shakeAmt, D);
  renderer.render(scene, camera);
}
export function toScreen(x, y, z = 0) { const v = new THREE.Vector3(x, y, z).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }

// Render an object once into a 2D canvas (menu artwork)
export function snapshot(obj, cv, size = 420) {
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, .1, 50); c.position.set(0, .3, 7.6); c.lookAt(0, 0, 0);
  const k = new THREE.DirectionalLight("#fff3da", 2); k.position.set(-3, 5, 6); s.environment = envMap; s.environmentIntensity = .6; s.add(obj, k);
  renderer.setPixelRatio(1); renderer.setSize(size, size, false); renderer.render(s, c);
  cv.width = cv.height = size; cv.getContext("2d").drawImage(renderer.domElement, 0, 0); s.remove(obj);
}
