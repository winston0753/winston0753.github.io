// One page, one unbroken shot. Scroll moves the film; words come up while he rides, runs, climbs and bounces.
import { Stage, clamp, sm } from './stage.js';
import { Player, run, fallback, anchors, through, still } from './page.js';
export { through, sm, clamp };
export { spin, qmul } from './gear.js';
export { V3, qrot } from './stage.js';
export const vec = (n, k, list) => { const a = new Float32Array(n * k); list.slice(0, k).forEach((v, i) => a.set(v, i * n)); a.vec = n; return a; };
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export const ease = (K, t) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const [a, p] = K[i - 1], [b, q] = K[i], u = sm(t, a, b); return p + (q - p) * u; } return K[K.length - 1][1]; };
export const easeRGB = (K, t) => [0, 1, 2].map((c) => ease(K.map(([a, h]) => [a, rgb(h)[c]]), t));

// zones: the scroll span (in screens) of each loop. Everything between two loops is a change of sport.
const film = { walk: [0, 1.2], ride: [9.3, 9.95], run: [14.1, 14.75], hike: [20.8, 21.95], ready: [29.25, 30.1] };
export async function show(def) {
  const canvas = document.querySelector('#film'), root = document.documentElement; let S; try { S = await Stage.load(canvas); } catch (e) { return fallback(e); }
  await Promise.all((def.fonts || []).map((f) => document.fonts.load(f))); try { await def.load?.(S); } catch (e) { return fallback(e); }
  const K = []; for (const [k, z] of Object.entries(def.zones)) K.push([z[0], film[k][0]], [z[1], film[k][1]]);
  { const a = K[1][0], d = K[2][0] - a; K.splice(2, 0, [a + d * .17, 3.2], [a + d * .66, 6.6], [a + d * .75, 7.3], [a + d * .93, 8.3]); } // time to see each piece land, and the bike come together
  const parts = Object.entries(def.parts).map(([id, at]) => ({ id, at, el: document.getElementById(id) })), items = [...document.querySelectorAll('.projects li')], calmAt = { hero: 1.05, work: 9.55, projects: 14.42, nosh: 21.4, hobbies: 29.4, contact: 29.4 };
  root.classList.add('film'); anchors(def.at, def.total + 1); const style = S.style(def.shader), player = new Player(S.film, (t) => S.camAt(t)), G = { S, k: 2, W: 1, H: 1, phone: false, vh: 1, y: 0 }; let data, s = null, jump = null;
  const size = (scale) => { G.phone = matchMedia(`(max-width: 860px), (max-aspect-ratio: ${def.tall || '1/1'})`).matches; G.vh = innerHeight; G.k = Math.max(1, scale); G.W = canvas.width = Math.round(canvas.clientWidth * G.k); G.H = canvas.height = Math.round(canvas.clientHeight * G.k); G.redo = true; S.free(data); data = S.target(G.W, G.H); G.data = data; def.size?.(G); };
  const frame = (dt, move, calm) => {
    const y = (G.y = scrollY / G.vh); let want = jump ?? through(K, y); const now = parts.filter((p) => y + (calm ? .4 : 0) >= p.at[0]).pop() || parts[0]; if (calm) player.T = want = calmAt[now.id]; s = player.step(want, dt, move, 9); G.s = s; G.calm = calm;
    for (const p of parts) p.el.classList.toggle('on', calm ? p === now : y >= p.at[0] && y <= p.at[1]);
    const pr = parts.find((p) => p.id === 'projects'), n = items.length, at = clamp(Math.floor((y - pr.at[0]) / (pr.at[1] - pr.at[0]) * n), 0, n - 1); items.forEach((li, i) => { li.classList.toggle('on', i === at); li.classList.toggle('gone', i < at); }); G.item = at;
    G.words = calm ? 1 : Math.max(...parts.map((p) => sm(y, p.at[0] - .22, p.at[0] - .02) * (1 - sm(y, p.at[1] + .02, p.at[1] + .3)))); // 1 while there is something to read
    const live = document.querySelector('.film section.on'); if (live && (live !== G.live || G.item !== G.was || G.redo)) { const r = live.getBoundingClientRect(); G.live = live; G.was = G.item; G.redo = false; G.box = [r.left / innerWidth, 1 - r.top / G.vh, r.right / innerWidth, 1 - r.bottom / G.vh]; }
    const cam = def.cam(s.T, G), opt = { gear: def.gear, ground: true, spokes: true, strings: true, ...def.opt?.(s.T, G) }; S.clear(data); def.before?.(G); const v = S.shoot(data, [0, 0, G.W, G.H], s, cam, opt); G.v = v;
    const u = def.uni?.(v, s, G) || {}, tex = u.tex || {}; delete u.tex; S.paint(style, data, v, { uPx: G.k, uTall: G.phone ? 1 : 0, ...u }, tex); def.after?.(v, s, G);
  };
  window.filmSettle = () => { player.T = null; }; window.filmTo = (t) => { jump = t; }; window.filmInfo = () => ({ T: +s.T.toFixed(2) });
  run({ canvas, size, frame });
}
// words set in the scene: a line of type as a picture he can stand in front of
export function print(S, text, font, old, px = 220) { const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = font.replace('$', px + 'px'); const w = x.measureText(text).width; c.width = Math.ceil(w + px * .2); c.height = Math.ceil(px * 1.3); x.font = font.replace('$', px + 'px'); x.fillStyle = '#fff'; x.fillText(text, px * .1, px); return { t: S.upload(c, old), w: c.width / px, h: c.height / px, base: .3 / 1.3 }; }
