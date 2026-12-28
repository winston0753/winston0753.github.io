// The athlete: mesh, skeleton, kit and props. Raw WebGL2, no library. Shared by all five versions. His clothes are cut into pieces (sleeves, chest, back, legs) so each can fly in on its own.
// Every bone stores its world rotation away from the rest pose; joints are chained from the hips.

export const V3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};
export const qrot = (q, v) => {
  const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx];
};
export const qnlerp = (a, b, t) => {
  const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = d < 0 ? -t : t, u = 1 - t;
  const r = [a[0] * u + b[0] * s, a[1] * u + b[1] * s, a[2] * u + b[2] * s, a[3] * u + b[3] * s], l = Math.hypot(...r) || 1;
  return r.map((v) => v / l);
};
const mat = (q, p, s, o) => { // column-major 4x4 of rotate*scale then translate, after moving by -o
  const c = [qrot(q, [s, 0, 0]), qrot(q, [0, s, 0]), qrot(q, [0, 0, s])], t = V3.add(p, V3.mul(qrot(q, o), s));
  return new Float32Array([...c[0], 0, ...c[1], 0, ...c[2], 0, ...t, 1]);
};

export function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const o = gl.createShader(t);
    gl.shaderSource(o, '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n' + s);
    gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o) + s.split('\n').slice(0, 4).join('\n'));
    gl.attachShader(p, o);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
    const name = gl.getActiveUniform(p, i).name.replace('[0]', '');
    u[name] = gl.getUniformLocation(p, name);
  }
  return { p, u };
}

// What each pixel is. The styles in the version folders decide how it is drawn.
export const IDS = { NONE: 0, SKIN: 1, HAIR: 2, SUIT: 3, TEE: 4, VEST: 5, SHORTS: 6, TROUSERS: 7, SHOE: 8, SOLE: 9, SOCK: 10, WATCH: 11, FACE: 12, BASE: 13, GLASSES: 14, HELMET: 15, FRAME: 16, WHEEL: 17, CRANK: 18, PACK: 19, STRAP: 20, RACKET: 21, SHUTTLE: 22, ROCK: 23, BOULDER: 24, BENCH: 25, NET: 26, POST: 27, RAIL: 28, AGAVE: 29, GROUND: 30 };
const PROP_ID = { frame: 16, wheelR: 17, wheelF: 17, crank: 18, pedal: 18, chain: 18, helmet: 15, glasses: 14, pack: 19, racket: 21, shuttle: 22, rock: 23, rock2: 24, bench: 25, net: 26, post: 27, rail: 28, agave: 29 };
const OUT = `layout(location=0) out vec4 oA; layout(location=1) out vec4 oB; uniform vec3 uSun; uniform mat4 uShadowM; uniform sampler2DShadow uShadow; uniform float uTag, uSoft;
float shadowAt(vec3 w){ vec4 s=uShadowM*vec4(w,1.); vec3 q=s.xyz*.5+.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.) return 1.;
  float a=0.; for(int i=0;i<16;i++){ vec2 o=(vec2(float(i&3),float(i>>2))-1.5)*uSoft; a+=texture(uShadow,vec3(q.xy+o,q.z-.0022)); } return a/16.; }
void put(int id, float tone, vec3 n, vec3 w){ oA=vec4(float(id)/255., dot(n,uSun)*.5+.5, shadowAt(w+n*.012), tone); oB=vec4(n*.5+.5, uTag); }
`; // red id, green light on the surface, blue cast shadow, alpha printed tone | normal, tag

const SKIN_VS = `
layout(location=0) in vec4 aP; layout(location=1) in vec4 aN; layout(location=2) in uvec4 aI; layout(location=3) in vec4 aW; layout(location=4) in vec2 aX;
uniform mat4 uVP, uFly; uniform vec4 uB[116]; uniform vec4 uQ; uniform vec3 uMove; uniform float uPuff; out vec3 vW, vN, vR; out vec2 vX;
void main(){ vec3 r = uQ.xyz + aP.xyz*uQ.w; vec4 h = vec4(r+aN.xyz*uPuff,1.); vec3 w=vec3(0.), n=vec3(0.);
  for(int k=0;k<4;k++){ int i=int(aI[k])*3; vec4 a=uB[i],b=uB[i+1],c=uB[i+2]; w+=aW[k]*vec3(dot(a,h),dot(b,h),dot(c,h)); n+=aW[k]*vec3(dot(a.xyz,aN.xyz),dot(b.xyz,aN.xyz),dot(c.xyz,aN.xyz)); }
  vW=(uFly*vec4(w,1.)).xyz+uMove; vN=mat3(uFly)*n; vR=r; vX=aX*32767./8000.; gl_Position=uVP*vec4(vW,1.); }`;

// Which parts of a mesh are being drawn. uBits: the pieces of this garment he has on. uOnly: draw just this one (in flight). uHide: skin fully covered by cloth.
const CUT = `in vec3 vW, vN, vR; in vec2 vX; uniform int uPart, uBits, uOnly, uHide, uShoes;
bool neckline(){ return dot(vR-vec3(0.,1.478,0.),vec3(.41,.912,0.))>.052; }
int region(){ float a=vX.x,l=vX.y; int R=vR.z>0.?0:1;
  if(uPart==9) return a>.05?2+R:(l>.05&&vR.y<.93)?4+R:(vR.x>.0?0:1);
  if(uPart==1) return a>.12?2+R:(vR.x>.0?0:1);
  if(uPart==2) return vR.x>.0?0:1;
  if(uPart==4) return (l<1.02?0:2)+R;
  return R; }
bool cut(){ float a=vX.x,l=vX.y,y=vR.y;
  if(uPart==0){ if((uHide&1)>0&&((a>.10&&a<.78)||(a<-.2&&y>1.02&&y<1.36))) return true; if((uHide&2)>0&&a<-.2&&l>.05&&l<1.88) return true; if((uHide&4)>0&&a<-.2&&y>1.02&&y<1.36) return true; return false; }
  if(uPart==8) return ((uShoes>>region())&1)==1;
  if(uPart==5||uPart==7) return false;
  if(uPart==9&&(neckline()||a>1.60||l>.62||y>1.52)) return true;
  if(uPart==6) return uOnly<0&&((uShoes>>region())&1)==0;
  int r=region(); return uOnly>=0?r!=uOnly:((uBits>>r)&1)==0; }
`;
const SKIN_FS = OUT + CUT + `
uniform vec3 uEye;
void main(){
  if(cut()) discard; int id=1; float tone=.75; vec3 n = normalize(vN), v = normalize(uEye-vW); bool inside = dot(n,v)<0. && !gl_FrontFacing; float a=vX.x, l=vX.y, y=vR.y; int R=vR.z>0.?0:1;
  if(uPart==0){
    if(!neckline()&&a<.0&&l<.44&&y<1.52) { id=13; tone=.35; }
    if(l>1.80&&((uShoes>>R)&1)==1) { id=10; tone=.9; }
    if(a>1.62&&a<1.72) { id=11; tone=.2; }
    if(y>1.7&&y<1.725&&vR.x>.095&&abs(vR.z)>.014&&abs(vR.z)<.054&&abs(y-1.7125+ .10*(abs(vR.z)-.03))<.005) { id=12; tone=.1; }
    if(y<1.662&&y>1.650&&vR.x>.1&&abs(vR.z)<.024&&abs(y-1.6555)<.0042) { id=12; tone=.5; }
  } else if(uPart==9){ float g = clamp((y-.93)/.42,0.,1.); g = a>.02 ? 1.-a : g; id=3; tone=g>.5?.55:.2; if((a>.95&&a<1.06)||a>1.5||l>.545) tone=.95; if(a>1.06&&a<=1.5) tone=.2; if(y>.975&&y<1.0&&a<0.) tone=.95; float side=smoothstep(.105,.12,abs(vR.z)); if(a<-.2&&l<-.1&&y<1.40&&y>1.0&&side>.5) tone=.2; }
  else if(uPart==1){ id=4; tone=(a>.86||(a<0.&&y>1.30&&abs(vR.z)>.15))?.4:.6; }
  else if(uPart==2){ id=5; tone=smoothstep(1.02,1.36,y)>.5?.6:.95; }
  else if(uPart==3){ id=6; tone=(abs(vR.z)>.185&&y<1.0)?.95:.6; }
  else if(uPart==4){ id=7; tone=.25; }
  else if(uPart==5){ id=2; tone=.1; }
  else if(uPart==6){ float s=vX.y/10.; bool sole = s<.026; id=sole?9:8; tone=sole?.95:.55; if(!sole&&vX.x>.30&&vX.x<.62&&s>.07-.03*vX.x) tone=.9; }
  else if(uPart==7) { id=12; tone=vX.x>.72?.05:.97; }
  if(inside) n=-n;
  put(id,tone,n,vW);
}`;

const PROP_VS = `
layout(location=0) in vec4 aP; layout(location=1) in vec4 aN; layout(location=2) in vec4 aC;
uniform mat4 uVP,uM; uniform vec4 uQ; uniform float uFat; uniform vec3 uMove; out vec3 vW,vN; out vec4 vC;
void main(){ vec4 w=uM*vec4(uQ.xyz+aP.xyz*uQ.w,1.); vN=mat3(uM)*aN.xyz; vW=w.xyz+normalize(vN)*uFat; vC=aC; gl_Position=uVP*vec4(vW+uMove,1.); }`;
const PROP_FS = OUT + `
in vec3 vW,vN; in vec4 vC; uniform vec3 uEye; uniform int uId, uSpokes;
void main(){ if(uSpokes==0&&uId==17&&distance(vC.rgb,vec3(.7255,.7412,.7922))<.03) discard; vec3 n=normalize(vN); if(dot(n,uEye-vW)<0.) n=-n; put(uId, dot(vC.rgb,vec3(.3,.59,.11)), n, vW); }`;
const DEPTH_SKIN_FS = CUT + `out vec4 o; void main(){ if(cut()) discard; o=vec4(1.); }`;
const DEPTH_FS = `out vec4 o; void main(){ o=vec4(1.); }`;
const STRAP_VS = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; uniform mat4 uVP; uniform vec4 uC; uniform vec3 uMove; out vec3 vW,vN; out vec4 vC; void main(){ vW=aP; vN=aN; vC=uC; gl_Position=uVP*vec4(aP+uMove,1.); }`;
const GROUND_VS = `uniform float uHill[6]; float f3(float a,float b,float x){ return x<a?0.:x>b?(b-a)*.5+(x-b):(x-a)*(x-a)/(2.*(b-a)); }
float ground(float x){ return uHill[4]*(f3(uHill[0],uHill[1],x)-f3(uHill[2],uHill[3],x))+uHill[5]; }
layout(location=0) in vec2 aP; uniform mat4 uVP; uniform float uC; out vec3 vW,vN; void main(){ float x=uC+aP.x; vW=vec3(x,ground(x),aP.y); vN=normalize(vec3(-(ground(x+.05)-ground(x-.05))/.1,1.,0.)); gl_Position=uVP*vec4(vW,1.); }`;
const GROUND_FS = OUT + `in vec3 vW,vN; void main(){ put(30,.8,normalize(vN),vW); }`;

const PARTS = { body: 0, tee: 1, vest: 2, shorts: 3, trousers: 4, hair: 5, shoeL: 6, shoeR: 6, eyes: 7, feet: 8, suit: 9 };
const UNIT = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

export class Figure {
  constructor(gl, meta, bin) {
    this.gl = gl; this.meta = meta; this.J = meta.joints; this.par = meta.parent; this.name = Object.fromEntries(meta.bones.map((b, i) => [b, i]));
    const vb = gl.createBuffer(), ib = gl.createBuffer();
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, bin, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, bin, gl.STATIC_DRAW);
    const vao = (d, skin) => {
      const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
      const st = skin ? 24 : 16, at = (i, n, t, norm, o, int) => { gl.enableVertexAttribArray(i); int ? gl.vertexAttribIPointer(i, n, t, st, d.v + o) : gl.vertexAttribPointer(i, n, t, norm, st, d.v + o); };
      at(0, 4, gl.UNSIGNED_SHORT, true, 0); at(1, 4, gl.BYTE, true, 8);
      if (skin) { at(2, 4, gl.UNSIGNED_BYTE, false, 12, true); at(3, 4, gl.UNSIGNED_BYTE, true, 16); at(4, 2, gl.SHORT, true, 20); } else at(2, 4, gl.UNSIGNED_BYTE, true, 12);
      gl.bindVertexArray(null); return a;
    };
    this.skin = Object.entries(meta.skin).map(([k, d]) => ({ k, part: PARTS[k], vao: vao(d, true), m: d.m, t: d.t, q: [...d.lo, d.sc] }));
    const body = this.skin.find((m) => m.k === 'body'); this.skin.push({ ...body, k: 'suit', part: 9 }); // the race suit is the body's own surface, a few mm out
    this.part = Object.fromEntries(this.skin.map((m) => [m.k, m]));
    this.props = Object.fromEntries(Object.entries(meta.props).map(([k, d]) => [k, { vao: vao(d, false), m: d.m, t: d.t, q: [...d.lo, d.sc] }]));
    this.pSkin = program(gl, SKIN_VS, SKIN_FS); this.pProp = program(gl, PROP_VS, PROP_FS);
    this.dSkin = program(gl, SKIN_VS, DEPTH_SKIN_FS); this.dProp = program(gl, PROP_VS, DEPTH_FS);
    this.pStrap = program(gl, STRAP_VS, PROP_FS); this.pGround = program(gl, GROUND_VS, GROUND_FS); this.dStrap = program(gl, STRAP_VS, DEPTH_FS);
    this.B = new Float32Array(29 * 12); this.pos = this.J.map(() => [0, 0, 0]); this.rot = this.J.map(() => [0, 0, 0, 1]);
    this.sb = gl.createBuffer(); this.sVao = gl.createVertexArray(); gl.bindVertexArray(this.sVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.sb);
    for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12); }
    gl.bindVertexArray(null); this.straps = [];
  }
  pose(root, rot) {
    this.rot = rot; const J = this.J;
    for (let i = 0; i < J.length; i++) {
      const p = this.par[i]; this.pos[i] = p < 0 ? root : V3.add(this.pos[p], qrot(rot[p], V3.sub(J[i], J[p])));
      const q = rot[i], c0 = qrot(q, [1, 0, 0]), c1 = qrot(q, [0, 1, 0]), c2 = qrot(q, [0, 0, 1]), t = V3.sub(this.pos[i], qrot(q, J[i]));
      for (let r = 0; r < 3; r++) this.B.set([c0[r], c1[r], c2[r], t[r]], i * 12 + r * 4);
    }
  }
  at(bone, rest) { const i = this.name[bone]; return V3.add(this.pos[i], qrot(this.rot[i], V3.sub(rest, this.J[i]))); }
  // ribbon through points; side = wide direction hint
  ribbon(pts, w, th, side) {
    const out = [], n = pts.length, rings = [];
    for (let i = 0; i < n; i++) {
      const t = V3.norm(V3.sub(pts[Math.min(i + 1, n - 1)], pts[Math.max(i - 1, 0)])), s = Array.isArray(side[0]) ? side[i] : side, a = V3.norm(V3.sub(s, V3.mul(t, V3.dot(s, t)))), b = V3.cross(t, a);
      rings.push([0, 1, 2, 3].map((k) => { const x = k === 0 || k === 3 ? -1 : 1, y = k < 2 ? 1 : -1; return V3.add(pts[i], V3.add(V3.mul(a, x * w), V3.mul(b, y * th))); }));
      rings[i].f = [b, a, V3.mul(b, -1), V3.mul(a, -1)];
    }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) { const A = rings[i], B = rings[i + 1], q = (k + 1) % 4; for (const [r, v] of [[A, k], [B, k], [A, q], [A, q], [B, k], [B, q]]) out.push(...r[v], ...r.f[k]); }
    return out;
  }
  // the racket's normals point inwards, so a negative fat.racket makes it thicker
  // S: { vp, light(q), worn:{suit,tee,vest,shorts,trousers,shoe: bits}, fly:[{part,reg,B,m,tag}], props:[{k,p,q,s,tag}], ribbons, move:[x,y,z], tag, fat:{racket:-.004}, spokes, strings, body:false }
  draw(S, depth) {
    const gl = this.gl, P = depth ? this.dSkin : this.pSkin, move = S.move || [0, 0, 0], tag = (u, v) => { if (u) gl.uniform1f(u, (v || 0) / 255); };
    const bind = (q) => { gl.useProgram(q.p); gl.uniformMatrix4fv(q.u.uVP, false, S.vp); if (!depth) S.light(q); tag(q.u.uTag, S.tag); if (q.u.uMove) gl.uniform3fv(q.u.uMove, move); };
    const W = S.worn || {}, skin = (m, bits, only) => { gl.uniform1i(P.u.uPart, m.part); gl.uniform1i(P.u.uBits, bits); gl.uniform1i(P.u.uOnly, only); gl.uniform1f(P.u.uPuff, m.k === 'suit' ? .004 : 0); gl.uniform4fv(P.u.uQ, m.q); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.m, gl.UNSIGNED_SHORT, m.t); };
    if (S.body !== false) {
      bind(P); gl.uniform4fv(P.u.uB, this.B); gl.uniformMatrix4fv(P.u.uFly, false, UNIT); gl.uniform1i(P.u.uShoes, W.shoe || 0); gl.uniform1i(P.u.uHide, (W.tee === 15 ? 1 : 0) | (W.trousers === 15 ? 2 : 0) | (W.vest === 3 ? 4 : 0));
      for (const m of this.skin) { const bits = W[m.k] ?? 0, own = m.part >= 1 && m.part <= 4 || m.part === 9; if (own && !bits) continue; if (m.part === 6 && !W.shoe) continue; if (m.part === 8 && W.shoe === 3) continue; skin(m, bits, -1); }
    }
    if (S.fly && S.fly.length) { if (S.body === false) bind(P); for (const f of S.fly) { gl.uniform4fv(P.u.uB, f.B); gl.uniformMatrix4fv(P.u.uFly, false, f.m); tag(P.u.uTag, f.tag); skin(this.part[f.part], 0, f.reg); } }
    const Q = depth ? this.dProp : this.pProp; bind(Q); if (Q.u.uPart) gl.uniform1i(Q.u.uPart, 9); if (Q.u.uSpokes) gl.uniform1i(Q.u.uSpokes, S.spokes === false ? 0 : 1);
    for (const r of S.props) {
      const m = this.props[r.k]; gl.uniformMatrix4fv(Q.u.uM, false, mat(r.q || [0, 0, 0, 1], r.p, r.s || 1, r.o || [0, 0, 0])); gl.uniform4fv(Q.u.uQ, m.q); if (Q.u.uId) gl.uniform1i(Q.u.uId, PROP_ID[r.k]); if (Q.u.uFat) gl.uniform1f(Q.u.uFat, (S.fat && S.fat[r.k]) || 0); tag(Q.u.uTag, r.tag ?? S.tag);
      gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, r.k === 'racket' && S.strings === false ? m.m - 696 : m.m, gl.UNSIGNED_SHORT, m.t);
    }
    if (S.ribbons && S.ribbons.length) {
      const R = depth ? this.dStrap : this.pStrap; bind(R); if (R.u.uPart) gl.uniform1i(R.u.uPart, 9); if (R.u.uId) gl.uniform1i(R.u.uId, 20); gl.bindVertexArray(this.sVao); gl.bindBuffer(gl.ARRAY_BUFFER, this.sb);
      for (const r of S.ribbons) { gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(r.v), gl.DYNAMIC_DRAW); if (R.u.uC) gl.uniform4fv(R.u.uC, r.c); gl.drawArrays(gl.TRIANGLES, 0, r.v.length / 6); }
    }
    gl.bindVertexArray(null);
  }
}

export const M4 = {
  mul: (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  persp: (fy, asp, n, f, sx = 0, sy = 0) => { const t = 1 / Math.tan(fy / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, sx, sy, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); },
  ortho: (w, h, n, f) => new Float32Array([1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]),
  inv: (m) => { const o = new Float32Array(16), s = []; for (let r = 0; r < 4; r++) { s.push([m[r], m[4 + r], m[8 + r], m[12 + r], ...[0, 1, 2, 3].map((k) => +(k === r))]); }
    for (let c = 0; c < 4; c++) { let p = c; for (let r = c; r < 4; r++) if (Math.abs(s[r][c]) > Math.abs(s[p][c])) p = r; [s[c], s[p]] = [s[p], s[c]]; const d = s[c][c]; for (let k = 0; k < 8; k++) s[c][k] /= d; for (let r = 0; r < 4; r++) if (r !== c) { const f = s[r][c]; for (let k = 0; k < 8; k++) s[r][k] -= f * s[c][k]; } }
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = s[r][4 + c]; return o; },
  look: (e, c, u) => { const z = V3.norm(V3.sub(e, c)), x = V3.norm(V3.cross(u, z)), y = V3.cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V3.dot(x, e), -V3.dot(y, e), -V3.dot(z, e), 1]); },
};
export function shadowTarget(gl, n = 1400) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, n, n);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { t, f, n };
}
