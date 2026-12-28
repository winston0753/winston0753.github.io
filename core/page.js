// Shared page behaviour: scroll to film time, idle loops, pause, reduced motion, picture size.
import { clamp, sm } from './stage.js';
export const still = matchMedia('(prefers-reduced-motion: reduce)');

// Between the big moves he keeps riding, running, climbing or bouncing in a loop. Scrolling picks the film up from there.
export class Player {
  constructor(film, cam = null) { // cam: where the camera is at a film second, so that every loop joins without a step
    this.T = null; this.time = 0; this.cam = cam;
    const F = film, L = (r, P, v, out, o) => ({ a: r[0], b: r[1], P, v, out, max: r[1], c: 0, goal: null, ...o });
    this.loops = [L(F.walk, F.walk[1] / 2, F.walkV, .9, { open: true }), L(F.ride, .75, F.bikeV, .6), L(F.run, (F.run[1] - F.run[0]) / 2, F.runV, .6), L(F.hike, (F.hike[1] - F.hike[0]) / 2, F.hikeV, .9), L(F.ready, .6, 0, 1, { b: 99 })];
  }
  step(target, dt, move, pace = 7) {
    if (this.T === null) this.T = target;
    const d = target - this.T; this.T += clamp(d * (1 - Math.exp(-dt * pace)), -9 * dt, 9 * dt); if (Math.abs(target - this.T) < .0005) this.T = target;
    if (move) this.time += dt;
    const T = this.T, out = { T, t: T, D: 0, time: this.time, back: [0, 0, 0, 0, 0], da: 0, loop: -1, gone: 0 };
    this.loops.forEach((l, i) => {
      const wa = l.open ? 1 : sm((T - l.a) / .15, 0, 1), w = Math.min(wa, sm((l.b - T) / l.out, 0, 1));
      if (w >= 1) { l.goal = null; if (move) l.c += dt / l.P; } else if (l.goal === null) l.goal = Math.round(l.c);
      if (w <= 0) l.c = l.goal;
      const ce = w >= 1 ? l.c : l.goal + (l.c - l.goal) * w, fr = ce - Math.floor(ce + 1e-9);
      out.D += ce * l.P * l.v; if (i === 3) out.hike = ce * l.P * l.v;
      if (w > 0) { let t = T + fr * l.P; if (t > l.max) t -= l.P; out.t = t; out.da = this.cam ? this.cam(t) - this.cam(T) : (t - T) * l.v; out.loop = i; out.gone = ce * l.P; }
      out.back[i] = Math.min(ce * l.P * l.v, 24) * wa; // how far the things behind him have been left behind
    });
    out.D -= out.da; out.hike = (out.hike || 0) - out.da; return out; // the ground goes by evenly while the pose repeats
  }
  // where he was `age` seconds ago: pose time, and how far that pose must be moved from its place in the film
  past(s, age) {
    const l = this.loops[s.loop]; if (!l) return { t: Math.max(0, s.T - age), dx: 0 };
    if (age <= s.gone) { let p = (s.gone - age) % l.P, t = s.T + p; if (t > l.max) t -= l.P; return { t, dx: l.v * (s.t - t - age) }; }
    const tg = s.T - (age - s.gone); if (tg < 0) { const t = ((tg % l.P) + l.P) % l.P; return { t, dx: l.v * (s.t - t - age) }; }
    return { t: tg, dx: l.v * (s.t - s.T - s.gone) };
  }
}
// a loop that runs by itself, for small windows: film [a, b] played round and round, no ground travel
export const around = (t0, P, time, v = 0) => { const t = t0 + (((time % P) + P) % P); return { t, T: t0, D: 0, da: (t - t0) * v, back: [0, 0, 0, 0, 0], time, loop: -1, gone: 0 }; };

export function fallback(e) { document.documentElement.classList.remove('film', 'loading'); document.documentElement.classList.add('no-film'); console.warn('Film unavailable:', e && e.message); }

// size(scale) is called when the window changes; frame(dt, moving, calm) draws and returns true if it wants to be called again while paused
export function run({ canvas, size, frame, base = 2 }) {
  const root = document.documentElement, btn = document.querySelector('#pause'); let paused = false, scale = window.__scale || base, dirty = 4, slow = 0, n = 0, last = performance.now(), lastY = -1;
  const label = btn && btn.querySelector('span'), names = btn ? [btn.dataset.pause, btn.dataset.play] : [];
  const resize = () => { size(scale); dirty = 4; }; resize();
  let rt; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(resize, 80); }).observe(canvas); document.fonts.addEventListener?.('loadingdone', resize);
  if (btn) { btn.hidden = still.matches; btn.addEventListener('click', () => { paused = !paused; btn.setAttribute('aria-label', paused ? 'Play motion' : 'Pause motion'); btn.dataset.state = paused ? 'paused' : 'playing'; label.textContent = names[+paused]; dirty = 4; }); }
  still.addEventListener('change', () => { if (btn) btn.hidden = still.matches; dirty = 4; });
  addEventListener('filmpicture', () => { dirty = 4; }); // a sheet of pictures has arrived
  const loop = (now) => {
    if (window.__hold) return; requestAnimationFrame(loop); if (document.hidden) { last = now; return; }
    const raw = Math.max(0, now - last); last = now; const dt = Math.min(raw, 50) / 1000, y = scrollY;
    if ((still.matches || paused) && !dirty && y === lastY) return;
    if (y !== lastY) dirty = 60; lastY = y; dirty = Math.max(0, dirty - 1); // let the picture settle after a scroll
    frame(dt, !still.matches && !paused, still.matches);
    slow = slow * .95 + raw * .05; if (++n > 90 && slow > 26 && scale > 1) { scale = Math.max(1, scale * .8); n = 0; slow = 16; resize(); } // a lighter picture on slower machines
  };
  window.filmFrame = (dt = 0) => frame(dt, !still.matches && !paused, still.matches);
  if (!window.__hold) frame(0, !still.matches, still.matches); root.classList.remove('loading'); root.classList.add('ready'); requestAnimationFrame(loop); return { get paused() { return paused; } };
}
// piecewise linear map through [[x, y], ...]
export const through = (K, x) => { if (x <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (x <= K[i][0]) { const [a, p] = K[i - 1], [b, q] = K[i]; return p + (q - p) * (x - a) / Math.max(1e-6, b - a); } return K[K.length - 1][1]; };

// When the film is on, the page is a fixed picture and the scroll only moves time. Links then go to a point in the scroll.
export function anchors(at, total) {
  const track = document.createElement('div'); track.id = 'track'; track.style.cssText = `position:relative;height:${total * 100}svh`; track.setAttribute('aria-hidden', 'true');
  for (const [id, y] of Object.entries(at)) { const el = document.getElementById(id), i = document.createElement('i'); if (el) { el.id = 'part-' + id; } i.id = id; i.style.cssText = `position:absolute;top:${y * 100}svh`; track.append(i); }
  document.body.prepend(track); if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
}

