// What a fight leaves round its people: banners, orders and rings on the ground, scorch marks, smoke, sparks and tracers.
// Nothing here knows the rules. raid-art.js says what to draw; the shaders move it from there, so the processor has almost nothing to do.
import { THREE, scene } from './map.js';
import { U, HAZE } from './kit3.js';
import { QUAD, clock } from './people.js';
const FLOOR = { transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, forceSinglePass: true },
  // light and paint in one pass: a flash adds its light, smoke covers what is behind it
  MIX = { ...FLOOR, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
export const view = { px: { value: 0.5 }, size: { value: new THREE.Vector2(390, 844) } }; // metres under one pixel of the screen, and the screen itself
const mat = (o, vertexShader, fragmentShader) => new THREE.ShaderMaterial({ uniforms: { ...U, now: clock, ...view }, ...o, vertexShader, fragmentShader });

// ---------- many copies of one shape, drawn in one go. Only the part that changed is sent ----------
export function batch(base, spec, room, material, order) {
  const g = new THREE.InstancedBufferGeometry(),
    b = { g, room, n: 0, lo: 1e9, hi: 0, a: {}, at: [] };
  for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
  for (const k in spec) {
    const q = new THREE.InstancedBufferAttribute(new Float32Array(room * spec[k]), spec[k]).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(k, q);
    b.a[k] = q.array;
    b.at.push(q);
  }
  g.instanceCount = 0;
  const m = (b.m = new THREE.Mesh(g, material));
  m.renderOrder = order;
  m.frustumCulled = false;
  m.visible = false;
  m.onAfterRender = () => {
    b.lo = 1e9; // what is on the graphics card is up to date now
    b.hi = 0;
  };
  scene.add(m);
  return b;
}
export function send(b, from, to, count = b.n) {
  if (to > from) {
    b.lo = Math.min(b.lo, from);
    b.hi = Math.max(b.hi, to);
    for (const q of b.at) {
      q.clearUpdateRanges();
      q.addUpdateRange(b.lo * q.itemSize, (b.hi - b.lo) * q.itemSize);
      q.needsUpdate = true;
    }
  }
  b.m.geometry.instanceCount = count;
  b.m.visible = count > 0;
}
export function twin(b, base) {
  // the same copies in another shape
  const g = new THREE.InstancedBufferGeometry();
  for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
  for (const k in b.a) g.setAttribute(k, b.g.attributes[k]);
  g.instanceCount = 0;
  return g;
}
export const drop = (b) => {
  scene.remove(b.m);
  b.g.dispose();
};

// ---------- everything flat on the ground ----------
export const M = { PLATE: 0, AURA: 1, LINE: 2, HEAD: 3, TARGET: 4, FEET: 5, STRIP: 6, PATCH: 7, WAVE: 8, GLOW: 9, SCORCH: 10, CRATER: 11, DARK: 12, PLANE: 13, LIT: 14, SHADE: 15 };
const flatMat = mat(
  MIX,
  `attribute vec4 ga,gk,gc; varying vec2 q; varying vec4 z,k,c; varying vec2 w; void main(){ q=position.xy*2.*ga.zw; z=ga; k=gk; c=gc; float s=sin(gk.x),o=cos(gk.x); w=vec2(q.x*o-q.y*s+ga.x,-(q.x*s+q.y*o)+ga.y); gl_Position=projectionMatrix*viewMatrix*vec4(w.x,.11,w.y,1.); }`,
  `${HAZE} uniform float now,px; varying vec2 q; varying vec4 z,k,c; varying vec2 w;
  float h1(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float nn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
  float box(vec2 p,vec2 b,float r){ vec2 d=abs(p)-b+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; } float seg(vec2 p,vec2 a,vec2 b){ vec2 v=b-a; return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.,1.)); }
  float ln(float d,float t){ return 1.-smoothstep(t*.5,t*.5+px*1.1,abs(d)); } float in0(float d){ return 1.-smoothstep(-px*.6,px*.6,d); }
  float sole(vec2 p){ return min(box(p-vec2(.28,0.),vec2(.42,.24),.22),box(p+vec2(.52,0.),vec2(.2,.19),.16)); }
  void main(){ float t=k.y,a=0.; vec3 o=c.rgb; float add=0.;
    if(t<.5){ float sl=k.z,d=box(q,z.zw-px*5.-.2,min(min(z.z,z.w)*.5,2.6)),pu=.5+.5*sin(now*3.4); // a squad's ground. k.z: 1 when it is picked, k.w: 1 when it just got hit from the side
      float tw=mix(1.5,2.6,sl)*px; a=ln(d,tw)*mix(.42,.78+.22*pu,sl)+in0(d)*(mix(.07,.15+.07*pu,sl)+.14*smoothstep(-2.6,0.,d)); a+=(1.-in0(d))*exp(-max(d,0.)/(px*mix(1.,3.2,sl)))*mix(.10,.42+.25*pu,sl); o=mix(o,vec3(1.,.86,.36),sl*.9); o=mix(o,vec3(1.,.25,.15),k.w); a=max(a,in0(d)*k.w*.4)*c.a; add=sl*.35; }
    else if(t<1.5){ float r=length(q),R=z.z-px*3.,an=atan(q.y,q.x); float d=r-R; a=ln(d,px*1.6)*(.30+.55*step(.45,fract(an*5.73+now*.16)))*c.a+in0(d)*(.035+.13*pow(r/R,6.))*c.a; }
    else if(t<2.5){ float p=px*13.,e=abs(q.y)/(z.w+.001),x=q.x+abs(q.y)*.75-now*px*26.,f=fract(x/p); float end=smoothstep(-z.z,-z.z+px*14.,q.x); // dashes that run towards where they are going
      float body=smoothstep(0.,.10,f)*(1.-smoothstep(.56,.66,f))*(1.-smoothstep(.45,.62,e)), edge=smoothstep(-.10,.0,f)*(1.-smoothstep(.62,.78,f))*(1.-smoothstep(.75,1.,e)); a=max(body,edge*.55)*c.a*end; o=mix(vec3(.05,.04,.03),o,clamp(body*1.4,0.,1.)); add=.2*body; }
    else if(t<3.5){ vec2 p=q/z.zw; float d=max(abs(p.y)*1.15+p.x*.62-.55,-(p.x+.72-abs(p.y)*.55))*z.z; a=(1.-smoothstep(px*.6,px*2.2,d))*c.a; o=mix(o,vec3(.05,.04,.03),smoothstep(-px*1.2,px*.2,d)); add=.2; }
    else if(t<4.5){ float r=length(q),R=z.z*.80,pu=.5+.5*sin(now*5.),d=r-R*(1.+.05*pu),an=atan(q.y,q.x)+now*.7; float f=abs(fract(an/1.5708)-.5)*1.5708; float tick=step(R*.72,r)*step(r,R*1.17)*(1.-smoothstep(.0,px*1.4,abs(sin(f)*r)-(r-R*.66)*.42)); float l=max(ln(d,px*2.4),tick); float dk=max(ln(d,px*5.),tick); a=max(l,dk*.5)*c.a; o=mix(vec3(.05,.03,.03),o,l); a+=in0(d)*.10*c.a*(.6+.4*pu); add=.25*l; }
    else if(t<5.5){ float R=z.z,r=length(q),pu=fract(now*.55),s=R*.44; vec2 p=q/s; float st=step(.5,fract(now*.9)); float d=min(sole(p-vec2(.42,.42)),sole(p+vec2(.42,.42)))*s; float ring=ln(r-R*(.55+.38*pu),px*1.8)*(1.-pu); float l=in0(d); a=max(max(l,(1.-smoothstep(0.,px*2.2,d))*.6)*.95,ring*.9)*c.a; a+=.10*in0(r-R*.9)*c.a; o=mix(vec3(.05,.04,.03),o,max(l,ring)); }
    else if(t<6.5){ vec2 b=z.zw-px*2.; float d=box(q,b,px*4.); float f=fract((q.x-abs(q.y)*.55-now*px*34.)/(px*30.)); float ch=smoothstep(.0,.08,f)*(1.-smoothstep(.34,.42,f))*.30; float L=b.x-b.y,x=clamp(floor((q.x+L)/(L*.5)+.5),0.,4.)*L*.5-L; float r=length(q-vec2(x,0.)); // a strip with the way they fly, and where the five bombs land
      float dots=ln(r-b.y*.52,px*2.)+in0(r-b.y*.14); a=(in0(d)*(.15+ch)+ln(d,px*2.4)*(.45+.5*step(.4,fract((q.x+q.y)/(px*12.)-now*.8)))+dots*.9)*c.a; add=.15; }
    else if(t<7.5){ float r=length(q),R=z.z-px*3.,d=r-R,on=k.z; float cr=min(box(q,vec2(R*.30,R*.095),R*.03),box(q,vec2(R*.095,R*.30),R*.03)); float pu=fract(now*.45); a=(ln(d,px*2.6)*.95+in0(d)*(.16+.12*pow(r/R,3.))+in0(cr)*.85+on*ln(r-R*pu,px*2.)*(1.-pu)*.6)*c.a; o=mix(o,vec3(1.),in0(cr)*.75); add=.2; }
    else if(t<8.5){ float r=length(q),R=z.z,e=k.z,d=r-R*e; float b=exp(-max(-d,0.)/(R*.10+px*3.))*step(d,0.)+(1.-step(d,0.))*exp(-max(d,0.)/(px*1.6)); a=b*c.a*(1.-e*e); add=.6; }
    else if(t<9.5){ float r=length(q/z.zw),f=nn(q*.9+vec2(0.,now*3.)+k.z); a=(1.-smoothstep(.1,1.,r+f*.35))*c.a*(.75+.35*f); add=.85; }
    else if(t<10.5){ float r=length(q)/z.z,an=atan(q.y,q.x); float f=nn(vec2(an*3.+k.z*9.,k.z*5.))*.5+nn(q*.55+k.z*7.)*.5, e=r*(1.25-f*.55); a=(1.-smoothstep(.18,.92,e))*.80*smoothstep(0.,.12,now-k.w)*c.a; o=mix(vec3(.030,.028,.03),vec3(.10,.085,.07),smoothstep(.1,.7,e)); o+=vec3(1.,.36,.07)*max(0.,1.-(now-k.w)*.6)*(1.-smoothstep(0.,.45,e))*smoothstep(.5,.75,nn(q*3.4+k.z))*.9; }
    else if(t<11.5){ float r=length(q)/z.z; float f=nn(q*.7+k.z*7.)*.6+nn(q*1.9+k.z)*.4, e=r*(1.18-f*.4), on=smoothstep(0.,.1,now-k.w); vec3 L=amb+sunC*max(sun.y,0.)+lmAt(w)*night*1.35; // a hole with its dirt thrown out round it
      float hole=1.-smoothstep(.20,.34,e), rim=smoothstep(.24,.36,e)*(1.-smoothstep(.42,.62,e)), lit=clamp(.62+dot(normalize(q+1e-4),vec2(.6,-.5))*.5*(r<.34?-1.:1.),.2,1.2); a=max(max(hole*.95,rim*.92),(1.-smoothstep(.45,1.,e))*.66)*on*c.a; o=mix(vec3(.06,.055,.05),vec3(.40,.31,.22)*(.75+.5*f),rim)*L*lit; o=mix(o,vec3(.035,.03,.03),hole*.6); }
    else if(t<12.5){ float r=length(q)/z.z; a=(1.-smoothstep(.35,1.,r))*c.a; }
    else if(t<13.5){ vec2 p=q/z.z; p.y=abs(p.y); float d; if(k.z<.5) d=min(min(box(p-vec2(.05,0.),vec2(.60,.075),.07),box(p-vec2(.14,0.),vec2(.13,.95),.06)),box(p+vec2(.54,0.),vec2(.085,.30),.05)); else d=min(min(box(p,vec2(.92,.085),.08),max(box(p+vec2(.10,0.),vec2(.34,.62),.02),p.y*.9+p.x-.36)),max(box(p+vec2(.72,0.),vec2(.18,.36),.02),p.y*.8+p.x+.42)); a=(1.-smoothstep(-.02,.05,d))*c.a; }
    else if(t<14.5){ float r=length(q)/z.z; a=pow(max(0.,1.-r),1.6)*c.a; add=1.; }
    else { float r=z.w,x=q.x+z.z-r,l=z.z*2.-r*2.; float d=length(vec2(x-clamp(x,0.,l),q.y))/r; a=(1.-smoothstep(.25,1.,d))*c.a*(1.-k.z*smoothstep(0.,l+r,x)); }
    if(a<.004) discard; a=min(a,1.); gl_FragColor=vec4(o*a,a*(1.-add)); }`,
);
const FLAT = { ga: 4, gk: 4, gc: 4 };
const SCARS = 96; // scorch marks and craters, the oldest makes room
export function floor() {
  const under = batch(QUAD, FLAT, SCARS + 520, flatMat, 8.9),
    over = batch(QUAD, FLAT, 90, flatMat, 15.5),
    o = { under, over, scars: 0, next: 0, fresh: [1e9, 0] };
  const put = (b, i, kind, x, y, hx, hy, an, c, al, p, s) => {
    const { ga, gk, gc } = b.a,
      j = i * 4;
    ga[j] = x;
    ga[j + 1] = -y;
    ga[j + 2] = hx;
    ga[j + 3] = hy;
    gk[j] = an;
    gk[j + 1] = kind;
    gk[j + 2] = p;
    gk[j + 3] = s;
    gc[j] = c[0];
    gc[j + 1] = c[1];
    gc[j + 2] = c[2];
    gc[j + 3] = al;
  };
  o.begin = () => {
    under.n = o.scars;
    over.n = 0;
  };
  // top: also over houses and trees, for what the player has to see
  o.put = (kind, x, y, hx, hy, an, c, al, p = 0, s = 0, top = false) => {
    const b = top ? over : under;
    if (b.n < b.room) put(b, b.n++, kind, x, y, hx, hy, an, c, al, p, s);
  };
  o.scar = (kind, x, y, r, al = 1, wait = 0) => {
    const i = o.next % SCARS;
    put(under, i, kind, x, y, r, r, (x * 3.1 + y) % 6.28, [0, 0, 0], al, (x * 0.37 + y * 0.61) % 1, clock.value + wait);
    o.next++;
    o.scars = Math.min(SCARS, o.next);
    o.fresh[0] = Math.min(o.fresh[0], i);
    o.fresh[1] = Math.max(o.fresh[1], i + 1);
  };
  o.end = () => {
    const from = Math.min(o.scars, o.fresh[0]);
    send(under, from, Math.max(under.n, o.fresh[1]));
    o.fresh[0] = 1e9;
    o.fresh[1] = 0;
    send(over, 0, over.n);
  };
  o.close = () => {
    drop(under);
    drop(over);
  };
  return o;
}

// ---------- smoke, fire, sparks: thrown once, then they fly on their own ----------
export const P = { SMOKE: 0, FIRE: 1, PLUS: 2, MOTE: 3, DIRT: 4, DUST: 5, RING: 6 };
const puffMat = mat(
  MIX,
  `attribute vec4 pa,pv,pc,pk; uniform float now,night,px; uniform vec3 amb,sunC; varying vec2 q; varying vec4 c,d; void main(){ float t=now-pa.w,e=t/pv.w,ty=pk.z; if(t<0.||e>=1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
  float k=(1.-(1.-e)*(1.-e))*pv.w*.6; vec3 p=vec3(pa.x+pv.x*k,pa.y+pv.y*(ty>3.5&&ty<4.5?t:t*(1.-.3*e)),pa.z+pv.z*k); if(ty>3.5&&ty<4.5) p.y=max(.2,p.y-9.8*t*t); if(ty<.5) p.x+=e*e*pv.w*1.1; if(ty>2.5&&ty<3.5) p.x+=sin(now*5.+pk.w*20.)*.35;
  float s=max(pk.x*(1.+e*pk.y),ty>.5&&ty<3.5?px*2.6:0.); q=position.xy*2.; d=vec4(ty,e,pk.w,0.); c=pc; c.a*=pv.w<.2?1.-e*.6:ty>1.5&&ty<4.5?min(1.,e*12.)*(1.-e*e):min(1.,e*8.)*(1.-e); if(ty<.5||ty>3.5) c.rgb*=mix(vec3(1.),amb*1.15+vec3(.16,.12,.09),night);
  if(ty<.5||(ty>4.5&&ty<5.5)){ float r=pk.w*6.28+e*.7*(pk.w-.5),u=sin(r),v=cos(r); q=vec2(q.x*v-q.y*u,q.x*u+q.y*v); d.w=r; } vec4 V=viewMatrix*vec4(p,1.); V.xy+=position.xy*2.*s; gl_Position=projectionMatrix*V; }`,
  `uniform sampler2D nz; varying vec2 q; varying vec4 c,d; void main(){ float t=d.x,r=length(q),a; if(t>1.5&&t<2.5){ vec2 p=abs(q); float m=min(max(p.x-.86,p.y-.28),max(p.y-.86,p.x-.28)); a=(1.-smoothstep(-.06,.06,m))*c.a; float in1=1.-smoothstep(-.22,-.1,m); gl_FragColor=vec4(mix(vec3(.02,.36,.15),c.rgb,in1)*a,a); return; }
  if(r>1.) discard; if(t<.5||t>4.5&&t<5.5){ float n=texture2D(nz,q*.0125+d.z).r*.6+texture2D(nz,q*.031+d.z*3.1).r*.4; a=smoothstep(1.,.25,r+(n-.5)*.95)*c.a; float u=d.w,up=q.x*sin(u)+q.y*cos(u); vec3 k=c.rgb*(.84+.34*up+.35*(n-.5)); gl_FragColor=vec4(k*a,a); return; }
  if(t<1.5){ a=pow(1.-r,1.1); vec3 k=mix(c.rgb,vec3(1.,.97,.84),pow(1.-r,2.5)*.9)*c.a; gl_FragColor=vec4(k*a*1.2,a*c.a*.58); return; }
  if(t<3.5){ a=pow(1.-r,2.)+exp(-r*r*14.); gl_FragColor=vec4(c.rgb*a*c.a,a*c.a*.15); return; }
  if(t<4.5){ a=step(r,.8)*c.a; gl_FragColor=vec4(c.rgb*a*(.8+.4*q.y),a); return; }
  a=smoothstep(.70,.86,r)*(1.-smoothstep(.90,1.,r))*c.a; gl_FragColor=vec4(c.rgb*a,a*.4); }`,
);
const streakMat = mat(
  MIX,
  `attribute vec4 sa,sb,sc,sd; uniform float now,px; varying vec2 q; varying vec4 c; void main(){ float t=now-sa.w,T=sb.w; if(t<0.||t>=T){ gl_Position=vec4(2.,2.,2.,1.); return; } float L=max(.01,distance(sa.xyz,sb.xyz)),still=sd.w,e=still>.5?1.:t/T,b=still>.5?0.:max(0.,e-sd.x/L),up=sd.z;
  vec3 A=mix(sa.xyz,sb.xyz,e),B=mix(sa.xyz,sb.xyz,b); A.y+=up*4.*e*(1.-e); B.y+=up*4.*b*(1.-b); vec4 a=viewMatrix*vec4(A,1.),o=viewMatrix*vec4(B,1.); vec2 d=a.xy-o.xy; float l=length(d); d=l>.001?d/l:vec2(1.,0.); float k=position.x+.5,w=max(sd.y,px*(still>.5&&still<1.5?3.2:1.9)); q=vec2(k,position.y*2.); c=sc; if(still>.5) c.a*=1.-t/T;
  vec4 v=mix(o,a,k); v.xy+=vec2(-d.y,d.x)*position.y*2.*(still>1.5?w:still>.5?mix(w,w*.25,k):mix(w*.35,w,k)); if(still>1.5) q.x=.5; gl_Position=projectionMatrix*v; }`,
  `varying vec2 q; varying vec4 c; void main(){ float e=1.-abs(q.y),a=c.a*smoothstep(0.,.6,e)*smoothstep(0.,.35,q.x)*(1.-smoothstep(.94,1.,q.x)*.5); vec3 k=mix(c.rgb,vec3(1.,.98,.88),smoothstep(.45,1.,e)*q.x*.8); gl_FragColor=vec4(k*a*1.15,a*.35); }`,
);
const QUICK = 1500,
  SLOW = 260, // long smoke has its own room, so a burst of gunfire does not push it out
  SHOTS = 800;
export function sparks() {
  const fx = batch(QUAD, { pa: 4, pv: 4, pc: 4, pk: 4 }, QUICK + SLOW, puffMat, 14),
    st = batch(QUAD, { sa: 4, sb: 4, sc: 4, sd: 4 }, SHOTS, streakMat, 15),
    F = { lo: 1e9, hi: 0 },
    S = { lo: 1e9, hi: 0 };
  let i = 0,
    l = 0,
    s = 0,
    n = 1;
  // everything starts out long gone
  for (let j = 0; j < fx.room; j++) fx.a.pv[j * 4 + 3] = fx.a.pk[j * 4] = 0.001;
  for (let j = 0; j < fx.room; j++) fx.a.pa[j * 4 + 3] = -9;
  for (let j = 0; j < st.room; j++) st.a.sa[j * 4 + 3] = -9;
  const o = {
    fx,
    st,
    // kind, place, size, how much it grows, seconds, colour, how see-through, wait, drift
    puff(kind, x, y, z, w, grow, life, c, al = c[3] ?? 1, wait = 0, vx = 0, vy = 0, vz = 0) {
      const k = life > 2.2 ? QUICK + (l++ % SLOW) : i++ % QUICK,
        j = k * 4,
        { pa, pv, pc, pk } = fx.a;
      pa[j] = x;
      pa[j + 1] = z;
      pa[j + 2] = -y;
      pa[j + 3] = clock.value + wait;
      pv[j] = vx;
      pv[j + 1] = vz;
      pv[j + 2] = -vy;
      pv[j + 3] = life;
      pc[j] = c[0];
      pc[j + 1] = c[1];
      pc[j + 2] = c[2];
      pc[j + 3] = al;
      pk[j] = w;
      pk[j + 1] = grow;
      pk[j + 2] = kind;
      pk[j + 3] = (n = (n * 1.618 + 0.137) % 1);
      if (k < F.lo) F.lo = k;
      if (k >= F.hi) F.hi = k + 1;
    },
    // a shot in the air: from, to, seconds, length, width, colour, wait, how high it arcs, standing still (1 a muzzle flash, 2 a piece of a vapour trail)
    shot(x, y, z, X, Y, Z, T, len, w, c, wait = 0, up = 0, still = 0) {
      const k = s++ % SHOTS,
        j = k * 4,
        { sa, sb, sc, sd } = st.a;
      sa[j] = x;
      sa[j + 1] = z;
      sa[j + 2] = -y;
      sa[j + 3] = clock.value + wait;
      sb[j] = X;
      sb[j + 1] = Z;
      sb[j + 2] = -Y;
      sb[j + 3] = Math.max(0.03, T);
      sc[j] = c[0];
      sc[j + 1] = c[1];
      sc[j + 2] = c[2];
      sc[j + 3] = c[3];
      sd[j] = len;
      sd[j + 1] = w;
      sd[j + 2] = up;
      sd[j + 3] = still;
      if (k < S.lo) S.lo = k;
      if (k >= S.hi) S.hi = k + 1;
    },
    end() {
      send(fx, F.lo, F.hi, l ? fx.room : Math.min(i, QUICK));
      send(st, S.lo, S.hi, Math.min(s, SHOTS));
      F.lo = S.lo = 1e9;
      F.hi = S.hi = 0;
    },
    close() {
      drop(fx);
      drop(st);
    },
  };
  return o;
}

// ---------- banners: always the same size on the screen ----------
export const ICON = { goon: 0, sparky: 1, truck: 2, ice: 3, wb: 4, pirate: 5, drone: 6, rocket: 7, medic: 8, boss: 9, dark: 10 };
function icons() {
  // white pictures of every kind of squad on one sheet, four by four
  const S = 128,
    V = document.createElement('canvas'),
    X = V.getContext('2d');
  V.width = V.height = S * 4;
  X.fillStyle = X.strokeStyle = '#fff';
  X.lineCap = X.lineJoin = 'round';
  const L = (w, ...p) => {
      X.lineWidth = w;
      X.beginPath();
      p.forEach(([x, y], i) => (i ? X.lineTo(x, y) : X.moveTo(x, y)));
      X.stroke();
    },
    F = (...p) => {
      X.lineWidth = 4;
      X.beginPath();
      p.forEach(([x, y], i) => (i ? X.lineTo(x, y) : X.moveTo(x, y)));
      X.closePath();
      X.fill();
      X.stroke();
    },
    O = (x, y, r, w) => {
      X.beginPath();
      X.arc(x, y, r, 0, 6.2832);
      if (w) {
        X.lineWidth = w;
        X.stroke();
      } else X.fill();
    },
    hole = (f) => {
      X.globalCompositeOperation = 'destination-out';
      f();
      X.globalCompositeOperation = 'source-over';
    };
  const D = [
    () => {
      // somebody in a helmet, rifle over the shoulder
      X.beginPath();
      X.arc(46, 36, 23, Math.PI, 0);
      X.lineTo(77, 41);
      X.lineTo(17, 41);
      X.fill();
      F([31, 47], [61, 47], [58, 60], [46, 66], [34, 60]);
      X.beginPath();
      X.moveTo(8, 96);
      X.quadraticCurveTo(10, 68, 34, 68);
      X.lineTo(58, 68);
      X.quadraticCurveTo(82, 68, 84, 96);
      X.fill();
      L(8, [88, 92], [88, 20]);
      L(13, [88, 74], [88, 92]);
    },
    () => {
      O(50, 50, 30, 10);
      for (const [x, y] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) L(10, [50 + x * 20, 50 + y * 20], [50 + x * 45, 50 + y * 45]);
      O(50, 50, 6);
    },
    () => {
      // a truck with a gun on the back
      F([4, 74], [4, 52], [44, 52], [50, 36], [70, 36], [80, 52], [96, 56], [96, 74]);
      hole(() => {
        F([56, 50], [58, 42], [67, 42], [72, 50]);
        O(25, 76, 17);
        O(76, 76, 17);
      });
      O(25, 77, 12);
      O(76, 77, 12);
      L(9, [22, 50], [22, 32]);
      L(9, [8, 32], [46, 22]);
    },
    () => {
      // a tank
      F([6, 62], [18, 54], [84, 54], [95, 62], [86, 84], [16, 84]);
      F([28, 50], [34, 32], [62, 32], [68, 50]);
      L(9, [62, 38], [97, 31]);
      hole(() => {
        for (const x of [24, 42, 60, 78]) O(x, 71, 6);
        L(4, [8, 58], [92, 58]);
      });
    },
    () => {
      // a round bomb, fuse lit
      O(43, 60, 31);
      L(15, [62, 38], [68, 31]);
      L(6, [68, 31], [76, 20], [86, 22]);
      for (let i = 0; i < 8; i++) L(4, [88, 20], [88 + Math.cos(i * 0.785) * 12, 20 + Math.sin(i * 0.785) * 12]);
      hole(() => {
        X.lineWidth = 7;
        X.beginPath();
        X.arc(43, 60, 20, 3.3, 4.5);
        X.stroke();
      });
    },
    () => {
      // a quad
      O(22, 68, 15, 11);
      O(78, 68, 15, 11);
      F([12, 46], [34, 42], [44, 50], [60, 40], [82, 44], [88, 52], [66, 54], [58, 66], [42, 66], [34, 54], [12, 52]);
      L(8, [64, 42], [54, 22], [42, 24]);
    },
    () => {
      for (const s of [-1, 1]) L(10, [50 - s * 27, 27], [50 + s * 27, 73]);
      for (const x of [22, 78]) for (const y of [25, 75]) O(x, y, 15, 7);
      F([36, 40], [64, 40], [64, 60], [36, 60]);
    },
    () => {
      X.save();
      X.translate(52, 48);
      X.rotate(0.785);
      X.beginPath();
      X.moveTo(0, -52);
      X.quadraticCurveTo(17, -32, 14, -8);
      X.lineTo(14, 26);
      X.lineTo(-14, 26);
      X.lineTo(-14, -8);
      X.quadraticCurveTo(-17, -32, 0, -52);
      X.fill();
      F([-14, 2], [-30, 22], [-30, 34], [-14, 26]);
      F([14, 2], [30, 22], [30, 34], [14, 26]);
      F([-8, 33], [8, 33], [0, 52]);
      hole(() => O(0, -18, 6));
      X.restore();
    },
    () => {
      X.fillRect(36, 8, 28, 84);
      X.fillRect(8, 36, 84, 28);
    },
    () => {
      // a crown
      F([10, 80], [6, 30], [30, 50], [50, 16], [70, 50], [94, 30], [90, 80]);
      hole(() => L(5, [12, 69], [88, 69]));
      for (const [x, y] of [[6, 26], [50, 13], [94, 26]]) O(x, y, 7);
    },
    () => {
      // no power
      F([60, 2], [22, 56], [46, 56], [38, 98], [80, 42], [55, 42]);
    },
  ];
  D.forEach((f, i) => {
    X.save();
    X.translate((i % 4) * S + 8, Math.floor(i / 4) * S + 8);
    X.scale(1.12, 1.12);
    f();
    X.restore();
  });
  const t = new THREE.CanvasTexture(V);
  t.colorSpace = THREE.NoColorSpace;
  t.flipY = false;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 2;
  return t;
}
export const FLAG = { w: 24, h: 38 }; // what one banner takes up on the screen, in pixels
// fa: place in the world, size. fb: pushed aside by so many pixels, health, health a moment ago. fc: colour, how solid. fd: picture + 16 x state (1 holding, 2 broken), picked, fired up, tilt. fe: about to break, a number of its own (2 more for the other side)
let flagMat = null;
const flagger = () =>
  (flagMat ||= Object.assign(
    mat(
      MIX,
      `attribute vec4 fa,fb,fc,fd; attribute vec2 fe; uniform vec2 size; uniform float now; varying vec2 p; varying vec4 a,b,c,d; varying vec2 e; void main(){ a=fa; b=fb; c=fc; d=fd; e=fe; vec4 v=projectionMatrix*viewMatrix*vec4(fa.xyz,1.); vec2 o;
  if(fd.x>98.){ vec2 t=fb.xy; float l=max(length(t),.01); vec2 n=t/l; p=vec2((position.x+.5)*l,position.y*6.); o=n*p.x+vec2(-n.y,n.x)*p.y; p.x/=l; }
  else { p=vec2(position.x*56.,position.y*64.+21.); float s=sin(fd.w),k=cos(fd.w); vec2 m=p-vec2(0.,37.); m=vec2(m.x*k-m.y*s,m.x*s+m.y*k)+vec2(0.,37.); o=fb.xy+m*fa.w-vec2(0.,3.); } v.xy+=o*2./size*v.w; v.z=0.; gl_Position=v; }`,
      `uniform sampler2D pic,nz; uniform float now; varying vec2 p; varying vec4 a,b,c,d; varying vec2 e;
  float box(vec2 q,vec2 h,float r){ vec2 t=abs(q)-h+r; return length(max(t,0.))+min(max(t.x,t.y),0.)-r; } vec4 over(vec4 o,vec3 k,float al){ return vec4(mix(o.rgb,k,al),o.a+al*(1.-o.a)); }
  void main(){ if(d.x>98.){ float y=abs(p.y),al=(1.-smoothstep(.9,1.6,y))*c.a*.9; gl_FragColor=vec4(mix(vec3(.05),c.rgb,1.-smoothstep(.2,.9,y))*al,al); return; }
    float st=floor(d.x/16.+.01),ic=floor(d.x-st*16.+.5),sel=d.y,fire=d.z,hold=step(.5,st)*step(st,1.5),run=step(1.5,st),u=1./max(a.w,.4); vec2 q=p; vec4 o=vec4(0.);
    if(st>3.5){ q-=vec2(0.,6.); float f=box(q,vec2(17.,3.4),1.6),g=box(q,vec2(15.8,2.2),.7),x=(q.x+15.8)/31.6; o=vec4(.04,.04,.06,(1.-smoothstep(-.5*u,.5*u,f))*.92); vec3 k=e.y>1.5?vec3(.95,.16,.10):vec3(.36,.86,.24); k*=q.y>.5?1.22:.9; o=over(o,x<b.z?k:x<b.w?vec3(1.,.95,.85):vec3(.20,.16,.16),1.-smoothstep(-.5*u,.5*u,g)); gl_FragColor=vec4(o.rgb*o.a*c.a,o.a*c.a); return; }
    if(st>2.5){ q-=vec2(0.,16.); float r=length(q),pu=.5+.5*sin(now*5.); o=vec4(.05,.06,.09,(1.-smoothstep(11.5,11.5+u,r))*.9); o=over(o,mix(vec3(.45,.10,.08),vec3(1.,.30,.20),pu),1.-smoothstep(.7,.7+u,abs(r-10.6))); vec2 t=q/18.; t.y=-t.y; if(max(abs(t.x),abs(t.y))<.5) o=over(o,vec3(1.,.86,.34),texture2D(pic,(vec2(mod(ic,4.),floor(ic/4.+.01))+.5+t*.985)/4.).a*.95);
      float d=abs(q.x+q.y)*.707; if(r<10.6){ o=over(o,vec3(.05,.06,.09),1.-smoothstep(2.1,2.1+u,d)); o=over(o,mix(vec3(.6,.14,.1),vec3(1.,.30,.20),pu),1.-smoothstep(1.,1.+u,d)); } gl_FragColor=vec4(o.rgb*o.a*c.a,o.a*c.a); return; }
    float hang=clamp((32.-q.y)/24.,0.,1.); q.x+=sin(q.y*.28+now*(2.2+5.*fire+6.*run)+e.y*6.3)*hang*(.5+1.3*fire+1.9*run); q.y+=sin(q.x*.35+now*(2.+5.*fire+6.*run))*hang*(.3+.6*fire+.8*run);
    float ax=abs(q.x)/11., low=8.+mix(5.*(1.-ax),-3.2+8.*ax*ax,hold); low=mix(low,9.+2.6*abs(fract(q.x*.23+.5)-.5)*2.,run);
    float cl=max(max(abs(q.x)-11.,q.y-33.),low-q.y), bar=box(p-vec2(0.,35.8),vec2(12.6,2.7),1.4), near=min(cl,bar);
    // the stem down to the squad
    o=over(o,vec3(.06,.06,.08),(1.-smoothstep(.8,.8+u,abs(p.x)))*step(0.,p.y)*step(p.y,14.)*.95);
    if(sel>.01){ float g=exp(-max(near,0.)*.36)*(.62+.2*sin(now*3.4)); o=over(o,vec3(1.,.80,.25),g*sel*step(.0,near)*.85); }
    if(fire>.01){ float n=texture2D(nz,vec2(p.x*.011+e.y,p.y*.006-now*.045)).r, f=1.-smoothstep(0.,2.+8.*n*(.5+.5*smoothstep(6.,38.,p.y)),near); o=over(o,mix(vec3(1.,.34,.04),vec3(1.,.88,.35),f*n*1.3),f*fire*step(.0,near)); }
    float w=mix(1.15,2.3,sel); vec3 rim=mix(vec3(.05,.05,.07),vec3(1.,.94,.62),sel); o=over(o,rim,1.-smoothstep(w-.5*u,w+.5*u,near));
    float fold=sin(q.x*.55+now*(1.6+4.*fire+5.*run)+e.y*6.+q.y*.12)*.5+.5; vec3 cloth=c.rgb*(.80+.34*smoothstep(8.,33.,q.y))*(.90+.18*fold); cloth=mix(cloth,vec3(.93,.94,.95)*(.78+.24*fold),max(run,e.x*(.35+.35*sin(now*9.))));
    cloth=mix(cloth,cloth*.62,smoothstep(-2.6,-1.2,cl)*(1.-run)); cloth=mix(cloth,vec3(.88,.91,.95),hold*smoothstep(-2.2,-1.6,cl)); cloth=mix(cloth,c.rgb*.9,run*smoothstep(-2.4,-1.8,cl));
    float body=1.-smoothstep(-.5*u,.5*u,cl); o=over(o,cloth,body);
    vec2 t=(q-vec2(0.,mix(21.6,20.8,hold)))/17.; t.y=-t.y; if(max(abs(t.x),abs(t.y))<.5){ vec2 cell=vec2(mod(ic,4.),floor(ic/4.+.01)); vec2 z=(cell+.5+t*.985)/4.; float sh=texture2D(pic,z-vec2(0.,.0045)).a, im=texture2D(pic,z).a; o=over(o,mix(c.rgb*.28,vec3(.75),run),sh*.75*body); o=over(o,mix(mix(vec3(1.),vec3(1.,.93,.66),fire),c.rgb*.82,run),im*body); }
    // one health bar, with what was just lost in white
    float x=(p.x+11.8)/23.6, hb=1.-smoothstep(-.5*u,.5*u,box(p-vec2(0.,35.8),vec2(11.8,1.9),.8)); vec3 g=e.y>1.5?vec3(.93,.20,.13):b.z>.5?vec3(.38,.86,.26):b.z>.25?vec3(1.,.74,.14):vec3(1.,.46,.08); g*=p.y>36.2?1.16:.86; o=over(o,x<b.z?g:x<b.w?vec3(1.,.96,.9):vec3(.17,.15,.15),hb);
    o.a*=c.a; gl_FragColor=vec4(o.rgb*o.a,o.a); if(o.a<.01) discard; }`,
    ),
    {},
  ));
export function banners(room = 120) {
  const m = flagger();
  m.uniforms.pic ||= { value: icons() };
  const b = batch(QUAD, { fa: 4, fb: 4, fc: 4, fd: 4, fe: 2 }, room, m, 18);
  return {
    b,
    begin() {
      b.n = 0;
    },
    put(x, y, h, size, ox, oy, hp, was, c, al, icon, state, sel, fire, tilt, low, seed) {
      if (b.n >= b.room) return;
      const { fa, fb, fc, fd, fe } = b.a,
        i = b.n++,
        j = i * 4;
      fa[j] = x;
      fa[j + 1] = h;
      fa[j + 2] = -y;
      fa[j + 3] = size;
      fb[j] = ox;
      fb[j + 1] = oy;
      fb[j + 2] = hp;
      fb[j + 3] = was;
      fc[j] = c[0];
      fc[j + 1] = c[1];
      fc[j + 2] = c[2];
      fc[j + 3] = al;
      fd[j] = icon + state * 16;
      fd[j + 1] = sel;
      fd[j + 2] = fire;
      fd[j + 3] = tilt;
      fe[i * 2] = low;
      fe[i * 2 + 1] = seed;
    },
    end() {
      send(b, 0, b.n);
    },
    close() {
      drop(b);
    },
  };
}
