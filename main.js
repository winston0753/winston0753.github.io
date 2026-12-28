// Overhead: a drone's view of painted ground. His kit is laid out along the way; each piece slides in along the lines and hops onto him.
import { show, ease, sm, spin, qmul } from './core/show.js';
import { Cast } from './core/cast.js';
import road from './scenes/road.js';
import track, { red } from './scenes/track.js';
import trail from './scenes/trail.js';
import court, { FLAGS, COLS } from './scenes/court.js';

const ABOVE = `
uniform float uD, uMap, uTall, uCy, uWords, uNet, uBack[5]; uniform float uEdge[3]; uniform vec4 uRing[14], uScuff[8]; uniform vec2 uBox;
const vec3 LINE=vec3(.949,.941,.902), YEL=vec3(.949,.761,.188), ROAD=vec3(.290,.333,.376), TRACK=vec3(.166,.402,.672), TRAIL=vec3(.310,.420,.271), COURT=vec3(.112,.446,.336), DK=vec3(.133,.149,.169);
float band(float d,float w,float px){ return 1.-smoothstep(w*.5-px*.6,w*.5+px*.6,abs(d)); }
float field(vec2 x){ return n2(x*.42)*1.0+n2(x*.95+7.)*.42; }
// the taste map: which region, and how far to the next one
const vec3 REG[5]=vec3[5](vec3(.330,.400,.095),vec3(.525,.360,.050),vec3(.090,.385,.440),vec3(.480,.275,.120),vec3(.585,.215,.140));
const vec2 SEED[5]=vec2[5](vec2(1.3,-3.6),vec2(8.0,-4.4),vec2(12.6,-1.6),vec2(3.9,1.7),vec2(9.6,2.6));
vec4 taste(vec2 g){ vec2 q=g+vec2(n2(g*.55),n2(g*.55+31.))*1.5-.75+(vec2(n2(g*1.7+9.),n2(g*1.7+50.))-.5)*.35; q.x-=56.; float K,k=floor(q.x/16.),a=99.,b=99.; int r=0; for(int j=-1;j<2;j++) for(int i=0;i<5;i++){ float K=k+float(j); float d=distance(q,SEED[i]+vec2(K*16.+.9*sin(float(i)*2.4+K*1.7),.5*cos(float(i)*3.1+K*2.3))); if(d<a){ b=a; a=d; r=i; } else if(d<b) b=d; } return vec4(REG[r],b-a); }
void main(){
  vec2 p=gl_FragCoord.xy, l=p-uRect.xy, S=uRect.zw; float k=uPx; vec2 s=l/S; int id=ID(p); vec4 a=A(p); if((id==26||id==31)&&uTall>.5&&uWords>.5&&s.y<uBox.y) id=0; int tag=TAG(p);
  // the ground under this pixel, whether or not something stands on it
  vec3 r=normalize(P3(p,1.)-uEye), w=P3(p); if(id!=30){ float t=(uCy-uEye.y)/r.y; w=uEye+r*t; for(int i=0;i<3;i++){ t=(ground(w.x)-uEye.y)/r.y; w=uEye+r*t; } }
  float px=length(w-uEye)*uWorld.z/uEye.y*.9*max(1.,0.)*.55; float X=w.x+uD, z=w.z, e=w.x+z*.577; vec3 c; float ln=0.; vec3 lc=LINE; float box=step(uBox.x,s.x)+step(uBox.y,s.y); if(uTall>.5) box=step(uBox.y,s.y);
  float px2=px*1.6;
  if(e<uEdge[0]){ c=ROAD; c*=1.+.05*(n2(vec2(X,z)*9.)-.5)+.05*(h2(floor(vec2(X,z)*70.))-.5); ln=max(band(z-3.45,.08,px),band(z+5.75,.08,px)); float ds=step(fract(X/3.2),.52); ln=max(ln,ds*max(band(z-1.6,.07,px),max(band(z+2.68,.07,px),band(z+4.13,.07,px)))); if(abs(z+1.15)<.09&&ds>.5){ ln=band(z+1.15,.09,px); lc=YEL; } if(z>3.65||z<-5.95) c*=.93; }
  else if(e<uEdge[1]){ c=TRACK*(1.+.05*(h2(floor(vec2(X,z)*60.))-.5)); float zz=z+.6; ln=band(abs(fract(zz/1.2+.5)-.5)*1.2,.06,px); if(z>4.27||z<-5.46) { c=vec3(.142,.342,.575); ln=0.; } }
  else if(e<uEdge[2]){ vec2 g=vec2(w.x+uMap,z); vec4 t=taste(g); c=t.rgb; float f=field(g*.9+3.); c*=1.+.10*(mod(floor(f*7.),2.)-.5); c=mix(c,vec3(.965,.925,.840),.75*band(t.w,.085,px)*(box<.5?1.-uWords:1.)); float way=abs(z-.02+.22*(n1(g.x*.55)-.5)); c=mix(c,vec3(.985,.965,.925),1.-smoothstep(.33-px,.33+px,way)); c=mix(c,vec3(.945,.430,.220),1.-smoothstep(.25-px,.25+px,way)); }
  else { float u=w.x-uNet; c=COURT*(1.+.03*(h2(floor(vec2(X,z)*60.))-.5)); bool in_=u>-6.74&&u<6.74&&abs(z)<3.09; if(!in_) c=vec3(.090,.373,.286); if(z<-3.72){ c=vec3(.125,.375,.485); float wv=sin(z*22.+.5*sin(X*3.)+uClock*.7); if(wv>.93&&n2(vec2(X*2.2+uClock*.15,floor(z*3.5)))>.62) c=vec3(.42,.62,.68); if(z>-3.84) c=LINE; } if(in_){ ln=max(max(band(abs(z)-3.05,.08,px),band(abs(z)-2.59,.06,px)),max(band(abs(u)-6.7,.08,px),max(band(abs(u)-1.98,.07,px),band(abs(u)-5.94,.07,px)))); if(abs(u)>1.98) ln=max(ln,band(z,.07,px)); } }
  for(int i=0;i<3;i++){ float d=abs(e-uEdge[i]); if(d<.10) { ln=band(d,.16,px); lc=LINE; } }
  // lines stop where words are
  if(uWords>.02){ float cut=1.-smoothstep(uWords-.02,uWords,s.x/uBox.x); if(box<.5&&cut>.0) ln*=1.-cut; }
  c=mix(c,lc,ln*.96);
  // marks: a scuff where a thing slid, a ring where he caught it
  for(int i=0;i<8;i++){ if(uScuff[i].w<=0.) continue; vec2 d=w.xz-uScuff[i].xy; float L=uScuff[i].z; float u=d.x*sign(L)/abs(L); if(u>0.&&u<1.){ float q=n2(vec2(X*2.,z*42.)); if(abs(d.y)<.16*(1.-.5*u)&&q>.45) c=mix(c,LINE,.34*(1.-u)*uScuff[i].w); } }
  for(int i=0;i<14;i++){ float ag=uRing[i].w; if(ag>=90.) continue; float d=length(w.xz-uRing[i].xy), R=.34*(ag<.10?ag/.10:1.); float m=band(d-R,.045,px); if(box<.5&&uWords>.5) m=0.; c=mix(c,LINE,m*.9*(1.-smoothstep(4.,9.,ag))); if(ag<.22&&d<R) c=mix(c,LINE,.35*(1.-ag/.22)); }
  // one hard shadow
  float hide=uWords*(1.-smoothstep(uBox.x,uBox.x+.09,s.x))*(1.-smoothstep(uBox.y,uBox.y+.09,s.y)); c*=mix(.60,1.,id==30?max(smoothstep(.35,.65,a.b),hide):1.);
  if(id>0&&id!=30){ vec3 b=vec3(.843,.647,.514); if(id==2||id==14||id==11||id==16||id==18) b=DK; else if(id==12) b=a.a<.3?DK:a.a>.8?vec3(.95):vec3(.68,.44,.36); else if(id==13) b=vec3(.71,.735,.765); else if(id==3) b=a.a<.3?vec3(.80,.81,.80):a.a>.8?YEL:LINE; else if(id==8||id==10) b=LINE; else if(id==9) b=DK; else if(id==17) b=a.a>.8?YEL:a.a>.6?LINE*.9:a.a<.2?DK:vec3(.86,.855,.82); else if(id==15) b=a.a<.25?DK:a.a<.6?DK:YEL; else if(id==4) b=vec3(.914,.510,.353); else if(id==7) b=vec3(.180,.200,.250); else if(id==19) b=a.a<.32?vec3(.72,.54,.13):a.a>.5?vec3(.55,.68,.40):vec3(.878,.690,.227); else if(id==20) b=DK; else if(id==5) b=LINE; else if(id==6) b=a.a>.8?YEL:DK; else if(id==21) b=YEL; else if(id==22) b=vec3(1.); else if(id==26) b=LINE; else if(id==31) b=texelFetch(uB,at(p),0).rgb;
    if(tag>=210&&tag<=211&&id!=31&&id!=30){ if(id==2) b=vec3(.62,.20,.16); else if(id==3) b=a.a<.3?vec3(.70,.24,.18):a.a>.8?vec3(.95,.62,.50):vec3(.85,.33,.25); else if(id==8||id==10) b=vec3(.85,.33,.25); else if(id==9||id==11) b=vec3(.45,.14,.12); else if(id==13) b=vec3(.70,.24,.18); else if(id==1) b=tag==210?vec3(.60,.41,.30):vec3(.90,.72,.60); }
    if((a.g<.60||a.b<.5)&&id!=26) b*=id==2||id==16||id==14||id==18?.72:.80; float z0=Z(p); bool cr=false; if(id!=21&&id!=26&&id!=17) for(int j=0;j<4;j++){ vec2 d=(j==0?vec2(1,0):j==1?vec2(-1,0):j==2?vec2(0,1):vec2(0,-1))*k; int o=ID(p+d); if(o==id&&z0-Z(p+d)>.10) cr=true; } if(cr) b*=id==31?.88:.78;
    if(id==31) b=mix(b,c,hide);
    c=b; }
  o=vec4(c,1.);
}`;

let C; const EDGE = [[12.5, .4], [16.4, .3], [24.0, .6]];
const scene = (v, G) => { const s = v.s, S = G.S, F = S.film, x = { D: s.D, H: s.hike || 0, T: s.T, F, time: G.calm ? 0 : s.time || 0, calm: G.calm, S, c0: S.sample(15.4).cam, B: s.back[3] - s.da, edge: EDGE.map(([t, d]) => v.place(S.sample(t).cam) + d) }; return x; };
const LEAD = .78, r01 = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 997; return h / 997; };
const H = { frame: .07, wheelR: .04, wheelF: .04, crank: .09, pack: .17, helmet: .12, glasses: .03, racket: .02, chest: .13, back: .13, teeF: .14, teeB: .14, vestF: .13, vestB: .13, shoeR: .05, shoeL: .05 }, FLAT = spin([1, 0, 0], -Math.PI / 2);
// where a piece lies before its turn: beside the line he follows, a little past the place he will catch it
const lane = (g) => { const k = Math.floor(r01(g.id + 'z') * 4); return [1.05, -.62, 1.42, -1.35][k]; };
const spot = (g, c, floor) => { const fast = { wheelR: 2.6, frame: 3.4, wheelF: 4.4, crank: 3.9 }[g.id], x = fast ?? (g.in < 9 ? Math.min(1.7, .5 + (g.in - 1.6) * .4) : 1.6) + .9 * r01(g.id + 'q'); return [x, floor(c[0] + x) + (H[g.id] ?? .08) - c[1], (g.id === 'frame' ? -1.5 : g.id === 'pack' ? 1.25 : lane(g)) - c[2]]; };
const lie = (g) => qmul(spin([0, 1, 0], (r01(g.id + 'r') - .5) * 1.5), FLAT);
const slerp = (a, b, t) => { const d = a.reduce((s, x, i) => s + x * b[i], 0), q = a.map((x, i) => x * (1 - t) + b[i] * (d < 0 ? -t : t)), l = Math.hypot(...q); return q.map((x) => x / l); };
const roll = (g) => g.id.startsWith('wheel');
const gear = { lead: () => LEAD, fade: () => .6,
  wait: ({ g, c, left, floor }) => (left < 9 ? { p: spot(g, c, floor), q: lie(g) } : null),
  come: ({ g, u, c, floor, S, him }) => { const a = spot(g, c, floor), hop = .62, y1 = floor(c[0]) + (H[g.id] ?? .08) - c[1], e = sm(u, 0, hop), side = a[2] > -c[2] ? .62 : -.62; if (u < hop) { const x = a[0] + (.35 - a[0]) * e, z = a[2] + (side - a[2]) * e; return { p: [x, floor(c[0] + x) + (H[g.id] ?? .08) - c[1], z], q: qmul(spin([0, 1, 0], 6.283 * 2 * e), lie(g)) }; }
    const v = (u - hop) / (1 - hop), top = g.id === 'helmet' || g.id === 'pack' ? 1.6 : g.id === 'racket' ? 1.1 : .8; return { p: [.35 * (1 - v), y1 * (1 - v) + top * 4 * v * (1 - v), side * (1 - v)], q: slerp(lie(g), [0, 0, 0, 1], sm(v, 0, .85)) }; },
  go: ({ g, u, c, floor }) => out(g, c, floor, u), rest: ({ g, c, floor, since }) => (since < 8 ? out(g, c, floor, 1) : null) };
const out = (g, c, floor, u) => { const d = Math.min(1, u / .42), e = 1 - (1 - u) * (1 - u), side = (r01(g.id + 'o') > .5 ? 1 : -1) * (.55 + 2.1 * r01(g.id + 'p')), x = (g.out < 13 ? 1.6 : -.3) * e - 1.4 * e * r01(g.id + 'x'), y = floor(c[0] + x) + (H[g.id] ?? .08) - c[1]; return { p: [x, y * d * d, side * e], q: slerp([0, 0, 0, 1], qmul(spin([0, 1, 0], side * 3), FLAT), Math.min(1, u * 1.9)) }; };
// ring, soft disc, line, dotted line
function marks() { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1280; c.height = 256; g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 16; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke(); const r = g.createRadialGradient(384, 128, 0, 384, 128, 124); r.addColorStop(0, '#fff'); r.addColorStop(.45, '#fffc'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(256, 0, 256, 256); g.fillStyle = '#fff'; g.fillRect(512, 0, 256, 256); for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(800 + i * 64, 128, 22, 0, 7); g.fill(); } g.fillStyle = '#fbf6ec'; g.beginPath(); g.arc(1152, 128, 120, 0, 7); g.fill(); g.fillStyle = '#f16e38'; g.beginPath(); g.arc(1152, 128, 98, 0, 7); g.fill(); g.strokeStyle = '#fbf6ec'; g.lineWidth = 26; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(1106, 130); g.lineTo(1140, 164); g.lineTo(1200, 96); g.stroke(); return c; }
show({
  shader: ABOVE, fonts: ['800 40px Shoulders'], gear, total: 15.7,
  async load(S) { C = new Cast(S); await C.sheet('marks', marks(), 5, 1); trail.words(C); const rest = Promise.allSettled([C.sheet('icons', 'sheets/icons.webp', 8, 4), C.sheet('faces', 'sheets/faces.webp', 6, 4), C.sheet('flags', 'sheets/flags.webp', COLS, Math.ceil(FLAGS / COLS)), C.sheet('dishes', 'sheets/dishes.webp', 8, 6)]); if (location.hash.length > 1) await Promise.race([rest, new Promise((r) => setTimeout(r, 4000))]); },
  zones: { walk: [0, 0.8], ride: [4.4, 5.6], run: [6.6, 9.2], hike: [11.1, 12.2], ready: [13.9, 15.7] },
  parts: { hero: [-1, 1.1], work: [4.2, 5.75], projects: [6.5, 9.35], nosh: [11, 12.35], hobbies: [13.7, 14.95], contact: [15.1, 99] },
  at: { work: 4.8, nosh: 11.5, hobbies: 14.2, contact: 15.7 },
  cam: (T, G) => { const V = ease([[0, 7.8], [1.2, 7.8], [3, 6.6], [6.4, 5.8], [7.4, 5.8], [9.2, 7.6], [11, 7], [14, 7.2], [16.5, 6.6], [20, 6.8], [24.5, 6.6], [27.4, 7.2]], T) * (G.phone ? 1.12 : 1); return { V: G.phone && G.vh < 700 ? V * 1.08 : V, fx: G.phone ? .43 : ease([[0, .47], [15.6, .47], [24.5, .56]], T), gy: G.phone ? (G.vh < 700 ? .39 : .44) : ease([[0, .52], [7.4, .52], [9.2, .575], [12.6, .56], [14, .575], [16.5, .53], [20, .49], [23, .49], [24.5, .54], [27, .62]], T), orb: 32, rise: 44, eye: .3 }; },
  after: (v, s, G) => C.paint(G.data, v, G),
  opt: (T, G) => ({ ground: true, spokes: true, strings: true, scenery: ['net'], sun: [.30, .40, .62], reach: 7, soft: .35, cast: C, crew: (v) => red(v, scene(v, G)), fill: (v) => { C.clear(); const x = scene(v, G); road(C, v, G, x); track(C, v, G, x); trail(C, v, G, x); court(C, v, G, x); }, fat: { racket: -.010, net: .008, glasses: .004 } }),
  uni(v, s, G) {
    const S = G.S, X = (t) => v.place(S.sample(t).cam), rings = new Float32Array(56).fill(99), sc = new Float32Array(32), T = s.T; let n = 0, m = 0; for (const g of S.pieces) { const d = T - g.in; if (d >= 0 && d < 9 && n < 14 && !(g.in > 24 && S.pieces.some((q) => q.in > g.in && q.in <= T && Math.abs(S.moment(q.in).S.cam - S.moment(g.in).S.cam) < .45))) { const h = S.moment(g.in).S, c = S.spot(g, g.in); rings.set([v.place(h.cam), 0, 0, d], n++ * 4); } const u = 1 - (g.in - T) / LEAD; if (u > .05 && u < 1.6 && m < 8) { const c = S.spot(g, g.in), a = gear.come({ g, u: Math.min(u, .62), c, floor: (x) => S.hillAt([...S.film.hill, 0], x) }).p; sc.set([v.place(c[0] + a[0]), c[2] + a[2], 2.4 * Math.min(1, u * 2.5), 1 - sm(u, .7, 1.6)], m++ * 4); } }
    rings.vec = 4; sc.vec = 4; const e = (t, d) => X(t) + d;
    return { uWords: G.words, uBox: G.box ? [G.phone ? 1.2 : G.box[2] + .025, G.box[1] + .02] : [.5, .47], uNet: v.net[0], uD: v.D, uMap: s.hike || 0, uRing: rings, uScuff: sc, uEdge: Object.assign(new Float32Array([e(12.5, .4), e(16.4, .3), e(24.0, .6)]), { vec: 1 }) };
  },
});
