// Сайт и есть поместье: три маленьких уровня чинят фонтан, виллу и бассейн, потом камера уходит к мельнице
(() => {
  const NS = 'http://www.w3.org/2000/svg', U = 60, WAVES = [{"w":4,"h":3,"a":[{"d":"R","c":"b","p":[[0,0],[1,0]]},{"d":"D","c":"r","p":[[3,0],[3,1]]},{"d":"L","c":"y","p":[[1,2],[0,2]]}]},{"w":4,"h":4,"a":[{"d":"R","c":"g","p":[[0,0],[0,1],[1,1]]},{"d":"D","c":"r","p":[[2,0],[2,1]]},{"d":"R","c":"b","p":[[1,3],[2,3]]},{"d":"U","c":"y","p":[[3,2],[3,1],[3,0]]}]},{"w":5,"h":4,"a":[{"d":"R","c":"b","p":[[0,0],[1,0],[2,0]]},{"d":"D","c":"r","p":[[4,0],[4,1]]},{"d":"L","c":"g","p":[[4,3],[3,3]]},{"d":"D","c":"y","p":[[1,1],[1,2],[1,3]]},{"d":"U","c":"r","p":[[0,2],[0,1]]}]}];
  const COL = { r: ['#E5383B', '#8E1620', '#FF9A8F'], b: ['#2F8BEF', '#124A96', '#9FD2FF'], g: ['#2FA84F', '#12592A', '#A3EBA8'], y: ['#F5AE2B', '#97590A', '#FFE59A'] };
  const D = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] }, OUT = '#24170F';
  const $ = (s) => hero.querySelector(s), hero = document.querySelector('.hero'), T = JSON.parse(document.getElementById('words').textContent);
  const world = $('.world'), svg = $('.arrows'), msg = $('.msg'), pips = [...hero.querySelectorAll('.pips svg')], ring = $('.ring'), skip = $('.skip');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, calm ? Math.min(ms, 300) : ms));
  // --- камера: точка сцены (доли ширины и высоты) в свободном месте экрана
  const RATIO = 3360 / 1960, SPOT = [[0.687, 0.55, 1.04], [0.44, 0.27, 1], [0.9, 0.34, 1], [0.6, 0.44, 1]];
  let spot = 0, view = false; // view — поле спрятано, поместье видно целиком
  const look = (i = spot, v = view) => {
    spot = i; view = v; hero.classList.toggle('view', v); const W = hero.clientWidth, H = hero.clientHeight, phone = W <= 820, [fx, fy, z] = SPOT[i];
    const h = Math.max(H, W / RATIO) * (phone ? z * 1.12 : z), w = h * RATIO;
    const tx = phone ? W * 0.5 : W * 0.68, ty = phone ? H * (v ? 0.46 : 0.34) : H * 0.5;
    const x = Math.min(0, Math.max(W - w, tx - fx * w)), y = Math.min(0, Math.max(H - h, ty - fy * h));
    world.style.width = w + 'px'; world.style.height = h + 'px'; world.style.transform = `translate3d(${x}px,${y}px,0)`;
  };
  addEventListener('resize', () => { world.style.transition = 'none'; look(); requestAnimationFrame(() => requestAnimationFrame(() => { world.style.transition = ''; })); });
  world.style.transition = 'none'; look(0); requestAnimationFrame(() => requestAnimationFrame(() => { world.style.transition = ''; }));
  // --- картинки следующих шагов грузим, когда первый экран уже виден
  let loaded; const load = () => (loaded ||= Promise.all([...hero.querySelectorAll('[data-src]')].map((e) => { const s = e.dataset.src; if (e.tagName === 'IMG') { e.src = s; return e.decode().catch(() => { e.src = s.replace('.avif', '.webp'); return e.decode().catch(() => {}); }); } const i = new Image(); i.src = s; e.style.backgroundImage = `url(${s})`; return i.decode().catch(() => {}); })));
  if (document.readyState === 'complete') load(); else addEventListener('load', load);
  // --- вода: лист 4×6 кадров
  const waters = [...hero.querySelectorAll('.water')]; let run = false, fr = 0;
  setInterval(() => { if (calm && fr) return; if (!run || document.hidden) return; fr = (fr + 1) % 24; for (const e of waters) e.style.backgroundPosition = `${((fr % 4) / 3) * 100}% ${(Math.floor(fr / 4) / 5) * 100}%`; }, 110);
  new IntersectionObserver(([e]) => { run = e.isIntersecting; }).observe(hero);
  // --- звук только по кнопке
  const sbtn = $('.snd'); let on = false; const au = {};
  const play = (n) => { if (!on) return; const a = (au[n] ||= new Audio(`snd/${n}.mp3`)); a.currentTime = 0; a.volume = 0.6; a.play().catch(() => {}); };
  sbtn.addEventListener('click', () => { on = !on; sbtn.setAttribute('aria-pressed', on); play('star'); });
  // --- стрелки
  const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  let left = [], wave = 0, cols = 0, rows = 0, busy = false, hint = 0;
  const say = (s) => { msg.textContent = s; };
  const block = (a) => { let [x, y] = a.p[a.p.length - 1]; const [dx, dy] = D[a.d]; for (let n = 0; ; n++) { x += dx; y += dy; if (x < 0 || y < 0 || x >= cols || y >= rows) return -1; if (left.some((b) => b !== a && b.p.some((c) => c[0] === x && c[1] === y))) return n; } };
  const draw = (a, s) => { let d = '', acc = 0; const to = s + a.len;
    for (let i = 1; i < a.line.length; i++) { const [x0, y0] = a.line[i - 1], [x1, y1] = a.line[i], l = Math.hypot(x1 - x0, y1 - y0), b = acc + l;
      if (b > s && acc < to) { const p = Math.max(0, (s - acc) / l), q = Math.min(1, (to - acc) / l); if (!d) d = `M${x0 + (x1 - x0) * p} ${y0 + (y1 - y0) * p}`; a.tip = [x0 + (x1 - x0) * q, y0 + (y1 - y0) * q]; d += `L${a.tip[0]} ${a.tip[1]}`; }
      acc = b; }
    a.body.forEach((e) => e.setAttribute('d', d)); a.head.setAttribute('transform', `translate(${a.tip[0]} ${a.tip[1]}) rotate(${a.ang})`); };
  const run1 = (a, dist, ms, ease, done) => { if (calm) return done(); let t0 = 0; const f = (t) => { t0 ||= t; const k = Math.min(1, (t - t0) / ms); draw(a, dist * ease(k)); k < 1 ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); };
  const nudge = () => { clearTimeout(hint); hint = setTimeout(() => { const a = left.find((b) => block(b) < 0); if (a && !busy) a.g.classList.add('tip'); }, wave ? 5000 : 3000); };
  const tap = (a) => { if (a.busy || busy) return; const n = block(a); left.forEach((b) => b.g.classList.remove('tip')); nudge();
    if (n < 0) { a.busy = true; left = left.filter((b) => b !== a); a.g.setAttribute('tabindex', '-1'); a.g.style.pointerEvents = 'none'; play('whoosh'); if (!left.length) win(); else say(T.task[wave]); run1(a, U * 26, 850, (k) => k * k, () => a.g.remove()); }
    else { a.busy = true; say(T.stuck); play('bump'); run1(a, n * U + 12, 320, (k) => Math.sin(k * Math.PI), () => { draw(a, 0); a.busy = false; }); } };
  const board = (i) => { wave = i; const L = WAVES[i]; cols = L.w; rows = L.h; svg.replaceChildren(); svg.setAttribute('viewBox', `-14 -14 ${cols * U + 28} ${rows * U + 28}`); svg.setAttribute('aria-label', T.board);
    el('rect', { x: -12, y: -12, width: cols * U + 24, height: rows * U + 24, rx: 24, class: 'plate' }, svg);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) el('circle', { cx: (x + 0.5) * U, cy: (y + 0.5) * U, r: 2.5, fill: 'rgba(255,255,255,.45)' }, svg);
    left = L.a.map((o) => { const a = { ...o }, [m, dk, lt] = COL[o.c], q = o.p.map(([x, y]) => [(x + 0.5) * U, (y + 0.5) * U]), e = q[q.length - 1], [dx, dy] = D[o.d];
      a.len = (q.length - 1) * U + 4; a.line = [...q, [e[0] + dx * U * 40, e[1] + dy * U * 40]]; a.ang = { R: 0, D: 90, L: 180, U: 270 }[o.d]; a.g = el('g', { role: 'button', tabindex: 0, 'aria-label': T.dir[o.d] }, svg);
      const S = (c, w, y, op = 1) => el('path', { fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', transform: `translate(0 ${y})`, opacity: op }, a.g);
      a.body = [S('#000', 27, 6, 0.35), S(OUT, 26, 2), S(dk, 20, 2), S(m, 16, -1), S(lt, 6, -4, 0.8), S('#fff', 2.4, -6, 0.75)];
      a.head = el('g', {}, a.g); const H0 = 'M-7 -18Q11 -9 25 0Q11 9 -7 18Q-1 0 -7 -18Z'; el('path', { d: H0, fill: OUT, stroke: OUT, 'stroke-width': 7, 'stroke-linejoin': 'round' }, a.head); el('path', { d: H0, fill: m }, a.head); el('path', { d: 'M-1 -10L13 -3', stroke: '#fff', 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: 0.8 }, a.head);
      const hit = S('transparent', 52, 0); hit.setAttribute('class', 'hit'); a.body.push(hit); draw(a, 0);
      a.g.addEventListener('click', () => tap(a)); a.g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tap(a); } }); return a; });
    svg.classList.remove('gone'); say(T.task[i]); nudge(); };
  // --- победа: звезда, волна света, кусок поместья оживает
  const stage = (n) => { hero.classList.remove('s1', 's2', 's3', 's4'); if (n) hero.classList.add('s' + n); };
  const reveal = async (i) => { pips[i].classList.add('on'); play('star'); await wait(150);
    const [fx, fy] = SPOT[i], w = 0.62; Object.assign(ring.style, { width: w * 100 + '%', height: w * RATIO * 100 + '%', left: (fx - w / 2) * 100 + '%', top: (fy - (w * RATIO) / 2) * 100 + '%' }); ring.classList.remove('go'); void ring.offsetWidth; ring.classList.add('go');
    stage(i + 1); play('build'); say(T.done[i]); };
  const win = async (auto) => { busy = true; clearTimeout(hint); await wait(auto ? 0 : 420); svg.classList.add('gone'); await load(); look(wave, true); await reveal(wave); await wait(auto ? 1700 : 2100);
    if (wave < 2) { look(wave + 1, !!auto); if (auto) { wave++; await wait(900); return win(true); } await wait(500); busy = false; return board(wave + 1); }
    look(3, true); stage(4); say(T.eve); play('complete'); await wait(6200); hero.classList.add('end'); say(T.mill); skip.textContent = T.again; skip.hidden = false; busy = false; done = true; };
  let done = false;
  // у мельницы: руины и «такой она станет» сменяют друг друга вместе с подписью
  setInterval(() => { if (!done || document.hidden) return; const d = hero.classList.toggle('dream'); say(d ? T.dream : T.mill); }, 4200);
  skip.addEventListener('click', () => { if (busy) return; if (done) { done = false; hero.classList.remove('end', 'dream'); stage(0); pips.forEach((p) => p.classList.remove('on')); look(0, false); skip.textContent = T.show; return board(0); } skip.hidden = true; busy = true; svg.classList.add('gone'); left = []; win(true); });
  // меню языков закрывается нажатием мимо и клавишей Esc
  const menu = $('.langs'); addEventListener('pointerdown', (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  menu.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.firstElementChild.focus(); } });
  board(0);
  if (new URLSearchParams(location.search).has('test')) window.__try = { left: () => left.length, wave: () => wave, busy: () => busy, done: () => done, tap: (i) => tap(left[i]), step: () => { const a = left.find((b) => !b.busy && block(b) < 0); if (a) tap(a); return !!a; } };
})();
