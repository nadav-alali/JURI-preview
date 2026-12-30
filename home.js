/* The home page: the pile that becomes a file, one screen sliding over the other, and a few things that answer when they are pressed.
   Without this file every message is on the page in its final state. For visitors who asked for less motion nothing flies: the same steps fade. */
(() => {
  'use strict';
  const all = (q, el = document) => [...el.querySelectorAll(q)];
  const one = (q, el = document) => el.querySelector(q);
  /* Turning the phone changes which page fits: scenes that fill the screen when it is upright, a plain page when it lies on its side.
     The page is loaded again at the same section, unless a form is open. */
  const parts = all('main > section'), upright = innerHeight > 480;
  if (history.state && 'part' in history.state) {
    const part = parts[history.state.part], back = () => part.scrollIntoView({ behavior: 'instant' });
    back();
    addEventListener('load', () => { back(); history.replaceState(null, ''); setTimeout(() => { history.scrollRestoration = 'auto'; }, 1000); }, { once: true });
  }
  let across = innerWidth, part = 0, still;
  addEventListener('scroll', () => {
    clearTimeout(still);
    still = setTimeout(() => { if (innerWidth === across) part = Math.max(0, parts.findLastIndex((s) => s.getBoundingClientRect().top < innerHeight / 2)); }, 120);
  }, { passive: true });
  addEventListener('resize', () => {
    if (innerWidth === across) return;
    if (innerHeight > 480 === upright || one('dialog[open]')) { across = innerWidth; return; }
    history.scrollRestoration = 'manual';
    history.replaceState({ part }, '');
    location.reload();
  });

  const root = document.documentElement.classList, live = root.contains('live'), calm = root.contains('calm'), rtl = document.documentElement.dir === 'rtl';
  const between = (a, b, t) => a + (b - a) * t, limit = (v) => Math.min(1, Math.max(0, v)), ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  const wait = (ms) => new Promise((done) => { setTimeout(done, live ? ms : 0); });
  /* Runs once, when most of the element is on the screen and the screen above has moved away. */
  const onView = (el, run, share = 0.55) => {
    const seen = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { seen.disconnect(); run(); } }, { threshold: share });
    seen.observe(el);
  };

  /* ---------------------------------------------------------------- The pile, the order, the file */
  const story = one('.story'), stage = one('.pin', story), heap = one('.heap'), sheets = all('.sheet'), gaps = all('.gap'), back = one('.back'), lid = one('.lid'), cover = one('.lid > div');
  let place = [], file = null, view = innerHeight, bar = 72;
  const measure = () => {
    /* A phone shows ten papers in larger rows; the others slip away under the edge. */
    const small = innerWidth <= 900, COLS = small ? 4 : 5, EMPTY = small ? [5, 10] : [6, 12, 18], kept = small ? sheets.slice(-10) : sheets, cells = kept.length + EMPTY.length;
    const W = heap.clientWidth, H = heap.clientHeight, side = parseFloat(getComputedStyle(one('.beats')).paddingLeft);
    let x0, x1, y0, y1;
    const seen = Math.min(H, Math.max(view - bar, 460)), under = all('.beat').map((b) => b.offsetTop + b.offsetHeight);
    if (small) [x0, x1, y0, y1] = [side, W - side, under[1] + 22, seen - 18];
    else [x0, x1, y0, y1] = rtl ? [side, W * 0.46, 34, H - 34] : [W * 0.54, W - side, 34, H - 34];
    const rows = Math.ceil(cells / COLS), wide = (x1 - x0) / COLS, high = Math.min((y1 - y0) / rows, wide * 1.46), top = (y0 + y1 - high * rows) / 2;
    const cell = (n) => { const c = n % COLS; return [x0 + (rtl ? COLS - c - 0.5 : c + 0.5) * wide, top + (Math.floor(n / COLS) + 0.5) * high]; };
    const f0 = small ? under[2] + 14 : y0, fh = Math.min((y1 - f0) * 0.96, (x1 - x0) * 0.86 * 1.34), fw = fh / 1.34, cx = (x0 + x1) / 2, cy = (f0 + y1) / 2;
    const free = Array.from({ length: cells }, (_, n) => n).filter((n) => !EMPTY.includes(n));
    const tops = sheets.map((s) => s.offsetTop), high0 = Math.min(...tops), low0 = Math.max(...tops);
    place = sheets.map((s, n) => {
      const spare = sheets.length - kept.length, i = Math.max(0, n - spare), w = s.offsetWidth, h = s.offsetHeight, x = s.offsetLeft, y = s.offsetTop, turn = parseFloat(getComputedStyle(s).rotate) || 0, [gx, gy] = cell(free[(i * 7) % free.length]);
      /* On a phone the pile fills the room under the buttons, whatever its height, and never reaches the words. */
      const lean = Math.abs(turn) * Math.PI / 180, half = (h * Math.cos(lean) + w * Math.sin(lean)) / 2, share = (y - high0) / (low0 - high0 || 1), start = under[0] + 16 + half;
      const drop = small ? start + share * Math.max(0, H + 14 - start) - y : 0;
      const small2 = Math.min(wide * 0.84 / w, high * 0.88 / h), full = Math.min(fw * 0.9 / w, fh * 0.92 / h), odd = ((i * 37) % 11) / 11 - 0.5;
      s.style.setProperty('--tick', 1 / small2 * (small ? 0.72 : 1));
      s.style.setProperty('--k', free[(i * 7) % free.length]);
      if (n < spare) return { s, turn, gone: true, late: n / spare, pile: [0, drop, 1, turn], grid: [0, drop + h * 1.5, 1, turn], stack: [0, drop + h * 1.5, 1, turn] };
      return { s, turn, late: ((i * 7) % free.length) / free.length, pile: [0, drop, 1, turn], grid: [gx - x, gy - y, small2, 0], stack: [cx + odd * 12 + (rtl ? -6 : 6) - x, cy + odd * 8 - y, full, odd * 3.4] };
    });
    heap.style.setProperty('--under', `${under[0]}px`);
    gaps.forEach((g, i) => { g.hidden = i >= EMPTY.length; if (g.hidden) return; const [x, y] = cell(EMPTY[i]), w = wide * 0.74, h = high * 0.84; g.style.cssText = `width:${w}px;height:${h}px;left:${x - w / 2}px;top:${y - h / 2}px`; });
    file = [cx - fw / 2, cy - fh / 2];
    [back, lid].forEach((b) => { b.style.width = `${fw}px`; b.style.height = `${fh}px`; });
    lid.style.setProperty('--fw', `${fw}px`);
  };
  const draw = (p) => {
    place.forEach(({ s, late, pile, grid, stack, gone }) => {
      let a = ease(limit((p - 0.06 - late * 0.14) / 0.2)), b = ease(limit((p - 0.56 - late * 0.1) / 0.17));
      /* Less motion: a paper fades out where it was and fades in where it belongs. */
      if (calm) { s.style.opacity = gone ? 1 - a : Math.abs((1 - 2 * a) * (1 - 2 * b)); a = Math.round(a); b = Math.round(b); }
      const v = pile.map((n, k) => between(between(n, grid[k], a), stack[k], b)), lift = Math.sin(a * Math.PI) * -46 * (1 - b);
      s.style.transform = `translate(${v[0].toFixed(1)}px,${(v[1] + lift).toFixed(1)}px) rotate(${v[3].toFixed(2)}deg) scale(${v[2].toFixed(4)})`;
    });
    const up = ease(limit((p - 0.56) / 0.16)), shut = ease(limit((p - 0.8) / 0.13));
    back.style.opacity = up;
    back.style.transform = `translate(${file[0]}px,${file[1] + (1 - up) * (calm ? 0 : 90)}px)`;
    lid.style.opacity = calm ? shut : limit(shut * 6);
    lid.style.visibility = shut > 0 ? 'visible' : 'hidden';
    lid.style.transform = `translate(${file[0]}px,${file[1]}px)`;
    cover.style.transform = calm ? 'none' : `rotateY(${(rtl ? 1 : -1) * (1 - shut) * 88}deg)`;
    story.classList.toggle('tidy', p > 0.36 && p < 0.57);
    story.dataset.beat = p < 0.16 ? 0 : p < 0.62 ? 1 : 2;
  };

  /* ---------------------------------------------------------------- One screen over the other */
  const panels = all('.panel').map((el) => ({ el, pin: one('.pin', el) }));
  let now = 0, aim = 0, asked = false, last = 0;
  const span = () => (story.offsetHeight - 2 * view) * 0.95;
  const read = () => {
    aim = limit((scrollY - story.offsetTop) / span());
    panels.forEach((p, i) => {
      const next = panels[i + 1];
      if (next) p.pin.style.setProperty('--q', limit(1 - (next.el.getBoundingClientRect().top - bar) / (innerHeight - bar)).toFixed(3));
    });
  };
  const step = (time) => {
    const passed = Math.min(64, time - last || 16);
    last = time;
    now = Math.abs(aim - now) < 0.0004 ? aim : between(now, aim, 1 - Math.exp(-passed / 110));
    draw(now);
    if (now !== aim) requestAnimationFrame(step); else { asked = false; last = 0; }
  };
  const move = () => { read(); if (!asked) { asked = true; requestAnimationFrame(step); } };
  const size = () => {
    bar = one('.top').offsetHeight;
    view = innerHeight;
    /* The first pinned screen on a phone is as high as the window without the browser's bars: it stays under the menu all the same. */
    panels.forEach(({ el, pin }) => pin.style.setProperty('--top', `${Math.min(bar, view - (el === story && innerWidth <= 900 ? Math.max(460, view - bar) : pin.offsetHeight))}px`));
    sheets.forEach((s) => { s.style.transform = s.style.rotate = ''; });
    measure();
    sheets.forEach((s) => { s.style.rotate = 'none'; });
    read();
    draw(now);
    story.classList.add('set');
    if (!story.matches('.fell')) wait(2800).then(() => story.classList.add('fell'));
  };
  if (live) {
    size();
    document.fonts.ready.then(size);
    addEventListener('scroll', move, { passive: true });
    let wide = innerWidth, tall = innerHeight;
    addEventListener('resize', () => { if (innerWidth !== wide || Math.abs(innerHeight - tall) > 120 || innerWidth > 900) { wide = innerWidth; tall = innerHeight; size(); move(); } });
    move();
    /* A key press never leaves the focus on a screen that another one covers. */
    addEventListener('focusin', (e) => {
      const p = panels.find(({ el }) => el.contains(e.target));
      if (!p || p.el === story) return;
      const free = p.el.offsetTop - Math.min(bar, innerHeight - p.pin.offsetHeight), covered = Number(p.pin.style.getPropertyValue('--q')) > 0.04;
      if (covered || (p.pin.offsetHeight <= innerHeight - bar && p.pin.getBoundingClientRect().top > bar + 4)) scrollTo({ top: free, behavior: 'instant' });
    });
    one('[data-next]').addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: story.offsetTop + span() * 0.47, behavior: calm ? 'instant' : 'smooth' }); });

    /* The pile gives way to the pointer, and a pressed paper jumps. */
    const inner = sheets.map((s) => s.firstElementChild);
    stage.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || now > 0.05) return;
      sheets.forEach((s, i) => {
        const r = s.getBoundingClientRect(), dx = r.left + r.width / 2 - e.clientX, dy = r.top + r.height / 2 - e.clientY, far = Math.hypot(dx, dy) || 1, push = Math.max(0, 1 - far / 230) * 30;
        const t = place[i].turn * -Math.PI / 180, x = dx / far * push, y = dy / far * push;
        inner[i].style.translate = push ? `${(x * Math.cos(t) - y * Math.sin(t)).toFixed(1)}px ${(x * Math.sin(t) + y * Math.cos(t)).toFixed(1)}px` : '';
      });
    });
    stage.addEventListener('pointerleave', () => inner.forEach((s) => { s.style.translate = ''; }));
    /* Under a finger there is no pointer to give way to: the papers around the pressed one spring aside. */
    stage.addEventListener('click', (e) => {
      if (calm || now > 0.05 || e.pointerType === 'mouse' || !e.target.closest('.sheet')) return;
      sheets.forEach((s, i) => {
        const r = s.getBoundingClientRect(), dx = r.left + r.width / 2 - e.clientX, dy = r.top + r.height / 2 - e.clientY, far = Math.hypot(dx, dy) || 1, push = Math.max(0, 1 - far / 240) * 46, t = place[i].turn * -Math.PI / 180, x = dx / far * push, y = dy / far * push;
        if (push > 1 && !s.contains(e.target)) inner[i].animate([{ translate: '0 0' }, { translate: `${x * Math.cos(t) - y * Math.sin(t)}px ${x * Math.sin(t) + y * Math.cos(t)}px`, offset: 0.35 }, { translate: '0 0' }], { duration: 720, easing: 'cubic-bezier(.2,.8,.3,1)' });
      });
    });
    sheets.forEach((s, i) => s.addEventListener('click', () => {
      if (now < 0.05 && !calm) inner[i].animate([{ translate: '0 0', rotate: '0deg' }, { translate: '0 -130px', rotate: `${i % 2 ? 24 : -24}deg`, offset: 0.4, easing: 'ease-in' }, { translate: '0 0', rotate: '0deg' }], { duration: 760, easing: 'cubic-bezier(.2,.7,.4,1)' });
    }));
  }

  /* ---------------------------------------------------------------- Your desk, Juri's desk */
  const split = one('.split'), turns = all('.switch button', split), chores = all('.his li', split), mine = one('.mine ul', split);
  const spread = () => {
    const small = innerWidth <= 900, to = mine.getBoundingClientRect(), k = one('.pin', split).getBoundingClientRect().width / one('.pin', split).offsetWidth || 1;
    const home = one('.his ul', split).getBoundingClientRect();
    chores.forEach((li, i) => {
      const w = li.offsetWidth, x = (small ? [0, 0.7, 0.2, 1, 0.45] : [0.02, 0.3, 0.08, 0.34, 0.12])[i], y = (small ? [0.11, 0.305, 0.5, 0.695, 0.89] : [0.05, 0.25, 0.46, 0.66, 0.86])[i], text = one('span', li), gap = rtl ? w - text.offsetLeft - text.offsetWidth : text.offsetLeft;
      const free = Math.max(0, to.width / k - text.offsetWidth), goal = (to.left - home.left) / k + (rtl ? to.width / k - text.offsetWidth - free * x : free * x), here = li.offsetLeft - one('.his ul', split).offsetLeft + (rtl ? w - gap - text.offsetWidth : gap);
      li.style.setProperty('--dx', `${goal - here}px`);
      li.style.setProperty('--dy', `${(to.top - home.top) / k + to.height / k * y - (li.offsetTop - one('.his ul', split).offsetTop) - li.offsetHeight / 2}px`);
      li.style.setProperty('--tr', `${[-5, 4, -3, 6, -4][i] * (small ? 0.35 : 1)}deg`);
    });
  };
  let chosen = false;
  one('.switch', split).hidden = false;
  const give = (w) => { spread(); if (calm && split.dataset.with !== w) chores.forEach((li) => li.animate([{ opacity: 0 }, { opacity: 1 }], 600)); split.dataset.with = w; turns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.with === w))); };
  turns.forEach((b) => b.addEventListener('click', () => { chosen = true; give(b.dataset.with); }));
  if (live) {
    give('0');
    addEventListener('resize', spread);
    document.fonts.ready.then(spread);
    const pass = async () => { if (chosen) return; chosen = true; spread(); await wait(innerWidth <= 900 ? 850 : 1300); if (split.dataset.with === '0') give('1'); };
    onView(one('.mine'), pass, innerWidth <= 900 ? 0.65 : 0.8);
    onView(one('.his'), pass, 0.4);
  }

  /* ---------------------------------------------------------------- Less motion was asked for: the visitor may still play the rest */
  const play = one('[data-play-all]');
  if (calm) {
    play.hidden = false;
    play.addEventListener('click', () => { location.search = '?motion'; });
  }

  /* ---------------------------------------------------------------- What is missing, one line after the other */
  const list = one('.sheet-list ul');
  if (live) {
    list.classList.add('wait');
    onView(list, async () => { for (const li of list.children) { await wait(innerWidth <= 900 ? 230 : 330); li.classList.add('seen'); } }, innerWidth <= 900 ? 0.4 : 0.55);
  }

  /* ---------------------------------------------------------------- The names */
  const letter = one('.solo'), hide = one('button', letter), says2 = JSON.parse(hide.dataset.labels);
  /* The covered letter is shorter: its paper keeps the height, so that the button stays under the finger. */
  const slip = one('.slip', letter);
  addEventListener('resize', () => { slip.style.minHeight = ''; });
  const mask = (on) => { slip.style.minHeight = `${slip.offsetHeight}px`; letter.dataset.step = Number(on); hide.textContent = says2[Number(on)]; };
  hide.hidden = false;
  hide.addEventListener('click', () => { letter.dataset.used = '1'; mask(letter.dataset.step === '0'); });
  if (live) {
    mask(false);
    onView(letter, async () => { await wait(1200); if (!letter.dataset.used) mask(true); });
    /* The people arrive one after the other where they stand one under the other. */
    const team = one('.science ul');
    if (innerWidth <= 900) { team.classList.add('soon'); onView(team, () => team.classList.remove('soon'), 0.25); }
    const brain = one('.rest');
    brain.classList.add('wait');
    onView(brain, () => { brain.classList.remove('wait'); brain.classList.add('go'); }, innerWidth <= 900 ? 0.02 : 0.3);
  }
})();
