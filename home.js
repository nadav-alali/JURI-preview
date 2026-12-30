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

  /* Juri, the robot (robot.js). DOWN is below the edge it looks over; REST is how it stands when it has nothing to do. */
  const robot = (q) => (live && window.Juri ? window.Juri(one(q)) : null), DOWN = { y: 560 }, REST = { y: 0, lx: 80, ly: 524, lh: 0, rx: 226, ry: 470, rh: 0, brow: 0, worry: 0, smile: 1, tilt: 0, gx: 0, gy: 0 };
  const middle = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const blank = (inks) => inks.forEach((i) => { i.style.strokeDashoffset = 1.01; });

  /* ---------------------------------------------------------------- The pile, the order, the file */
  const story = one('.story'), stage = one('.pin', story), heap = one('.heap'), sheets = all('.sheet'), gaps = all('.gap'), back = one('.back'), lid = one('.lid'), cover = one('.lid > div');
  const hero = robot('.heap .juri'), halves = all('.heap .bot'), inks = all('.lid .ink');
  let place = [], file = null, view = innerHeight, bar = 72, spots = [], act = 0, stands = -1, sign = null;
  const measure = () => {
    /* A phone shows ten papers in larger rows; the others slip away under the edge. */
    const small = innerWidth <= 900, COLS = small ? 4 : 5, EMPTY = small ? [5, 10] : [6, 12, 18], kept = small ? sheets.slice(-10) : sheets, cells = kept.length + EMPTY.length;
    const W = heap.clientWidth, H = heap.clientHeight, words = one('.beats').offsetTop, side = parseFloat(getComputedStyle(one('.beats')).paddingLeft);
    let x0, x1, y0, y1;
    const seen = Math.min(H, Math.max(view - bar, 460)), under = all('.beat').map((b) => b.offsetTop + b.offsetHeight);
    /* Where the robot stands on each step, and how large: behind the pile, under the words, behind the finished file. */
    const s0 = small ? Math.min(0.62, Math.max(0.3, (seen - under[0]) / 720)) : Math.min(1.4, Math.max(0.6, Math.min(W * 0.27, H * 0.52) / 400));
    const s1 = small ? (seen - under[1] > 230 ? Math.min(0.42, (seen - under[1]) / 800) : 0) : Math.min(s0, (H - words - under[1] - 10) / 345);
    if (small) [x0, x1, y0, y1] = [side, W - side, under[1] + 22, seen - 18 - 205 * s1];
    else [x0, x1, y0, y1] = rtl ? [side, W * 0.46, 34, H - 34] : [W * 0.54, W - side, 34, H - 34];
    const rows = Math.ceil(cells / COLS), wide = (x1 - x0) / COLS, high = Math.min((y1 - y0) / rows, wide * 1.46), top = (y0 + y1 - high * rows) / 2;
    const cell = (n) => { const c = n % COLS; return [x0 + (rtl ? COLS - c - 0.5 : c + 0.5) * wide, top + (Math.floor(n / COLS) + 0.5) * high]; };
    const f0 = small ? under[2] + 14 : y0, f1 = small ? seen - 18 : y1, s2 = small ? Math.min(0.6, Math.max(0.26, (f1 - f0) / 720)) : Math.min(s0, (f1 - f0) / 740), above = (small ? (f1 - f0 < 200 ? 290 : 326) : 330) * s2;
    const fh = f1 - f0 - above, fw = Math.min((x1 - x0) * 0.86, fh * (small ? 1.56 : 0.98)), cx = (x0 + x1) / 2, cy = f1 - fh / 2;
    spots = [{ x: small ? W / 2 : rtl ? W * 0.285 : W * 0.715, y: small ? under[0] + 12 : H * 0.07, s: s0 },
      { x: small ? W / 2 : rtl ? W * 0.46 + 235 * s1 : W * 0.54 - 235 * s1, y: small ? seen - 222 * s1 : H - 345 * s1, s: s1, off: s1 < (small ? 0.2 : 0.38) },
      { x: cx, y: cy - fh / 2 - above - 10 * s2, s: s2, reach: Math.max(26, 210 - fw / 2 / s2) }];
    const free = Array.from({ length: cells }, (_, n) => n).filter((n) => !EMPTY.includes(n));
    const tops = sheets.map((s) => s.offsetTop), high0 = Math.min(...tops), low0 = Math.max(...tops);
    place = sheets.map((s, n) => {
      const spare = sheets.length - kept.length, i = Math.max(0, n - spare), w = s.offsetWidth, h = s.offsetHeight, x = s.offsetLeft, y = s.offsetTop, turn = parseFloat(getComputedStyle(s).rotate) || 0, [gx, gy] = cell(free[(i * 7) % free.length]);
      /* On a phone the pile fills the room under the buttons, whatever its height, and never reaches the words. */
      const lean = Math.abs(turn) * Math.PI / 180, half = (h * Math.cos(lean) + w * Math.sin(lean)) / 2, share = (y - high0) / (low0 - high0 || 1), start = under[0] + 16 + half + 226 * s0;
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
    lid.classList.toggle('tight', fh < 118);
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
    const beat = p < 0.16 ? 0 : p < 0.62 ? 1 : 2;
    if (story.dataset.beat !== String(beat)) { story.dataset.beat = beat; if (stands >= 0) scene(beat); }
    if (sign && p > 0.92) { const go = sign; sign = null; go(); } else if (p > 0.62 && p < 0.86 && story.matches('.signed')) { story.classList.remove('signed'); scene(2); }
  };
  const stand = (n) => {
    const { x, y, s } = spots[n];
    halves.forEach((b) => { b.style.cssText = `--bx:${x.toFixed(1)}px;--by:${y.toFixed(1)}px;--bw:${(520 * s).toFixed(1)}px;z-index:${n === 2 ? -1 : 9}`; });
  };
  /* The robot ducks, comes up at its next place, and does what the words beside it say. */
  const scene = async (n) => {
    if (!hero) return;
    const me = ++act, gone = () => me !== act;
    hero.stop();
    sign = null;
    halves[1].style.clipPath = '';
    if (stands >= 0) { hero.to(DOWN); await wait(280); if (gone()) return; }
    story.classList.remove('signed');
    blank(inks);
    stands = n;
    stand(n);
    hero.to({ ...REST, ...DOWN }, true);
    if (spots[n].off) return;
    if (calm) halves.forEach((b) => b.animate([{ opacity: 0 }, { opacity: 1 }], 600));
    hero.ahead().to({ y: 0, brow: 0.8 });
    if (n === 0) {
      /* It comes up through the pile: the papers around it jump. */
      if (!calm) sheets.forEach((s, i) => { const [x] = middle(s), [bx] = middle(halves[0]); if (Math.abs(x - bx) < halves[0].clientWidth * 0.55) s.firstElementChild.animate([{ translate: '0 0', rotate: '0deg' }, { translate: `0 ${-14 - (i % 4) * 7}px`, rotate: `${i % 2 ? 4 : -4}deg`, offset: 0.35 }, { translate: '0 0', rotate: '0deg' }], { duration: 620, delay: 60, easing: 'cubic-bezier(.2,.8,.3,1)' }); });
      await wait(520);
      if (!gone() && !calm) await hero.wave(3);
      if (!gone()) hero.to({ ...REST });
    } else if (n === 1) {
      /* Both arms send the papers to their places, then the eyes stop at what is missing. */
      const o = rtl || innerWidth <= 900 ? -1 : 1;
      hero.look(...middle(heap), true).to({ gy: -0.7 });
      await wait(200);
      for (let k = 0; k < 5 && !gone() && !calm; k++) { hero.to(k % 2 ? { lx: 40, ly: 420, rx: 372, ry: 210, tilt: 5 } : { lx: 14, ly: 206, rx: 300, ry: 440, tilt: -5 }); await wait(300); }
      if (gone()) return;
      hero.to({ ...REST, gx: hero.goal.gx, gy: hero.goal.gy, lx: o < 0 ? 6 : 80, ly: o < 0 ? 232 : 524, lh: o < 0 ? -20 : 0 });
      for (const g of gaps) { if (g.hidden || calm) continue; if (gone()) return; hero.look(...middle(g), true).to({ brow: 1 }); await wait(560); }
      if (!gone()) hero.ahead().to({ ...REST, brow: 0 });
    } else {
      hero.to({ gy: 0.8, brow: 0 });
      const go = async () => {
        /* The arms come over the edge of the file, and Juri signs what it has prepared. The line of the decision stays empty. */
        if (!calm) hero.to({ lx: 30, ly: 262, rx: 356, ry: 262 });
        await wait(240);
        if (gone()) return;
        halves[1].style.zIndex = 35;
        halves[1].style.clipPath = 'inset(-60% -60% -40%)';
        if (!calm) halves[1].animate([{ clipPath: 'inset(-60% -60% 33%)' }, { clipPath: 'inset(-60% -60% -40%)' }], { duration: 320, easing: 'ease-out' });
        hero.to({ lx: spots[2].reach, ly: 432 }).look(...middle(one('.sig')), true);
        for (const [k, i] of inks.entries()) { await hero.write(i, [1150, 70, 380][k]); if (gone()) return; }
        story.classList.add('signed');
        hero.ahead().to({ lx: 6, ly: 226, rx: 388, ry: 236, smile: 1.6 }).hop();
        await wait(calm ? 0 : 260);
        if (gone()) return;
        /* The arms go back behind the file, so that nothing lies on what was signed. */
        if (!calm) await halves[1].animate([{ clipPath: 'inset(-60% -60% -40%)' }, { clipPath: 'inset(-60% -60% 33%)' }], { duration: 260, easing: 'ease-in' }).finished;
        if (gone()) return;
        halves[1].style.zIndex = -1;
        halves[1].style.clipPath = '';
        await wait(650);
        if (gone()) return;
        hero.to({ ...REST }).look(...middle(one('.lines i')), true);
        await wait(1000);
        if (!gone()) hero.ahead();
      };
      if (now > 0.92) { await wait(420); if (!gone()) go(); } else sign = go;
    }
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
    stand(Math.max(0, stands));
    if (!story.matches('.fell')) wait(2800).then(() => story.classList.add('fell'));
  };
  if (live) {
    hero?.to({ ...REST, ...DOWN }, true);
    size();
    document.fonts.ready.then(size);
    wait(1900).then(() => { scene(Number(story.dataset.beat)); });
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
  /* The robot at its desk: for every chore a paper comes in, is signed and goes on the finished pile, and the chore gets its tick. */
  const clerk = robot('.busy'), pages = all('.pg', split), ink = pages.map((p) => one('.ink', p));
  let shift = 0;
  const work = async (on) => {
    if (!clerk) return;
    const me = ++shift, gone = () => me !== shift, at = (k, c) => { pages[k].setAttribute('class', `pg ${c}`); };
    clerk.stop();
    blank(ink);
    pages.forEach((p, k) => at(k, 'off'));
    chores.forEach((li) => li.classList.add('todo'));
    /* On an English phone it sits on the edge of its desk, where the papers lie until it takes them. */
    if (!on && innerWidth <= 900 && !rtl) { clerk.to({ ...REST, ...DOWN }); return; }
    if (!on) { clerk.to({ ...REST, worry: 1, smile: -1, lx: 62, ly: 446, lh: -64, rx: 300, ry: 462 }).look(...middle(mine), true); return; }
    clerk.ahead().to({ ...REST, brow: 1, smile: 1.4, lx: 62, ly: 446, lh: -64 });
    await wait(300);
    for (let k = 0; k < pages.length; k++) { if (gone()) return; at(k, 'in'); await wait(70); }
    for (let k = 0; k < pages.length; k++) {
      if (gone()) return;
      at(k, 'on');
      clerk.to({ lx: 104, ly: 452, lh: -58, gx: -0.25, gy: 1, brow: 0, tilt: k % 2 ? 2 : -3 });
      await wait(120);
      if (gone()) return;
      await clerk.write(ink[k], 260);
      if (gone()) return;
      at(k, '');
      chores[k].classList.remove('todo');
      clerk.to({ lx: 56 });
      if (!calm) await wait(40);
    }
    if (!gone()) { clerk.ahead().to({ ...REST, lx: 62, ly: 446, lh: -64, rx: 318, ry: 440, smile: 1.6 }).hop(); await wait(900); if (!gone()) clerk.to({ smile: 1 }); }
  };
  let chosen = false;
  one('.switch', split).hidden = false;
  const give = (w) => { spread(); if (calm && split.dataset.with !== w) chores.forEach((li) => li.animate([{ opacity: 0 }, { opacity: 1 }], 600)); split.dataset.with = w; work(w === '1'); turns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.with === w))); };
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
  const list = one('.sheet-list ul'), peek = robot('.peek');
  if (live) {
    peek?.to({ ...REST, ...DOWN }, true);
    list.classList.add('wait');
    /* The robot looks over the edge of the list and reads it line by line. */
    onView(list, async () => {
      peek?.el.classList.add('up');
      peek?.to({ y: 0, brow: 0.6 });
      await wait(260);
      for (const li of list.children) { await wait(innerWidth <= 900 ? 230 : 330); li.classList.add('seen'); peek?.look(...middle(li), true).to({ brow: li.matches('.miss') ? 1 : 0, smile: li.matches('.miss') ? -0.2 : 1 }); }
      await wait(700);
      peek?.ahead().to({ smile: 1.5, brow: 0 }).hop();
    }, innerWidth <= 900 ? 0.4 : 0.55);
  }

  /* ---------------------------------------------------------------- The names */
  const letter = one('.solo'), hide = one('button', letter), says2 = JSON.parse(hide.dataset.labels);
  /* The covered letter is shorter: its paper keeps the height, so that the button stays under the finger. */
  const slip = one('.slip', letter);
  addEventListener('resize', () => { slip.style.minHeight = ''; });
  /* As long as the names are on the paper, the robot keeps its hands over its eyes. */
  const shy = robot('.shy');
  const cover2 = async (on) => {
    if (!shy) return;
    shy.shut = Number(!on);
    if (on) { shy.to({ lx: 80, ly: 524, rx: 320, ry: 524, lid: 0, brow: 1, smile: 1.5, nod: 0 }); await wait(500); if (shy.shut) return; shy.look(...middle(slip)).to({ brow: 0, smile: 1 }); }
    else shy.ahead().to({ lx: 122, ly: 226, rx: 278, ry: 226, lid: 1, brow: 0.5, smile: 0.2, nod: 5 });
  };
  const mask = (on) => { cover2(on); slip.style.minHeight = `${slip.offsetHeight}px`; letter.dataset.step = Number(on); hide.textContent = says2[Number(on)]; };
  hide.hidden = false;
  hide.addEventListener('click', () => { letter.dataset.used = '1'; mask(letter.dataset.step === '0'); });
  if (live) {
    mask(false);
    onView(letter, async () => { await wait(1200); if (!letter.dataset.used) mask(true); });
    /* The people arrive one after the other where they stand one under the other. */
    const team = one('.science ul');
    if (innerWidth <= 900) { team.classList.add('soon'); onView(team, () => team.classList.remove('soon'), 0.25); }
    const brain = one('.rest'), bye = robot('.bye');
    bye?.to({ ...REST, ...DOWN }, true);
    brain.classList.add('wait');
    onView(brain, () => { brain.classList.remove('wait'); brain.classList.add('go'); }, innerWidth <= 900 ? 0.02 : 0.3);
    if (bye) onView(bye.el, async () => { bye.to({ y: 0, brow: 0.8 }); await wait(500); if (!calm) await bye.wave(4); }, 0.45);
    /* A button under the pointer cheers the robot beside it; a pressed robot greets. */
    const all6 = [hero, clerk, peek, shy, bye].filter(Boolean);
    if (!calm) {
      all('.panel .btn.go').forEach((b) => b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') all6.find((r) => r.el.closest('.panel') === b.closest('.panel') && r.up)?.hop(); }));
      all6.forEach((r) => r.el.addEventListener('click', (e) => { if (e.target.closest('.he,.bo')) r.hop(); }));
    }
  }
})();
