// The film: reads the baked motion, places the athlete and his things for a moment
// in time, and draws them into a data picture (what each pixel is, how it is lit).
// Each version then turns that into its own kind of drawing with paint().
import { Figure, M4, V3, program, shadowTarget, qrot, qnlerp } from './figure.js';
import { PIECES, hold, qmul, turnZ } from './gear.js';
export { V3, program, qrot };

export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const sm = (x, a, b) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const mix = (a, b, t) => a + (b - a) * t;
const KEYS = ['V', 'fx', 'gy', 'dx', 'dy'];
// camera keys: [film second, { V metres shown top to bottom, fx fy where the athlete's feet go (0..1 from top left), dx dy aim offset in metres }]
export function track(keys, t, blend = true) {
  if (t <= keys[0][0]) return keys[0][1]; let i = keys.length - 1; while (keys[i][0] > t) i--;
  const a = keys[i][1], b = keys[i + 1]; if (!blend || !b) return a; const u = sm(t, keys[i][0], b[0]), o = {}; for (const k of KEYS) o[k] = mix(a[k] ?? 0, b[1][k] ?? 0, u); return o;
}

// Helpers every drawing style can use. A pixel of the data picture is one device pixel.
export const READ = `
uniform sampler2D uA, uB; uniform highp sampler2D uZ; uniform vec4 uRect, uWorld, uTimes; uniform float uPx, uHill[6]; out vec4 o;
#define uT uTimes.x
#define uX uTimes.y
#define uClock uTimes.z
ivec2 at(vec2 p){ return clamp(ivec2(p),ivec2(0),textureSize(uA,0)-1); }
vec4 A(vec2 p){ return texelFetch(uA,at(p),0); } vec4 B(vec2 p){ return texelFetch(uB,at(p),0); }
int ID(vec2 p){ return int(texelFetch(uA,at(p),0).r*255.+.5); }
uniform sampler2D uNear; bool close(vec2 p){ return texelFetch(uNear,ivec2(p/8.),0).r>.5; }
float Z(vec2 p){ float d=texelFetch(uZ,at(p),0).r*2.-1.; return 60./(60.5-d*59.5); } // metres from the camera
vec2 W(vec2 p){ return uWorld.xy+(p-uRect.xy)*uWorld.z; } // metres in the athlete's plane
uniform mat4 uInv; uniform vec3 uEye; vec3 P3(vec2 p,float d){ vec4 q=uInv*vec4((p-uRect.xy)/uRect.zw*2.-1.,d*2.-1.,1.); return q.xyz/q.w; } vec3 P3(vec2 p){ return P3(p,texelFetch(uZ,at(p),0).r); } // the point in the world behind a pixel
int TAG(vec2 p){ return int(texelFetch(uB,at(p),0).a*255.+.5); } // 0 his, 1..100 on its way, 101..200 leaving, 201 waiting, 202 resting
bool him(int i){ return i>=1&&i<=14; } bool thing(int i){ return i>=1&&i<30; }
float f3(float a,float b,float x){ return x<a?0.:x>b?(b-a)*.5+(x-b):(x-a)*(x-a)/(2.*(b-a)); }
float ground(float x){ return uHill[4]*(f3(uHill[0],uHill[1],x)-f3(uHill[2],uHill[3],x))+uHill[5]; }
float h1(float n){ n=fract(n*.1031); n*=n+33.33; n*=n+n; return fract(n); }
float n1(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float ridge(float x){ float s=0.,a=.55,f=1.; for(int i=0;i<4;i++){ float n=n1(x*f+float(i)*17.3); s+=a*(1.-abs(2.*n-1.)); a*=.46; f*=2.07; } return s; }
`;
const FULL = `void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); gl_Position=vec4(p*2.-1.,0.,1.); }`;

// film.pack.json, made by make/pack.py: differences between neighbours, low and high bytes apart, deflated
async function unpack({ athlete, parts, z }) {
  const t = atob(z), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i);
  const d = new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()), out = new Uint16Array(d.length / 2); let at = 0;
  for (const [bytes, wide] of parts) { const n = bytes / 2, rows = n / wide, lo = at * 2, hi = lo + n; for (let c = 0; c < wide; c++) { let v = 0, k = c * rows; for (let r = 0; r < rows; r++, k++) { const q = d[lo + k] | d[hi + k] << 8; v += q & 1 ? -(q + 1) / 2 : q / 2; out[at + r * wide + c] = v; } } at += n; }
  return [out.buffer.slice(0, athlete), out.buffer.slice(athlete)];
}

export class Stage {
  static async load(canvas, base = './core/') {
    const j = (f) => fetch(base + f).then((r) => { if (!r.ok) throw new Error(f); return r.json(); }), b = (f) => j(f).then(({ b64 }) => { const t = atob(b64), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a.buffer; });
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('no webgl2');
    const small = typeof DecompressionStream === 'function' ? j('film.pack.json').then(unpack).catch(() => null) : null; // older browsers take the big files
    const [meta, film, both] = await Promise.all([j('athlete.json'), j('film.json'), small]), [bin, data] = both || await Promise.all([b('athlete.data.json'), b('film.data.json')]);
    return new Stage(canvas, gl, meta, bin, film, data);
  }
  constructor(canvas, gl, meta, bin, film, data) {
    this.c = canvas; this.gl = gl; this.film = film; this.fig = new Figure(gl, meta, bin); this.sh = shadowTarget(gl, 1400); this.sun = V3.norm([-0.34, 0.72, 0.6]);
    const n = film.n, B = meta.bones.length, P = film.props.length; let o = 0; const take = (T, k) => { const a = new T(data, o, k); o += a.byteLength; return a; };
    this.root = take(Float32Array, n * 3); this.pp = take(Float32Array, n * P * 3); this.sc = take(Float32Array, n * 6); this.rq = take(Int16Array, n * B * 4); this.pq = take(Int16Array, n * P * 4); this.B = B; this.P = P;
    this.empty = gl.createVertexArray(); this.pieces = PIECES(film, meta.joints, this.fig.name);
    const zs = [-14, -9, -6, -4, -2.6, -1.8, -1, -.4, 0, .4, 1, 1.8, 3, 6, 11], v = [], ix = [], NX = 120, Z = zs.length;
    for (let i = 0; i <= NX; i++) for (const z of zs) v.push((i / NX - .5) * 34, z);
    for (let i = 0; i < NX; i++) for (let k = 0; k < Z - 1; k++) { const a = i * Z + k; ix.push(a, a + Z, a + 1, a + 1, a + Z, a + Z + 1); }
    this.gv = gl.createVertexArray(); gl.bindVertexArray(this.gv); const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); this.gn = ix.length; gl.bindVertexArray(null);
    this.loopX = ['walk', 'ride', 'run', 'hike'].map((k) => this.sample(film[k][0]).cam + .01); this.loopX[0] = -1e9;
  }
  // a data picture the size of the canvas
  target(w, h, single = false) {
    const gl = this.gl, f = gl.createFramebuffer(), tex = (fmt) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
    const a = tex(gl.RGBA8), b = tex(gl.RGBA8), z = tex(gl.DEPTH_COMPONENT24); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, a, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, b, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, z, 0); gl.drawBuffers(single ? [gl.COLOR_ATTACHMENT0] : [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { f, a, b, z, w, h };
  }
  // a small map of where anything stands, so a style only looks for outlines close to it
  near(tg) {
    const gl = this.gl, w = Math.ceil(tg.w / 8), h = Math.ceil(tg.h / 8); if (!this.nearS) this.nearS = program(gl, FULL, `uniform sampler2D uA; out vec4 o; void main(){ vec2 c=floor(gl_FragCoord.xy)*8.; ivec2 m=textureSize(uA,0)-1; float f=0.; for(int y=-2;y<4;y++)for(int x=-2;x<4;x++){ int i=int(texelFetch(uA,clamp(ivec2(c+vec2(x,y)*4.+2.),ivec2(0),m),0).r*255.+.5); if(i>0&&i!=30) f=1.; } o=vec4(f); }`);
    if (!tg.near) tg.near = this.target(w, h, true); gl.bindFramebuffer(gl.FRAMEBUFFER, tg.near.f); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND); gl.useProgram(this.nearS.p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tg.a); gl.uniform1i(this.nearS.u.uA, 1); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); return tg.near.a;
  }
  free(t) { if (!t) return; if (t.near) this.free(t.near); const gl = this.gl; gl.deleteTexture(t.a); gl.deleteTexture(t.b); gl.deleteTexture(t.z); gl.deleteFramebuffer(t.f); }
  clear(t) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.disable(gl.SCISSOR_TEST); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
  style(fs) { return program(this.gl, FULL, READ + fs); }
  hillAt(h, x) { const f = (a, b) => (x < a ? 0 : x > b ? (b - a) / 2 + x - b : (x - a) ** 2 / (2 * (b - a))); return h[4] * (f(h[0], h[1]) - f(h[2], h[3])) + h[5]; }
  camAt(t) { const f = clamp(t * this.film.fps, 0, this.film.n - 1.001), i = Math.floor(f), a = this.sc[i * 6 + 4]; return a + (this.sc[i * 6 + 10] - a) * (f - i); }
  sample(t) {
    const f = clamp(t * this.film.fps, 0, this.film.n - 1.001), i = Math.floor(f), u = f - i, L = (A, w, k) => { const a = (i * w + k), b = a + w; return A[a] + (A[b] - A[a]) * u; }, v3 = (A, w, k) => [L(A, w, k), L(A, w, k + 1), L(A, w, k + 2)];
    const q4 = (A, w, k) => { const a = i * w + k, b = a + w; return qnlerp([A[a], A[a + 1], A[a + 2], A[a + 3]], [A[b], A[b + 1], A[b + 2], A[b + 3]], u); };
    const rot = []; for (let k = 0; k < this.B; k++) rot.push(q4(this.rq, this.B * 4, k * 4));
    const props = []; for (let k = 0; k < this.P; k++) props.push({ p: v3(this.pp, this.P * 3, k * 3), q: q4(this.pq, this.P * 4, k * 4) });
    const s = []; for (let k = 0; k < 6; k++) s.push(L(this.sc, 6, k));
    return { root: v3(this.root, 3, 0), rot, props, wheel: s[0], crank: s[1], sL: s[2], sR: s[3], cam: s[4], gy: s[5] };
  }
  // Everything he has on at film second T, and everything on its way to him or away from him (see gear.js).
  dress(t, T, { ghost = false, drop = [], gear = null, place = (x) => x } = {}) {
    const S = this.sample(t), fig = this.fig, pr = [], fly = [], list = [], worn = { suit: 0, tee: 0, vest: 0, shorts: 0, trousers: 0, shoe: 0 }, rib = []; fig.pose(S.root, S.rot); const B = fig.B.slice(), pos = fig.pos.slice(), rot = fig.rot;
    const things = (id, S, move) => { // meshes of one hard thing, moved as a whole by move(point, turn)
      const [bike, helm, pack, rack] = S.props, at = (o) => V3.add(bike.p, qrot(bike.q, o)), add = (k, p, q) => { const m = move ? move(p, q) : { p, q, s: 1, tag: 0 }; pr.push({ k, ...m }); };
      if (id === 'frame') { add('frame', bike.p, bike.q); add('chain', bike.p, bike.q); } else if (id === 'wheelR') add('wheelR', at([-.405, .338, 0]), qmul(bike.q, turnZ(S.wheel % 6.28318))); else if (id === 'wheelF') add('wheelF', at([.595, .338, 0]), qmul(bike.q, turnZ(S.wheel % 6.28318)));
      else if (id === 'crank') { add('crank', at([0, .275, 0]), qmul(bike.q, turnZ(S.crank))); for (const [z, o] of [[1, 0], [-1, Math.PI]]) add('pedal', at([.172 * Math.cos(S.crank + o), .275 + .172 * Math.sin(S.crank + o), .115 * z]), bike.q); }
      else if (id === 'helmet') add('helmet', helm.p, helm.q); else if (id === 'glasses') add('glasses', fig.at('head', [.045, 1.7, 0]), S.rot[fig.name.head]); else if (id === 'racket') add('racket', rack.p, rack.q);
      else if (id === 'pack') { add('pack', pack.p, pack.q); const tag = move ? move(pack.p, pack.q).tag : 0; if (tag !== 201 && tag !== 203) rib.push(...this.straps(S, pack, move)); }
    };
    const put = (g, S2, c, f, tag, more) => {
      if (!f) return; const w = V3.add(c, f.p || [0, 0, 0]); w[0] = place(w[0], w[1]); const q = f.q || [0, 0, 0, 1], s = f.s ?? 1; tag = f.tag ?? tag; list.push({ id: g.id, g, c: [place(c[0]), c[1], c[2]], p: w, tag, s, q, ...more });
      if (g.part) { const c0 = qrot(q, [s, 0, 0]), c1 = qrot(q, [0, s, 0]), c2 = qrot(q, [0, 0, s]), o = V3.sub(w, V3.mul(qrot(q, c), s)); fly.push({ part: g.part === 'shoe' ? (g.reg ? 'shoeL' : 'shoeR') : g.part, reg: g.reg, B: fig.B.slice(), m: new Float32Array([...c0, 0, ...c1, 0, ...c2, 0, ...o, 1]), tag }); }
      else things(g.id, S2, (p, pq) => ({ p: V3.add(w, V3.mul(qrot(q, V3.sub(p, c)), s)), q: qmul(q, pq), s, tag }));
    };
    for (const g of this.pieces) {
      if (drop.includes(g.id)) continue;
      if (T >= g.in && T < g.out) { if (g.part) worn[g.part] |= 1 << g.reg; else { fig.pos = pos; fig.rot = rot; things(g.id, S); } continue; }
      if (ghost || !gear) continue;
      const coming = T < g.in, when = coming ? g.in : g.out, u = coming ? 1 - (g.in - T) / gear.lead(g) : (T - g.out) / gear.fade(g); if (coming && u < 0 && !gear.wait) continue; if (!coming && u > 1 && !gear.rest) continue;
      // his pose at the moment of the catch (or the letting go): the piece keeps that shape, and that is the place it flies to
      const C = this.moment(when), S2 = C.S; fig.pose(S2.root, S2.rot); const c = g.part ? fig.at(g.bone, g.c) : hold(g.id, S2, fig), ctx = { g, u: clamp(u, 0, 1), raw: u, coming, trip: this.trip(g, gear.lead(g)), floor: (x) => this.hillAt([...this.film.hill, 0], x), left: g.in - T, since: T - g.out, c, S: S2, him: S.root, T, t };
      put(g, S2, c, coming ? (u < 0 ? gear.wait(ctx) : gear.come(ctx)) : u > 1 ? gear.rest(ctx) : gear.go(ctx), coming ? (u < 0 ? 201 : 1 + Math.round(clamp(u, 0, 1) * 99)) : u > 1 ? 202 : 101 + Math.round(clamp(u, 0, 1) * 99), { u, coming });
    }
    // what a piece leaves behind where it came from
    if (gear && gear.print && !ghost) for (const g of this.pieces) { const go = g.in - gear.lead(g); if (T < go || T > go + (gear.keep || 7)) continue; const C = this.moment(g.in), S2 = C.S; fig.pose(S2.root, S2.rot); const c = g.part ? fig.at(g.bone, g.c) : hold(g.id, S2, fig); put(g, S2, c, gear.print({ g, S: S2, c, T, trip: this.trip(g, gear.lead(g)), since: T - go }), 203, { u: 0, coming: false, print: true }); }
    fig.B.set(B); fig.pos = pos; fig.rot = rot; const A = this.film.at; if (T > A.racket - .2 && T < A.smash + 1.1) pr.push({ k: 'shuttle', ...S.props[4] });
    return { S, pr, rib, worn, fly, list };
  }
  // where a piece sits at the instant he catches it (or lets it go)
  spot(g, when) { const C = this.moment(when); C.at ??= {}; if (!C.at[g.id]) { const f = this.fig, B = f.B.slice(), P = f.pos, R = f.rot; f.pos = P.map((q) => q); f.pose(C.S.root, C.S.rot); C.at[g.id] = g.part ? f.at(g.bone, g.c) : hold(g.id, C.S, f); f.B.set(B); f.pos = P; f.rot = R; } return C.at[g.id]; }
  // the knocks of the last `age` seconds
  hits(view, age, n = 12, out = false) { const a = new Float32Array(n * 4).fill(99); a.vec = 4; let i = 0; for (const g of this.pieces) { const w = out ? g.out : g.in, d = view.T - w; if (d >= 0 && d < age && i < n) { const c = this.spot(g, w); a.set([view.place(c[0]), c[1], c[2], d], i++ * 4); } } return a; }
  // how far he travels while a piece is in the air
  trip(g, lead) { this.trips ??= {}; return (this.trips[g.id + lead] ??= this.moment(g.in).S.root[0] - this.sample(g.in - lead).root[0]); }
  moment(t) { this.kept ??= new Map(); if (!this.kept.has(t)) this.kept.set(t, { S: this.sample(t) }); return this.kept.get(t); }
  // the two shoulder straps: hanging loose, or round his shoulders
  straps(S, pack, move) {
    const fig = this.fig, ip = (o) => V3.add(pack.p, qrot(pack.q, o)), cq = S.rot[fig.name.chest], out = [], mv = (p) => (move ? move(p, [0, 0, 0, 1]).p : p);
    for (const [z, w0] of [[-1, S.sL], [1, S.sR]]) {
      const w = move ? 0 : w0, loose = [[.0, .235, .07], [.045, .20, .085], [.085, .09, .105], [.09, -.03, .115], [.055, -.15, .12], [0, -.21, .12]].map(([a, b, c]) => ip([a, b, c * z]));
      const worn = [ip([.0, .235, .07 * z]), ...[[-.055, 1.497, .098], [.028, 1.505, .112], [.112, 1.40, .118], [.140, 1.285, .128], [.095, 1.165, .165]].map(([a, b, c]) => fig.at('chest', [a, b, c * z])), ip([0, -.21, .12 * z])];
      const lo7 = [loose[0], loose[1], V3.mix(loose[1], loose[2], .5), loose[2], loose[3], loose[4], loose[5]], pts = worn.map((p, k) => mv(V3.mix(lo7[k], p, w))), fine = [];
      for (let s = 0; s < 6; s++) for (let u = 0; u < (s === 5 ? 6 : 5); u++) { const f = u / 5, a = pts[Math.max(s - 1, 0)], b = pts[s], c = pts[s + 1], d = pts[Math.min(s + 2, 6)]; fine.push([0, 1, 2].map((e) => .5 * (2 * b[e] + (c[e] - a[e]) * f + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * f * f + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * f ** 3))); }
      const side = qrot(w > .5 ? cq : pack.q, [0, .15, 1]); out.push({ c: [.19, .15, .21, 0], tag: move ? move([0, 0, 0], [0, 0, 0, 1]).tag : 0, v: fig.ribbon(fine, .026, .007, side) });
    }
    return out;
  }
  // Draw one moment into rect [x, y, w, h] (device px from the bottom left) of a target.
  // s: from Player.step. shot: camera. opt: still (loops add no ground), scenery list, drop, fat, spokes, strings, shadow, ghosts
  shoot(tg, rect, s, shot, opt = {}) {
    const gl = this.gl, F = this.film, fig = this.fig, { t, T, da = 0 } = s, [rx, ry, W, H] = rect, D = opt.still ? 0 : s.D || 0, back = opt.still ? [0, 0, 0, 0, 0] : s.back, dHike = back[3], X0 = this.loopX;
    const S0 = this.sample(t), cam = S0.cam, place = opt.still ? (x) => x + da : (x) => { for (let i = 0; i < 4; i++) if (x < X0[i]) x -= back[i]; return x + da; };
    const M = this.dress(t, T, { ...opt, place }), S = M.S, cy = S.gy, V = shot.V, asp = W / H, hl = F.hill, slope = s.loop === 3 ? hl[4] : 0;
    const ax = cam + (shot.dx || 0), ay = cy + (shot.dy || 0), fov = (shot.fov || 21) * Math.PI / 180, dist = V / 2 / Math.tan(fov / 2), ey = cy + (shot.eye ?? .66), X = 2 * shot.fx - 1, Y = 1 - 2 * shot.gy, orb = (shot.orb || 0) * Math.PI / 180, rise = (shot.rise || 0) * Math.PI / 180;
    const eye = [ax + dist * Math.sin(orb) * Math.cos(rise), ey + dist * Math.sin(rise), dist * Math.cos(orb) * Math.cos(rise)], look = M4.look(eye, [ax, ey, 0], [0, 1, 0]), in_ = (r) => look[r] * ax + look[4 + r] * ay + look[12 + r], tn = Math.tan(fov / 2);
    const sx = in_(0) / (tn * asp * -in_(2)) - X, sy = in_(1) / (tn * -in_(2)) - Y, vp = M4.mul(M4.persp(fov, asp, .5, 60, sx, sy), look); // his feet land on (fx, gy) from any side
    const hill = opt.still ? [hl[0] + da, hl[1] + da, hl[2] + da, hl[3] + da, hl[4], slope * da - (opt.sink || 0)] : [hl[0] - dHike + da, hl[1] - dHike + da, hl[2] + da, hl[3] + da, hl[4], slope * da - hl[4] * dHike];
    const view = { rect, vp, eye, V, W, H, hill, place, cam, cy, ax, ay, x0: ax - shot.fx * V * asp, y0: ay - (1 - shot.gy) * V, mpp: V / H, T, t, X: cam + D, D, s, S, head: fig.at('head', [.02, 1.72, 0]), scale: H / V, slope, da, still: !!opt.still, inv: M4.inv(vp) };
    view.project = (p) => { const w = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15]; return [rx + ((vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12]) / w * .5 + .5) * W, ry + ((vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13]) / w * .5 + .5) * H]; };
    view.joints = Object.fromEntries(['hand.L', 'hand.R', 'foot.L', 'foot.R', 'toe.L', 'toe.R', 'head', 'hips', 'chest', 'shin.L', 'shin.R'].map((b) => [b, fig.pos[fig.name[b]]])); view.items = Object.fromEntries(F.props.map((k, i) => [k, S.props[i].p])); view.racketHead = V3.add(S.props[3].p, qrot(S.props[3].q, [0, .555, 0])); view.gear = M.list; view.net = [F.hit[0] + 2.6 + da, F.top + slope * da];
    const pr = M.pr, half = V * asp * .75 + 2; if ((opt.scenery || []).includes('net') && T > 18 && Math.abs(view.net[0] - cam) < half + 1) pr.push({ k: 'net', p: [view.net[0], view.net[1], 0] });
    const crew = (opt.crew ? opt.crew(view) : []).map((c) => { const R = this.sample(c.t), B = fig.B; if (c.mix) { const Q = this.sample(c.t2), m = c.mix; R.rot = R.rot.map((q, i) => qnlerp(q, Q.rot[i], m)); R.root = [R.root[0] + (Q.root[0] - Q.cam - R.root[0] + R.cam) * m, R.root[1] + (Q.root[1] - R.root[1]) * m, R.root[2] + (Q.root[2] - R.root[2]) * m]; } fig.B = B.slice(); fig.pose(R.root, R.rot); const o = { ...c, B: fig.B, move: [c.x - R.cam, c.y || 0, c.z] }; fig.B = B; return o; }); if (crew.length) fig.pose(S.root, S.rot); opt.fill?.(view);
    const light = (p) => { const u = p.u; if (u.uSun) gl.uniform3fv(u.uSun, opt.sun || this.sun); if (u.uEye) gl.uniform3fv(u.uEye, eye); if (u.uShadowM) gl.uniformMatrix4fv(u.uShadowM, false, view.L); if (u.uSoft) gl.uniform1f(u.uSoft, (opt.soft || .5) / 1400); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.sh.t); if (u.uShadow) gl.uniform1i(u.uShadow, 0); };
    if (opt.bare) { pr.length = 0; M.rib.length = 0; M.fly.length = 0; }
    const st = { light, worn: M.worn, fly: M.fly, props: pr, ribbons: M.rib, fat: opt.fat, spokes: opt.spokes, strings: opt.strings, body: opt.bare ? false : opt.body };
    const others = (m, depth) => { if (!crew.length) return; const B = fig.B; for (const c of crew) { fig.B = c.B; fig.draw({ light, vp: m, worn: c.worn, props: [], move: c.move, tag: c.tag }, depth); } fig.B = B; }; // other people, in other lanes
    // ---- shadow
    const sun = V3.norm(opt.sun || this.sun), reach = opt.reach || 2.6, aim = [S.root[0] + (opt.reach ? .8 : .25), cy + (opt.reach ? 1.2 : .8), 0]; view.L = M4.mul(M4.ortho(reach, reach * .9, .1, 16), M4.look(V3.add(aim, V3.mul(sun, 8)), aim, [0, 1, 0]));
    gl.disable(gl.SCISSOR_TEST); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
    if (opt.shadow !== false) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.sh.f); gl.viewport(0, 0, this.sh.n, this.sh.n); gl.clear(gl.DEPTH_BUFFER_BIT); fig.draw({ ...st, vp: view.L, fly: M.fly.filter((f) => f.tag <= 200), props: pr.filter((p) => !(p.tag > 200) && p.k !== 'net'), strings: false }, true); others(view.L, true); if (opt.cast) opt.cast.draw(view.L, null, true); }
    // ---- data picture
    gl.bindFramebuffer(gl.FRAMEBUFFER, tg.f); gl.viewport(rx, ry, W, H); gl.enable(gl.SCISSOR_TEST); { const x = Math.max(0, rx), y = Math.max(0, ry); gl.scissor(x, y, Math.max(0, Math.min(tg.w, rx + W) - x), Math.max(0, Math.min(tg.h, ry + H) - y)); }
    if (opt.ground !== false) { const g = fig.pGround; gl.useProgram(g.p); light(g); gl.uniformMatrix4fv(g.u.uVP, false, vp); gl.uniform1fv(g.u.uHill, hill); gl.uniform1f(g.u.uC, ax); if (g.u.uTag) gl.uniform1f(g.u.uTag, 0); gl.bindVertexArray(this.gv); gl.drawElements(gl.TRIANGLES, this.gn, gl.UNSIGNED_SHORT, 0); }
    fig.draw({ ...st, vp }, false); others(vp, false); if (opt.cast) opt.cast.draw(vp, light, false); gl.disable(gl.SCISSOR_TEST);
    return view;
  }
  // earlier exposures: list of { t, T, dx, tag }, oldest first, each on top of the last
  ghosts(tg, view, list, opt = {}) {
    const gl = this.gl, light = (p) => { const u = p.u; if (u.uSun) gl.uniform3fv(u.uSun, this.sun); if (u.uEye) gl.uniform3fv(u.uEye, view.eye); if (u.uShadowM) gl.uniformMatrix4fv(u.uShadowM, false, view.L); if (u.uSoft) gl.uniform1f(u.uSoft, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.sh.t); if (u.uShadow) gl.uniform1i(u.uShadow, 0); };
    gl.bindFramebuffer(gl.FRAMEBUFFER, tg.f); gl.viewport(...view.rect); gl.enable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST);
    for (const g of list) { gl.clear(gl.DEPTH_BUFFER_BIT); const M = this.dress(g.t, g.T, g.drop ? { ...opt, drop: g.drop } : opt); this.fig.draw({ vp: view.vp, light, worn: M.worn, props: M.pr, ribbons: M.rib, move: [g.dx, g.dy || 0, 0], tag: g.tag, fat: opt.fat, spokes: opt.spokes, strings: opt.strings }, false); }
  }
  // Run a drawing style over rect, reading the data picture(s)
  paint(style, tg, view, uni = {}, tex = {}, blend = false) {
    const gl = this.gl, u = style.u, nearT = u.uNear ? this.near(tg) : null; gl.bindFramebuffer(gl.FRAMEBUFFER, uni.into ? uni.into.f : null); gl.useProgram(style.p); gl.disable(gl.DEPTH_TEST); gl.enable(gl.SCISSOR_TEST);
    const [x, y, w, h] = uni.rect || view.rect, H = uni.into ? uni.into.h : gl.drawingBufferHeight, Wd = uni.into ? uni.into.w : gl.drawingBufferWidth, X = Math.max(0, x), Y = Math.max(0, y); gl.viewport(0, 0, Wd, H); gl.scissor(X, Y, Math.max(0, Math.min(Wd, x + w) - X), Math.max(0, Math.min(H, y + h) - Y));
    const T = [['uA', tg.a], ['uB', tg.b], ['uZ', tg.z], ...(nearT ? [['uNear', nearT]] : []), ...Object.entries(tex)]; T.forEach(([k, t], i) => { if (!u[k]) return; gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[k], 1 + i); });
    const all = { uRect: view.rect, uWorld: [view.x0, view.y0, view.mpp, view.V], uTimes: [view.T, view.X, view.s.time || 0, view.t], uHill: view.hill, uEye: view.eye, uShadowM: view.L, uInv: view.inv, uCy: view.cy, ...uni };
    if (u.uShadow) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.sh.t); gl.uniform1i(u.uShadow, 0); }
    for (const [k, v] of Object.entries(all)) { const l = u[k]; if (!l) continue; if (k === 'uHill' || k === 'uList') gl.uniform1fv(l, v); else if (v.vec) gl['uniform' + v.vec + 'fv'](l, v); else if (k === 'uShadowM' || k === 'uInv') gl.uniformMatrix4fv(l, false, v); else if (typeof v === 'number') gl.uniform1f(l, v); else gl['uniform' + v.length + 'fv'](l, v); }
    if (blend) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); } else gl.disable(gl.BLEND);
    gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);
  }
  // a canvas (type, glyphs) as a texture
  upload(cv, old, filter) { const gl = this.gl, t = old || gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter || gl.LINEAR], [gl.TEXTURE_MAG_FILTER, filter || gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
}
