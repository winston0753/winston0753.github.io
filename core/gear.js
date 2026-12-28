// His gear, piece by piece: when each one reaches him and when it leaves.
// A version decides how it travels: { lead(g), fade(g) seconds in the air, wait, come, go, rest (ctx) -> { p: metres from the catch, q: turn, s: size, tag } }
import { V3, qrot } from './figure.js';
export const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const spin = (axis, a) => { const n = V3.norm(axis), s = Math.sin(a / 2); return [n[0] * s, n[1] * s, n[2] * s, Math.cos(a / 2)]; };
export const turnZ = (a) => [0, 0, Math.sin(a / 2), Math.cos(a / 2)];
const NEVER = 1e9, FORE = { R: null, L: null }; let cache = null;
export function PIECES(film, J, name) {
  if (cache) return cache; for (const k of 'RL') FORE[k] = J[name['fore.' + k]]; const A = film.at, cloth = (id, part, reg, bone, c, a, b, front = 1) => ({ id, part, reg, bone, c, in: a, out: b ?? NEVER, front }), thing = (id, a, b, front) => ({ id, in: a, out: b ?? NEVER, front });
  return (cache = [
    cloth('shoeR', 'shoe', 0, 'foot.R', [.06, .05, .11], A.shoeR), cloth('shoeL', 'shoe', 1, 'foot.L', [.06, .05, -.11], A.shoeL),
    cloth('sleeveR', 'suit', 2, 'fore.R', FORE.R, A.sleeveR, 16.95), cloth('sleeveL', 'suit', 3, 'fore.L', FORE.L, A.sleeveL, 17.02), cloth('chest', 'suit', 0, 'chest', [.10, 1.25, 0], A.chest, 16.62), cloth('back', 'suit', 1, 'chest', [-.10, 1.25, 0], A.back, 16.75, -1), cloth('thighR', 'suit', 4, 'thigh.R', [.02, .78, .10], A.thighR, A.legs[0] - .22), cloth('thighL', 'suit', 5, 'thigh.L', [.02, .78, -.10], A.thighL, A.legs[1] - .24),
    thing('helmet', A.helmet, A.toss, 1), thing('glasses', A.glasses, 15.6, 1), thing('wheelR', A.wheelR, A.hop + .13, -1), thing('frame', A.frame, A.hop + .07, -1), thing('wheelF', A.wheelF, A.hop + .10, 1), thing('crank', A.crank, A.hop + .05, 1),
    cloth('legR', 'trousers', 0, 'thigh.R', [0, .80, .10], A.legs[0], 24.98), cloth('legL', 'trousers', 1, 'thigh.L', [0, .80, -.10], A.legs[1], 25.04), cloth('shinR', 'trousers', 2, 'shin.R', [0, .32, .11], A.legs[2], 24.88), cloth('shinL', 'trousers', 3, 'shin.L', [0, .32, -.11], A.legs[3], 24.94),
    cloth('teeF', 'tee', 0, 'chest', [.10, 1.22, 0], A.tee[0], 24.80), cloth('teeR', 'tee', 2, 'arm.R', [-.01, 1.40, .24], A.tee[1], 24.72), cloth('teeL', 'tee', 3, 'arm.L', [-.01, 1.40, -.24], A.tee[1] + .001, 24.75), cloth('teeB', 'tee', 1, 'chest', [-.10, 1.22, 0], A.tee[2], 24.85, -1),
    thing('pack', A.pack, A.packOff, -1), cloth('vestF', 'vest', 0, 'chest', [.10, 1.22, 0], A.vest[0]), cloth('vestB', 'vest', 1, 'chest', [-.10, 1.22, 0], A.vest[1], null, -1), cloth('shortR', 'shorts', 0, 'thigh.R', [0, .85, .10], A.shorts[0], null, -1), cloth('shortL', 'shorts', 1, 'thigh.L', [0, .85, -.10], A.shorts[1], null, -1), thing('racket', A.racket, null, 1)]);
}
// the middle of a hard thing when he has it
const MID = { frame: [.08, .62, 0], wheelR: [-.405, .338, 0], wheelF: [.595, .338, 0], crank: [0, .275, 0] };
export function hold(id, S, fig) {
  const [bike, helm, pack, rack] = S.props; if (MID[id]) return V3.add(bike.p, qrot(bike.q, MID[id])); if (id === 'helmet') return helm.p; if (id === 'pack') return V3.add(pack.p, qrot(pack.q, [-.13, 0, 0])); if (id === 'racket') return V3.add(rack.p, qrot(rack.q, [0, .3, 0])); return fig.at('head', [.10, 1.70, 0]);
}
export const later = (film, T) => PIECES(film).filter((g) => g.in > T);
