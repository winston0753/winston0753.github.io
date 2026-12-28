// Agents get real tools. Little trucks are the agents, app icons lie on the road. A truck picks up whatever it drives over.
// Every third truck gets turned as he passes it: the top tile flips to a warning and the truck spins out.
import { at, size, turn, x, rod } from '../core/cast.js';
import { sm, clamp } from '../core/show.js';
const DK = [.133, .149, .169], CREAM = [.949, .941, .902];
export const AGENTS = [[0, [.851, .467, .341]], [1, [.33, .50, .86]], [2, [.93, .92, .88]], [3, [.95, .80, .27]], [6, [.89, .40, .33]], [4, [.37, .62, .80]], [7, [.13, .52, .56]], [5, [.24, .26, .29]]]; // picture in the icon sheet, paint
const TOOLS = [8, 10, 9, 11, 29, 12, 13, 8, 14, 20, 31, 15, 9, 16, 21, 17, 22, 18, 8, 23, 24, 25, 9, 19, 26, 27, 28, 31, 10]; // Higgsfield and Coinbase first
export const LANES = [[-1.95, 0], [-3.4, 38], [-4.85, 20], [2.5, 54]];
const P = 72, GAP = 9.5, wob = (n, k) => { const s = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

export function truck(C, m, { agent, load, roll = 0, flip = 0, lean = 0 }) {
  m = x(m, size(1.12)); const [pic, paint] = AGENTS[agent], put = (k, l, c, p, o) => C.put(k, x(m, l), c, p, o);
  for (const wx of [.44, -.40]) for (const wz of [.34, -.34]) { put('wheel', x(at(wx, .16, wz), turn('z', -roll), turn('x', Math.PI / 2), size(.32, .13, .32)), DK); put('wheel', x(at(wx, .16, wz * 1.13), turn('x', Math.PI / 2), size(.14, .10, .14)), CREAM); }
  const b = x(m, at(0, .02 * Math.sin(roll * .7), 0), turn('x', lean)), on = (k, l, c, p, o) => C.put(k, x(b, l), c, p, o);
  on('body', x(at(0, .25, 0), size(1.36, .14, .62)), DK); on('body', x(at(.36, .56, 0), size(.58, .54, .66)), paint);
  on('tile', x(at(.36, .86, 0), turn('x', -Math.PI / 2), size(.60, .60, .36)), paint, ['icons', pic]);
  on('body', x(at(.655, .60, 0), size(.05, .25, .54)), DK); // windscreen, with eyes
  for (const s of [1, -1]) { on('ball', x(at(.675, .60, .125 * s), size(.06, .20, .16)), [1, 1, 1], null, { glow: 1 }); on('ball', x(at(.70, .585, .115 * s), size(.035, .10, .08)), DK, null, { glow: 1 }); on('ball', x(at(.65, .37, .23 * s), size(.07, .10, .10)), [1, .93, .66], null, { glow: 1 }); }
  load.forEach((t, i) => { const top = i === load.length - 1, r = [t.p[0], t.p[1] + .39 + .13 * i, t.p[2]], f = top ? flip : 0; on('tile', x(at(r[0], r[1] + .55 * Math.sin(Math.PI * f), r[2]), turn('y', t.r), turn('x', Math.PI * 2 * f - Math.PI / 2), size(.64)), CREAM, ['icons', f > .5 ? 30 : t.pic]); });
}
export default function road(C, v, G, { D, T, edge }) {
  if (T < 7.2 || T > 15.4) return; const me = v.cam + D, span = G.phone ? 9 : 12.6, late = 11 * (1 - sm(T, 7.3, 9.3));
  LANES.forEach(([z, off], i) => {
    const u = me + off, c = Math.floor(u / P), a = u - c * P, mid = z * .625, bad = (c + i * 2 + 900) % 3 === 0, turnAt = P * (G.phone ? .52 : .44), stop = edge[0] - z * .577 - 1.0, s0 = span / P;
    if (T > 13 && stop < v.cam + mid - span / 2 - 2) return; let rel = mid + span / 2 - s0 * a, flip = 0, yaw = 0, b = 0; if (bad && a > turnAt) { b = a - turnAt; const slow = 7; rel -= b < slow ? (1 - s0) * b * b / (2 * slow) : (1 - s0) * (b - slow / 2); flip = sm(b, 0, 2.4); yaw = -Math.PI * 2.5 * sm(b, .8, 8.5); }
    const seat = me + rel, first = c * P - off + mid + span / 2, X = Math.min(seat - D + late, stop), g = X + D, front = g + .95, load = [], from = Math.floor(first / GAP);
    for (let n = from; n < from + 11; n++) {
      const pg = (n + .25 + .5 * wob(n, i)) * GAP, px = pg - D, pic = TOOLS[(((n * 5 + i * 7) % TOOLS.length) + TOOLS.length) % TOOLS.length], r = (wob(n, i + 9) - .5) * .5, d = front - pg; if (pg < first - 3) continue;
      if (d > 0 && pg > first && !(b > 1 && pg > g - 1)) { const h = clamp(d / 1.5, 0, 1), e = sm(h, 0, 1), from_ = pg - g; load.push({ pic, r: r * (.4 + .6 * (1 - e)), p: [from_ * (1 - e) - .33 * e, (1 - e) * -.30 + 1.0 * Math.sin(Math.PI * h) * (1 - .3 * e), 0] }); }
      else if (px > v.cam - 12 && px < Math.min(edge[0] - z * .577 - .5, v.cam + 12)) C.put('tile', x(at(px, .075, z), turn('y', r), turn('x', -Math.PI / 2), size(.78 * sm(T, 7.2, 8.2))), CREAM, ['icons', pic]);
    }
    if (Math.abs(X - v.cam - mid) < span / 2 + 2) truck(C, x(at(X, 0, z), turn('y', yaw)), { agent: (((c * 4 + i) % 8) + 8) % 8, load: load.slice(-5), roll: g / .16, flip, lean: yaw && b < 8.5 ? .10 : 0 });
  });
}
