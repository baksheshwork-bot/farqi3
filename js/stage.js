import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeGeometries, mergeVertices, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
export { THREE };

export const P_COL = ["#ffc53d", "#35e0d0"];
const D = 5 / Math.tan(Math.PI / 8); // the z=0 plane is exactly 10 units tall
let renderer, camera, envMap;
export const scene = new THREE.Scene();
export const view = { w: 10, h: 10, u: 1 };
export let group = new THREE.Group();

// The painted worlds behind the players. Every edge is softened by the size of one pixel (P), so nothing looks jagged on a big screen.
const BACK = `
precision highp float; varying vec2 v; uniform float t,a,asp,beat,cold; uniform int st; float P;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,m=.5;for(int i=0;i<5;i++){s+=m*n(p);p=p*2.03+7.;m*=.5;}return s;}
float ss(float a,float b,float x){float k=clamp((x-a)/(b-a),0.,1.);return k*k*(3.-2.*k);}
float up(float e,float x,float w){return ss(e-w,e+w,x);} // 0 below e, 1 above
float bx(float x,float l,float r,float w){return up(l,x,w)-up(r,x,w);} // 1 between l and r
float ck(vec2 g,vec2 w){w+=.001;vec2 i=2.*(abs(fract((g-.5*w)/2.)-.5)-abs(fract((g+.5*w)/2.)-.5))/w;return .5-.5*i.x*i.y;} // chequers that melt into one colour far away
float sq(float x,float w){return ss(-1.,1.,sin(x*6.28318)/(6.28318*w+.0001));} // stripes
void main(){
  P=fwidth(v.y)*.8+.00001; vec2 q=vec2((v.x-.5)*asp,v.y-.5); vec3 c=vec3(0.);
  if(st==1){ // lagoon
    c=mix(vec3(.0,.13,.24),vec3(.05,.62,.66),pow(v.y,1.3));
    float r=0.;for(int i=0;i<4;i++){float k=float(i);r+=ss(.12,.0,abs(q.x*(1.2-.5*v.y)+.35*sin(k*2.1+t*.12)-(k-1.5)*.24*asp));}
    c+=vec3(.25,.6,.5)*r*.28*v.y*v.y; c+=vec3(.5,1.,.9)*pow(n(q*9.+t*.4)*n(q*7.-t*.3),2.)*.35*v.y;
    for(int i=0;i<2;i++){float k=float(i),y=.10-k*.05+.035*sin(q.x*(5.+k*3.)+k*2.)+.02*n(vec2(q.x*14.,k));c=mix(c,mix(vec3(.02,.20,.26),vec3(.01,.10,.16),k),up(0.,y-v.y,P));} // the sea bed
  } else if(st==2){ // dance hall
    c=mix(vec3(.10,.02,.12),vec3(.30,.04,.20),v.y); float hz=.38;
    if(v.y<hz){float d=hz-v.y+.02,z=.12/d;vec2 g=vec2(q.x*z*5.,z*4.),w=vec2(z*5.,z/d*4.)*P,id=floor(g);float on=step(.55,h(id+floor(t*1.8)));
      vec3 k=mix(vec3(1.,.25,.35),mix(vec3(1.,.75,.2),vec3(.1,.85,.8),step(.5,h(id+3.))),step(.33,h(id+9.)));
      vec2 f=abs(fract(g)-.5);float e=ss(.475+w.x,.44-w.x,f.x)*ss(.475+w.y,.44-w.y,f.y);c=mix(c,k*(.45+.7*(1.-beat))*(1.15-.9*dot(f,f)),on*e*ss(4.5,.5,z));}
    c=mix(c,vec3(.55,.82,.95)*(.55+.5*fbm(q*5.)),cold*.8);
  } else if(st==3){ // stadium at night
    float hz=.56; c=mix(vec3(.04,.10,.20),vec3(.01,.03,.09),(v.y-hz)*2.4);
    if(v.y>hz){float y=(v.y-hz-.014)/.0165,row=floor(y);if(row>=0.&&row<9.){ // the stands: people, some of them jumping
      vec2 g=vec2(q.x*52.+.5*mod(row,2.)+row*.17,y),id=vec2(floor(g.x),row);float s=h(id),w=P*56.;vec2 f=vec2(fract(g.x)-.5,fract(y)-.5-.16*max(0.,sin(t*6.+s*40.))*step(.55,s));
      vec3 coat=mix(mix(vec3(.80,.16,.18),vec3(.95,.92,.84),step(.45,h(id+4.))),vec3(.12,.30,.55),step(.82,h(id+9.))),skin=mix(vec3(.80,.56,.40),vec3(.46,.29,.19),h(id+7.));float lit=.42+.045*row;
      c=mix(vec3(.05,.07,.14),coat*lit,step(.10,s)*up(0.,.38-length(vec2(f.x,(f.y+.46)*.72)),w));c=mix(c,skin*lit*1.25,step(.10,s)*up(0.,.20-length(f-vec2(0.,.12)),w));}
      c=mix(c,mix(vec3(.85,.15,.18),vec3(.95,.70,.15),sq(q.x*1.6,1.6*P)),up(0.,hz+.012-v.y,P));}
    for(int i=0;i<4;i++){vec2 l=vec2((float(i)-1.5)*.36*max(asp,.55),.40);c+=vec3(.9,.97,1.)*(.0035/(dot(q-l,q-l)+.0025));}
    if(v.y<hz){float d=hz-v.y+.004,z=.1/d;c=mix(vec3(.07,.36,.14),vec3(.10,.46,.18),sq(z*1.6,1.6*z/d*P))*(.55+.9*(hz-v.y))*(.9+.2*n(vec2(q.x*z*60.,z*60.))*ss(3.,.4,z));
      float x=q.x*z*9.;c=mix(c,vec3(.9),ss(.05*z+.03,.0,abs(abs(x)-3.4))*step(z,3.)*.8);}
  } else if(st==4){ // deep space
    float f=fbm(q*2.6+vec2(t*.02,0.));c=mix(vec3(.01,.015,.05),vec3(.16,.05,.24),ss(.35,.8,f));
    c+=vec3(.0,.28,.34)*ss(.5,.9,fbm(q*3.4-4.-t*.015));
    for(int i=0;i<2;i++){float k=float(i);vec2 g=q*(46.+k*50.)+k*9.,id=floor(g);c+=mix(vec3(1.,.9,.75),vec3(.75,.88,1.),h(id+5.))*step(.985-k*.02,h(id))*ss(.42,.0,length(fract(g)-.5))*(.5+.5*sin(t*2.+h(id+2.)*40.))*(1.-k*.45);}
  } else if(st==5){ // khayameya tent
    float r=length(q),an=atan(q.y,q.x)+t*.05,k=abs(fract(an/6.28318*8.)-.5)*2.,rr=r*5.-t*.06,ring=fract(rr),w=5.*P;
    c=mix(vec3(.55,.07,.09),vec3(.09,.14,.32),sq(rr*.5,w*.5));
    c=mix(c,vec3(.93,.66,.16),up(0.,.045-abs(ring-.25-k*.5),w)); c=mix(c,vec3(.95,.90,.78),up(0.,.036-abs(fract(rr+.5)-.5),w)); c*=.42+.3*(1.-beat)*ss(.9,.1,r);
  } else if(st==6){ // desert night
    c=mix(vec3(.42,.20,.30),vec3(.03,.05,.17),ss(.2,.85,v.y)); vec2 g=q*40.;c+=step(.982,h(floor(g)))*ss(.4,.0,length(fract(g)-.5))*ss(.3,.6,v.y);
    vec2 m=q-vec2(.33*asp,.30);float md=length(m);c+=vec3(.9,.8,.6)*.0045/(md*md+.012);c=mix(c,vec3(1.,.95,.82),up(0.,.052-md,P)*up(0.,length(m-vec2(.024,.012))-.046,P)); // a crescent
    for(int i=0;i<3;i++){float k=float(i),y=.26-k*.085+.05*sin(q.x*(3.+k)+k*2.)+.02*sin(q.x*9.+k),e=y-v.y;c=mix(c,mix(vec3(.38,.17,.20),vec3(.13,.05,.11),k*.5)*(1.+.35*ss(.05,.0,e)),up(0.,e,P*1.3));}
  } else if(st==7){ // studio
    c=mix(vec3(.62,.20,.08),vec3(.90,.50,.10),ss(.9,.1,length(q-vec2(0.,.05)))); vec2 o=q+vec2(0.,.1);c*=.72+.12*ss(-1.,1.,sin((atan(o.y,o.x)+t*.04)*12.)/(12.*P/max(length(o),.02)+.001));
  } else if(st==9){ // the street at dusk, strings of lights
    c=mix(vec3(.98,.55,.30),vec3(.20,.12,.34),ss(.15,.95,v.y));
    for(int i=0;i<2;i++){float k=float(i),w=.13+k*.07,X=(q.x+k*.05)/w,id=floor(X),x=fract(X),rows=ceil((.29-k*.10+.20*h(vec2(id,k+3.)))*16.)/16.,top=rows+.003+.016*h(vec2(id,k+6.));
      if(v.y<top+P){vec3 wall=mix(vec3(.36,.18,.26),vec3(.16,.08,.17),k)*(.8+.4*h(vec2(id,k+8.)));vec2 g=vec2(x*3.,v.y*16.),s=vec2(3./w,16.)*P,f=fract(g);
        float in1=step(v.y,rows),win=in1*bx(f.x,.25,.72,s.x)*bx(f.y,.30,.78,s.y),lit=step(.45,h(floor(g)+id*7.+k));win*=1.-.7*bx(f.x,.465,.505,s.x);wall=mix(wall,wall*.55,in1*bx(f.x,.20,.77,s.x)*bx(f.y,.24,.84,s.y));
        c=mix(c,mix(wall,mix(vec3(.10,.09,.18),vec3(1.,.80,.36),lit),win*.9),up(0.,top-v.y,P));}}
    for(int i=0;i<3;i++){float k=float(i),y=.93-k*.07-.05*cos(q.x*(3.4+k)+k*1.7);c=mix(c,vec3(.12,.07,.14),up(0.,.0016-abs(v.y-y),P));
      for(int j=-1;j<2;j++){float id=floor(q.x*11.+k*.4)+float(j),X=(id+.5-k*.4)/11.,Y=.916-k*.07-.05*cos(X*(3.4+k)+k*1.7),u=h(vec2(id,k)),on=.65+.35*sin(t*3.+id*2.+k);vec2 d=vec2(q.x-X,(v.y-Y)*.85);float r=length(d);
        vec3 b=mix(vec3(1.,.72,.25),mix(vec3(.3,.95,.8),vec3(1.,.35,.4),step(.66,u)),step(.33,u));c+=b*on*.00026/(r*r+.0009);c=mix(c,mix(b,vec3(1.),.35)*(.7+.4*on),up(0.,.0095-r,P));}}
  } else if(st==10){ // museum at night
    float hz=.30;c=mix(vec3(.05,.07,.13),vec3(.10,.13,.22),v.y);float w=.24,x=fract(q.x/w+.5)-.5,col=up(0.,.16-abs(x),P/w);
    c=mix(c,vec3(.24,.23,.27)*(1.-1.6*abs(x))*(1.+.16*sin(x*90.)*ss(.5,.1,P*90./w)),col*step(hz,v.y));c=mix(c,vec3(.30,.28,.32),bx(v.y,.905,.955,P));c=mix(c,vec3(.34,.31,.34),bx(abs(x),-.1,.20,P/w)*max(bx(v.y,.88,.905,P),bx(v.y,hz,hz+.03,P)));
    if(v.y<hz){float d=hz-v.y+.02,z=.14/d;c=mix(vec3(.07,.08,.13),vec3(.13,.14,.20),ck(vec2(q.x*z*4.,z*3.),vec2(z*4.,z/d*3.)*P*1.6))*(.5+1.6*(hz-v.y));}
    c+=vec3(.10,.16,.30)*ss(.5,.0,length(q-vec2(0.,.42)));
  } else if(st==11){ // over the rooftops
    c=mix(vec3(1.,.70,.42),vec3(.26,.44,.74),ss(.25,1.,v.y));vec2 o=q-vec2(.28*asp,.10);c+=vec3(1.,.85,.5)*.012/(dot(o,o)+.012);
    c=mix(c,vec3(1.,.93,.84),ss(.52,.8,fbm(q*vec2(2.,6.)+vec2(t*.02,3.)))*.45*ss(.45,.8,v.y));
    for(int i=0;i<3;i++){float k=float(i),w=.10+k*.035,X=(q.x+t*.008*(k+1.))/w,id=floor(X),r=h(vec2(id,k+11.)),rows=.50-k*.10+ceil(.11*r*24.)/24.,top=rows+.004+.012*h(vec2(id,k+4.)),f=fract(X)-.5,s=P;vec3 wall=mix(vec3(.72,.48,.44),vec3(.30,.17,.24),k*.5)*(.88+.24*h(vec2(id,k+2.)));
      if(r>.72){float m=1.-f*f*7.;top+=.055*sqrt(max(0.,m));s*=1.+1.2*abs(f)/max(.12,sqrt(max(.0,m)));}else if(r<.2)top+=.05*bx(f,-.10,.10,P/w); // domes and water tanks
      vec2 g=vec2((f+.5)*3.,(v.y-.5+k*.10)*24.),z=vec2(3./w,24.)*P,e=fract(g);float win=bx(e.x,.3,.7,z.x)*bx(e.y,.3,.8,z.y)*step(.5,h(floor(g)+id*5.+k))*step(v.y,rows);
      c=mix(c,mix(wall,mix(wall*.5,vec3(1.,.78,.42),step(.8,h(floor(g)+id+k*3.))),win),up(0.,top-v.y,s));}
  } else if(st==12){ // above the Nile
    float hz=.60;c=mix(vec3(.98,.86,.66),vec3(.30,.62,.86),ss(hz,1.,v.y));float f=fbm(q*vec2(2.2,4.)+vec2(t*.02,0.));c=mix(c,vec3(1.),ss(.55,.8,f)*.6*step(hz,v.y));
    if(v.y<hz){float d=hz-v.y+.004,z=.12/d,x=q.x*z*7.,y=z*2.2+t*1.1,bend=sin(y*.35)*1.7+sin(y*.17)*1.2,e=abs(x-bend),far=ss(.9,.15,z/d*2.2*P);
      float p=n(vec2(x*.9,y*.9)),l=n(vec2(x*5.,y*5.));vec3 land=mix(vec3(.30,.52,.18),vec3(.52,.64,.25),mix(.5,ss(.42,.58,p),far))*(.9+.2*l*far);land=mix(land,vec3(.86,.72,.46),ss(5.,9.,e));land=mix(land,vec3(.80,.70,.42),ss(3.2,2.5,e)*.8);
      vec3 wat=mix(vec3(.08,.34,.46),vec3(.24,.58,.68),mix(.5,n(vec2(x*2.,y*3.)),far));wat+=vec3(.5,.45,.3)*pow(n(vec2(x*6.,y*9.)),6.)*far;c=mix(land,wat,up(0.,2.5-e,.06+z*7.*P));c=mix(c,vec3(.98,.86,.66),ss(1.,7.,z)*.85);}
  } else if(st==13){ // the koshary shop
    vec2 g=vec2(q.x*9.,v.y*9.);c=mix(vec3(.93,.88,.76),vec3(.78,.14,.13),ck(g,vec2(9.*P)));vec2 f=abs(fract(g)-.5);c*=.90+.10*ss(.495,.45,max(f.x,f.y));c+=.05*ss(.35,.0,length(fract(g)-vec2(.3,.7)));
    c=mix(c,vec3(.86,.60,.24)*(.78+.24*n(vec2(q.x*4.,v.y*70.))),up(0.,.20-v.y,P));c=mix(c,vec3(.30,.13,.07),bx(v.y,.194,.206,P));c*=.55+.4*ss(.9,.1,length(q-vec2(0.,.1)));
  } else if(st==14){ // the pyramids by day
    float hz=.33;c=mix(vec3(1.,.87,.64),vec3(.34,.64,.90),ss(hz,1.,v.y));vec2 o=q-vec2(-.31*asp,.33);c+=vec3(1.,.9,.6)*.010/(dot(o,o)+.010);c=mix(c,vec3(1.),ss(.55,.8,fbm(q*vec2(1.6,5.)+vec2(t*.012,0.)))*.55*step(hz,v.y));
    for(int i=0;i<3;i++){float k=float(i),X=q.x-(k==0.?.33:k==1.?.02:-.20)*asp,z=k==0.?.36:k==1.?.27:.15,e=hz-.02+z-abs(X)*.80-v.y,l=step(0.,X-z*.10+ (v.y-hz)*.08);vec3 w=mix(vec3(.96,.76,.44),vec3(.74,.52,.30),l);w*=.93+.07*sq(v.y*62.,62.*P);w=mix(w,vec3(1.,.88,.66),.14*k);c=mix(c,w,up(0.,e,P*1.3)*step(hz-.05,v.y));}
    for(int i=0;i<3;i++){float k=float(i),y=hz-k*.10+.022*sin(q.x*(4.+k*1.7)+k*2.4)+.010*sin(q.x*11.+k),e=y-v.y;c=mix(c,mix(vec3(.95,.76,.47),vec3(.80,.56,.30),k*.5)*(1.+.22*ss(.04,.0,e))*(.97+.03*sq(v.y*90.+q.x*6.+n(q*9.),90.*P)),up(0.,e,P*1.3));}
  } else if(st==15){ // a sports hall: beams of light, people in the dark, a pale floor
    float hz=.30;c=mix(vec3(.16,.05,.12),vec3(.04,.04,.11),ss(hz,.9,v.y));for(int i=0;i<5;i++){float k=float(i)-2.;vec2 o=vec2(q.x-k*.24*asp,1.02-v.y-.0);float a1=abs(o.x+k*.10*o.y*2.)/(o.y*.32+.02);c+=mix(vec3(1.,.86,.62),vec3(.62,.80,1.),step(.5,fract(k*.5)))*.20*ss(1.,.0,a1)*ss(1.,.1,o.y);}
    if(v.y>hz){vec2 g=vec2(q.x*30.+.5*floor(v.y*26.),v.y*26.),id=floor(g);c+=vec3(1.,.75,.5)*step(.93,h(id))*step(v.y,.62)*ss(.30,.0,length(fract(g)-.5))*(.35+.65*step(.6,h(id+floor(t*2.))));}
    else{float d=hz-v.y+.02,z=.12/d;c=mix(vec3(.80,.62,.40),vec3(.70,.52,.32),sq(q.x*z*7.,z*7.*P))*(.45+1.5*(hz-v.y));float x=length(vec2(q.x*.55,(v.y-.09)*2.2));c=mix(c,vec3(.95,.92,.86),up(0.,.006-abs(x-.22),P*1.6)*.8);}
  } else if(st==16){ // inside a temple, torches on the walls
    float hz=.20;c=vec3(.62,.42,.24)*(.80+.25*fbm(q*6.));vec2 g=vec2(q.x*3.4+.5*mod(floor(v.y*7.),2.),v.y*7.),f=min(fract(g),1.-fract(g));c*=.80+.20*min(ss(.0,.03+3.*P,f.x),ss(.0,.05+7.*P,f.y));
    c=mix(c,mix(vec3(.12,.34,.50),vec3(.80,.52,.16),sq(q.x*9.,9.*P)),bx(v.y,.86,.90,P));c=mix(c,vec3(.86,.62,.20),bx(v.y,.850,.858,P)+bx(v.y,.902,.910,P));
    float w=.30,x=fract(q.x/w+.5)-.5,col=up(0.,.19-abs(x)-.03*ss(.7,.85,v.y)*-1.,P/w);c=mix(c,vec3(.78,.56,.34)*(1.15-2.*abs(x))*(1.+.07*sq(x*22.,22.*P/w)),col*step(hz,v.y)*step(v.y,.85));c=mix(c,vec3(.70,.24,.14),col*(bx(v.y,.60,.615,P)+bx(v.y,.63,.638,P)));
    if(v.y<hz){float d=hz-v.y+.02,z=.12/d;c=mix(vec3(.46,.31,.18),vec3(.38,.25,.14),ck(vec2(q.x*z*3.,z*3.),vec2(z*3.,z/d*3.)*P*1.6));}
    for(int i=0;i<2;i++){vec2 o=q-vec2((float(i)-.5)*.62*asp,.16);c+=vec3(1.,.55,.16)*(.016+.004*n(vec2(t*6.,float(i))))/(dot(o,o)+.035);}c*=.42+.45*ss(1.,.1,length(q));
  } else { // sky
    c=mix(vec3(.55,.83,.94),vec3(.13,.45,.80),v.y); float f=fbm(q*vec2(2.2,3.6)+vec2(t*.03,0.)); c=mix(c,vec3(1.),ss(.5,.78,f)*.85);
  }
  c+=(h(gl_FragCoord.xy+fract(t))-.5)/170.; // a breath of grain, so skies don't show bands on a TV
  gl_FragColor=vec4(clamp(c,0.,1.)*a,a); // premultiplied: drawn first, straight into the canvas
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
export function fuse(obj) { // welds everything that shares a material into one piece, so the phone has far fewer things to draw
  const by = new Map(); obj.updateMatrixWorld(true);
  obj.traverse(m => { if (!m.isMesh) return; const g = m.geometry.clone().applyMatrix4(m.matrixWorld); for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k); by.set(m.material, [...(by.get(m.material) || []), g]); });
  const out = new THREE.Group(); for (const [m, list] of by) out.add(mesh(mergeGeometries(list.every(g => g.index) ? list : list.map(g => g.index ? g.toNonIndexed() : g)), m)); return out;
}
const V2 = THREE.Vector2, V3 = THREE.Vector3, UP = new V3(0, 1, 0);
export const soft = (g, k = .45) => toCreasedNormals(g, k); // round shading on gentle bends, sharp on real edges
export const curve = (pts, n) => new THREE.SplineCurve(pts.map(a => new V2(...a))).getPoints(n);
const dye = (g, f) => { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) f(p.getX(i), p.getY(i), p.getZ(i)).toArray(c, i * 3); g.setAttribute("color", new THREE.BufferAttribute(c, 3)); return g; };
export const G = { // dot and pill: a light sphere and capsule for small things that come in dozens
  sphere: new THREE.SphereGeometry(1, 64, 44), dot: new THREE.SphereGeometry(1, 26, 18), bead: new THREE.SphereGeometry(1, 18, 12), grain: new THREE.CapsuleGeometry(.5, 1, 3, 9), box: new THREE.BoxGeometry(1, 1, 1), ring: new THREE.TorusGeometry(1, .07, 18, 120),
  thin: new THREE.TorusGeometry(1, .035, 12, 120), cyl: new THREE.CylinderGeometry(1, 1, 1, 60), cone: new THREE.ConeGeometry(1, 1, 48), cap: new THREE.CapsuleGeometry(.5, 1, 12, 36), pill: new THREE.CapsuleGeometry(.5, 1, 4, 14),
};
G.ball = new THREE.SphereGeometry(1, 96, 64);
G.gem = (() => { const g = new THREE.LatheGeometry([[0, -1], [.88, .1], [.94, .22], [.62, .62], [0, .66]].map(a => new V2(...a)), 8).toNonIndexed(); g.computeVertexNormals(); g.translate(0, .17, 0); return g; })(); // cut like a diamond
G.thorn = (() => { // a sea urchin: red body, spikes that end in white
  const red = new THREE.Color("#e8283f"), deep = new THREE.Color("#8d0f26"), tip = new THREE.Color("#ffe9dc"), c = new THREE.Color(), v = new V3(), list = [dye(new THREE.SphereGeometry(.77, 48, 32), () => red)];
  for (let i = 0; i < 36; i++) {
    const y = 1 - 2 * (i + .5) / 36, r = Math.sqrt(1 - y * y), a = i * 2.39996; v.set(Math.cos(a) * r, y, Math.sin(a) * r);
    const k = dye(new THREE.ConeGeometry(.15, .56, 16, 5), (_, h) => { const u = h / .56 + .5; return c.copy(deep).lerp(red, Math.min(1, u * 2.4)).lerp(tip, Math.max(0, u - .5) * 1.9); }); k.translate(0, .97, 0); k.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, v)); list.push(k);
  }
  return mergeGeometries(list);
})();
export const thornMat = () => mat("#fff", { vertexColors: true, roughness: .34 });
// football panels drawn per pixel: dark pentagons at the 12 icosahedron vertices, seams between them
export function footballMat(color = "#fff") {
  const k = "football" + color; if (mats.has(k)) return mats.get(k);
  const gold = color !== "#fff", m = new THREE.MeshStandardMaterial({ color, roughness: gold ? .2 : .38, metalness: gold ? .85 : 0 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vO;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvO=position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vO;").replace("#include <color_fragment>", `#include <color_fragment>
      vec3 q=normalize(vO);float a=-1.,b=-1.,c=-1.;
      for(int i=0;i<12;i++){float s1=mod(float(i),2.)*2.-1.,s2=mod(floor(float(i)/2.),2.)*2.-1.;vec3 v=vec3(0.,s1,s2*1.618);int g=i/4;if(g==1)v=v.yzx;if(g==2)v=v.zxy;float d=dot(q,v/1.9021);
        if(d>a){c=b;b=a;a=d;}else if(d>b){c=b;b=d;}else if(d>c)c=d;}
      float w=fwidth(a)*1.2+.002,e=a-b,w2=fwidth(e);float pent=smoothstep(-w,w,a-.944),seam=(1.-smoothstep(.004,.013+w2,e))*(1.-pent)*clamp(.022/(w2+.014),0.,1.);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.025),max(pent,seam*.75));`);
  };
  mats.set(k, m); return m;
}
G.rocks = [0, 1, 2].map(s => { // lumpy, with craters: a dark floor and a raised lip
  let g = new THREE.IcosahedronGeometry(1, 16), seed = s * 977 + 13; g.deleteAttribute("uv"); g.deleteAttribute("normal"); g = mergeVertices(g, 1e-3); const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, p = g.attributes.position, v = new V3(), col = new Float32Array(p.count * 3);
  const pits = Array.from({ length: 12 }, () => ({ d: new V3(rnd() - .5, rnd() - .5, rnd() - .5).normalize(), r: .16 + rnd() * .3 }));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); let k = .87 + .12 * Math.sin(v.x * 3.1 + s * 3) * Math.cos(v.y * 3.7 + s) + .05 * Math.sin(v.z * 7 + v.x * 5 + s * 7) + .018 * Math.sin(v.x * 19 + s) * Math.sin(v.y * 17) * Math.sin(v.z * 21), c = .8 + .2 * Math.sin(v.y * 8 + v.x * 4 + s) * Math.sin(v.z * 6);
    for (const q of pits) { const d = Math.acos(Math.max(-1, Math.min(1, v.dot(q.d)))) / q.r; if (d < 1) { k -= .4 * q.r * (1 - d * d) ** 2; c *= .5 + .5 * d * d; } if (d < 1.8) { const e = Math.exp(-(((d - 1.05) / .22) ** 2)); k += .13 * q.r * e; c += .16 * e; } }
    p.setXYZ(i, v.x * k, v.y * k, v.z * k); col.fill(c, i * 3, i * 3 + 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
});
export const rockMat = () => mat("#b79c8c", { vertexColors: true, roughness: .88 });
G.balloon = (() => {
  const pts = []; for (let i = 0; i <= 52; i++) { const a = i / 52 * Math.PI; pts.push(new V2(Math.sin(a) * (1 - .16 * Math.max(0, Math.cos(a))), -Math.cos(a) * (Math.cos(a) > 0 ? 1.22 : 1))); }
  const b = new THREE.LatheGeometry(pts, 72), k = new THREE.ConeGeometry(.14, .2, 28), n = new THREE.TorusGeometry(.075, .04, 12, 28); k.translate(0, -1.32, 0); n.rotateX(Math.PI / 2); n.translate(0, -1.22, 0); b.rotateX(Math.PI);
  return mergeGeometries([b.toNonIndexed(), k.toNonIndexed(), n.toNonIndexed()]);
})();
G.drum = soft(new THREE.LatheGeometry([new V2(0, -1), new V2(.575, -1), ...curve([[.605, -.965], [.585, -.82], [.47, -.54], [.425, -.27], [.51, -.01], [.77, .26], [.95, .47], [1, .65], [1, .8]], 40)], 84), .6);
G.star = (() => { // soft points instead of sharp ones
  const P = Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .5 : 1.04; return [Math.cos(a) * r, Math.sin(a) * r]; }), s = new THREE.Shape(), at = (i, j, k) => { const a = P[(i + 10) % 10], b = P[(j + 10) % 10]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  P.forEach((p, i) => { const k = i % 2 ? .2 : .26; s[i ? "lineTo" : "moveTo"](...at(i, i - 1, k)); s.quadraticCurveTo(...p, ...at(i, i + 1, k)); }); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: .14, bevelEnabled: true, bevelSize: .1, bevelThickness: .14, bevelSegments: 7, curveSegments: 7 }); g.center(); return soft(g);
})();
G.coin = (() => {
  const c = soft(new THREE.LatheGeometry([[0, .32], [.7, .32], [.74, .5], [.94, .5], [1, .4], [1, -.4], [.94, -.5], [.74, -.5], [.7, -.32], [0, -.32]].map(a => new V2(...a)), 72), .6), star = G.star.clone(); star.scale(.56, .56, 1); star.rotateX(Math.PI / 2); star.scale(1, 2.4, 1);
  return mergeGeometries([c, star].map(g => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k); return g; }));
})();
// A real twisted rope along a flat curve: at(u) = [x, y] for u from 0 to 1. Three strands, one lighter than the others.
export function ropeGeo(at, { turns = 20, r = .05, n = 300, m = 9 } = {}) {
  const pos = [], idx = [], col = [];
  for (let k = 0; k < 3; k++) for (let i = 0; i <= n; i++) {
    const u = i / n, [x, y] = at(u), [x0, y0] = at(Math.max(0, u - .002)), [x1, y1] = at(Math.min(1, u + .002)), l = Math.hypot(x1 - x0, y1 - y0) || 1, sx = (y0 - y1) / l, sy = (x1 - x0) / l, a = u * turns * 6.28318 + k * 2.0944, o = pos.length / 3;
    for (let j = 0; j < m; j++) { const b = j / m * 6.28318, p = Math.cos(a) * r * .56 + Math.cos(b) * r * .6, z = Math.sin(a) * r * .56 + Math.sin(b) * r * .6; pos.push(x + sx * p, y + sy * p, z); col.push(...(k ? [.8, .8, .8] : [1, 1, 1])); if (i < n) { const q = (j + 1) % m; idx.push(o + j, o + q, o + m + j, o + q, o + m + q, o + m + j); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function mirrorMat() { // a mirror ball: little flat tiles with dark joints, each tile catching the light its own way
  const k = "mirror"; if (mats.has(k)) return mats.get(k);
  const m = new THREE.MeshStandardMaterial({ color: "#e4ecf6", metalness: 1, roughness: .1 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vO; varying mat3 vNM;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvO=position;vNM=normalMatrix;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vO; varying mat3 vNM; float mh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}").replace("#include <color_fragment>", `#include <color_fragment>
      vec3 mq=normalize(vO);float mR=20.,ma=acos(clamp(mq.y,-1.,1.))/PI*mR,mr=floor(ma),mc=(mr+.5)/mR*PI,mN=max(4.,floor(2.*mR*sin(mc))),mp=(atan(mq.z,mq.x)/PI2+.5)*mN,ml=floor(mp),mw=length(fwidth(vO))*.6+.0005;
      float mg=min(min(fract(ma),1.-fract(ma))*PI/mR,min(fract(mp),1.-fract(mp))*PI2*sin(mc)/mN),mE=smoothstep(.009-mw,.009+mw,mg);diffuseColor.rgb*=mix(.05,.7+.6*mh(vec2(ml,mr)),mE);`).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      float mf=((ml+.5)/mN-.5)*PI2;vec3 mn=vec3(sin(mc)*cos(mf),cos(mc),sin(mc)*sin(mf))+(vec3(mh(vec2(ml,mr)+1.),mh(vec2(ml,mr)+2.),mh(vec2(ml,mr)+3.))-.5)*.2;normal=normalize(vNM*normalize(mn));`);
  };
  mats.set(k, m); return m;
}

// ---------- painted textures ----------
export const paint = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const star8 = (x, cx, cy, r, color) => { x.fillStyle = color; for (const a of [0, Math.PI / 4]) { x.save(); x.translate(cx, cy); x.rotate(a); x.fillRect(-r * .7, -r * .7, r * 1.4, r * 1.4); x.restore(); } };
export function drumMat(c) { // inlay like a real tabla: stars and zigzags around the body
  const k = "drum" + c; if (mats.has(k)) return mats.get(k);
  const map = paint(1024, 512, (x, w, h) => {
    const band = (a, b, f) => { x.fillStyle = f; x.fillRect(0, (1 - b) * h, w, (b - a) * h); }, cream = "#fff4dc", gold = "#ffc53d", zig = (a, b, n, f) => { x.fillStyle = f; for (let i = 0; i < n; i++) { x.beginPath(); x.moveTo(i / n * w, (1 - a) * h); x.lineTo((i + .5) / n * w, (1 - b) * h); x.lineTo((i + 1) / n * w, (1 - a) * h); x.fill(); } };
    band(0, 1, c); band(.90, 1, gold); band(.67, .89, "rgba(20,33,61,.42)"); for (let i = 0; i < 8; i++) { star8(x, (i + .5) * 128, .22 * h, 44, cream); star8(x, (i + .5) * 128, .22 * h, 21, c); star8(x, i * 128, .22 * h, 15, gold); } star8(x, w, .22 * h, 15, gold);
    band(.645, .67, gold); zig(.47, .63, 14, cream); zig(.47, .57, 14, "rgba(20,33,61,.55)"); band(.44, .47, gold); band(.24, .26, gold); zig(.06, .23, 14, cream); zig(.06, .16, 14, gold); band(0, .055, gold);
  });
  map.wrapS = THREE.RepeatWrapping; map.repeat.x = 2; const m = new THREE.MeshStandardMaterial({ map, roughness: .3, metalness: .05 }); mats.set(k, m); return m;
}
export function skinMat(c) { // the head of the drum
  const k = "skin" + c; if (mats.has(k)) return mats.get(k);
  const map = paint(512, 512, x => {
    const g = x.createRadialGradient(256, 256, 20, 256, 256, 256), ring = (r, w) => { x.lineWidth = w; x.beginPath(); x.arc(256, 256, r, 0, 7); x.stroke(); }; g.addColorStop(0, "#fffaf0"); g.addColorStop(.78, "#fdf0d6"); g.addColorStop(1, "#e4cb9c"); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    x.strokeStyle = c; ring(208, 14); ring(188, 4); star8(x, 256, 256, 84, c); star8(x, 256, 256, 60, "#fff7e6"); star8(x, 256, 256, 38, c);
  });
  const m = new THREE.MeshStandardMaterial({ map, roughness: .55 }); mats.set(k, m); return m;
}

const glowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d"), g = x.createRadialGradient(256, 256, 0, 256, 256, 256); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.25, "rgba(255,255,255,.45)"); g.addColorStop(.6, "rgba(255,255,255,.1)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 512, 512); return new THREE.CanvasTexture(c); })();
export function glow(color, size, opacity = .8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size); return s;
}
const digits = new Map();
export function digit(n, color = "#14213d") {
  const k = n + color;
  if (!digits.has(k)) {
    const t = paint(256, 256, x => { x.font = "192px Lalezar, Tahoma"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = color; x.fillText(n.toLocaleString("ar-EG"), 128, 140); }); digits.set(k, t);
  }
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: digits.get(k), transparent: true, depthWrite: false, depthTest: false }));
}
const tags = new Map();
export function tag(text, size = 1, { color = "#fff4dc", bg = "#14213d" } = {}) { // a word on a rounded plate; size = its height
  const k = text + color + bg;
  if (!tags.has(k)) {
    const f = "168px Lalezar, Tahoma", c = document.createElement("canvas"), m = c.getContext("2d"); m.font = f;
    const t = paint(Math.ceil(m.measureText(text).width) + 152, 256, (x, w) => {
      if (bg) { x.fillStyle = bg; x.beginPath(); x.roundRect?.(4, 12, w - 8, 232, 76); x.fill(); }
      x.font = f; x.direction = "rtl"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = color; if (!bg) { x.lineWidth = 32; x.lineJoin = "round"; x.strokeStyle = "#14213d"; x.strokeText(text, w / 2, 140); } x.fillText(text, w / 2, 140);
    }); t.userData = { r: t.image.width / t.image.height }; tags.set(k, t);
  }
  const t = tags.get(k), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); s.scale.set(size * t.userData.r, size, 1); s.renderOrder = 6; return s;
}
const bubbleU = { t: { value: 0 } };
export const overCam = { value: 0 }; // 1 while the player sees the camera picture: pieces get stronger colours and dark rims instead of a dimmed picture
const RIM = new THREE.TorusGeometry(1, .1, 14, 120);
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
  const joints = [[11, shirt], [12, shirt], [13, shirt], [14, shirt], [25, navy], [26, navy], [27, white], [28, white], [15, white], [16, white]].map(([i, k]) => { const b = mesh(G.dot, k); b.userData = { i, k: i > 26 || i === 15 || i === 16 ? 1.45 : 1.02 }; g.add(b); return b; });
  const torso = mesh(G.cap, shirt), hips = mesh(G.cap, navy); g.add(torso, hips);
  const head = new THREE.Group(), eye = mat("#14213d"); head.add(mesh(G.sphere, skin));
  const hair = mesh(new THREE.SphereGeometry(1.06, 56, 28, 0, 6.2832, 0, 1.25), mat("#2a1a14", { roughness: .8 })); hair.rotation.x = -.35; const smile = mesh(new THREE.TorusGeometry(.32, .05, 12, 40, Math.PI), eye); smile.position.set(0, -.22, .9); smile.rotation.z = Math.PI; head.add(hair, smile);
  for (const s of [-1, 1]) { const e = mesh(G.dot, eye); e.scale.setScalar(.13); e.position.set(s * .33, .1, .93); head.add(e); }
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
// ---------- sharpness ----------
// Everything is drawn at the screen's own resolution, up to a bit over full HD. A phone that can't keep up steps down a little, never to a blurry picture.
// If stepping down doesn't make it any faster, the drawing wasn't what held it back (battery saving at 30 frames, the camera): it goes straight back up.
const STEPS = [1, .84, .7], Q = { i: 0, top: 0, was: 0, from: 0, up: false, calm: 0, rest: 0, n: 0, sum: 0, skip: 20, other: null };
function sharpness() {
  const W = innerWidth, H = innerHeight, full = Math.min(devicePixelRatio || 1, Math.max(1, Math.sqrt(3.4e6 / (W * H)))); return Math.max(Math.min(full, 560 / Math.min(W, H)), full * STEPS[Q.i]);
}
export const onSlow = f => { Q.other = f; }; // called when the phone is slower than 30 frames and drawing less doesn't help
const step = i => { Q.i = i; Q.skip = 20; resize(); };
export function tune(ms) { // called on every frame of play with the time since the last one
  if (ms > 250 || Q.skip-- > 0) return; Q.sum += ms; if (++Q.n < 60) return;
  const avg = Q.sum / Q.n, slow = avg > 24, last = STEPS.length - 1; Q.n = Q.sum = 0; Q.rest--;
  if (Q.was) { // trying a lower step
    if (avg >= Q.was * .9) { if (Q.i < last) return step(Q.i + 1); Q.was = 0; Q.rest = 60; if (avg > 36) Q.other?.(); return step(Q.from); }
    Q.was = 0;
  }
  if (Q.up) { Q.up = false; if (slow) { Q.top = Q.i + 1; return step(Q.i + 1); } }
  if (slow) { Q.calm = 0; if (Q.i < last && Q.rest < 0) { Q.was = avg; Q.from = Q.i; step(Q.i + 1); } }
  else if (avg < 18.5 && Q.i > Q.top && ++Q.calm > 8) { Q.calm = 0; Q.up = true; step(Q.i - 1); }
}
export const sharp = () => ({ step: Q.i, w: renderer.domElement.width, h: renderer.domElement.height, tris: renderer.info.render.triangles, calls: renderer.info.render.calls, progs: renderer.info.programs.length });
export function resize() {
  const W = innerWidth, H = innerHeight, dpr = sharpness();
  renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); camera.position.set(0, 0, D); camera.updateMatrixWorld(); // so toScreen is right even before the first picture
  view.h = 10; view.w = 10 * W / H; view.u = Math.min(1, .3 + Math.min(view.w, view.h) * .07); backdrop.asp.value = W / H;
  pm.uniforms.k.value = H * dpr / (2 * Math.tan(Math.PI / 8));
}
export function clear() { scene.remove(group); group = new THREE.Group(); scene.add(group); parts.length = 0; shakeAmt = 0; }
let shakeAmt = 0; export const shake = k => { shakeAmt = Math.max(shakeAmt, k); };
export function render(dt, beat) {
  backdrop.t.value += dt; bubbleU.t.value += dt; backdrop.beat.value = beat;
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.t += dt; if (p.t > p.life) { const q = parts.pop(); if (i < parts.length) parts[i] = q; continue; }
    p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
  }
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i], f = 1 - p.t / p.life, a = i * 3, b = i * 4;
    pp[a] = p.x; pp[a + 1] = p.y; pp[a + 2] = p.z; pc[b] = p.r; pc[b + 1] = p.gg; pc[b + 2] = p.b; pc[b + 3] = f; ps[i] = p.size * (.4 + .6 * f);
  }
  pg.setDrawRange(0, parts.length); for (const k in pg.attributes) pg.attributes[k].needsUpdate = true;
  shakeAmt *= Math.exp(-dt * 8); camera.position.set((Math.random() - .5) * shakeAmt, (Math.random() - .5) * shakeAmt, D);
  back.visible = backdrop.a.value > .003; // over the camera there is no backdrop: skipping it leaves the phone free to draw everything else sharper
  renderer.render(scene, camera);
}
export function toScreen(x, y, z = 0) { const v = new THREE.Vector3(x, y, z).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }

// Render an object once into a 2D canvas (menu artwork): drawn twice as big, then shrunk, so its edges stay clean
export function snapshot(obj, cv, size = 600) {
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(30, 1, .1, 50); c.position.set(0, .3, 7.6); c.lookAt(0, 0, 0);
  const k = new THREE.DirectionalLight("#fff3da", 2), q = new THREE.DirectionalLight("#7fe6ff", .9); k.position.set(-3, 5, 6); q.position.set(6, -3, 4); s.environment = envMap; s.environmentIntensity = .85; s.add(obj, k, q); // two lights like in the games, so the menu already gets their materials ready
  renderer.setPixelRatio(1); renderer.setSize(size * 2, size * 2, false); renderer.render(s, c);
  cv.width = cv.height = size; const x = cv.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(renderer.domElement, 0, 0, size, size); s.remove(obj);
}
