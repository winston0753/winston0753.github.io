// The taste map from Nosh, painted on the hill. Five regions, dishes as towns. Orange road: dishes eaten. Dots and a pin: dishes it suggests.
// He passes a suggested dish, the dots fill in and it becomes one he has eaten. Three cuisines, each with one of its dishes on top, keep drawing random numbers; the tallest one wins and gets the pin.
import { at, size, turn, x } from '../core/cast.js';
import { sm, clamp } from '../core/show.js';
export const ORIGIN = 56, LONG = 16, PIN = [.945, .43, .22];
const REGIONS = [['Bright and sour', 2.35, -3.3, [.83, .89, .47]], ['Curry and comfort', 9.4, -3.9, [1, .85, .42]], ['Broth', 11.5, -.95, [.60, .87, .88]], ['Char and grill', 5.6, 2.35, [.96, .78, .58]], ['Chile and salsa', 9.6, 3.05, [.98, .68, .56]]];
// the order of the picture sheet
const DISH = ['Ramen', 'Pho', 'Shawarma', 'Birria', 'Tacos al pastor', 'Mapo tofu', '', 'Palak paneer', 'Rogan josh', 'Nigiri', 'Poke', 'Jiaozi', 'Butter chicken', 'Bibimbap', 'Biryani', 'Tom yum', 'Pad kra pao', 'Burger', '', '', 'Larb', 'Chirashi', 'Green curry', 'Japanese curry', 'Wonton soup', 'Bun bo Hue', 'Tandoori chicken', 'Adana kebab', 'Fish tacos', 'Laziji', 'Flautas', 'Bun thit nuong', 'Spicy tuna roll', 'Oyakodon', 'Doro wat', 'Kimchi jjigae', 'Tempura udon', 'Bulgogi', 'Lomo saltado', 'Pupusas', 'Fajitas', 'Carne asada', 'Pad thai', 'Tonkatsu', 'Margherita', 'Beef noodle soup', 'Unadon', 'Falafel'];
// metres along the trail, metres to the side, region; then three stretches of trail with their own dishes. Minus: a dish it suggests.
const SPOTS = [[.7, -2.2, 0], [3.6, -4.7, 0], [10.4, -2.3, 1], [7.6, -5.5, 1], [12.6, -2.2, 2], [14.1, -3.6, 2], [3.1, 1.6, 3], [6.2, 1.35, 3], [8.2, 1.75, 4], [11.3, 3.1, 4], [10.3, 1.4, 4]];
const TOWNS = [[9, -10, 14, -7, 1, -45, 17, 2, 4, -3, 5], [20, -21, -22, 23, -24, 25, 26, -27, 28, -29, 30], [-31, 32, 33, -34, 35, -36, -37, 38, 39, 40, -41]];
const KITCHEN = ['Indian', 'Korean', 'Thai', 'Chinese', 'Japanese', 'Italian', 'Lebanese'];
// the dish on top and its cuisine
const DRAWS = [[[12, 0], [13, 1], [15, 2]], [[11, 3], [16, 2], [46, 4]], [[42, 2], [43, 4], [44, 5]], [[0, 4], [8, 0], [47, 6]]], BAR = [[.96, .77, .30], [.93, .48, .35], [.50, .80, .83]], ROUND = 4.6;
const h = (n) => { const s = Math.sin(n * 91.7 + 4.1) * 43758.5453; return s - Math.floor(s); }, mod = (a, b) => ((a % b) + b) % b;

export default function trail(C, v, G, { T, H, edge, time, calm, S }) {
  if (T < 15.4 || !edge) return; const g = (X) => S.hillAt(v.hill, X), me = v.cam + H, k0 = Math.floor((me - ORIGIN) / LONG), stand = [], deep = (X, z) => X * .53 + z * .848;
  const inside = (X, z) => { const e = X + z * .577; return e > edge[1] + .35 && e < edge[2] - .35 && Math.abs(X - v.cam - z * .625) < (G.phone ? 4.5 : 8.5); }, clip = [edge[1] + .1, edge[2] - .1];
  const clear = (X, y, z) => { if (!G.box) return 1; const [px, py] = v.project([X, y + .5, z]), a = px / G.W, b = py / G.H; return 1 - G.words * (1 - sm(b, G.box[1] + .02, G.box[1] + .07)) * (G.phone ? 1 : 1 - sm(a, G.box[2] + .03, G.box[2] + .08)); }; // no dish behind the words
  const say = (pic, i, X, z, tall, tint, a = 1) => C.lay({ clip, pic: [pic, i], p: [X, .004, z], w: tall * 1.25 * C.pic[pic].asp[i], h: tall * 1.25, tint, a });
  // the way from the road to a dish: dots, and a solid line as far as `done`
  const way = (X, z, done) => { const s = Math.sign(z), z0 = z > 0 ? .30 : -.36, len = Math.abs(z - z0) + .1, n = Math.round(len / .62), L = len / n; if (done < 1) for (let q = Math.floor(done * n); q < n; q++) C.lay({ clip, pic: ['marks', 3], p: [X, .002, z0 + s * L * (q + .5)], w: L, h: L / 4, turn: Math.PI / 2, tint: PIN }); if (done > .01) C.lay({ clip, pic: ['marks', 2], p: [X, .0025, z0 + s * len * done / 2], w: len * done, h: .13, turn: Math.PI / 2, tint: PIN }); };
  const pin = (X, y, z, s = 1) => { C.put('cone', x(at(X, y + .17 * s, z), size(.22 * s, .30 * s, .22 * s)), PIN); C.put('ball', x(at(X, y + .40 * s, z), size(.34 * s)), PIN); C.put('ball', x(at(X + .06 * s, y + .44 * s, z + .10 * s), size(.17 * s)), [1, .98, .94], null, { glow: 1 }); };
  const steam = (X, y, z, i, a) => { for (let q = 0; q < 3; q++) { const u = mod(time * .34 + q / 3 + i * .37, 1); stand.push([deep(X, z) + .1, { pic: ['marks', 1], p: [X + .10 * Math.sin(u * 5 + q * 2 + i) - .05, y + .72 + .62 * u, z], w: .16 + .26 * u, h: .24 + .26 * u, up: 1, tint: [1, .98, .94], a: a * .55 * Math.sin(Math.PI * u) }]); } };
  for (const k of [k0 - 1, k0, k0 + 1]) {
    const O = ORIGIN + k * LONG - H, set = TOWNS[mod(k, 3)], nudge = (i) => [.9 * Math.sin(i * 2.4 + k * 1.7), .5 * Math.cos(i * 3.1 + k * 2.3)]; // the same nudge as in the shader: no two stretches have the same shape
    REGIONS.forEach(([, m, z, c], i) => { const [a, b] = nudge(i), X = O + m + a * .2, Z = z + b * .4; if (inside(X, Z)) say('areas', i, X, Z, .40, c, .95 * clear(X, g(X), Z)); });
    SPOTS.forEach(([m, z, area], i) => {
      const X = O + m + .22 * Math.sin(k * 2.9 + i * 1.3), d = Math.abs(set[i]), been = set[i] > 0; if (!inside(X, z)) return; const y0 = g(X), a = clear(X, y0, z); if (a < .01) return;
      const by = v.cam - X, done = been ? 1 : calm ? 0 : sm(by, -.75, .35), hop = calm ? 0 : .34 * Math.sin(Math.PI * clamp((by + (been ? .35 : -.25)) / .8, 0, 1)), y = y0 + hop; // a dish jumps when he comes by
      way(X, z - Math.sign(z) * .2, done); C.lay({ clip, pic: ['marks', 1], p: [X + .06, .003, z - .14], w: 1.15 - .7 * hop, h: .8 - .5 * hop, tint: [.06, .05, .04], a: .38 * a }); say('names', d, X, z + .42, .17, [.98, .965, .925], a);
      stand.push([deep(X, z), { pic: ['dishes', d], p: [X, y + .02, z + .16], w: 1.12, h: 1.12, up: 1, a }]); if (area === 2 || area === 1) steam(X, y, z, i, a);
      const tick = been ? 1 : sm(by, .30, .55) * (1 + .45 * Math.sin(Math.PI * sm(by, .30, .85))); if (tick > .02) stand.push([deep(X, z) + .2, { pic: ['marks', 4], p: [X + .40, y + .62, z + .1], w: .36 * tick, h: .36 * tick, up: 1, a }]);
      const off = sm(by, .05, .40); if (!been && off < 1 && a > .5) pin(X, y + .72 + .04 * Math.sin(time * 2.2 + i) + .5 * off, z, 1 - off);
    });
    // three cuisines, a new draw every few seconds. Each has its own usual height; chance does the rest, so the favourite wins often and not always
    const who = DRAWS[mod(k, 4)], mid = G.phone ? 4.9 : 6.3, clock = calm ? .7 : time / ROUND + mod(k, 7) * .37, n = Math.floor(clock), u = (clock - n) * ROUND;
    const ends = (n) => { const p = [0, 1, 2].map((j) => .28 + .42 * h(k * 5 + j) + .62 * h(n * 3 + j + k * 11)), top = p.indexOf(Math.max(...p)); return [p.map((q, j) => (j === top ? Math.max(q + .10, .95) : Math.min(q, .82))), top]; }, [now, win] = ends(n), [was] = ends(n - 1);
    [0, 1, 2].forEach((j) => {
      const X = O + mid + (j - 1) * .98, z = -2.15 + j * .10; if (!inside(X, z)) return; const y = g(X), beat = clamp(u, 0, 1.75) / .35, q = Math.floor(beat), f = sm(beat - q, 0, .8), mid_ = (q) => (q <= 0 ? was[j] : q >= 5 ? now[j] : .22 + .95 * h(n * 31 + q * 7 + j + k)), tall = mid_(q) * (1 - f) + mid_(q + 1) * f;
      const lit = sm(u, 1.75, 2.1) * (1 - sm(u, ROUND - .25, ROUND)), won = j === win ? lit : 0, dim = j === win ? 0 : .35 * lit, c = BAR[j], drop = clamp((u - 1.8) / .5, 0, 1), jump = j === win ? .26 * Math.sin(Math.PI * clamp((u - 2.25) / .4, 0, 1)) : 0;
      C.put('box', x(at(X, y + tall / 2, z), size(.62, tall, .62)), c.map((q, i) => q * (1 - dim) + [.25, .24, .20][i] * dim)); C.lay({ clip, pic: ['marks', 1], p: [X, .003, z], w: 1.1, h: .9, tint: [.06, .05, .04], a: .3 }); say('kitchens', who[j][1], X, z + .52, .17, [.98, .965, .925]);
      stand.push([deep(X, z), { pic: ['dishes', who[j][0]], p: [X, y + tall - .06 + jump, z + .1], w: .98, h: .98, up: 1 }]); if (won > 0 && u > 1.8) pin(X, y + tall + .66 + jump + 1.1 * (1 - drop * drop) + .5 * sm(u, ROUND - .35, ROUND) + .03 * Math.sin(time * 2.2), z, 1.15 * won); });
  }
  stand.sort((a, b) => a[0] - b[0]).forEach((q) => C.lay(q[1]));
}
trail.words = (C) => { C.words('kitchens', KITCHEN, '800 $ Shoulders', 60); C.words('areas', REGIONS.map((r) => r[0]), '800 $ Shoulders', 72); C.words('names', DISH.map((d) => d || ' '), '800 $ Shoulders', 60); };
