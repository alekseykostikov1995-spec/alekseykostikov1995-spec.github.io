// Шторка «до / после»: тянется пальцем, мышью или стрелками клавиатуры
(() => {
  const box = document.querySelector('.estate'), r = box.querySelector('input');
  let raf = 0;
  const set = (v) => { box.style.setProperty('--cut', v + '%'); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };
  r.addEventListener('input', () => { stop(); set(r.value); });
  const at = (e) => { stop(); const b = box.getBoundingClientRect(); const v = Math.max(0, Math.min(100, ((e.clientX - b.left) / b.width) * 100)); r.value = v; set(v); };
  r.addEventListener('pointerdown', at);
  r.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') at(e); });
  const END = 62;
  if (calm) { r.value = END; set(END); return; }
  set(6); r.value = 6;
  const go = () => { let t0 = 0; const f = (t) => { t0 ||= t; const k = Math.min(1, (t - t0) / 2200), v = 6 + (END - 6) * (1 - Math.pow(1 - k, 3)); r.value = v; set(v); raf = k < 1 ? requestAnimationFrame(f) : 0; }; raf = requestAnimationFrame(f); };
  Promise.all([...box.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))).then(() => setTimeout(go, 400));
})();

// Маленький уровень: стрелка улетает, если до края поля путь свободен
(() => {
  const W = 7, H = 8, U = 60, NS = 'http://www.w3.org/2000/svg';
  const LEVEL = [{"d":"D","c":"r","p":[[6,1],[6,0],[5,0],[5,1]]},{"d":"D","c":"b","p":[[4,3],[5,3],[5,4],[5,5]]},{"d":"D","c":"g","p":[[3,2],[4,2],[5,2],[6,2],[6,3]]},{"d":"U","c":"y","p":[[1,6],[1,7],[0,7],[0,6],[0,5]]},{"d":"D","c":"r","p":[[3,4],[3,5],[3,6]]},{"d":"U","c":"b","p":[[2,7],[2,6],[2,5],[1,5],[1,4],[1,3]]},{"d":"U","c":"g","p":[[2,4],[2,3],[2,2]]},{"d":"L","c":"y","p":[[4,0],[4,1],[3,1]]},{"d":"L","c":"r","p":[[2,1],[1,1]]},{"d":"U","c":"b","p":[[0,4],[0,3],[0,2],[0,1],[0,0]]},{"d":"R","c":"g","p":[[3,7],[4,7]]},{"d":"D","c":"y","p":[[4,5],[4,6],[5,6],[5,7]]},{"d":"D","c":"r","p":[[6,4],[6,5],[6,6]]}];
  const COL = { r: ['#E5383B', '#8E1620', '#FF9A8F'], b: ['#2F8BEF', '#124A96', '#9FD2FF'], g: ['#2FA84F', '#12592A', '#A3EBA8'], y: ['#F5AE2B', '#97590A', '#FFE59A'] };
  const D = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] }, OUT = '#24170F';
  const root = document.querySelector('.try'), svg = root.querySelector('svg'), msg = root.querySelector('.msg'), again = root.querySelector('.under button'), board = root.querySelector('.board'), T = root.dataset;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const px = ([x, y]) => [(x + 0.5) * U, (y + 0.5) * U];
  let left = [];
  const say = (s) => { msg.textContent = s; };
  const count = () => { const n = left.length, m = n % 10, h = n % 100; const f = m === 1 && h !== 11 ? T.one : m > 1 && m < 5 && (h < 12 || h > 14) ? T.few : T.many; return f.replace('{n}', n); };
  const clear = (a) => { let [x, y] = a.p[a.p.length - 1]; const [dx, dy] = D[a.d]; let n = 0; for (;;) { x += dx; y += dy; if (x < 0 || y < 0 || x >= W || y >= H) return -1; if (left.some((b) => b !== a && b.p.some((c) => c[0] === x && c[1] === y))) return n; n++; } };
  // тело стрелки в сдвиге s: ползёт вперёд по своему следу, как в игре
  const draw = (a, s) => {
    const pts = a.line, L = a.len; let d = '', acc = 0; const from = s, to = s + L;
    for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], l = Math.hypot(x1 - x0, y1 - y0), b = acc + l;
      if (b > from && acc < to) { const p = Math.max(0, (from - acc) / l), q = Math.min(1, (to - acc) / l); if (!d) d = `M${x0 + (x1 - x0) * p} ${y0 + (y1 - y0) * p}`; d += `L${x0 + (x1 - x0) * q} ${y0 + (y1 - y0) * q}`; a.tip = [x0 + (x1 - x0) * q, y0 + (y1 - y0) * q]; }
      acc = b; }
    a.body.forEach((e) => e.setAttribute('d', d));
    a.head.setAttribute('transform', `translate(${a.tip[0]} ${a.tip[1]}) rotate(${a.ang})`);
  };
  const run = (a, dist, ms, ease, done) => { if (calm) { done(); return; } let t0 = 0; const f = (t) => { t0 ||= t; const k = Math.min(1, (t - t0) / ms); draw(a, dist * ease(k)); k < 1 ? requestAnimationFrame(f) : done(); }; requestAnimationFrame(f); };
  const tap = (a) => {
    if (a.busy) return; const n = clear(a);
    if (n < 0) { a.busy = true; left = left.filter((b) => b !== a); a.g.removeAttribute('role'); a.g.setAttribute('tabindex', '-1'); a.g.style.pointerEvents = 'none';
      say(left.length ? count() : T.win); if (!left.length) { again.textContent = T.repair; again.hidden = false; setTimeout(() => { if (!left.length) board.classList.add('won'); }, calm ? 0 : 750); }
      run(a, a.len + U * (W + H), 900, (k) => k * k, () => a.g.remove());
    } else { a.busy = true; say(T.stuck); run(a, n * U + 12, 340, (k) => Math.sin(k * Math.PI), () => { draw(a, 0); a.busy = false; }); }
  };
  const start = () => {
    board.classList.remove('won', 'fixed'); svg.replaceChildren(); again.hidden = true;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) el('circle', { cx: (x + 0.5) * U, cy: (y + 0.5) * U, r: 2.5, fill: '#3b4078' }, svg);
    left = LEVEL.map((o) => {
      const a = { ...o }, [m, dk, lt] = COL[o.c], q = o.p.map(px), e = q[q.length - 1], [dx, dy] = D[o.d];
      a.len = (q.length - 1) * U + 4; a.line = [...q, [e[0] + dx * U * 40, e[1] + dy * U * 40]]; a.ang = { R: 0, D: 90, L: 180, U: 270 }[o.d];
      a.g = el('g', { role: 'button', tabindex: 0, 'aria-label': T[o.d.toLowerCase() + 'w'] }, svg);
      const S = (c, w, y, op = 1) => el('path', { fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', transform: `translate(0 ${y})`, opacity: op }, a.g);
      a.body = [S('#000', 27, 6, 0.35), S(OUT, 26, 2), S(dk, 20, 2), S(m, 16, -1), S(lt, 6, -4, 0.8), S('#fff', 2.4, -6, 0.75)];
      a.head = el('g', {}, a.g); const H0 = 'M-7 -18Q11 -9 25 0Q11 9 -7 18Q-1 0 -7 -18Z';
      el('path', { d: H0, fill: OUT, stroke: OUT, 'stroke-width': 7, 'stroke-linejoin': 'round' }, a.head); el('path', { d: H0, fill: m }, a.head); el('path', { d: 'M-1 -10L13 -3', stroke: '#fff', 'stroke-width': 2.4, 'stroke-linecap': 'round', opacity: 0.8 }, a.head);
      const hit = S('transparent', 46, 0); hit.setAttribute('class', 'hit'); a.body.push(hit);
      draw(a, 0); a.g.addEventListener('click', () => tap(a)); a.g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(a); } });
      return a;
    });
    say(count());
  };
  // прошёл уровень → три звезды → починил фонтан → можно сыграть ещё раз
  again.addEventListener('click', () => { if (board.classList.contains('fixed')) return start(); board.classList.add('won', 'fixed'); say(T.done); again.textContent = T.again; }); start();
  if (new URLSearchParams(location.search).has('test')) window.__try = { left: () => left.length, step: () => { const a = left.find((b) => !b.busy && clear(b) < 0); if (a) tap(a); return !!a; }, free: () => left.filter((b) => clear(b) < 0).length, tap: (i) => tap(left[i]) };
})();
