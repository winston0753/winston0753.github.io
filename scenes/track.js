// Red teaming, as a race. Two runners in red either side of him. In the other lanes, the tools and the models.
// 54 of every 66 go down, which is 82%. The robot trips over its own feet and slides along on its face, every time.
import { at, size, turn, x, rod, spotOf } from '../core/cast.js';
import { V3, sm, clamp } from '../core/show.js';
const DK = [.133, .149, .169], CREAM = [.949, .941, .902], W = [1, 1, 1], ROBOT = 5;
// shape, paint, limbs, width, height, thickness, picture proportions
const WHO = [['face', CREAM, DK, .80, .67, .24, [1, .84]], ['wide', DK, CREAM, .86, .62, .22, [1, .72]], ['bubble', [.56, .83, .77], DK, .80, .70, .24], ['drum', [.93, .70, .55], DK, .62, .68, .62], ['wide', CREAM, DK, .84, .60, .22, [1, .72]], ['body', [.79, .72, .925], DK, .70, .64, .46],
  ['ball', [.98, .78, .42], DK, .70, .70, .70], ['folder', [.97, .74, .48], DK, .80, .66, .20], ['cloud', W, DK, .92, .66, .30], ['cursor', [.949, .761, .188], DK, .80, .80, .22], ['coin', [.93, .76, .30], DK, .72, .72, .12]], SOLID = ['drum', 'body', 'ball'];
const LEG = .50, HALF = .30, STEP = 1.62; // hip height, how far a foot reaches forward and back, ground covered in one full stride
const elbow = (a, b, l, way) => { const d = V3.sub(b, a), n = V3.len(d), m = V3.mix(a, b, .5), t = V3.mul(d, 1 / (n || 1)), p = V3.sub(way, V3.mul(t, V3.dot(way, t))), k = Math.sqrt(Math.max(0, l * l - n * n / 4)); return V3.add(m, V3.mul(V3.norm(p), k)); };

// rest: 0 running, 1 standing at the line, waving and hopping. go: strides taken. fall: { k: 'back' | 'face', u: how far down (0..1), up: legs in the air (0..1), wave: arms }
export function character(C, i, [px, py, pz], go, { fall = null, y0 = 0, rest = 0, time = 0 } = {}) {
  const [k, paint, limb, w, h, deep, fit] = WHO[i], u = fall ? fall.u : 0, face = fall && fall.k === 'face', c = go - Math.floor(go), bob = .055 * (1 + Math.cos(4 * Math.PI * (c - .45))) * .5 * (1 - u) * (1 - rest) + .012 * rest * Math.sin(time * 2.6 + i), stand = LEG + h / 2 + bob, lie = deep / 2 + .02;
  y0 += rest * .17 * Math.max(0, Math.sin(time * 6 + i * 1.7)) * sm(Math.sin(time * .8 + i * 2.1), .1, .5);
  // he leans into the run, and turns his face a little towards us
  const see = SOLID.includes(k) ? .88 : 1.02, yaw = see + (.50 - see) * rest + (face ? (Math.PI / 2 - see) * sm(u, 0, .5) - .95 * ((fall && fall.peek) || 0) : -.35 * u), peek = (face && fall.peek) || 0, tip = face ? -.12 - (Math.PI / 2 - .12) * u + 1.12 * peek : -.12 * (1 - u) * (1 - rest), y = face ? h * .46 * peek + stand * Math.cos(-tip - .12) * (1 - u) + (lie + stand * .25 * (1 - u)) * u : stand * (1 - u) + lie * u;
  const B = x(at(px + (face ? stand * .85 * Math.sin(-tip) * (1 - .1 * peek) : 0), py + y + y0, pz), turn('z', tip), turn('x', .05 * Math.sin(2 * Math.PI * c) * (1 - u) * (1 - rest)), turn('y', yaw), turn('x', face ? 0 : -Math.PI / 2 * u)), ko = u > .45 ? 1 : 0;
  C.put(k, x(B, SOLID.includes(k) ? size(w, h, deep) : size(w)), paint, ['faces', i * 2 + ko], fit ? { fit } : undefined);
  if (i === ROBOT) { const bend = face ? .5 * u : 0; C.put('rod', rod(spotOf(B, [0, h / 2 - .01, 0]), spotOf(B, [0, h / 2 + .15, bend * -.22]), .014), DK); C.put('ball', x(at(...spotOf(B, [0, h / 2 + .18, bend * -.28])), size(.10)), [.949, .761, .188]); }
  const J = (p, r, col) => C.put('ball', x(at(...p), size(r * 2)), col), limbs = (a, m, b, r) => { C.put('rod', rod(a, m, r), limb); C.put('rod', rod(m, b, r), limb); J(m, r, limb); };
  for (const e of [1, -1]) {
    const f = (c + (e > 0 ? 0 : .5)) % 1, on = f < .4, g = (f - .4) / .6, fx = (on ? HALF * (1 - f / .2) : HALF * (-1 + 2 * g * g * (3 - 2 * g))) * (1 - rest) + .09 * e * rest, fy = on ? 0 : .25 * Math.sin(Math.PI * g) * (1.25 - .5 * g) * (1 - rest), pitch = on ? 0 : (1 - rest) * (-1.1 * Math.sin(Math.PI * Math.min(1, g * 1.35)) * (g < .74 ? 1 : 0) + .35 * sm(g, .6, .9));
    const hip = spotOf(B, [w * .20 * e, -h / 2 + .03, 0]), run = [px + fx, py + y0 + .07 + fy, pz - .10 * e];
    // down: on his back the legs stick out; on his face they fly up behind and then flop
    const lift = face ? fall.up : 0, down = spotOf(B, face ? [w * .24 * e, -h / 2 - .40 + .22 * lift, -.42 * lift * (e > 0 ? 1 : .8)] : [w * .32 * e, -h / 2 - .36, .06 + .10 * (e > 0 ? 1 : 0)]), foot = V3.mix(run, down, sm(u, face ? .35 : .1, 1)); if (foot[1] < py + .07) foot[1] = py + .07;
    limbs(hip, elbow(hip, foot, .285, face && u > .5 ? [-.2, .3, 0] : [1, .25, 0]), foot, .034); const flat = 1 - sm(u, .2, .9); C.put('ball', x(at(foot[0] + .045 * flat, foot[1], foot[2]), turn('z', pitch * flat + (face ? -1.3 * lift * (1 - flat) : .9 * (1 - flat))), size(.24, .13, .145)), W);
    const sh = spotOf(B, [w * (k === 'cloud' || k === 'cursor' ? .34 : .47) * e, -.02, 0]), swing = -fx / HALF, wild = face ? sm(u, 0, .2) * (1 - sm(u, .5, .9)) : 0, spin_ = go * 14 + (e > 0 ? 0 : 2.4), arm = [sh[0] + .05 + .19 * swing, sh[1] - .09 + .11 * Math.max(0, swing), sh[2] - .11 * e], flail = [sh[0] + .24 * Math.cos(spin_), sh[1] + .24 * Math.sin(spin_), sh[2] - .16 * e], end = spotOf(B, face ? [(w * .5 + .22) * e, h * .5 + .10, .04] : [(w * .5 + .24) * e, .16, .06]);
    const wave = e > 0 === (i % 2 > 0) ? [sh[0] + .08 + .08 * Math.sin(time * 9 + i), sh[1] + .27, sh[2] + .07 * -e] : [sh[0] + .03, sh[1] - .22, sh[2] - .11 * e], hand = V3.mix(V3.mix(V3.mix(arm, wave, rest), flail, wild), end, sm(u, .4, 1)); if (hand[1] < py + .06) hand[1] = py + .06; limbs(sh, elbow(sh, hand, .165, [-1, -.6, 0]), hand, .028); C.put('ball', x(at(...hand), size(.125)), W);
  }
}
const LANES = [[-2.4, 0], [-4.8, 6], [-3.6, 12], [-2.4, 18], [-4.8, 24], [-3.6, 30]], P = 36;
const LAST = 15.4, pull = (T, secs) => 1 - (1 - clamp((T - LAST) / secs, 0, 1)) ** 1.6; // after this moment nobody new comes; whoever is still up runs to the white line and stops there
export default function track(C, v, G, { D: gone, H, B, T, edge, time, c0 }) {
  if (T < 12.4 || T > 24 || edge[1] < v.cam - 14) return; const D = gone - H + B // his way on the track: the hike's own ground counts only while he hikes
    , me = v.cam + D, span = G.phone ? 4.6 : 7.4, late = 9 * (1 - sm(T, 12.7, 14.1)), over = T > LAST;
  const all = LANES.map(([z, off], i) => {
    const robot = i === 0, q = me + off, q0 = over ? c0 + D - B + off : q, c = Math.floor(q0 / P), mid = z * .625, n = (((c * 5 + i - 1) % 55) + 55) % 55, wins = !robot && (n * 12) % 55 < 12; // of the other 55, twelve get away
    const trip = robot ? (G.phone ? 2.4 : 3.4) : .3 - .5 * (i % 3), RUN = robot ? 20 : 26, s0 = (span - trip) / RUN, home = over && (wins || q0 - c * P < RUN), a = (home ? q0 : q) - c * P, b = a - RUN; let rel = mid + span - s0 * a, fall = null, y0 = 0, laid = 0;
    if (b > 0) {
      if (wins) rel = mid + trip + .55 * b + .05 * b * b;
      else if (robot) { const hit = 3.3, slide = 6, e = clamp((b - hit) / slide, 0, 1); laid = (1 - s0) * slide * (e - e * e / 2); rel = mid + trip + (1 - s0) * Math.min(b, hit) + laid - b;
        const t = clamp(b / hit, 0, 1), u = .20 * sm(t, 0, .45) + .80 * Math.max(0, (t - .55) / .45) ** 2, after = b - hit, look = G.phone ? 2.5 : 4; fall = { k: 'face', u, up: t < .7 ? 0 : after < 0 ? sm(t, .7, 1) : (1 - sm(after, 2.2, 3.4)) + .22 * Math.abs(Math.sin((after - 7) * 2.2)) * (after > 7 && after < 9.8 ? 1 : 0), peek: sm(after, look, look + .8) * (1 - sm(after, look + 2.6, look + 2.9)) }; y0 = after > 0 && after < 1.1 ? .16 * Math.sin(Math.PI * after / 1.1) : 0; }
      else { rel = mid + trip - (b < 2 ? (1 - s0) * b * b / 4 + s0 * b : b - (1 - s0)); fall = { k: 'back', u: sm(b, 0, 1.5) }; y0 = .38 * Math.sin(Math.PI * clamp(b / 1.6, 0, 1)); }
    }
    return { i, z, robot, c, mid, b, wins, home, fall, y0, laid, X: (home ? c0 - B : v.cam) + rel + late, line: edge[1] - z * .577 - .95 };
  });
  const seat = (o) => { // two in one lane queue up; nobody stops on top of one who is down
    const p = all[(o.i + 3) % 6]; let line = o.line; if (o.fall && !o.robot || o.robot && o.b > 3) return [Math.min(o.X, line), 0]; if (over && !p.fall && (p.X > o.X || p.X === o.X && p.i > o.i)) line -= 1.15; else if (over && p.fall && p.X > line - 1.3) line = Math.min(line, p.X - 1.35);
    const X = o.home ? o.X + Math.max(0, line - o.X) * pull(T, 3) - Math.max(0, o.X - line) : Math.min(o.X, line); return [X, 1 - sm(line - X, .05, .9)]; };
  all.forEach((o) => {
    const { i, z, robot, c, mid, b, wins, home, fall, laid } = o, [X, rest] = seat(o); let { y0 } = o; if (Math.abs(X - v.cam - mid) > span + 3) return;
    if (wins && b > 0 || home) { const p = all[(i + 3) % 6]; if (!home || p.fall) y0 = 1.18 * (1 - sm(Math.abs(X - seat(p)[0]), .15, 1.3)); } // the one that gets away leapfrogs whoever is in front
    const who = robot ? ROBOT : [[0, 2], [3, 1], [8, 9], [7, 10], [4, 6]][i - 1][((c % 2) + 2) % 2];
    if (laid > .05) C.lay({ pic: ['marks', 2], p: [X + .75 - laid / 2, .001, z], w: laid, h: .34, tint: [.07, .19, .34], a: .55 });
    character(C, who, [X, 0, z], (X + D) / STEP + i * .37, { fall, y0, rest, time });
    if (robot && b > 3.3 && b < 9) { const r = b - 3.3, fast = 1 - r / 5.7; for (let k = 0; k < 7; k++) { const age = (r * .55 + k / 7) % 1, w = .28 + .50 * age; if (age > r * .55 + .02 && r < 1.8) continue; C.lay({ pic: ['marks', 1], p: [X + .75 - 1.7 * age, .02 + .10 * age, z + (k % 2 ? .34 : -.30) * (1 + .5 * age)], w, h: w * .8, up: 1, tint: [.90, .94, .98], a: .6 * fast * sm(age, 0, .12) * (1 - age) }); } }
    if (b > .2 && b < 7 && !wins && !robot) { const r = .5 + 1.4 * sm(b, .2, 3); C.lay({ pic: ['marks', 0], p: [X + .1, 0, z], w: r, h: r, tint: [.90, .36, .27], a: 1 - sm(b, 2.5, 7) }); }
  });
}
// the two in red: his own run, half a step off, one lane either side. At the line they slow down and stand while he walks on
export function red(v, { T, D: all, H, B, F, edge, time, c0 }) {
  if (T < 12.9 || T > 24 || edge[1] < v.cam - 14) return []; const half = (F.run[1] - F.run[0]) / 2, over = T > LAST, D = all - H + B, me = over ? c0 + D - B : v.cam + D, come = 9 * (1 - sm(T, 12.9, 14.1));
  return [[-1.2, .62, .37, 210], [1.2, -.72, .71, 211]].map(([z, r, ph, tag]) => {
    const rel = r + .16 * Math.sin(me * .11 + ph * 9) - come, line = edge[1] - z * .577 - .8, x0 = (over ? c0 - B : v.cam) + rel, x = over ? x0 + (line - x0) * pull(T, 1.9) : x0, q = (x + D) / (half * F.runV) + ph;
    return { t: F.run[0] + (q - Math.floor(q)) * half, mix: over ? 1 - sm(line - x, .05, 1.5) : 0, t2: .62 + .05 * Math.sin(time * 1.5 + ph * 5), x, z, tag, worn: { suit: 63, shoe: 3 } }; });
}
