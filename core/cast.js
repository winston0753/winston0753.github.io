// Everything that isn't him: little solid shapes (trucks, tiles, characters, a bridge, flags), and flat pictures laid on the ground or standing on it.
// Solids are drawn into the same data picture as the athlete, so they block him, catch his shadow and throw their own.
import { V3, program } from './figure.js';

export const at = (x = 0, y = 0, z = 0) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1];
export const size = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
export const turn = (ax, a) => { const c = Math.cos(a), s = Math.sin(a); return ax === 'x' ? [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1] : ax === 'y' ? [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1] : [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
export const x = (...m) => m.reduce((a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; });
export const spotOf = (m, p = [0, 0, 0]) => [0, 1, 2].map((r) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
// a thin rod between two points
export const rod = (a, b, r) => { const d = V3.sub(b, a), l = V3.len(d) || 1e-6, y = V3.mul(d, 1 / l), s = V3.norm(V3.cross(y, Math.abs(y[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), t = V3.cross(s, y), c = V3.mul(V3.add(a, b), .5); return [...V3.mul(s, r * 2), 0, ...V3.mul(y, l), 0, ...V3.mul(t, r * 2), 0, ...c, 1]; };

// ---- shapes: each a unit across, middle at 0. The front (+z) face of a slab carries a picture.
const round = (w, h, r, n = 5) => { const o = []; for (const [cx, cy, a0] of [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, 1], [-w / 2 + r, -h / 2 + r, 2], [w / 2 - r, -h / 2 + r, 3]]) for (let i = 0; i <= n; i++) { const a = (a0 + i / n) * Math.PI / 2; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };
const slab = (pts, d, bev = .04) => { // outline, thickness, softened edge; the outline must be visible from its middle
  const v = [], n = pts.length, inn = (p, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], t = V3.norm([b[0] - a[0], b[1] - a[1], 0]); return [p[0] - t[1] * bev, p[1] + t[0] * bev]; }, q = pts.map(inn), nr = pts.map((p, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], t = V3.norm([b[0] - a[0], b[1] - a[1], 0]); return [t[1], -t[0], 0]; });
  const put = (p, z, nn, f) => v.push(p[0], p[1], z, ...nn, p[0] + .5, p[1] + .5, f), h = d / 2;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (const s of [1, -1]) { const N = [0, 0, s], a = q[i], b = q[j]; put([0, 0], h * s, N, s > 0 ? 1 : 0); put(s > 0 ? a : b, h * s, N, s > 0 ? 1 : 0); put(s > 0 ? b : a, h * s, N, s > 0 ? 1 : 0);
      const e = h * s, g = (h - bev) * s, na = V3.norm([nr[i][0], nr[i][1], s]), nb = V3.norm([nr[j][0], nr[j][1], s]); put(q[i], e, na, 0); put(pts[i], g, na, 0); put(pts[j], g, nb, 0); put(q[i], e, na, 0); put(pts[j], g, nb, 0); put(q[j], e, nb, 0); }
    const g = h - bev; put(pts[i], g, nr[i], 0); put(pts[i], -g, nr[i], 0); put(pts[j], -g, nr[j], 0); put(pts[i], g, nr[i], 0); put(pts[j], -g, nr[j], 0); put(pts[j], g, nr[j], 0); }
  return v; };
const lathe = (prof, n = 20) => { const v = []; for (let k = 0; k < prof.length - 1; k++) { const [r0, y0] = prof[k], [r1, y1] = prof[k + 1], t = V3.norm([y0 - y1, r1 - r0, 0]), nn = [-t[0], -t[1]]; const sg = nn[0] < 0 || (nn[0] === 0 && nn[1] * (y0 + y1) < 0) ? -1 : 1; for (let i = 0; i < n; i++) { const side = Math.abs(nn[0]) > .8, P = (r, y, j) => { const a = j / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); v.push(r * c, y, r * s, nn[0] * sg * c, nn[1] * sg, nn[0] * sg * s, .5 + r * c, .5 + y, side && s > .1 ? 1 : 0); }; P(r0, y0, i); P(r1, y1, i); P(r1, y1, i + 1); P(r0, y0, i); P(r1, y1, i + 1); P(r0, y0, i + 1); } } return v; };
const ball = () => { const v = [], N = 16, M = 10, P = (i, j) => { const a = i / N * 2 * Math.PI, b = j / M * Math.PI, p = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; v.push(...p.map((c) => c / 2), ...p, .5 + p[0] / 2, .5 + p[1] / 2, p[2] > .15 ? 1 : 0); }; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { P(i, j); P(i + 1, j); P(i + 1, j + 1); P(i, j); P(i + 1, j + 1); P(i, j + 1); } return v; };
const arc = (cx, cy, r, a, b, n = 7) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });
const SHAPES = {
  tile: () => slab(round(1, 1, .2), .2, .05), body: () => slab(round(1, 1, .16), 1, .07), card: () => slab(round(1, .75, .05), .05, .012), face: () => slab(round(1, .84, .14), .3, .05), wide: () => slab(round(1, .72, .1), .26, .045), box: () => slab(round(1, 1, .02, 1), 1, .015),
  bubble: () => slab([...arc(.3, .24, .2, 0, 90), ...arc(-.3, .24, .2, 90, 180), ...arc(-.3, -.14, .2, 180, 262), [-.28, -.52], [-.02, -.34], ...arc(.3, -.14, .2, 280, 360)], .3, .04),
  folder: () => slab([[.5, .28], [.46, .32], [.04, .32], [-.04, .42], [-.44, .42], [-.5, .36], [-.5, -.32], [-.44, -.38], [.44, -.38], [.5, -.32]], .24, .04),
  cloud: () => slab([...arc(.30, -.12, .19, -90, 50), ...arc(.12, .14, .23, 5, 125), ...arc(-.17, .09, .17, 75, 175), ...arc(-.32, -.13, .18, 120, 270)], .34, .035),
  cursor: () => slab([[-.36, .5], [-.40, .46], [-.40, -.38], [-.34, -.40], [-.14, -.22], [-.02, -.48], [.12, -.44], [.04, -.16], [.32, -.14], [.35, -.08]].map(([a, b]) => [a + .1, b - .02]).reverse(), .28, .04),
  coin: () => slab(arc(0, 0, .5, 0, 350, 23), .16, .04), drum: () => lathe([[0, .5], [.44, .5], [.5, .44], [.5, .30], [.455, .295], [.455, .265], [.5, .26], [.5, -.27], [.455, -.275], [.455, -.305], [.5, -.31], [.5, -.44], [.44, -.5], [0, -.5]], 24),
  rod: () => lathe([[0, .5], [.5, .5], [.5, -.5], [0, -.5]], 10), wheel: () => lathe([[0, .5], [.42, .5], [.5, .38], [.5, -.38], [.42, -.5], [0, -.5]], 18), cone: () => lathe([[.5, .5], [.02, -.5], [0, -.5]], 16), ball,
};

const VS = `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aU; uniform mat4 uVP,uM; uniform vec4 uUV; out vec3 vW,vN,vU;
void main(){ mat3 m=mat3(uM); vec4 w=uM*vec4(aP,1.); vW=w.xyz; vN=m*(aN/vec3(max(dot(m[0],m[0]),1e-9),max(dot(m[1],m[1]),1e-9),max(dot(m[2],m[2]),1e-9))); vU=vec3(uUV.xy+aU.xy*uUV.zw,aU.z); gl_Position=uVP*w; }`;
const FS = `layout(location=0) out vec4 oA; layout(location=1) out vec4 oB; in vec3 vW,vN,vU; uniform vec3 uSun,uC; uniform mat4 uShadowM; uniform sampler2DShadow uShadow; uniform sampler2D uPic; uniform float uSoft,uPics,uGlow;
float shadowAt(vec3 w){ vec3 q=(uShadowM*vec4(w,1.)).xyz*.5+.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.) return 1.; float a=0.; for(int i=0;i<16;i++){ vec2 o=(vec2(float(i&3),float(i>>2))-1.5)*uSoft; a+=texture(uShadow,vec3(q.xy+o,q.z-.003)); } return a/16.; }
void main(){ vec3 n=normalize(vN), c=uC; if(uPics>.5&&vU.z>.5){ vec4 t=texture(uPic,vU.xy); c=c*(1.-t.a)+t.rgb; }
  float d=dot(n,uSun); c*=uGlow>.5?1.:n.y>.6?1.:mix(.80,.95,smoothstep(-.1,.9,d)); oA=vec4(31./255.,uGlow>.5?1.:d*.5+.5,uGlow>.5?1.:shadowAt(vW+n*.02),1.); oB=vec4(c,0.); }`;
const DFS = `out vec4 o; void main(){ o=vec4(1.); }`;
// flat pictures: on the ground they follow the hill; standing ones face the camera
const DVS = `uniform float uHill[6]; float f3(float a,float b,float x){ return x<a?0.:x>b?(b-a)*.5+(x-b):(x-a)*(x-a)/(2.*(b-a)); } float ground(float x){ return uHill[4]*(f3(uHill[0],uHill[1],x)-f3(uHill[2],uHill[3],x))+uHill[5]; }
uniform mat4 uVP; uniform vec4 uUV,uAt; uniform vec3 uS; uniform vec3 uRight,uUp; out vec2 vU; out vec3 vW;
void main(){ int i=gl_VertexID/6,k=gl_VertexID%6; vec2 q=k==0?vec2(0,0):(k==1||k==3)?vec2(1,0):(k==2||k==5)?vec2(0,1):vec2(1,1); q.x=(float(i)+q.x)/8.; vU=uUV.xy+q*uUV.zw; vec2 p=(q-.5)*uS.xy; vec3 w;
  if(uAt.w<.5){ float c=cos(uS.z),s=sin(uS.z); w.x=uAt.x+p.x*c+p.y*s; w.z=uAt.z+p.x*s-p.y*c; w.y=ground(w.x)+.008+uAt.y; } else w=uAt.xyz+uRight*p.x+uUp*(p.y+uS.y*.5);
  vW=w; gl_Position=uVP*vec4(w,1.); }`;
const DFG = `in vec2 vU; in vec3 vW; uniform sampler2D uPic; uniform highp sampler2D uZ; uniform mat4 uShadowM; uniform sampler2DShadow uShadow; uniform vec4 uTint,uRect,uAt; uniform vec2 uBox,uClip; uniform float uWords,uTall; out vec4 o;
void main(){ float ed=vW.x+vW.z*.577; if(uAt.w<.5&&(ed<uClip.x||ed>uClip.y)) discard; if(gl_FragCoord.z>texelFetch(uZ,ivec2(gl_FragCoord.xy),0).r+.00004) discard; vec4 t=texture(uPic,vU); if(uTint.a>1.5) t=vec4(uTint.rgb,1.)*t.a*(uTint.a-2.); else t*=uTint.a;
  if(uAt.w<.5){ vec3 q=(uShadowM*vec4(vW,1.)).xyz*.5+.5; float s=1.; if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&q.z<1.){ s=0.; for(int i=0;i<4;i++) s+=texture(uShadow,vec3(q.xy+(vec2(float(i&1),float(i>>1))-.5)*.0008,q.z-.003))*.25; } t.rgb*=mix(.60,1.,smoothstep(.35,.65,s)); }
  vec2 e=(gl_FragCoord.xy-uRect.xy)/uRect.zw; float in_=(1.-smoothstep(uBox.x,uBox.x+.05,e.x))*(1.-smoothstep(uBox.y,uBox.y+.05,e.y)); if(uTall>.5) in_=1.-smoothstep(uBox.y-.01,uBox.y+.03,e.y); t*=1.-in_*uWords; o=t; }`;

export class Cast {
  constructor(S) {
    const gl = (this.gl = S.gl); this.S = S; this.pic = {}; this.list = []; this.flat = []; this.p = program(gl, VS, FS); this.d = program(gl, VS, DFS); this.f = program(gl, DVS, DFG); this.at = {}; const all = []; let n = 0;
    for (const [k, f] of Object.entries(SHAPES)) { const v = f(); this.at[k] = [n, v.length / 9]; n += v.length / 9; all.push(v); }
    const vb = gl.createBuffer(); this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(all.flat()), gl.STATIC_DRAW);
    for (const i of [0, 1, 2]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, i * 12); } gl.bindVertexArray(null); this.none = gl.createVertexArray();
  }
  // a sheet of equal pictures, cols x rows
  async sheet(name, src, cols, rows) { const im = src instanceof Element ? src : await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }); await im.decode?.().catch(() => {}); this.pic[name] = { t: this.load(im), cols, rows }; dispatchEvent(new Event('filmpicture')); }
  load(im) { const gl = this.gl, t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; }
  uv(p, i, pad = .012) { const c = i % p.cols, r = p.rows - 1 - Math.floor(i / p.cols); return p.at ? p.at[i] : [(c + pad) / p.cols, (r + pad) / p.rows, (1 - 2 * pad) / p.cols, (1 - 2 * pad) / p.rows]; }
  clear() { this.list.length = 0; this.flat.length = 0; }
  // add a solid: shape, where, colour, [sheet, cell], options { fit: keep the picture's own shape inside the face, glow, shade: false }
  put(k, m, c, pic, o) { this.list.push({ k, m, c, pic, o }); }
  // lay a picture down (up = 0) or stand it up (up = 1): { pic: [sheet, cell], p: [x, y, z], w, h, up, turn, tint, a }
  lay(d) { this.flat.push(d); }
  draw(vp, light, depth) {
    const gl = this.gl, P = depth ? this.d : this.p, u = P.u; if (!this.list.length) return; gl.useProgram(P.p); gl.uniformMatrix4fv(u.uVP, false, vp); if (!depth) { light(P); gl.uniform1i(u.uPic, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.pic.marks.t); } gl.bindVertexArray(this.vao); let now = null;
    for (const { k, m, c, pic: want, o } of this.list) { if (depth && o && o.shade === false) continue; const pic = want && this.pic[want[0]] ? want : null; /* still on its way: a plain face */ gl.uniformMatrix4fv(u.uM, false, m); if (!depth) { gl.uniform3fv(u.uC, c); gl.uniform1f(u.uGlow, o && o.glow ? 1 : 0); gl.uniform1f(u.uPics, pic ? 1 : 0); if (pic) { const s = this.pic[pic[0]]; if (now !== s) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, s.t); now = s; } let v = this.uv(s, pic[1]); if (o && o.fit) { const [fw, fh] = o.fit; v = [v[0] + v[2] * (.5 - .5 / fw), v[1] + v[3] * (.5 - .5 / fh), v[2] / fw, v[3] / fh]; } gl.uniform4fv(u.uUV, v); } }
      gl.drawArrays(gl.TRIANGLES, ...this.at[k]); }
    gl.bindVertexArray(null);
  }
  // after the picture is painted: the flat pictures, back to front, hidden behind whatever stands in front of them
  paint(tg, v, G) {
    if (!this.flat.length) return; const gl = this.gl, { p, u } = this.f; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(p); gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(this.none);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.S.sh.t); gl.uniform1i(u.uShadow, 0); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tg.z); gl.uniform1i(u.uZ, 2); gl.uniform1i(u.uPic, 1); gl.uniformMatrix4fv(u.uVP, false, v.vp); gl.uniformMatrix4fv(u.uShadowM, false, v.L); gl.uniform1fv(u.uHill, v.hill); gl.uniform4fv(u.uRect, v.rect); gl.uniform2fv(u.uBox, G.box ? [G.phone ? 1.2 : G.box[2], G.box[1]] : [0, 0]); gl.uniform1f(u.uWords, G.words); gl.uniform1f(u.uTall, G.phone ? 1 : 0);
    const f = V3.norm(V3.sub([v.ax, v.ay + .3, 0], v.eye)), right = V3.norm(V3.cross(f, [0, 1, 0])), up = V3.cross(right, f); gl.uniform3fv(u.uRight, right); gl.uniform3fv(u.uUp, up); gl.activeTexture(gl.TEXTURE1);
    for (const d of this.flat) { if (d.a !== undefined && d.a <= .004) continue; const s = this.pic[d.pic[0]]; if (!s) continue; gl.bindTexture(gl.TEXTURE_2D, s.t); gl.uniform4fv(u.uUV, this.uv(s, d.pic[1], d.pad ?? .004)); gl.uniform4fv(u.uAt, [...d.p, d.up ? 1 : 0]); gl.uniform2fv(u.uClip, d.clip || [-1e4, 1e4]); gl.uniform3fv(u.uS, [d.w, d.h, d.turn || 0]); gl.uniform4fv(u.uTint, d.tint ? [...d.tint, 2 + (d.a ?? 1)] : [1, 1, 1, d.a ?? 1]); gl.drawArrays(gl.TRIANGLES, 0, 48); }
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, null); gl.bindVertexArray(null); gl.disable(gl.BLEND);
  }
  // words and marks as one sheet: rows of [text, font px]
  words(name, rows, font, px = 96, extra = {}) { const c = document.createElement('canvas'), g = c.getContext('2d'), H = Math.round(px * 1.25); g.font = font.replace('$', px + 'px'); const W = rows.map((r) => Math.ceil(g.measureText(r).width) + 16); c.width = Math.max(...W); c.height = H * rows.length; g.font = font.replace('$', px + 'px'); g.fillStyle = '#fff'; g.textBaseline = 'middle'; rows.forEach((r, i) => g.fillText(r, 8, H * (i + .54))); this.pic[name] = { t: this.load(c), at: rows.map((r, i) => [0, 1 - (i + 1) / rows.length, W[i] / c.width, 1 / rows.length]), asp: W.map((w) => w / H) }; }
}
