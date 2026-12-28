// San Francisco: his court, the bridge and the fog behind it, and a flag for every country he has been to, turned over one by one.
import { at, size, turn, x, rod } from '../core/cast.js';
import { sm, clamp } from '../core/show.js';
export const FLAGS = 30, COLS = 8;
const ORANGE = [.80, .345, .255], DARK = [.70, .28, .21], W = [.97, .965, .94];
// The flags share his half of the court. The more there are, the smaller they get, and none sits where he would hide it. They stay in one block: a row ends where it reaches him, so no flag is left alone in front.
let kept = null;
function seats(v, G, net) {
  const asp = v.W / v.H, key = [G.phone, asp.toFixed(3), FLAGS, v.V.toFixed(2)].join(); if (kept && kept.key === key) return kept;
  const him = net - 2.3, z0 = G.phone ? -3.55 : -2.98, z1 = G.phone ? (v.H > 1.9 * v.W ? 1.0 : .7) : .95, skew = G.phone ? .625 : 0, L = G.phone ? him - (.43 * v.V * asp - .12) / .848 : net - 6.62, R = G.phone ? Math.min(net - .55 - .625, him + (.57 * v.V * asp - .12) / .848) : net - 2.05;
  const hidden = (X, z, r) => { const a = [him, .1], d = [-1.0, -1.65], q = clamp(((X - a[0]) * d[0] + (z - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2), 0, 1); return Math.hypot(X - a[0] - d[0] * q, z - a[1] - d[1] * q) < r || Math.hypot(X - a[0] - .1, z + 1.15) < r; }; // his body and shadow, then the racket
  for (let c = 3; c < 40; c++) {
    const w = (R - L) / c, h = w * .75, rows = Math.floor((z1 - z0) / h), slots = []; if (w > 1.12) continue;
    for (let r = 0; r < rows; r++) for (let k = 0; k < c; k++) { const z = z0 + h * (r + .5), X = L + w * (k + .5) + skew * z; if (X - w / 2 + (z - h / 2) * .577 < EDGE2(net)) continue; if (hidden(X, z, .24 + w * .42)) break; slots.push([X, z, (k / c * .7 + r / rows * .3)]); }
    if (slots.length >= FLAGS) { slots.length = FLAGS; return (kept = { key, slots, w }); }
  }
  return (kept = { key, slots: [], w: 1 });
}
const EDGE2 = (net) => net - 7.61 + .45; // where the trail ends, seen from the net
export default function court(C, v, G, { T, edge, time, calm, S }) {
  if (T < 24.2) return; const net = v.net[0], top = v.net[1], see = (X, z, m = 8) => X + z * .577 > edge[2] + .4 && Math.abs(X - v.cam - z * .625) < m;
  // a small plane goes over now and then; the flags lift as it passes
  const lap = 11, p = calm ? -1 : (time % lap) / 5.5, px = net - 13 + 20 * p, pz = -1.5 + .5 * Math.sin(p * 3), fly = T > 28.6 && p <= 1 && p >= 0;
  if (fly) { const m = x(at(px, top + 2.1, pz), turn('y', -.10 * Math.cos(p * 3)), turn('x', .22 * Math.sin(p * 6)), size(1.15)), put = (k, l, c) => C.put(k, x(m, l), c); put('rod', x(turn('z', Math.PI / 2), size(.15, .78, .15)), W); put('ball', x(at(.39, 0, 0), size(.24, .15, .15)), W); put('ball', x(at(-.39, .01, 0), size(.30, .12, .12)), W); put('body', x(at(.04, -.01, 0), turn('y', 0), size(.20, .03, 1.05)), [.949, .761, .188]); put('body', x(at(-.42, .03, 0), size(.12, .025, .40)), [.949, .761, .188]); put('body', x(at(-.44, .12, 0), size(.13, .20, .025)), [.949, .761, .188]); }
  const { slots, w } = seats(v, G, net);
  if (T > 27.2) slots.forEach(([X, z, n], i) => {
    const t = 28.1 + .95 * n, u = sm(T, t, t + .30), lift = fly ? Math.exp(-((px - X) ** 2) * 1.6) : 0, a = Math.PI * (1 - u) + .28 * lift * Math.sin(time * 9 + i);
    C.put('card', x(at(X, top + .035 + (.2 + .45 * w) * Math.sin(Math.PI * u) + .16 * lift * w, z), turn('x', a - Math.PI / 2), size(w * .92, w * .92, .9)), [.16, .56, .43], ['flags', i], { fit: [1, .75] });
  });
  // the bridge
  const z = -4.75, y = top - .02, deck = y + .52, high = y + 1.62, towers = [net - 5.4, net + .9, net + 7.2]; const X0 = Math.max(edge[2] - z * .577 - .6, v.cam - 12), X1 = net + 9; if (X0 > X1) return;
  C.put('box', x(at((X0 + X1) / 2, deck, z), size(X1 - X0, .07, .46)), ORANGE);
  for (const X of towers) { if (X < X0) continue; for (const s of [1, -1]) C.put('box', x(at(X, (y + high) / 2, z + .24 * s), size(.15, high - y, .11)), ORANGE); for (const q of [.30, .72, 1.12, 1.52]) C.put('box', x(at(X, y + q, z), size(.11, .09, .5)), DARK); C.put('box', x(at(X, y + .04, z), size(.5, .1, .8)), [.75, .74, .69]); }
  for (let t = -1; t < towers.length; t++) { const a = t < 0 ? towers[0] - 6.3 : towers[t], b = a + 6.3; let last = null; for (let i = 0; i <= 14; i++) { const X = a + (b - a) * i / 14, f = i / 7 - 1, Y = deck + .10 + (high - deck - .10) * f * f; if (X < X0 || X > X1) { last = null; continue; } for (const s of [1, -1]) { if (last) C.put('rod', rod([last[0], last[1], z + .24 * s], [X, Y, z + .24 * s], .018), ORANGE); if (i % 14) C.put('rod', rod([X, deck, z + .24 * s], [X, Y, z + .24 * s], .007), ORANGE, null, { shade: false }); } last = [X, Y]; } }
  // fog
  for (let i = 0; i < 9; i++) { const lane = 15, d = (((i * 1.83 + time * (.10 + .03 * (i % 3))) % lane) + lane) % lane, X = net - 8.5 + d, zz = -4.35 - .35 * (i % 3), end = sm(d, 0, 2) * (1 - sm(d, lane - 2, lane)); if (X + zz * .577 < edge[2] - 1) continue; C.lay({ pic: ['marks', 1], p: [X, y + .06 + .3 * (i % 2), zz], w: 3.4 + (i % 3) * .7, h: .80 + .25 * (i % 2), up: 1, tint: [.95, .96, .95], a: .55 * end * sm(T, 26.5, 28.2) }); }
}
