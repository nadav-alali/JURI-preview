/* The figures on the anonymization page and in the blog. Each one also reads without this file. */
(() => {
  'use strict';
  const all = (q, el = document) => [...el.querySelectorAll(q)];
  const one = (q, el = document) => el.querySelector(q);
  const press = (list, on) => list.forEach((b) => b.setAttribute('aria-pressed', String(b === on)));
  const lines = (el, title, text) => {
    const b = document.createElement('b');
    b.textContent = title;
    el.replaceChildren(b, ` ${text}`);
  };

  /* One sentence, five steps */
  const walk = one('.walk');
  if (walk) {
    const steps = all('.track button', walk), pans = all('.pan', walk);
    pans[0].classList.add('on');
    steps.forEach((b, i) => b.addEventListener('click', () => { press(steps, b); pans.forEach((p, k) => p.classList.toggle('on', k === i)); }));
  }

  /* A letter: what is covered, and what stays readable */
  const keep = one('.keep');
  if (keep) {
    const bits = all('.bit', keep), why = one('.why', keep);
    bits.forEach((b) => b.addEventListener('click', () => {
      press(bits, b);
      if (b.dataset.hide === '1') { b.classList.add('shut'); b.textContent = b.dataset.token; } else b.classList.add('open');
      lines(why, b.dataset.title, b.dataset.why);
    }));
  }

  /* What was hidden, and what came back: each strip turns once when it is first seen, then at a press */
  all('.flip').forEach((b, i) => {
    const turn = (on) => {
      b.classList.toggle('on', on);
      one('.was', b).ariaHidden = String(on);
      one('.now', b).ariaHidden = String(!on);
    };
    turn(false);
    const seen = new IntersectionObserver((e) => {
      if (!e.some((x) => x.isIntersecting)) return;
      seen.disconnect();
      setTimeout(() => { if (!b.dataset.used) turn(true); }, 500 + 350 * i);
    }, { threshold: 1 });
    seen.observe(b);
    b.addEventListener('click', () => { b.dataset.used = '1'; turn(!b.classList.contains('on')); });
  });

  /* The list of articles, by subject */
  const shelf = one('.shelf');
  if (shelf) {
    const picks = all('.pick', shelf), cards = one('.cards', shelf);
    picks.forEach((b) => b.addEventListener('click', () => {
      press(picks, b);
      cards.classList.toggle('some', Boolean(b.dataset.cat));
      all('li', cards).forEach((li) => { li.hidden = Boolean(b.dataset.cat) && li.dataset.cat !== b.dataset.cat; });
    }));
  }

  /* Where nothing can hover, the drawing of an article moves once when it comes into view. */
  if (matchMedia('(hover: none)').matches && (!matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('full'))) {
    const seen = new IntersectionObserver((list) => list.forEach((e) => {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target);
      all('.hot', e.target).forEach((x, i) => x.animate([{ translate: '0 0' }, { translate: '0 -12px', offset: 0.35 }, { translate: '0 3px', offset: 0.7 }, { translate: '0 0' }], { duration: 700, delay: 250 + i * 90, easing: 'cubic-bezier(.3,.7,.4,1)' }));
    }), { threshold: 0.8 });
    all('.cards .motif').forEach((m) => seen.observe(m));
  }

  const figure = {
    doors(fig) {
      const doors = all('.doors button', fig), rooms = all('.room', fig);
      doors.forEach((d, i) => d.addEventListener('click', () => {
        const open = d.getAttribute('aria-expanded') !== 'true';
        doors.forEach((x) => x.setAttribute('aria-expanded', String(x === d && open)));
        rooms.forEach((r, k) => r.classList.toggle('on', k === i && open));
      }));
    },

    /* 400 invented residents, drawn from a fixed seed so that everybody sees the same town. The last one is Ilse. */
    crowd(fig) {
      const town = one('.town', fig), picks = all('.pick', fig), says = one('.says', fig), again = one('[data-again]', fig);
      let seed = 501;
      const draw = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
      const ilse = 187, people = Array.from({ length: 400 }, (_, i) => {
        const facts = [draw(2) === 0, draw(22) === 0, draw(7) === 0, draw(6) === 0];
        if (i === ilse) return [true, true, true, true];
        if (facts.every(Boolean)) facts[3] = false;
        return facts;
      });
      const dots = people.map(() => town.appendChild(document.createElement('i')));
      const show = () => {
        const on = picks.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => Number(b.dataset.f));
        const fits = people.map((p) => on.every((f) => p[f])), n = fits.filter(Boolean).length;
        dots.forEach((d, i) => { d.classList.toggle('out', !fits[i]); d.classList.toggle('last', n === 1 && fits[i]); });
        says.textContent = !on.length ? says.dataset.start : n === 1 ? says.dataset.one : says.dataset.many.replace('{n}', n);
        again.hidden = !on.length;
      };
      picks.forEach((b) => b.addEventListener('click', () => { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); show(); }));
      again.addEventListener('click', () => { picks.forEach((b) => b.setAttribute('aria-pressed', 'false')); show(); picks[0].focus(); });
    },

    cases(fig) {
      const list = all('.cites li', fig), says = one('.says', fig), again = one('[data-again]', fig);
      let right = 0, done = 0;
      list.forEach((li) => all('.pick', li).forEach((b) => b.addEventListener('click', () => {
        if (li.classList.contains('done')) return;
        const ok = b.dataset.a === li.dataset.v, because = one('.because', li);
        press(all('.pick', li), b);
        li.classList.add('done');
        li.classList.toggle('wrong', !ok);
        one('b', because).textContent = ok ? because.dataset.yes : because.dataset.no;
        done += 1;
        right += Number(ok);
        says.textContent = `${one('b', because).textContent} ${one('span', because).textContent} ${done < list.length ? says.dataset.left.replace('{n}', list.length - done) : says.dataset.score.replace('{n}', right)}`;
        again.hidden = done < list.length;
      })));
      again.addEventListener('click', () => {
        right = done = 0;
        list.forEach((li) => { li.classList.remove('done', 'wrong'); press(all('.pick', li), null); });
        says.textContent = '';
        again.hidden = true;
        one('.pick', fig).focus();
      });
    },

    tokens(fig) {
      const picks = all('.pick', fig), cuts = all('.cut', fig);
      cuts.forEach((c) => all('.bits', c).forEach((row) => all('i', row).forEach((x, i) => x.style.setProperty('--n', i))));
      picks.forEach((b) => b.addEventListener('click', () => { press(picks, b); cuts.forEach((c) => c.classList.toggle('on', c.dataset.t === b.dataset.t)); }));
    },

    place(fig) {
      const range = one('input', fig), at = JSON.parse(range.dataset.at), v = JSON.parse(range.dataset.v), sheets = all('.stack i', fig), marks = all('[data-i]', fig);
      const show = () => {
        const i = Number(range.value);
        sheets.forEach((s, k) => s.classList.toggle('is', k === at[i] - 1));
        marks.forEach((m) => m.classList.toggle('on', Number(m.dataset.i) === i));
        one('[data-at]:not(input)', fig).textContent = at[i];
        one('[data-pc]', fig).textContent = `${v[i]}%`;
        range.setAttribute('aria-valuetext', String(at[i]));
      };
      range.addEventListener('input', show);
      show();
    },

    exam(fig) {
      const range = one('input[type=range]', fig), costs = all('input[type=radio]', fig), says = one('.says', fig), words = JSON.parse(says.dataset.say), sides = all('.scales p', fig);
      const show = () => {
        const p = Number(range.value) / 100, cost = Number(costs.find((c) => c.checked).value), worth = Math.round((p - (1 - p) * cost) * 100) / 100;
        one('[data-p]', fig).textContent = `${range.value}%`;
        range.setAttribute('aria-valuetext', `${range.value}%`);
        one('[data-g]', fig).textContent = worth.toFixed(2).replace('-', '\u2212');
        sides[0].classList.toggle('win', worth > 0);
        sides[1].classList.toggle('win', worth < 0);
        says.textContent = words[worth > 0 ? 0 : worth < 0 ? 1 : 2];
      };
      [range, ...costs].forEach((c) => c.addEventListener('input', show));
      show();
    },
  };
  all('[data-fig]').forEach((fig) => figure[fig.dataset.fig](fig));
})();
