/* The pages read without this file. With it every booking button opens the form, and the demos on how.html answer. */
(() => {
  'use strict';
  /* Where the form is sent: an https address that takes a POST with JSON. Empty: the visitor's own email program sends it. */
  const SEND_TO = '';

  const all = (q, el = document) => [...el.querySelectorAll(q)];
  const one = (q, el = document) => el.querySelector(q);
  /* ?motion: this visitor's device asks for less motion, and the visitor pressed "Play the animations". Nothing is stored; the links carry it on. */
  const full = /[?&]motion\b/.test(location.search), still = matchMedia('(prefers-reduced-motion: reduce)').matches && !full;
  document.documentElement.classList.toggle('full', full);
  if (full) all('a[href]').forEach((a) => { if (a.host === location.host && /(\/|\.html)$/.test(a.pathname)) a.search = '?motion'; });
  const press = (list, on) => list.forEach((b) => b.setAttribute('aria-pressed', String(b === on)));
  const wait = (ms) => new Promise((done) => { setTimeout(done, still ? 0 : ms); });
  const onView = (el, run, threshold = 0.35) => {
    const seen = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { seen.disconnect(); run(); }
    }, { threshold });
    seen.observe(el);
  };
  document.documentElement.classList.add('js');

  /* ---------------------------------------------------------------- The logo: the dot hops once for each visit of the pointer or press, once by itself where nothing can hover, and always finishes */
  const logo = one('.top .name');
  if (logo && !still) {
    const hop = () => logo.classList.add('hop');
    logo.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hop(); });
    logo.addEventListener('click', hop);
    if (matchMedia('(hover: none)').matches) setTimeout(hop, 1600);
    logo.addEventListener('focus', () => { if (logo.matches(':focus-visible')) hop(); });
    logo.addEventListener('animationend', (e) => { if (e.animationName === 'dot-x') logo.classList.remove('hop'); });
  }

  /* ---------------------------------------------------------------- The form */
  const form = one('#form');
  if (form && form.showModal) {
    const fields = one('form', form), panels = all('.sent', form), mail = JSON.parse(form.dataset.mail), go = one('[data-send]', form);
    if (SEND_TO) { go.textContent = go.dataset.send; one('[data-how]', form).hidden = true; }
    const show = (when) => {
      fields.hidden = Boolean(when);
      panels.forEach((p) => { p.hidden = p.dataset.when !== when; });
      if (when) one(`[data-when=${when}] h2`, form).focus();
    };
    all('[data-book]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); show(''); form.showModal(); one('input', form).focus(); }));
    all('[data-close]', form).forEach((b) => b.addEventListener('click', () => form.close()));
    let down = null;
    form.addEventListener('pointerdown', (e) => { down = e.target; });
    form.addEventListener('click', (e) => { if (e.target === form && down === form) form.close(); });

    const good = { name: (v) => v.trim().length > 1, email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) };
    const check = (input) => {
      const ok = good[input.name](input.value), say = one(`#${input.getAttribute('aria-describedby')}`);
      input.setAttribute('aria-invalid', String(!ok));
      say.textContent = ok ? '' : say.dataset.say;
      return ok;
    };
    const needed = all('[required]', fields);
    needed.forEach((i) => i.addEventListener('input', () => { if (i.getAttribute('aria-invalid') === 'true') check(i); }));
    fields.addEventListener('submit', async (e) => {
      e.preventDefault();
      const wrong = needed.filter((i) => !check(i));
      if (wrong.length) { wrong[0].focus(); return; }
      const said = Object.fromEntries(new FormData(fields));
      const lines = ['name', 'email', 'phone', 'office'].map((k, i) => (said[k].trim() ? `${mail.labels[i]}: ${said[k].trim()}` : '')).filter(Boolean);
      const letter = `${mail.hello}\n\n${lines.join('\n')}\n`;
      all('.letter', form).forEach((p) => { p.textContent = letter; });
      if (!SEND_TO) {
        show('mail');
        location.href = one('[data-again]', form).href = `mailto:${mail.to}?subject=${encodeURIComponent(mail.subject)}&body=${encodeURIComponent(letter.replace(/\n/g, '\r\n'))}`;
        return;
      }
      go.disabled = true;
      try {
        const answer = await fetch(SEND_TO, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...said, language: document.documentElement.lang }) });
        if (!answer.ok) throw new Error(String(answer.status));
        fields.reset();
        show('ok');
      } catch { show('bad'); }
      go.disabled = false;
    });
    all('[data-copy-letter]', form).forEach((b) => b.addEventListener('click', async () => {
      const text = one('.letter', b.closest('.sent')), says = b.nextElementSibling;
      try { await navigator.clipboard.writeText(text.textContent); says.textContent = b.dataset.done; } catch { getSelection().selectAllChildren(text); }
    }));
  }

  /* The menu on a small screen closes after a choice or Escape. */
  const menu = one('.menu');
  if (menu) {
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.open = false; });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; one('summary', menu).focus(); } });
    addEventListener('pointerdown', (e) => { if (!menu.contains(e.target)) menu.open = false; });
  }

  /* ---------------------------------------------------------------- The papers on the desk */
  const desk = one('.desk');
  if (desk) {
    const sort = one('.sort'), note = (k) => one(`[data-note=${k}]`, desk), slots = all('.slot'), papers = all('.pp', desk), pile = one('.pile', desk);
    const summary = note('sorted').innerHTML, intro = note('pile').innerHTML;
    const say = (el, title, text) => {
      const name = document.createElement('b'), next = document.createElement('i');
      name.textContent = title;
      next.textContent = text;
      el.replaceChildren(name, next);
    };
    const place = (p, x, y, scale, turn) => {
      p.style.translate = `${x - p.offsetLeft}px ${y - p.offsetTop}px`;
      p.style.rotate = turn;
      p.style.scale = scale;
    };
    const home = (p) => { p.style.translate = p.style.rotate = p.style.scale = ''; };
    let held = null;
    const hold = (p) => {
      held = p === held ? null : p;
      press(papers, held);
      desk.classList.toggle('held', Boolean(held));
      papers.forEach(home);
      if (!held) { note('pile').innerHTML = intro; return; }
      const W = pile.clientWidth, H = pile.clientHeight;
      place(held, W / 2, H / 2, Math.min((H + 24) / held.offsetHeight, (W * 0.94) / held.offsetWidth), '0deg');
      say(note('pile'), one('.tag', held).textContent, held.dataset.says);
    };
    papers.forEach((p) => p.addEventListener('click', () => hold(p)));
    pile.addEventListener('click', (e) => { if (e.target === pile && held) hold(held); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && held) hold(held); });

    const lay = () => papers.forEach((p) => {
      const area = pile.getBoundingClientRect(), to = one(`.slot[data-pp="${p.dataset.pp}"]`).getBoundingClientRect();
      place(p, to.left + to.width / 2 - area.left, to.top + to.height / 2 - area.top, to.width / p.offsetWidth, '0deg');
    });
    const pick = (slot) => {
      press(slots, slot);
      if (slot) say(note('sorted'), one('.vh', slot).textContent.split('. ')[0], slot.dataset.more); else note('sorted').innerHTML = summary;
    };
    sort.hidden = false;
    sort.addEventListener('click', () => {
      if (held) hold(held);
      const sorted = desk.dataset.state === 'pile';
      if (sorted) lay(); else papers.forEach(home);
      desk.dataset.state = sorted ? 'sorted' : 'pile';
      pile.inert = sorted;
      note('pile').hidden = sorted;
      note('sorted').hidden = !sorted;
      pick(null);
      sort.textContent = sorted ? sort.dataset.on : sort.dataset.off;
    });
    slots.forEach((s) => s.addEventListener('click', () => pick(s)));
    addEventListener('resize', () => { if (desk.dataset.state === 'sorted') lay(); else if (held) hold(held); });
  }

  /* ---------------------------------------------------------------- The three problems */
  const play = {
    gens(b) {
      const row = one('.gens', b), count = row.dataset.n === '3' ? 1 : Number(row.dataset.n) + 1;
      row.dataset.n = count;
      one('.num b', b).textContent = count * 2;
      return `${count * 2} ${b.dataset.unit}`;
    },
    clash(b) {
      const both = one('.clash', b);
      both.classList.remove('met');
      void both.offsetWidth;
      both.classList.add('met');
      return b.dataset.clash;
    },
    few(b) {
      const gaps = all('.few i:not(.in)', b), number = one('.num b', b), word = one('.num span', b), turn = String(Date.now());
      b.dataset.turn = turn;
      gaps.forEach((g) => g.classList.remove('gone'));
      number.textContent = 0;
      word.textContent = b.dataset.missing;
      (async () => {
        for (let i = 0; i < gaps.length; i++) {
          await wait(110);
          if (b.dataset.turn !== turn) return;
          gaps[i].classList.add('gone');
          number.textContent = i + 1;
        }
      })();
      return `${gaps.length} ${b.dataset.missing}`;
    },
  };
  all('[data-play]').forEach((b) => b.addEventListener('click', () => { b.dataset.used = '1'; b.nextElementSibling.textContent = play[b.dataset.play](b); }));
  /* On a phone each problem shows itself once, when its card is in view. A press plays it again. */
  if (innerWidth <= 900) {
    all('[data-play]').forEach((b) => onView(b, async () => {
      for (let i = 0; i < (b.dataset.play === 'gens' ? 2 : 1); i++) {
        await wait(600);
        if (b.dataset.used) return;
        play[b.dataset.play](b);
      }
    }, 0.8));
  }

  /* ---------------------------------------------------------------- The brain: each half is one folded line, and the text is typed along it */
  const box = one('.brain');
  if (box) {
    const canvas = one('canvas', box), pen = canvas.getContext('2d'), WIDTH = 890, CELL = 0.8, BASE = 3.7;
    const lines = all('.tape', box).map((path) => {
      const numbers = path.getAttribute('d').match(/-?(?:\d+\.?\d*|\.\d+)/g).map(Number), at = [[numbers[0], numbers[1]]];
      for (let i = 2; i < numbers.length; i += 2) at.push([at[at.length - 1][0] + numbers[i], at[at.length - 1][1] + numbers[i + 1]]);
      return { path, at };
    });
    /* One text on one line. A letter's place is worked out when it is first typed, not for all of them at once. */
    const glyphsOf = (points, text) => {
      const at = [...points, points[0]], length = [0];
      for (let i = 1; i < at.length; i++) length.push(length[i - 1] + Math.hypot(at[i][0] - at[i - 1][0], at[i][1] - at[i - 1][1]));
      const total = length[length.length - 1], letters = [...text], cell = total / letters.length, ready = [];
      const point = (s) => {
        s = (s + total) % total;
        let low = 0, high = length.length - 1;
        while (high - low > 1) { const mid = (low + high) >> 1; if (length[mid] <= s) low = mid; else high = mid; }
        const f = (s - length[low]) / (length[high] - length[low] || 1);
        return [at[low][0] + (at[high][0] - at[low][0]) * f, at[low][1] + (at[high][1] - at[low][1]) * f];
      };
      const glyph = (i) => {
        if (ready[i]) return ready[i];
        const s = (i + 0.5) * cell, a = point(s - cell * CELL), b = point(s + cell * CELL), p = point(s), turn = Math.atan2(b[1] - a[1], b[0] - a[0]);
        return (ready[i] = [letters[i], p[0], p[1], Math.cos(turn), Math.sin(turn)]);
      };
      return { count: letters.length, glyph };
    };
    const made = {};
    const textsOf = (law) => (made[law] ||= lines.map(({ path, at }) => {
      if (law === 'de') return glyphsOf(at, path.dataset.text);
      const way = 'back' in path.dataset ? [...at].reverse() : at, from = Number(path.dataset.from);
      return glyphsOf([...way.slice(from), ...way.slice(0, from)], path.dataset.pl);
    }));
    let law = 'de', done = 0, run = 0;
    const type = (from, to) => {
      const k = canvas.width / WIDTH;
      pen.font = '700 11.4px Cousine, monospace';
      pen.textAlign = 'center';
      pen.fillStyle = '#101828';
      for (const half of textsOf(law)) {
        for (let i = Math.floor(from * half.count); i < Math.floor(to * half.count); i++) {
          const [letter, x, y, c, s] = half.glyph(i);
          if (letter === ' ') continue;
          pen.setTransform(c * k, s * k, -s * k, c * k, x * k, y * k);
          pen.fillText(letter, 0, BASE);
        }
      }
    };
    const clear = () => { pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, canvas.width, canvas.height); };
    const size = () => {
      const width = Math.round(box.clientWidth * Math.min(devicePixelRatio || 1, 2.5));
      if (!width || width === canvas.width) return;
      canvas.width = width;
      canvas.height = Math.round(width * 950 / 890);
      type(0, done);
    };

    const facts = all('.chip');
    const follow = (n) => {
      facts.filter((b) => b.dataset.fact.startsWith(law)).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.fact === n)));
      all('.fact, .link, .read, .hot').forEach((el) => el.classList.toggle('on', el.dataset.fact === n));
    };
    facts.forEach((b) => b.addEventListener('click', () => follow(b.dataset.fact)));
    all('.follow').forEach((f) => one('.read', f).classList.add('on'));

    /* About a second and a half; a slow phone gets smaller steps, and a tap or a key comes first. */
    let resume = 0;
    ['pointerdown', 'keydown'].forEach((e) => addEventListener(e, () => { resume = performance.now() + 300; }, { passive: true }));
    const start = () => {
      const mine = ++run;
      done = 0;
      clear();
      if (still) { done = 1; type(0, 1); follow(`${law}0`); return; }
      let last = performance.now(), share = 0.012;
      const step = (now) => {
        if (mine !== run) return;
        if (now < resume) { last = now; requestAnimationFrame(step); return; }
        share = now - last > 45 ? Math.max(0.006, share * 0.7) : Math.min(0.02, share * 1.05);
        last = now;
        const next = Math.min(1, done + share);
        type(done, next);
        done = next;
        if (done < 1) requestAnimationFrame(step); else if (!one(`.fact.on[data-fact^=${law}]`)) follow(`${law}0`);
      };
      requestAnimationFrame(step);
    };
    document.fonts.load('700 11px Cousine', 'aא').finally(() => {
      size();
      new ResizeObserver(size).observe(box);
      onView(box, () => { if (!run) start(); }, 0.2);
    });
    const laws = all('.law-of button');
    laws.forEach((b) => b.addEventListener('click', async () => {
      if (b.dataset.law === law) return;
      law = box.dataset.law = b.dataset.law;
      press(laws, b);
      all('.follow').forEach((f) => { f.hidden = f.dataset.law !== law; });
      all('.fact, .link, .hot').forEach((el) => el.classList.remove('on'));
      run++;
      clear();
      if (law === 'pl') await document.fonts.load('700 11px Cousine', 'ąłż').catch(() => {});
      if (law === b.dataset.law) start();
    }));

    /* A press on the brain sends a spark along the fold, and the other half answers. */
    const sparks = all('.spark', box);
    const spark = (side, x, y, delay) => {
      const { path, at } = lines[side], total = path.getTotalLength();
      let walked = 0, best = Infinity, s = 0;
      at.forEach((p, i) => {
        if (i) walked += Math.hypot(p[0] - at[i - 1][0], p[1] - at[i - 1][1]);
        const far = Math.hypot(p[0] - x, p[1] - y);
        if (far < best) { best = far; s = walked; }
      });
      const reach = total * 0.11, dash = (w) => ({ strokeDasharray: `${w} ${total - w}`, strokeDashoffset: `${w / 2 - s}` });
      sparks[side].animate([{ ...dash(1), opacity: 1 }, { ...dash(reach), opacity: 1, offset: 0.6 }, { ...dash(reach * 1.3), opacity: 0 }], { duration: still ? 1 : 950, delay, easing: 'cubic-bezier(.2,.6,.3,1)' });
      return best;
    };
    box.addEventListener('click', (e) => {
      const dot = e.target.closest('.hot');
      if (dot) { follow(dot.dataset.fact); return; }
      const r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 890, y = (e.clientY - r.top) / r.height * 950;
      const middle = (side) => lines[side].at.reduce((sum, p) => sum + p[0], 0) / lines[side].at.length;
      const side = Math.abs(x - middle(0)) < Math.abs(x - middle(1)) ? 0 : 1;
      spark(side, x, y, 0);
      spark(1 - side, 890 - x, y, 260);
    });
  }

  /* ---------------------------------------------------------------- What crosses the line between the two brains */
  all('.veil:not(.solo)').forEach((v) => {
    const button = one('.turn button', v), said = one('.turn p', v), labels = JSON.parse(v.dataset.buttons), notes = JSON.parse(v.dataset.notes);
    button.hidden = false;
    button.addEventListener('click', () => {
      const n = (Number(v.dataset.step) + 1) % labels.length;
      v.dataset.step = n;
      button.textContent = labels[n];
      said.textContent = notes[n];
    });
  });

  /* ---------------------------------------------------------------- The steps on Juri's own screens */
  const tour = one('.tour');
  if (tour) {
    const steps = all('.how [data-step][aria-pressed]'), shots = all('.shot', tour);
    const go = (n) => { press(steps, steps[n]); shots.forEach((s) => s.classList.toggle('on', s.dataset.step === String(n))); };
    steps.forEach((b, i) => b.addEventListener('click', () => go(i)));
    shots.forEach((s, i) => one('.spot', s).addEventListener('click', () => {
      if (i < 2) { go(i + 1); one('.spot', shots[i + 1]).focus({ preventScroll: true }); return; }
      one('#decide').scrollIntoView();
      one('#decide .ans button').focus({ preventScroll: true });
    }));
  }
  all('.fold').forEach((f) => onView(f, () => f.classList.add('go')));

  /* ---------------------------------------------------------------- You decide. What the two routes answer was recorded from Juri's rule engine, not worked out here */
  const decide = one('.decide');
  if (decide) {
    const state = (route, value) => { one(`[data-route=${route}]`).dataset.state = value; };
    const ask = (n, move = true) => {
      all('.q', decide).forEach((q) => { q.hidden = q.dataset.q !== String(n); });
      if (move) one(`[data-q="${n}"] h3`).focus({ preventScroll: true });
    };
    const date = (year) => {
      all('[data-had]', decide).forEach((s) => { s.hidden = s.dataset.had !== year; });
      all('figure', decide).forEach((f) => f.classList.toggle('off', Boolean(year) && f.dataset.side !== year));
      state('r116', year ? 'open' : 'hold');
      state('r15', year ? 'open' : 'hold');
      if (year) ask(2);
    };
    const answer = {
      1933: () => date('1933'),
      1934: () => date('1934'),
      loss: () => { state('r116', 'out'); state('r15', 'met'); ask(3); },
      route: () => { state('r15', 'ok'); ask(4); },
      again: () => { date(''); ask(1); },
    };
    decide.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]'), paper = e.target.closest('figure');
      if (b) answer[b.dataset.a](); else if (paper && !one('[data-q="1"]', decide).hidden) answer[paper.dataset.side]();
    });
  }

  /* ---------------------------------------------------------------- Copying the address, for people whose browser has no mail program */
  const copy = one('.copy'), said = one('#copied');
  if (copy && navigator.clipboard) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(copy.dataset.copy); said.textContent = copy.dataset.done; } catch { said.textContent = copy.dataset.failed; }
      setTimeout(() => { said.textContent = ''; }, 4000);
    });
  }
})();
