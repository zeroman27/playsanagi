// Главная playsanagi.com: закреплённые сцены и енот, который ведёт по ним.
// Прокрутка родная: сцена — высокий блок, внутри экран с position: sticky. Скрипт только читает положение
// прокрутки и двигает предметы, поэтому назад всё играется само. Колесо и касания не перехватываем.
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // MARK: Математика
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const mix = (a, b, k) => a + (b - a) * k;
  const io = (t) => t * t * (3 - 2 * t);
  const out = (t) => 1 - (1 - t) ** 3;
  const inn = (t) => t * t * t;
  const back = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
  const go = (p, a, b, ease = io) => ease(seg(p, a, b));
  const hold = (p, a, b, c, d) => go(p, a, b) * (1 - go(p, c, d));
  const wave = (p, n) => Math.sin(p * Math.PI * 2 * n);
  const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const TAU = Math.PI * 2;

  // MARK: Енот
  const NUM = { x: 20, y: 40, s: 0.6, rot: 0, l: 24, r: -24, look: 0, down: 0, worry: 0, talk: 0, sq: 1, run: 0, pace: 1, face: 1 };
  class Raccoon {
    constructor(svg) {
      this.svg = svg;
      const n = (c) => $('.' + c, svg);
      Object.assign(this, {
        body: n('rc-body'), tail: n('rc-tail'), head: n('rc-head'), armL: n('rc-arm-l'), armR: n('rc-arm-r'), legL: n('rc-leg-l'), legR: n('rc-leg-r'),
        earL: n('rc-ear-l'), earR: n('rc-ear-r'), eyes: n('rc-eyes'), joy: n('rc-joy'), smile: n('rc-smile'), mouth: n('rc-mouth'),
        browL: n('rc-brow-l'), browR: n('rc-brow-r'), scarf: n('rc-scarf'), prop: n('rc-prop'), shadow: n('rc-shadow'),
        lids: $$('.rc-eye', svg), pupils: $$('.rc-pupil', svg), props: $$('.rc-p', svg), was: {},
      });
    }
    show(key, el, on) { if (this.was[key] !== on) { this.was[key] = on; el.style.display = on ? '' : 'none'; } }
    /** P — поза, t — секунды, v — скорость прокрутки (экранов в секунду, со знаком). */
    pose(P, t, v = 0, gaze = [0, 0]) {
      const set = (el, s) => el.setAttribute('transform', s);
      const speed = Math.min(1, Math.abs(v)), breathe = Math.sin(t * 2.1), joy = P.joy, run = P.run;
      this.phase = (this.phase || 0) + clamp(t - (this.last ?? t), 0, 0.05) * 11 * P.pace; this.last = t;
      const step = Math.sin(this.phase), bob = run ? Math.abs(Math.cos(this.phase)) * 14 * run : 0;
      const sy = P.sq * (1 + breathe * 0.011), sx = (1 / P.sq) * (1 - breathe * 0.007) * (P.face < 0 ? -1 : 1);
      const lean = P.rot + clamp(v, -1, 1) * 5 + run * 9;
      set(this.body, `translate(200 ${475 - bob}) rotate(${lean.toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(-200 -475)`);
      set(this.tail, `rotate(${(Math.sin(t * (joy || run ? 7 : 2.4)) * (joy ? 13 : 6) - v * 16 - run * 14).toFixed(2)} 250 390)`);
      set(this.legL, run ? `rotate(${(step * 38 * run).toFixed(1)} 163 385)` : '');
      set(this.legR, run ? `rotate(${(-step * 38 * run).toFixed(1)} 237 385)` : '');
      const wav = P.wave ? Math.sin(t * 6.5) * 13 * P.wave : 0, sway = breathe * 1.6;
      set(this.armL, `translate(134 300) rotate(${(P.l + sway + run * step * 40).toFixed(2)})`);
      set(this.armR, `translate(266 300) rotate(${(P.r - sway + wav + run * step * 40).toFixed(2)})`);
      set(this.prop, `rotate(${(-(P.r + wav) * 0.82).toFixed(2)})`);
      const ear = Math.sin(t * 1.3) * 3 - P.worry * 15 - speed * 14;
      set(this.earL, `rotate(${(-ear - 2).toFixed(2)} 126 110)`);
      set(this.earR, `rotate(${(ear + 2).toFixed(2)} 274 110)`);
      const look = clamp(P.look + gaze[0], -1, 1), down = clamp(P.down + gaze[1] + clamp(v, -0.6, 0.6), -1, 1);
      set(this.head, `translate(0 ${(breathe * 1.6 + down * 6).toFixed(2)}) rotate(${(Math.sin(t * 0.9) * 1.4 + look * 3.5 - v * 3).toFixed(2)} 200 260)`);
      set(this.scarf, `rotate(${(Math.sin(t * 3) * 3 + v * 26 + run * 40).toFixed(2)} 158 288)`);
      const b = t % 3.7, blink = b < 0.16 ? Math.max(0.06, Math.abs(b - 0.08) / 0.08) : 1;
      this.lids.forEach((e) => set(e, `scale(1 ${blink.toFixed(3)})`));
      this.pupils.forEach((e) => set(e, `translate(${(look * 6).toFixed(2)} ${(1 + down * 7).toFixed(2)})`));
      const wide = !joy && speed > 0.75, open = P.talk > 0.1 || joy || wide;
      this.show('eyes', this.eyes, !joy); this.show('joy', this.joy, joy);
      this.show('smile', this.smile, !open); this.show('mouth', this.mouth, open);
      if (open) set(this.mouth, `translate(200 235) scale(${wide ? 0.6 : 1} ${(wide ? 0.8 : joy ? 0.92 + Math.sin(t * 9) * 0.1 : P.talk * (0.5 + 0.5 * Math.abs(Math.sin(t * 8)))).toFixed(3)})`);
      const up = joy || wide ? 9 : 0;
      set(this.browL, `translate(154 ${146 - up}) rotate(${-4 - P.worry * 18})`);
      set(this.browR, `translate(246 ${146 - up}) rotate(${4 + P.worry * 18})`);
      this.props.forEach((e) => this.show('p-' + e.dataset.prop, e, e.dataset.prop === P.prop));
      this.show('shadow', this.shadow, !P.air);
    }
  }

  /** Поза между ключами: числа плавно, предметы и радость — переключением. keys = [[p, {…}], …]. */
  const poseAt = (keys, p) => {
    let i = 0;
    while (i < keys.length - 2 && p >= keys[i + 1][0]) i++;
    const [a, A] = keys[i], [b, B] = keys[Math.min(i + 1, keys.length - 1)];
    const k = keys.length < 2 ? 0 : seg(p, a, b), e = (B.ease || io)(k), P = {};
    for (const n in NUM) P[n] = mix(A[n] ?? NUM[n], B[n] ?? NUM[n], e);
    const S = k >= 1 ? B : A;
    Object.assign(P, { joy: !!S.joy, prop: S.prop, wave: S.wave || 0, air: !!S.air });
    if (B.hop) { P.y -= B.hop * 4 * k * (1 - k); P.sq *= 1 + 0.16 * Math.sin(k * Math.PI) * (k < 1 ? 1 : 0); P.air = P.air || (k > 0 && k < 1); }
    return P;
  };
  /** Ключи пишем приращениями: чего нет в ключе, то остаётся с прошлого. */
  const chain = (list) => { let last = {}; return list.map(([p, k]) => { const { hop, ease, joy, wave: w, air, ...keep } = k; last = { ...last, ...keep }; return [p, { ...last, hop, ease, joy, wave: w, air }]; }); };

  // MARK: Сцены. Координаты — «клетки» рисунка: он 40×44, размер клетки зависит от экрана.
  const SCENES = {};

  // 1. Игра вылетает из компьютера и падает в телефон. Двигаться начинает с первой же точки прокрутки:
  // пока на экране ничего не меняется, человек думает, что страница не листается.
  SCENES.hero = (el) => {
    const pc = $('.pc', el), pcImg = $('.pc-img', el), glow = $('.pc-glow', el), phone = $('.hero-phone', el), shot = $('.hero-shot', el);
    const fly = $('.hero-fly', el), cue = $('.hero-cue', el), cable = $('.cable', el), line = $('.cable-line', el), lumps = $$('.lump', el), rays = $('.rays', el), stars = $$('.star', el);
    const len = line.getTotalLength(), pts = Array.from({ length: 61 }, (_, i) => line.getPointAtLength((len * i) / 60));
    const at = (k) => { const f = clamp(k) * 60, i = Math.min(59, Math.floor(f)); return [mix(pts[i].x, pts[i + 1].x, f - i), mix(pts[i].y, pts[i + 1].y, f - i)]; };
    return {
      still: 0.34, beats: [0, 0.34],
      keys: chain([
        [0, { x: 32.6, y: 27.3, s: 0.66, l: 24, r: -62, look: -0.2, wave: 1 }],
        [0.03, { x: 30.4, rot: -19, l: 66, r: -112, look: -1, ease: out }],
        [0.075, { x: 33, rot: 7, l: 112, r: -112, look: -0.8, joy: true, hop: 2.4 }],
        [0.19, { x: 32.6, rot: -4, l: 48, r: -70, look: -0.9, down: 1 }],
        [0.27, { l: 118, r: -118, rot: 0, look: 0, down: 0, joy: true, hop: 4.5 }],
        [0.36, { r: -40, l: 60, look: -1 }],
        [0.41, { x: 29.5, l: 8, rot: -13, look: -1 }],
        [0.46, { x: 27, l: 30, rot: 4, look: -1 }],
        [0.62, { x: 20, y: 17.6, l: 116, r: -116, rot: 0, look: 0, joy: true, hop: 4 }],
        [1, { x: 20, y: 17.6, l: 124, r: -124, joy: true }],
      ]),
      update(p, { T, t }) {
        const pop = go(p, 0, 0.045, out), fall = seg(p, 0.03, 0.2) ** 1.7, kick = go(p, 0.4, 0.57, inn), rise = go(p, 0.46, 0.64);
        // Пока не листают, игра сама рвётся из монитора.
        const itch = (1 - pop) * Math.max(0, Math.sin(t * 2.6)) ** 3;
        T(fly, 6.15 * fall, mix(1.5 * pop, 24, fall), (-9 * pop - 2.5 * itch) * (1 - fall) + Math.sin(fall * Math.PI) * 20, 1 + 0.3 * pop + 0.1 * fall + 0.06 * itch);
        fly.style.opacity = 1 - seg(p, 0.2, 0.215); pcImg.style.opacity = p > 0 ? 0 : 1;
        glow.style.opacity = hold(p, 0, 0.012, 0.03, 0.09);
        const jolt = hold(p, 0, 0.03, 0.04, 0.12);
        T(pc, -17 * kick - 0.5 * jolt, -20 * kick + 78 * kick * kick, -95 * kick - 7 * jolt + jolt * wave(p, 45) * 1.6, 1); pc.style.opacity = kick < 1 ? 1 : 0;
        cable.style.opacity = 1 - go(p, 0.36, 0.42);
        lumps.forEach((c, i) => {
          const k = seg(p, 0.005 + i * 0.022, 0.11 + i * 0.022), [x, y] = at(k);
          c.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(Math.sin(k * Math.PI) ** 0.5 || 0).toFixed(3)})`);
        });
        cue.style.opacity = 1 - go(p, 0.02, 0.07);
        const wake = go(p, 0.195, 0.28, back), thud = hold(p, 0.19, 0.207, 0.21, 0.28);
        shot.style.opacity = seg(p, 0.195, 0.21); T(shot, 0, 0, 0, mix(0.72, 1, wake));
        T(phone, 0, 1.5 * thud - 9.8 * rise, mix(0, -3, rise) + wave(t, 0.12) * 0.8 * rise + thud * wave(p, 40) * 2, mix(1, 1.05, rise));
        T(rays, -6 * (1 - fall), -23 * (1 - fall) - 9.8 * rise, p * 190 + t * 3, mix(0.25, 1, go(p, 0, 0.07, out)));
        rays.style.opacity = go(p, 0, 0.03, out);
        stars.forEach((s, i) => {
          const k = go(p, 0.2 + rnd(i) * 0.03, 0.36 + rnd(i + 5) * 0.18, out), a = (TAU * i) / stars.length + 0.4, d = 12 + rnd(i + 9) * 9;
          T(s, Math.cos(a) * d * k * 1.1, Math.sin(a) * d * k - 9.8 * rise, p * 200 * (i % 2 ? 1 : -1), k * (0.6 + rnd(i + 2) * 0.7)); s.style.opacity = k > 0.02 ? 1 : 0;
        });
      },
    };
  };

  // 2. Башня движков растёт на телефоне, енот прыгает с этажа на этаж.
  SCENES.engines = (el) => {
    const rows = $$('.row', el).map((r) => $$('.block', r)), tower = $('.tower', el), H = 4.35, n = rows.length, A = 0.03, B = 0.7, step = (B - A) / n;
    const keys = [[0, { x: 20, y: 41.4, s: 0.6, l: 24, r: -24, look: 0, down: 0.2, sq: 1 }]];
    rows.forEach((_, i) => {
      const a = A + i * step, side = i % 2 ? 1 : -1;
      keys.push([a + step * 0.12, { look: side, down: 0.5, sq: 0.84, l: 10, r: -10 }]);
      keys.push([a + step * 0.62, { y: 41.4 - H * (i + 1), look: side * 0.4, down: 0.6, sq: 1, l: 82, r: -82, hop: 3.4 }]);
      keys.push([a + step * 0.76, { sq: 0.86, l: 40, r: -40 }]);
      keys.push([a + step * 0.98, { sq: 1, look: 0, down: 0.1, l: 24, r: -24 }]);
    });
    keys.push([0.78, { l: 122, r: -122, joy: true, hop: 1.6 }], [0.84, { l: 24, r: -24, worry: 0.7, look: 0.4 }], [0.93, { r: -60, worry: 0, look: 0 }], [1, { r: -72, talk: 0, joy: true }]);
    return {
      still: 1, beats: [0, 0.4, 0.8], keys: chain(keys),
      update(p, { T, t }) {
        rows.forEach((row, i) => row.forEach((b, j) => {
          const a = A + i * step + step * 0.12 + j * step * 0.05, k = go(p, a, a + step * 0.42, out), side = i % 2 ? 1 : -1;
          const hit = hold(p, a + step * 0.42, a + step * 0.5, a + step * 0.5, a + step * 0.8);
          T(b, side * 58 * (1 - k), -1.4 * Math.sin(k * Math.PI), side * 9 * (1 - k), 1, 1 - hit * 0.07);
        }));
        T(tower, 0, 0, wave(p, 7) * 0.7 * seg(p, 0.1, 0.3) * (1 - seg(p, 0.8, 0.95)) + wave(t, 0.16) * 0.25, 1);
      },
    };
  };

  // 3. Обложки перелетают с сайта на полку в телефоне.
  SCENES.sites = (el) => {
    const web = $('.web', el), phone = $('.sites-phone', el), shot = $('.sites-shot', el), tiles = $$('.tile', el), toast = $('.toast', el), addr = $('.web-addr b', el), hills = $('.hills', el);
    const text = addr.dataset.text, X = [21.24, 26.98, 32.71], Y = [13.64, 23.42], A = 0.3, D = 0.05;
    const keys = [
      [0, { x: 9, y: 43, s: 0.7, l: 24, r: -30, look: 0.3, down: -0.5 }],
      [0.06, { r: -78, look: 0.4 }], [0.2, { r: -84 }], [0.27, { r: 10, rot: -6 }],
    ];
    for (let i = 0; i < 6; i++) keys.push([A + i * D + 0.012, { r: 20, rot: -5, sq: 0.94, look: 0 }], [A + i * D + 0.035, { r: -105, rot: 5, sq: 1.03, look: 0.8 }]);
    keys.push([0.68, { r: -24, l: 24, rot: 0, sq: 1, look: 0.7, down: -0.2 }], [0.75, { l: 110, r: -110, look: 0.3, joy: true, hop: 5 }], [0.84, { l: 24, r: -70, joy: true }], [1, { r: -80, l: 30, look: 0.5, joy: false }]);
    let typed = -1;
    return {
      still: 1, beats: [0, 0.66], keys: chain(keys),
      update(p, { T, t }) {
        const n = Math.round(text.length * seg(p, 0.03, 0.15)), away = go(p, 0.17, 0.29);
        if (n !== typed) { typed = n; addr.textContent = text.slice(0, n) || ' '; }
        const wx = mix(4.6, 0, away), wy = mix(3, 1.5, away), wk = mix(1.32, 0.86, away);
        T(web, wx, wy, 0, wk);
        T(phone, 0, 46 * (1 - go(p, 0.17, 0.32, back)), 5 * (1 - away), 1);
        tiles.forEach((el2, i) => {
          const c = i % 3, r = i > 2 ? 1 : 0, k = go(p, A + i * D + 0.02, A + i * D + 0.12), show = seg(p, 0.14 + i * 0.008, 0.17 + i * 0.008);
          const sx = wx + (1.6 + 7 * c) * wk, sy = 2 + wy + (9.6 + 8.6 * r) * wk, sk = mix((5.6 / 5.25) * wk, 1, k), pop = 0.16 * Math.sin(seg(p, A + i * D + 0.12, A + i * D + 0.16) * Math.PI);
          T(el2, mix(sx - X[c], 0, k), mix(sy - Y[r], 0, k) - Math.sin(k * Math.PI) * (7 + r * 3), Math.sin(k * Math.PI) * (i % 2 ? -22 : 22), sk * (0.6 + 0.4 * out(show)) + pop);
          el2.style.opacity = show * (1 - seg(p, 0.69, 0.71));
        });
        shot.style.opacity = seg(p, 0.62, 0.68);
        T(toast, 0, 0, mix(-14, -5, go(p, 0.72, 0.8, back)) + wave(t, 0.2) * 1.2, go(p, 0.72, 0.8, back));
        T(hills, 0, -p * 3, 0, 1);
      },
    };
  };

  // 4. Число растёт, сыплются монеты, здоровье наполняется.
  SCENES.edit = (el) => {
    const phone = $('.edit-phone', el), panel = $('.panel', el), coins = $$('.coin', el), hearts = $$('.heart', el), pin = $('.pinned', el), minus = $$('.minus', el), goldCard = $('.c-gold', el), mega = $('.mega b', el);
    const gold = [...$$('.n-gold', el), $('.c-gold b', el), mega], hp = [$('.n-hp', el), $('.c-hp b', el)], hpBar = $('.c-hp i', el), sep = mega.dataset.sep, was = {};
    const text = (els2, v2, key) => { if (was[key] === v2) return; was[key] = v2; const s2 = String(v2).replace(/\B(?=(\d{3})+$)/g, sep); els2.forEach((e) => { e.textContent = s2; }); };
    return {
      still: 0.86, beats: [0, 0.68],
      keys: chain([
        [0, { x: 7.4, y: 43, s: 0.7, l: 30, r: -30, look: 0.5, down: -0.3, worry: 1 }],
        [0.1, { l: 60, r: -60, look: 0.2, down: 0.3, worry: 1 }],
        [0.2, { l: 24, r: -86, look: 0.6, down: -0.4, worry: 0, prop: 'wrench' }],
        [0.24, { r: -40, rot: 6 }],
        [0.32, { r: -112, l: 100, rot: 0, prop: 'coin', joy: true, hop: 3 }],
        [0.42, { r: -60, l: 60, joy: true, hop: 2 }],
        [0.52, { r: -112, l: 112, joy: true, hop: 3 }],
        [0.62, { r: -40, l: 30, look: 0.5, prop: undefined }],
        [0.72, { r: -100, look: 0.6, down: -0.3, prop: 'wrench' }],
        [0.76, { r: -24, rot: 7, sq: 0.95 }],
        [0.84, { r: -70, rot: 0, sq: 1, prop: undefined, look: 0.4 }],
        [1, { r: -74, l: 30, joy: true }],
      ]),
      update(p, { T, t }) {
        const k = seg(p, 0.24, 0.54), g = k <= 0 ? 50 : Math.round(50 * (99999 / 50) ** io(k));
        text(gold, g, 'g');
        const h = seg(p, 0.5, 0.64); text(hp, Math.round(mix(12, 100, h)), 'h'); hpBar.style.transform = `scaleX(${mix(0.12, 1, h).toFixed(3)})`;
        T(panel, 0, 23 * (1 - go(p, 0.13, 0.23, back)));
        T(phone, wave(p, 34) * 0.18 * hold(p, 0.24, 0.3, 0.5, 0.56), (1 - go(p, 0, 0.08, out)) * 1.5, wave(t, 0.1) * 0.6);
        const beat = 1 + 0.03 * Math.abs(Math.sin(k * 40)) * (k > 0 && k < 1 ? 1 : 0);
        mega.style.transform = `scale(${(mix(0.5, 1, go(p, 0.22, 0.54)) * beat).toFixed(3)})`; mega.style.opacity = mix(0.25, 1, go(p, 0.2, 0.35));
        coins.forEach((c, i) => {
          const a = 0.26 + i * 0.016, q = seg(p, a, a + 0.34), vx = (rnd(i) - 0.5) * 62, vy = 30 + rnd(i + 7) * 22;
          T(c, vx * q, -vy * q + 78 * q * q, q * 500 * (i % 2 ? 1 : -1), 0.7 + rnd(i + 3) * 0.6, (0.7 + rnd(i + 3) * 0.6) * Math.max(0.15, Math.abs(Math.cos(q * 14 + i)))); c.style.opacity = q > 0 && q < 1 ? 1 : 0;
        });
        hearts.forEach((c, i) => { const a = 0.49 + i * 0.022, q = seg(p, a, a + 0.16); T(c, (i - 2) * 6.4 * q, -17 * out(q) - 3 * (i % 2), (i - 2) * 9, Math.sin(q * Math.PI) * 1.1); c.style.opacity = q > 0 && q < 1 ? 1 : 0; });
        const pk = go(p, 0.72, 0.78, back); T(pin, 0, 0, -4 * pk, pk);
        // Игра пытается списать золото, но закреплённое число держится.
        let knock = 0;
        minus.forEach((m, i) => {
          const a = 0.79 + i * 0.05, q = seg(p, a, a + 0.1), hit = seg(q, 0, 0.45), off = seg(q, 0.45, 1);
          T(m, mix(-16, 0, inn(hit)) - 15 * off, mix(-9 - i * 4, 0, inn(hit)) - 16 * off + 26 * off * off, -30 * off, 1); m.style.opacity = q > 0 && q < 1 ? 1 - inn(off) : 0;
          knock += Math.sin(seg(q, 0.42, 0.7) * Math.PI);
        });
        T(goldCard, knock * 0.5, 0, knock * -2, 1 + knock * 0.04);
      },
    };
  };

  // 5. Перевод строка за строкой, потом бег ×1 → ×2 → ×4.
  SCENES.fast = (el) => {
    const phone = $('.fast-phone', el), flips = $$('.flip', el), scan = $('.scan', el), bubs = $$('.bub', el), gears = $$('.gears b', el), far = $('.far', el), near = $('.near', el), streaks = $$('.streak', el);
    let d = 0, last = 0, set = -1;
    return {
      still: 0.4, beats: [0, 0.5],
      keys: chain([
        [0, { x: 6.8, y: 43, s: 0.68, l: 24, r: -40, look: 0.7, down: -0.2 }],
        [0.1, { r: -92, look: 0.8, down: -0.6 }],
        [0.36, { r: -58, look: 0.8, down: 0.3 }],
        [0.43, { l: 100, r: -100, look: 0.2, down: 0, joy: true, hop: 3 }],
        [0.5, { x: 13, l: 30, r: -30, look: 0.8, face: -1 }],
        [0.57, { x: 18, y: 43, s: 0.84, run: 0.6, pace: 1, l: 30, r: -30, face: -1 }],
        [0.7, { x: 20, run: 0.75, pace: 1.25, face: -1 }],
        [0.74, { run: 0.9, pace: 1.7 }], [0.83, { x: 21, pace: 1.7 }],
        [0.87, { run: 1, pace: 2.7, talk: 1 }], [0.97, { x: 22, run: 1, pace: 2.7, joy: true }], [1, { x: 22, run: 1, joy: true }],
      ]),
      update(p, { T, t, u }) {
        const dt = clamp(t - last, 0, 0.05); last = t;
        flips.forEach((f, i) => f.classList.toggle('done', p > 0.1 + i * 0.055));
        T(scan, 0, mix(-4, 40, seg(p, 0.08, 0.38))); scan.style.opacity = hold(p, 0.06, 0.09, 0.36, 0.4);
        bubs.forEach((b, i) => { const k = go(p, 0.05 + i * 0.05, 0.14 + i * 0.05, back) * (1 - go(p, 0.44, 0.5)); T(b, wave(t, 0.13 + i * 0.03) * 0.5, wave(t, 0.17 + i * 0.02) * 0.8, wave(t, 0.1) * 5, k); });
        const gone = go(p, 0.45, 0.57, inn); T(phone, 66 * gone, -8 * gone, 24 * gone, 1);
        const gear = p < 0.55 ? -1 : p < 0.71 ? 0 : p < 0.85 ? 1 : 2;
        if (gear !== set) { set = gear; gears.forEach((g, i) => { g.classList.toggle('on', i === gear); g.classList.toggle('past', i < gear); }); }
        d += dt * [0, 7, 17, 40][gear + 1] * u + 0; const s2 = d + p * 60 * u;
        far.style.transform = `translate3d(${(-(s2 * 0.25) % 480).toFixed(1)}px,0,0)`; near.style.transform = `translate3d(${(-s2 % 360).toFixed(1)}px,0,0)`;
        const fast = go(p, 0.72, 0.88);
        streaks.forEach((s3, i) => { const q = (t * (1.1 + rnd(i) * 0.9) + rnd(i + 4)) % 1; T(s3, 56 - q * 84, 0); s3.style.opacity = fast * (p > 0.56 ? 0.9 : 0); });
      },
    };
  };

  // 6. Енот летит на телефоне: кнопки, геймпад, сохранения.
  SCENES.sky = (el) => {
    const phone = $('.sky-phone', el), knob = $('.knob', el), rings = $$('.ring', el), plane = $('.plane-mode', el), dot = $('.plane-mode b', el), cloud = $('.icloud', el), saves = $$('.save', el), tiny = $('.tiny', el), moon = $('.moon', el), ks = $$('.cloud', el);
    const fly = (p, t) => ({ y: Math.sin(t * 1.3) * 0.55 - 14 * (1 - go(p, 0, 0.12, out)) * 0, r: Math.sin(t * 0.9) * 1.6 + hold(p, 0.12, 0.2, 0.26, 0.34) * -7 + hold(p, 0.34, 0.4, 0.6, 0.66) * 3 });
    return {
      still: 0.95, beats: [0, 0.34, 0.66],
      keys: chain([
        [0, { x: 20, y: 24.9, s: 0.62, l: 60, r: -60, look: 0, down: 0.2 }],
        [0.08, { l: 24, r: -118, look: 0.1, down: -0.7 }],
        [0.12, { r: -50, down: -0.4 }],
        [0.2, { l: 88, r: -88, joy: true, rot: 5 }],
        [0.32, { l: 70, r: -70, joy: true, rot: 0 }],
        [0.4, { l: 24, r: -34, prop: 'pad', look: 0.3, down: 0.6 }],
        [0.62, { l: 24, r: -44, prop: 'pad', look: -0.3, down: 0.6 }],
        [0.7, { l: 112, r: -24, prop: undefined, look: -0.8, down: -0.6 }],
        [0.8, { l: 40, r: -100, look: 0.8, down: -0.5 }],
        [0.9, { l: 60, r: -112, joy: true, hop: 1.5 }],
        [1, { l: 60, r: -112, joy: true }],
      ]),
      ride(P, p, t) { const f = fly(p, t), a = (f.r * Math.PI) / 180; P.y += f.y - (P.x - 20) * -Math.sin(a); P.x += 7.6 * Math.sin(a); P.rot += f.r; },
      update(p, { T, t }) {
        const f = fly(p, t); T(phone, 0, f.y, f.r);
        const on = go(p, 0.09, 0.13); T(plane, 0, 0, 0, go(p, 0.01, 0.07, back) * (1 - go(p, 0.29, 0.34)));
        dot.style.transform = `translateX(${(on * 100).toFixed(0)}%)`; plane.classList.toggle('on', on > 0.5);
        const j = hold(p, 0.36, 0.42, 0.6, 0.66), a = p * 46;
        T(knob, Math.cos(a) * 1.5 * j, Math.sin(a) * 1.5 * j, 0, 1 + j * 0.25); knob.style.opacity = j;
        rings.forEach((r, i) => { const q = (p * 16 + i * 0.5) % 1; r.style.transform = `scale(${(0.8 + q * 0.9).toFixed(3)})`; r.style.opacity = j * (1 - q); });
        T(cloud, wave(t, 0.1) * 0.5, wave(t, 0.14) * 0.4, 0, go(p, 0.67, 0.74, back)); T(tiny, 14 * (1 - go(p, 0.72, 0.82, back)), wave(t, 0.12) * 0.4, 7, 1); tiny.style.opacity = p > 0.71 ? 1 : 0;
        saves.forEach((s2, i) => {
          const q1 = go(p, 0.71 + i * 0.018, 0.79 + i * 0.018), q2 = go(p, 0.82 + i * 0.02, 0.91 + i * 0.02), x = mix(mix(12 + i * 5, 7.5, q1), 34.4, q2), y2 = mix(mix(29, 7, q1), 11, q2) - Math.sin(q2 * Math.PI) * 5;
          T(s2, x, y2, (q1 + q2) * 180, q1 < 0.02 || q2 > 0.98 ? 0 : 1 - 0.6 * Math.sin(q1 * Math.PI) * 0 - (q1 > 0.96 && q2 < 0.04 ? 1 : 0));
        });
        const w = el.offsetWidth / 100; T(moon, 0, mix(3, -2.5, p));
        ks.forEach((c, i) => { const sp = [26, 60, 118][i], x = ((((i * 41 - p * sp - t * (1.2 + i * 1.6)) % 150) + 150) % 150) - 45; c.style.transform = `translate3d(${(x * w).toFixed(1)}px,0,0)`; });
      },
    };
  };

  // 7. Цена.
  SCENES.price = (el) => {
    const ticket = $('.ticket', el), plans = $$('.plans li', el), confs = $$('.conf', el), perks = $$('.perks li', el);
    return {
      still: 1, beats: [0],
      keys: chain([
        [0, { x: 20, y: 12.9, s: 0.52, l: 24, r: -24 }],
        [0.2, { l: 40, r: -40, sq: 0.86, down: 0.5 }],
        [0.34, { l: 124, r: -124, sq: 1, down: 0, joy: true, hop: 2.6 }],
        [0.5, { l: 40, r: -112, joy: true, wave: 1 }],
        [1, { l: 40, r: -112, joy: true, wave: 1 }],
      ]),
      update(p, { T, t, enter }) {
        T(ticket, 0, 0, mix(-3, 0, go(p, 0, 0.3, back)) + wave(p, 3) * 0.6 * (1 - p), 1);
        perks.forEach((b, i) => b.classList.toggle('on', enter > 0.55 + i * 0.07));
        plans.forEach((b, i) => { const k = go(p, 0.24 + i * 0.07, 0.38 + i * 0.07, back); T(b, 0, 0, (1 - k) * -8, mix(0.86, 1, k)); });
        confs.forEach((c, i) => {
          const q = seg(p, 0.28 + rnd(i) * 0.08, 0.95), vx = (rnd(i + 1) - 0.5) * 74, vy = 20 + rnd(i + 2) * 26;
          T(c, vx * out(q), -vy * Math.sin(q * 2.2) * 0.9 + 46 * q * q, q * 700 * (rnd(i) - 0.5) + t * 40 * (rnd(i + 6) - 0.5), 1, Math.cos(q * 20 + i)); c.style.opacity = q > 0 && q < 1 ? 1 : 0;
        });
      },
    };
  };

  // MARK: Устройство страницы
  const els = $$('.scene');
  let scenes = [], vh = 1, rc, layer, mode = '';

  const mover = (s) => {
    const cache = new WeakMap();
    return (el, x, y, r = 0, k = 1, ky = k) => {
      const v = `translate3d(${(x * s.u).toFixed(2)}px,${(y * s.u).toFixed(2)}px,0) rotate(${r.toFixed(2)}deg) scale(${k.toFixed(4)},${ky.toFixed(4)})`;
      if (cache.get(el) !== v) { cache.set(el, v); el.style.transform = v; }
    };
  };

  /** Высоты экрана — числами. Safari держит lvh и svh постоянными, а браузер внутри соцсети сам меняет размер окна,
      когда прячет свои панели: без этого сцены поехали бы под пальцем. Запас снизу — на такую панель. */
  const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;visibility:hidden;width:1px;top:0;left:0';
  const fix = () => {
    document.body.append(probe); probe.style.height = '100lvh'; let L = probe.offsetHeight; probe.style.height = '100svh'; const S = probe.offsetHeight; probe.remove();
    if (!L || !S) return;
    if (L - S < 2 && navigator.maxTouchPoints > 0) L += 100;
    root.style.setProperty('--L', L + 'px'); root.style.setProperty('--S', S + 'px');
  };

  const measure = () => {
    vh = scenes[0]?.stage.clientHeight || innerHeight;
    for (const s of scenes) {
      const e = s.el.getBoundingClientRect(), v = s.stage.getBoundingClientRect(), a = s.art.getBoundingClientRect();
      s.top = e.top + scrollY; s.range = Math.max(1, s.el.offsetHeight - s.stage.clientHeight);
      s.u = a.width / 40; s.x = a.left - v.left; s.y = a.top - v.top; s.p = -1;
    }
    if (rc && mode === 'live') { rc.unit = Math.max(...scenes.map((s) => s.u)); rc.svg.style.width = rc.unit * 20 + 'px'; rc.svg.style.height = rc.unit * 25 + 'px'; }
  };

  const setBeat = (s, i) => {
    if (s.beat === i) return;
    s.beat = i; s.texts.forEach((b, j) => { b.classList.toggle('on', j === i); b.classList.toggle('past', j < i); });
  };

  /** Заголовок по словам: каждое слово выезжает из-под своей строки. */
  const splitWords = (h) => {
    if (h.dataset.split) return; h.dataset.split = '1';
    // «\u200b» — место переноса в японском и китайском: пробела там нет.
    const text = h.textContent.trim(), words = text.split(/[ \n\u200b]+/), gaps = text.match(/[ \n\u200b]+/g) || [];
    const full = document.createElement('span'), box = document.createElement('span');
    full.className = 'sr'; full.textContent = text.replace(/\u200b/g, ''); box.setAttribute('aria-hidden', 'true');
    h.textContent = ''; h.append(full, box);
    words.forEach((w, i) => {
      const o = document.createElement('span'), n = document.createElement('span');
      o.className = 'w'; n.textContent = w; n.style.setProperty('--i', i);
      o.append(n); box.append(o, gaps[i] === '\u200b' ? '\u200b' : ' ');
    });
  };

  let ys = scrollY, v = 0, lastT = 0, lastY = scrollY, active = -1, gaze = [0, 0], jump = 0, dark;
  const sceneAt = (y) => { let i = 0; while (i < scenes.length - 1 && y >= scenes[i + 1].top) i++; return i; };

  const frame = (ms) => {
    if (mode !== 'live') return;
    requestAnimationFrame(frame);
    const t = ms / 1000, dt = Math.min(0.05, t - lastT || 0.016), y = scrollY; lastT = t;
    // Колесо мыши шагает рывками — сглаживаем только показ, сама прокрутка остаётся родной.
    ys += (y - ys) * (1 - Math.exp(-dt * 16)); if (Math.abs(y - ys) < 0.3) ys = y;
    v += (clamp((y - lastY) / vh / dt * 0.35, -1.2, 1.2) - v) * (1 - Math.exp(-dt * 8)); if (Math.abs(v) < 0.002) v = 0; lastY = y;
    for (const s of scenes) {
      if (y < s.top - vh * 1.1 || y > s.top + s.range + vh * 1.1) continue;
      const p = clamp((ys - s.top) / s.range), enter = clamp((ys - s.top + vh) / vh);
      s.update(p, { T: s.T, t, enter, u: s.u, v });
      let b = 0; while (b < s.beats.length - 1 && p >= s.beats[b + 1]) b++;
      setBeat(s, ys > s.top - vh * 0.45 ? b : -1);
    }
    // Низ сцены под полосой адреса Safari: подкладка начинается с середины окна и спрятана за экраном сцены.
    // Запас в пол-окна — на быстрый бросок: прокрутка в Safari обгоняет скрипт. Между сценами — ровно там, где пол.
    for (const s of scenes) if (s.under) {
      const q = y - s.top, u = `translate3d(0,${Math.round(clamp(q, 0, s.range) + (q >= 0 && q <= s.range ? innerHeight / 2 : vh * 0.86))}px,0)`;
      if (s.low !== u) s.under.style.transform = s.low = u;
    }
    // Енот: внутри сцены — её позы, между сценами — прыжок из одной в другую.
    const i = sceneAt(ys), s = scenes[i], n = scenes[i + 1], end = s.top + s.range;
    let P, x, yy, k;
    if (!n || ys <= end) { P = poseAt(s.keys, clamp((ys - s.top) / s.range)); x = s.x + P.x * s.u; yy = s.y + P.y * s.u; k = P.s * s.u; s.ride?.(P, clamp((ys - s.top) / s.range), t); x = s.x + P.x * s.u; yy = s.y + P.y * s.u; if (!n && y > end) yy -= y - end; }
    else {
      const q = seg(ys, end, n.top), A = poseAt(s.keys, 1), B = poseAt(n.keys, 0), e = io(q); s.ride?.(A, 1, t); n.ride?.(B, 0, t);
      P = { ...(q < 0.5 ? A : B) }; for (const m in NUM) P[m] = mix(A[m], B[m], e);
      const fly = Math.sin(q * Math.PI);
      x = mix(s.x + A.x * s.u, n.x + B.x * n.u, e); yy = mix(s.y + A.y * s.u, n.y + B.y * n.u, e) - fly * vh * 0.1; k = mix(A.s * s.u, B.s * n.u, e);
      P.l = mix(P.l, 100, fly); P.r = mix(P.r, -100, fly); P.rot += fly * (i % 2 ? -14 : 14); P.air = q > 0.03 && q < 0.97; P.sq *= 1 + fly * 0.08; P.prop = undefined; P.wave = 0;
    }
    if (jump > 0) { jump = Math.max(0, jump - dt * 1.7); const j = Math.sin(jump * Math.PI); yy -= j * k * 5; P.joy = true; P.air = true; P.l = mix(P.l, 120, j); P.r = mix(P.r, -120, j); }
    rc.svg.style.transform = `translate3d(${(x - rc.unit * 10).toFixed(2)}px,${(yy - rc.unit * 23.75).toFixed(2)}px,0) scale(${(k / rc.unit).toFixed(4)})`;
    rc.pose(P, t, v, gaze);
    const now = ys > end + vh * 0.5 && n ? i + 1 : i;
    if (now !== active) {
      active = now; const c = scenes[now];
      root.dataset.tone = c.tone;
      dots.forEach((d, j) => (j === now ? d.setAttribute('aria-current', 'true') : d.removeAttribute('aria-current')));
    }
  };

  const dots = $$('.dots a');

  const start = () => {
    const want = still.matches ? 'still' : 'live';
    if (mode === want) return;
    mode = want; root.classList.toggle('still', mode === 'still'); root.classList.toggle('live', mode === 'live');
    if (!scenes.length) scenes = els.map((el) => {
      const s = { el, stage: $('.stage', el), art: $('.art', el), texts: $$('.beat', el), tone: el.dataset.tone };
      if (getComputedStyle(el).getPropertyValue('--low')) el.prepend(s.under = Object.assign(document.createElement('i'), { className: 'under' }));
      s.T = mover(s); s.u = s.art.getBoundingClientRect().width / 40;
      return Object.assign(s, SCENES[el.id](el));
    });
    const svg = $('#rc');
    $$('.rc-copy').forEach((c) => c.remove());
    if (mode === 'live') {
      $$('.beat .big').forEach(splitWords);
      layer = $('.rc-layer') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'rc-layer' }));
      layer.append(svg); rc = new Raccoon(svg); fix(); measure();
      frame(performance.now());
    } else {
      // Без движения: те же сцены в главной позе, у каждой — свой неподвижный енот.
      measure();
      scenes.forEach((s, i) => {
        const c = i ? svg.cloneNode(true) : svg, P = poseAt(s.keys, s.still);
        if (i) { c.removeAttribute('id'); c.classList.add('rc-copy'); }
        s.art.append(c); s.update(s.still, { T: s.T, t: 0, enter: 1, u: s.u, v: 0 });
        c.style.cssText = `width:20em;height:25em;transform-origin:50% 95%;transform:translate(${(P.x - 10) * s.u}px,${(P.y - 23.75) * s.u}px) scale(${P.s})`;
        new Raccoon(c).pose(P, 1, 0); s.texts.forEach((b) => b.classList.add('on'));
      });
    }
  };

  let wide = innerWidth, tall = innerHeight, timer;
  addEventListener('resize', () => {
    // Панель адреса Safari меняет высоту окна на ходу — экран сцены от неё не зависит, пересчёт не нужен.
    // Но пока человек не начал листать, меряем заново всегда: окно внутри соцсети принимает свой размер уже после загрузки.
    if (innerWidth === wide && scrollY > 4 && Math.abs(innerHeight - tall) < 130) return;
    wide = innerWidth; tall = innerHeight; clearTimeout(timer);
    timer = setTimeout(() => { if (mode === 'still') { mode = ''; start(); } else { const i = sceneAt(ys), p = (ys - scenes[i].top) / scenes[i].range; fix(); measure(); if (scrollY > 4) scrollTo({ top: scenes[i].top + scenes[i].range * p, behavior: 'instant' }); ys = scrollY; } }, 80);
  });
  addEventListener('load', () => mode === 'live' && measure());
  still.addEventListener('change', start);
  if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', (e) => {
    const r = $('#rc').getBoundingClientRect(); gaze = [clamp((e.clientX - r.left - r.width / 2) / innerWidth, -0.5, 0.5), clamp((e.clientY - r.top - r.height * 0.4) / innerHeight, -0.4, 0.4)];
  }, { passive: true });
  addEventListener('click', (e) => { if (e.target.closest?.('#rc') && !jump) jump = 1; });
  start();
  window.sanagi = { scenes: () => scenes, at: (id, p) => { const s = scenes.find((x) => x.el.id === id); scrollTo({ top: s.top + s.range * p, behavior: 'instant' }); ys = scrollY; } };
})();
