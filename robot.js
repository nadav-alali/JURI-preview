/* Juri, the robot lawyer. The drawing is in the page (it stands still without this file); this file gives it joints, eyes and a pen.
   Juri(el) returns a robot: to() gives it a pose, write() lets it sign along a path, look() turns its eyes. Everything moves on springs,
   only while the robot is on the screen, and it comes to rest about five seconds after the last thing it did. */
(() => {
  'use strict';
  const calm = document.documentElement.classList.contains('calm') || !document.documentElement.classList.contains('live');
  const A = 92, B = 100, K = 1.22, TIP = [55.5 * K, -41.3 * K], HOLD = 165, SIDE = { l: [100, 336, -1], r: [300, 336, 1] }, deg = 180 / Math.PI;
  /* what can move: where it rests, how stiff it is, how much it is slowed */
  const PARTS = { y: [0, 150, 20], tilt: [0, 120, 13], nod: [0, 160, 15], gx: [0, 260, 30], gy: [0, 260, 30], brow: [0, 200, 20], worry: [0, 160, 24], lid: [0, 900, 60], smile: [1, 120, 20], dot: [0, 210, 9],
    lx: [80, 110, 17], ly: [524, 110, 17], lh: [0, 120, 16], lw: [1, 130, 22], rx: [226, 130, 19], ry: [470, 130, 19], rh: [0, 120, 16], rw: [-1, 130, 22] };
  const mind = new Set();
  let running = false, last = 0;
  const wait = (ms) => new Promise((done) => { setTimeout(done, calm ? 0 : ms); });

  const outer = (side, x, y) => { const [sx, sy, o] = SIDE[side], dx = x - sx, dy = y - sy; return dx * o > 0 && Math.abs(dx) > Math.abs(dy) * 1.2 ? o : dy > 0 ? -o : o; };

  window.Juri = (el) => {
    const svg = [...el.querySelectorAll('.bot')], all = (q) => svg.flatMap((s) => [...s.querySelectorAll(q)]), one = (q) => all(q)[0];
    const whole = all('.all'), he = one('.he'), pupils = all('.pu'), lids = all('.li'), brows = all('.bw'), mouth = one('.mo'), dot = one('.an');
    const arms = Object.fromEntries(all('.ar').map((g) => [g.dataset.side, { g, fo: g.querySelector('.fo'), ha: g.querySelector('.ha'), pen: g.querySelector('.pen') }]));
    const now = {}, goal = {}, speed = {};
    Object.entries(PARTS).forEach(([k, [v]]) => { now[k] = goal[k] = v; speed[k] = 0; });
    let seen = false, alive = 0, blink = 0, ink = null, free = true, turn = 0;

    const limb = (side) => {
      const a = arms[side];
      if (!a) return;
      const [sx, sy] = SIDE[side];
      let x = now[`${side}x`], y = now[`${side}y`], h = null;
      if (a.pen) { h = (HOLD + now[`${side}h`]) / deg; x -= TIP[0] * Math.cos(h) - TIP[1] * Math.sin(h); y -= TIP[0] * Math.sin(h) + TIP[1] * Math.cos(h); }
      const dx = x - sx, dy = y - sy, d = Math.min(Math.max(Math.hypot(dx, dy), 40), A + B - 2), t = Math.atan2(dy, dx), k = now[`${side}w`];
      const up = t + k * Math.acos((A * A + d * d - B * B) / (2 * A * d)), fore = t - k * Math.acos((B * B + d * d - A * A) / (2 * B * d));
      a.g.setAttribute('transform', `translate(${sx} ${sy}) rotate(${(up * deg).toFixed(2)})`);
      a.fo.setAttribute('transform', `translate(${A} 0) rotate(${((fore - up) * deg).toFixed(2)})`);
      a.ha.setAttribute('transform', `rotate(${(h === null ? now[`${side}h`] : (h - fore) * deg).toFixed(2)}) scale(${K})`);
    };
    const paint = () => {
      whole.forEach((g) => g.setAttribute('transform', `translate(0 ${now.y.toFixed(2)})`));
      if (he) he.setAttribute('transform', `translate(${(now.tilt * 0.5).toFixed(2)} ${now.nod.toFixed(2)}) rotate(${now.tilt.toFixed(2)} 200 262)`);
      pupils.forEach((p) => p.setAttribute('transform', `translate(${(now.gx * 15).toFixed(2)} ${(now.gy * 14).toFixed(2)})`));
      lids.forEach((p) => p.setAttribute('transform', `translate(0 ${(-30 + now.lid * 72).toFixed(2)})`));
      brows.forEach((p) => p.setAttribute('transform', `translate(0 ${(-now.brow * 9).toFixed(2)}) rotate(${(now.worry * (p.dataset.side === 'l' ? -17 : 17)).toFixed(2)} ${p.dataset.side === 'l' ? 154 : 246} 130)`));
      if (mouth) mouth.setAttribute('d', `M180 ${(231 - now.smile * 3).toFixed(1)}Q200 ${(231 + now.smile * 11).toFixed(1)} 220 ${(231 - now.smile * 3).toFixed(1)}`);
      if (dot) dot.setAttribute('transform', `rotate(${(now.dot - now.tilt * 0.9).toFixed(2)} 200 44)`);
      limb('l');
      limb('r');
    };
    const bot = {
      el, now, goal, arms,
      get up() { return goal.y < 200; },
      wake(ms = 4500) { alive = Math.max(alive, performance.now() + ms); mind.add(bot); start(); return bot; },
      to(pose, jump) {
        Object.assign(goal, pose);
        ['l', 'r'].forEach((s) => { if (`${s}x` in pose || `${s}y` in pose) goal[`${s}w`] = outer(s, goal[`${s}x`], goal[`${s}y`]); });
        if (calm || jump) { Object.assign(now, goal); Object.keys(speed).forEach((k) => { speed[k] = 0; }); paint(); } else bot.wake();
        return bot;
      },
      /* eyes on a point of the window */
      look(x, y, hold) {
        const f = svg[0].getBoundingClientRect(), s = f.width / 520, dx = x - (f.left + 260 * s), dy = y - (f.top + (190 + now.y) * s), far = Math.hypot(dx, dy) || 1, k = Math.min(1, far / (170 * s));
        if (hold !== undefined) free = !hold;
        return bot.to({ gx: dx / far * k, gy: dy / far * k, tilt: Math.max(-7, Math.min(7, dx / far * k * 6)) });
      },
      ahead() { free = true; return bot.to({ gx: 0, gy: 0, tilt: 0 }); },
      get free() { return free; },
      /* a pen point: signs along the path, and the ink follows it */
      async write(path, ms) {
        const long = path.getTotalLength(), me = turn;
        if (calm) { path.style.strokeDashoffset = 0; return; }
        /* A point of the path, in the robot's own measure. The paper is in the same drawing, or in another one on the page. */
        const room = arms.r.g.parentNode, sheet = path.ownerSVGElement, home = room.ownerSVGElement;
        const at = (t) => {
          const p = path.getPointAtLength(long * t);
          if (sheet === home) return p.matrixTransform(room.getCTM().inverse().multiply(path.getCTM()));
          const a = sheet.getBoundingClientRect(), b = home.getBoundingClientRect(), va = sheet.viewBox.baseVal, vb = home.viewBox.baseVal;
          return { x: (a.left + (p.x - va.x) * a.width / va.width - b.left) * vb.width / b.width + vb.x, y: (a.top + (p.y - va.y) * a.height / va.height - b.top) * vb.height / b.height + vb.y - now.y };
        };
        const p0 = at(0);
        bot.to({ rx: p0.x, ry: p0.y });
        for (let n = 0; n < 40 && Math.hypot(now.rx - goal.rx, now.ry - goal.ry) > 14; n++) await wait(16);
        if (me !== turn) return;
        await new Promise((done) => { ink = { path, at, ms, t: 0, done }; bot.wake(ms + 900); });
      },
      stop() { turn++; if (ink) { ink.done(); ink = null; } },
      async wave(times = 3) {
        const side = arms.r?.pen ? 'l' : 'r', o = SIDE[side][2];
        bot.to({ [`${side}x`]: 200 + o * 196, [`${side}y`]: 214, smile: 1.5, brow: 0.9, tilt: -o * 5 });
        for (let n = 0; n < times; n++) { bot.to({ [`${side}h`]: 24 }); await wait(190); bot.to({ [`${side}h`]: -22 }); await wait(190); }
        bot.to({ [`${side}h`]: 0, brow: 0, tilt: 0, smile: 1 });
      },
      hop() { speed.nod = -260; speed.dot = 520; bot.to({ brow: 1 }); wait(420).then(() => bot.to({ brow: 0 })); return bot; },
      frame(dt, time) {
        if (ink) {
          ink.t = Math.min(1, ink.t + dt * 1000 / ink.ms);
          const p = ink.at(ink.t);
          now.rx = goal.rx = p.x; now.ry = goal.ry = p.y; speed.rx = speed.ry = 0;
          ink.path.style.strokeDashoffset = 1 - ink.t;
          if (ink.t === 1) { const { done } = ink; ink = null; done(); }
        }
        if (time > blink && now.y < 200) { if (blink) { goal.lid = 1; setTimeout(() => { goal.lid = bot.shut || 0; bot.wake(300); }, 120); } blink = time + 1700 + Math.random() * 2300; }
        let rest = true;
        for (const k in PARTS) {
          const [, hard, slow] = PARTS[k];
          for (let n = 0; n < 2; n++) { speed[k] += ((goal[k] - now[k]) * hard - speed[k] * slow) * dt / 2; now[k] += speed[k] * dt / 2; }
          if (Math.abs(goal[k] - now[k]) > 0.02 || Math.abs(speed[k]) > 0.05) rest = false; else { now[k] = goal[k]; speed[k] = 0; }
        }
        paint();
        return !rest || ink || time < alive;
      },
      get seen() { return seen; },
    };
    new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; if (seen && mind.has(bot)) start(); }).observe(el.matches('.bot') ? el : svg[0]);
    svg.forEach((s) => s.classList.add('on'));
    bots.push(bot);
    return bot;
  };
  const bots = [];
  const tick = (time) => {
    /* a late frame can carry a time from before start(): a step back would throw the springs */
    const dt = Math.min(0.034, Math.max(0.004, (time - last) / 1000));
    last = time;
    let more = false;
    mind.forEach((b) => { if (!b.seen) return; if (b.frame(dt, time)) more = true; else mind.delete(b); });
    if (more) requestAnimationFrame(tick); else running = false;
  };
  const start = () => { if (!running && !calm) { running = true; last = performance.now(); requestAnimationFrame(tick); } };
  /* The eyes follow the pointer, or the last touch. */
  if (!calm) ['pointermove', 'pointerdown'].forEach((k) => addEventListener(k, (e) => bots.forEach((b) => { if (b.seen && b.up && b.free) b.look(e.clientX, e.clientY); }), { passive: true }));
})();
