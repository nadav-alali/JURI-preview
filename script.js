/* The page reads without this file. With it the three small demos answer and the brain is typed out. */
(() => {
  'use strict';
  const all = (q, el = document) => [...el.querySelectorAll(q)];
  const one = (q, el = document) => el.querySelector(q);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');

  /* 2. The brain: each half is one folded line, and the text is typed along it. */
  const box = one('.brain'), canvas = one('canvas', box), pen = canvas.getContext('2d');
  const CELL = 0.8, BASE = 3.7, WIDTH = 890;
  const glyphs = all('.tape', box).map((path) => {
    const text = path.dataset.text, numbers = path.getAttribute('d').match(/-?(?:\d+\.?\d*|\.\d+)/g).map(Number);
    const at = [[numbers[0], numbers[1]]], length = [0];
    for (let i = 2; i < numbers.length; i += 2) {
      const [x, y] = at[at.length - 1];
      at.push([x + numbers[i], y + numbers[i + 1]]);
    }
    at.push(at[0]);
    for (let i = 1; i < at.length; i++) length.push(length[i - 1] + Math.hypot(at[i][0] - at[i - 1][0], at[i][1] - at[i - 1][1]));
    const total = length[length.length - 1], cell = total / text.length;
    const point = (s) => {
      s = (s + total) % total;
      let low = 0, high = length.length - 1;
      while (high - low > 1) { const mid = (low + high) >> 1; if (length[mid] <= s) low = mid; else high = mid; }
      const f = (s - length[low]) / (length[high] - length[low] || 1);
      return [at[low][0] + (at[high][0] - at[low][0]) * f, at[low][1] + (at[high][1] - at[low][1]) * f];
    };
    /* A letter's place is worked out when it is first typed, not for all of them at once. */
    const letters = [...text], ready = [];
    const glyph = (i) => {
      if (ready[i]) return ready[i];
      const s = (i + 0.5) * cell, a = point(s - cell * CELL), b = point(s + cell * CELL), p = point(s);
      const turn = Math.atan2(b[1] - a[1], b[0] - a[0]);
      return (ready[i] = [letters[i], p[0], p[1], Math.cos(turn), Math.sin(turn)]);
    };
    return { count: letters.length, glyph };
  });
  let done = 0;
  const type = (from, to) => {
    const k = canvas.width / WIDTH;
    pen.font = '700 11.4px Cousine, monospace';
    pen.textAlign = 'center';
    pen.fillStyle = '#230c14';
    for (const half of glyphs) {
      for (let i = Math.floor(from * half.count); i < Math.floor(to * half.count); i++) {
        const [letter, x, y, c, s] = half.glyph(i);
        if (letter === ' ') continue;
        pen.setTransform(c * k, s * k, -s * k, c * k, x * k, y * k);
        pen.fillText(letter, 0, BASE);
      }
    }
  };
  const size = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2.5), width = Math.round(box.clientWidth * ratio);
    if (!width || width === canvas.width) return;
    canvas.width = width;
    canvas.height = Math.round(box.clientHeight * ratio);
    type(0, done);
  };

  const facts = all('.chip');
  const follow = (n) => {
    facts.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.fact === n)));
    all('.fact, .link, .read').forEach((el) => el.classList.toggle('on', el.dataset.fact === n));
  };
  facts.forEach((b) => b.addEventListener('click', () => follow(b.dataset.fact)));
  one('.read').classList.add('on');

  document.fonts.load('700 11px Cousine', 'aא').finally(() => {
    size();
    new ResizeObserver(size).observe(box);
    const seen = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { seen.disconnect(); start(); }
    }, { threshold: 0.2 });
    seen.observe(box);
  });
  const start = () => {
    if (still) { done = 1; type(0, 1); follow('0'); return; }
    /* About a second and a half; a slow phone gets smaller steps, and a tap or a key comes first. */
    let last = performance.now(), share = 0.012, resume = 0;
    const rest = () => { resume = performance.now() + 300; };
    ['pointerdown', 'keydown'].forEach((e) => addEventListener(e, rest, { passive: true }));
    const step = (now) => {
      if (now < resume) { last = now; requestAnimationFrame(step); return; }
      share = now - last > 45 ? Math.max(0.006, share * 0.7) : Math.min(0.02, share * 1.05);
      last = now;
      const next = Math.min(1, done + share);
      type(done, next);
      done = next;
      if (done < 1) requestAnimationFrame(step); else if (!one('.fact.on')) follow('0');
    };
    requestAnimationFrame(step);
  };

  /* 3. You decide. What the two routes answer was recorded from Juri's rule engine, not worked out here. */
  const decide = one('.decide'), state = (route, value) => { one(`[data-route=${route}]`).dataset.state = value; };
  const ask = (n, move = true) => {
    all('.q', decide).forEach((q) => { q.hidden = q.dataset.q !== String(n); });
    if (move) one(`[data-q="${n}"] h3`).focus({ preventScroll: true });
  };
  const answer = {
    1933: () => date('1933'),
    1934: () => date('1934'),
    loss: () => { state('r116', 'out'); state('r15', 'met'); ask(3); },
    route: () => { state('r15', 'ok'); ask(4); },
    again: () => { date(''); ask(1); },
  };
  const date = (year) => {
    all('[data-had]', decide).forEach((s) => { s.hidden = s.dataset.had !== year; });
    all('figure', decide).forEach((f) => f.classList.toggle('off', Boolean(year) && f.dataset.side !== year));
    state('r116', year ? 'open' : 'hold');
    state('r15', year ? 'open' : 'hold');
    if (year) ask(2);
  };
  decide.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) answer[b.dataset.a](); });

  /* 1. The pile. Sorted, every paper lies with its person, and every place answers with the next step. */
  const desk = one('.desk'), sort = one('.sort'), note = (k) => one(`[data-note=${k}]`, desk), slots = all('.slot');
  const summary = note('sorted').innerHTML;
  const lay = (sorted) => {
    all('.pp', desk).forEach((p) => {
      if (!sorted) { p.style.translate = p.style.rotate = p.style.scale = ''; return; }
      const area = one('.pile', desk).getBoundingClientRect(), to = one(`.slot[data-pp="${p.dataset.pp}"]`).getBoundingClientRect();
      p.style.translate = `${to.left + to.width / 2 - area.left - p.offsetLeft}px ${to.top + to.height / 2 - area.top - p.offsetTop}px`;
      p.style.rotate = '0deg';
      p.style.scale = to.width / p.offsetWidth;
    });
  };
  const pick = (slot) => {
    slots.forEach((s) => s.setAttribute('aria-pressed', String(s === slot)));
    if (!slot) { note('sorted').innerHTML = summary; return; }
    const name = document.createElement('b'), next = document.createElement('i');
    name.textContent = one('.vh', slot).textContent.split('. ')[0];
    next.textContent = slot.dataset.more;
    note('sorted').replaceChildren(name, next);
  };
  sort.hidden = false;
  sort.addEventListener('click', () => {
    const sorted = desk.dataset.state === 'pile';
    lay(sorted);
    desk.dataset.state = sorted ? 'sorted' : 'pile';
    note('pile').hidden = sorted;
    note('sorted').hidden = !sorted;
    pick(null);
    sort.textContent = sorted ? sort.dataset.on : sort.dataset.off;
  });
  slots.forEach((s) => s.addEventListener('click', () => pick(s)));
  addEventListener('resize', () => { if (desk.dataset.state === 'sorted') lay(true); });

  /* Copying the address, for people whose browser has no mail program. */
  const copy = one('.copy'), said = one('#copied');
  if (navigator.clipboard) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(copy.dataset.copy); said.textContent = copy.dataset.done; } catch { said.textContent = copy.dataset.failed; }
      setTimeout(() => { said.textContent = ''; }, 4000);
    });
  }
})();
