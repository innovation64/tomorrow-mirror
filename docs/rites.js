"use strict";
// ---- 兆: the rites. Each tradition is performed the way its old sources describe it, with the visitor's own hand,
// and ends in one sign from data/symbols.json. Nothing here touches a chance. app.js reads the sign for the world at hand.
const Rites = (() => {
  const W = 560, H = 340, LAMP = "#f2a53a", PALE = "#cfd9ee", BONE = "#e6d3ab", INK = "#3a2412", NIGHT = "#0b1a3a";
  const rnd = (a, b) => a + Math.random() * (b - a), pick = list => list[Math.floor(Math.random() * list.length)], clamp = x => Math.max(0, Math.min(1, x));
  const ids = (pre, n) => Array.from({ length: n }, (_, i) => pre + String(i + 1).padStart(2, "0"));
  const ease = x => 1 - (1 - clamp(x)) ** 3;

  // A canvas to work on. The keyboard can do everything a hand can: arrows move it, space or enter presses.
  function Table(label) {
    const canvas = document.createElement("canvas"), dpr = Math.min(2, window.devicePixelRatio || 1), c = canvas.getContext("2d");
    canvas.width = W * dpr; canvas.height = H * dpr; canvas.className = "table"; canvas.tabIndex = 0;
    canvas.setAttribute("role", "application"); canvas.setAttribute("aria-label", label);
    const hand = { x: W / 2, y: H / 2, down: false, speed: 0 }; let draw = () => {}, tapped = null, tick = null, last = 0, open = true, raf = 0;
    const move = e => { const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H; hand.speed += Math.hypot(x - hand.x, y - hand.y); hand.x = x; hand.y = y; };
    const press = () => { hand.down = true; const f = tapped; tapped = null; f?.({ x: hand.x, y: hand.y }); };
    canvas.addEventListener("pointerdown", e => { e.preventDefault(); canvas.focus({ preventScroll: true }); canvas.setPointerCapture(e.pointerId); move(e); press(); });
    canvas.addEventListener("pointermove", move);
    for (const up of ["pointerup", "pointercancel"]) canvas.addEventListener(up, () => { hand.down = false; });
    canvas.addEventListener("keydown", e => {
      const by = { ArrowLeft: [-22, 0], ArrowRight: [22, 0], ArrowUp: [0, -22], ArrowDown: [0, 22] }[e.key];
      if (by) { hand.x = Math.max(0, Math.min(W, hand.x + by[0])); hand.y = Math.max(0, Math.min(H, hand.y + by[1])); hand.speed += 22; } else if (e.key === " " || e.key === "Enter") { if (!e.repeat) press(); } else return;
      e.preventDefault();
    });
    canvas.addEventListener("keyup", e => { if (e.key === " " || e.key === "Enter") hand.down = false; });
    canvas.addEventListener("blur", () => { hand.down = false; });
    const loop = now => {
      if (!open) return;
      const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; tick?.(dt);
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); c.globalAlpha = 1; c.setLineDash([]); draw(c, now / 1000, dt);
      hand.speed *= .85; raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const over = (seconds, f, gain = () => 1, lose = 0) => new Promise(done => { let p = 0; tick = dt => { p = clamp(p + dt * (gain() / seconds || -lose)); f?.(p); if (p >= 1) { tick = null; done(); } }; });
    return {
      canvas, hand, scene: f => { draw = f; }, tap: () => new Promise(done => { tapped = done; }),
      run: (seconds, f) => over(seconds, f),                                              // time passes by itself
      hold: (seconds, f) => over(seconds, f, () => (hand.down ? 1 : 0), .35),             // only while pressed
      stir: (seconds, f) => over(seconds, f, () => (hand.down ? .35 : 0) + Math.min(1, hand.speed / 40)),  // while the hand moves
      end() { open = false; cancelAnimationFrame(raf); },                                 // whatever was awaited never returns
    };
  }

  // ---- things to draw
  const line = (c, pts, p = 1) => { const n = (pts.length - 1) * p; c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i <= Math.ceil(n); i++) { const f = Math.min(1, n - i + 1), [a, b] = [pts[i - 1], pts[i]]; c.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); } c.stroke(); };
  const crackle = (x, y, X, Y, n = 7) => Array.from({ length: n + 1 }, (_, i) => { const s = i && i < n ? ((i * 37 + Math.round(x + Y)) % 9) - 4 : 0; return [x + (X - x) * i / n + s, y + (Y - y) * i / n + s * .6]; });
  const CRACKS = {  // the five crack signs named in the Hongfan chapter of the Documents, drawn from its old commentary
    c01: [[-30, -38, -34, -6], [-14, -46, -16, -14], [4, -40, 2, -4], [22, -46, 20, -10], [-22, 2, -25, 36], [-4, 6, -7, 44], [14, 0, 12, 34], [32, 6, 29, 40]],
    c02: [[-40, -36, 38, -40], [-32, -24, 30, -27], [-42, -12, 40, -14], [-10, 0, -12, 18], [12, 2, 10, 14]],
    c03: [[-4, -46, -8, 46], [-6, -6, 26, -24]],
    c04: [[0, -50, -3, -28], [-4, -14, -5, 2], [-3, 14, -7, 26], [-6, 38, -8, 50], [6, -10, 20, -18], [28, -22, 40, -29]],
    c05: [[-38, -40, 36, 40], [36, -42, -34, 42], [-46, 4, 46, -6]],
  };
  function crack(c, kind, p) {
    if (kind === "c03") { const g = c.createRadialGradient(0, 0, 4, 0, 0, 58); g.addColorStop(0, `rgba(40,22,8,${.75 * p})`); g.addColorStop(1, "rgba(40,22,8,0)"); c.fillStyle = g; c.fillRect(-60, -60, 120, 120); }
    c.strokeStyle = INK; c.lineCap = "round"; c.lineWidth = kind === "c03" ? 1.2 : 2.4;
    CRACKS[kind].forEach((k, i, all) => { const q = clamp(p * 1.6 - i / all.length * .6); if (q > 0) line(c, crackle(...k), q); });
  }
  function shell(c) {  // the flat under-side of a tortoise
    c.beginPath(); c.moveTo(0, -140); c.bezierCurveTo(70, -140, 88, -100, 92, -40); c.bezierCurveTo(118, -20, 118, 30, 92, 44); c.bezierCurveTo(88, 100, 60, 142, 0, 142); c.bezierCurveTo(-60, 142, -88, 100, -92, 44); c.bezierCurveTo(-118, 30, -118, -20, -92, -40); c.bezierCurveTo(-88, -100, -70, -140, 0, -140);
    const g = c.createRadialGradient(-20, -40, 10, 0, 0, 160); g.addColorStop(0, "#f3e5c4"); g.addColorStop(1, "#b9935a"); c.fillStyle = g; c.fill();
    c.strokeStyle = "#8a653688"; c.lineWidth = 1.6; line(c, crackle(0, -140, 0, 142, 12)); for (const y of [-92, -44, 22, 84]) line(c, crackle(-88 + Math.abs(y) * .1, y, 88 - Math.abs(y) * .1, y + 3, 10));
  }
  const bird = (c, x, y, s, flap) => { c.beginPath(); c.moveTo(x - s, y - s * .5 * flap); c.quadraticCurveTo(x - s * .4, y - s * .55, x, y); c.quadraticCurveTo(x + s * .4, y - s * .55, x + s, y - s * .5 * flap); c.quadraticCurveTo(x + s * .4, y - s * .2, x, y + s * .22); c.quadraticCurveTo(x - s * .4, y - s * .2, x - s, y - s * .5 * flap); c.fill(); };
  const disc = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const plank = (c, x, y, w, h, a) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.roundRect(-w / 2, -h / 2, w, h, 3); c.fill(); return () => c.restore(); };
  const letters = (c, text, x, y, size, fill = PALE) => { c.fillStyle = fill; c.font = `700 ${size}px "Songti SC", "Noto Serif SC", Georgia, serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, x, y); };
  function hen(c, x, y, peck, turn = 1) {  // one of the sacred chickens
    c.save(); c.translate(x, y); c.scale(turn, 1); c.fillStyle = "#e9e2d2"; c.beginPath(); c.moveTo(-46, -30); c.quadraticCurveTo(-34, 14, 2, 14); c.quadraticCurveTo(34, 12, 34, -16); c.quadraticCurveTo(6, -14, -14, -14); c.quadraticCurveTo(-34, -14, -46, -30); c.fill();
    c.strokeStyle = LAMP; c.lineWidth = 3; line(c, [[-4, 12], [-4, 32], [4, 34]]); line(c, [[10, 12], [10, 32], [18, 34]]);
    c.translate(26, -10); c.rotate(peck * 1.9); c.fillStyle = "#e9e2d2"; c.beginPath(); c.moveTo(-14, 6); c.quadraticCurveTo(-6, -16, 2, -32); c.quadraticCurveTo(12, -40, 18, -28); c.quadraticCurveTo(14, -8, 8, 8); c.fill();
    c.fillStyle = "#cf4f33"; disc(c, 4, -38, 4); disc(c, 10, -40, 4.5); disc(c, 16, -26, 3); c.fillStyle = LAMP; c.beginPath(); c.moveTo(17, -32); c.lineTo(28, -28); c.lineTo(17, -26); c.fill(); c.fillStyle = INK; disc(c, 11, -31, 1.8); c.restore();
  }
  function goat(c, x, y, shake) {
    c.save(); c.translate(x + shake, y); c.fillStyle = "#e9e2d2"; c.beginPath(); c.moveTo(-58, -26); c.quadraticCurveTo(-20, -40, 26, -30); c.lineTo(48, -66); c.quadraticCurveTo(60, -74, 70, -62); c.lineTo(88, -46); c.quadraticCurveTo(86, -36, 74, -38); c.lineTo(62, -38); c.quadraticCurveTo(54, -4, 38, 8); c.lineTo(36, 52); c.lineTo(27, 52); c.lineTo(24, 12); c.quadraticCurveTo(-6, 20, -36, 10); c.lineTo(-40, 52); c.lineTo(-49, 52); c.lineTo(-54, 6); c.quadraticCurveTo(-66, -8, -58, -26); c.fill();
    c.beginPath(); c.moveTo(-57, -24); c.lineTo(-72, -38); c.lineTo(-64, -16); c.fill(); c.beginPath(); c.moveTo(74, -38); c.lineTo(72, -20); c.lineTo(66, -38); c.fill();
    c.strokeStyle = BONE; c.lineWidth = 5; c.lineCap = "round"; c.beginPath(); c.moveTo(56, -68); c.quadraticCurveTo(48, -98, 26, -96); c.stroke(); c.fillStyle = INK; disc(c, 68, -56, 2.2); c.restore();
  }
  const smoke = (c, x, y, time, p) => { for (let i = 0; i < 14; i++) { const k = (time * .16 + i / 14) % 1; c.fillStyle = `rgba(207,217,238,${.2 * p * (1 - k) * Math.min(1, k * 6)})`; disc(c, x + Math.sin(k * 7 + i) * 26 * k, y - k * 190, 8 + k * 44); } };

  // ---- the moon tonight: ecliptic longitude to about a third of a degree, and its phase
  function moon(date = new Date()) {
    const d = date / 864e5 + 2440587.5 - 2451545, r = Math.PI / 180, s = x => Math.sin(x * r), M = 134.963 + 13.064993 * d, D = 297.850 + 12.190749 * d, G = 357.529 + .985600 * d;
    return { at: (((218.316 + 13.176396 * d + 6.289 * s(M) + 1.274 * s(2 * D - M) + .658 * s(2 * D) + .214 * s(2 * M) - .186 * s(G)) % 360) + 360) % 360, phase: ((D % 360) + 360) % 360 };
  }
  // ---- 梅花易数: numbers of the eight trigrams, lines from the bottom up
  const EIGHT = [, "111", "110", "101", "100", "011", "010", "001", "000"], eighth = n => EIGHT[n % 8 || 8];
  const six = (upper, lower) => [...eighth(lower), ...eighth(upper)].map(Number);
  function hour(date = new Date()) {
    const part = Object.fromEntries(new Intl.DateTimeFormat("en-u-ca-chinese", { year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date).map(p => [p.type, p.value]));
    return { year: ((parseInt(part.relatedYear, 10) - 4) % 12 + 12) % 12 + 1, month: parseInt(part.month, 10), day: parseInt(part.day, 10), hour: Math.floor((date.getHours() + 1) / 2) % 12 + 1 };
  }

  const BRANCH = "子丑寅卯辰巳午未申酉戌亥";
  const GREEK = ids("gr", 13), CHINESE = [...ids("cn", 20), "jp01"], HEBREW = ids("is", 6), NORSE = ids("no", 4), OLDEST = ["me01", "me02", "me03", "eg01", "pe01", "pe02"], REST = ["ma01", "in01", "in02", "in03", "sl01", "ce01", "ce02", "sh01", "sh02", "hx01", "hx02", "hx03"];

  // name, act (what the hand does), how (said when it starts), old (where it comes from and what is different here), play → sign
  // ---- the sky, found by dragging it: the moon among twelve signs or twenty-eight lodges
  const SIGNS = [..."♈♉♊♋♌♍♎♏♐♑♒♓"].map(s => s + "\ufe0e"), TYPES = "INTJ INTP ENTJ ENTP INFJ INFP ENFJ ENFP ISTJ ISFJ ESTJ ESFJ ISTP ISFP ESTP ESFP".split(" ");
  const sunAt = date => { const d = date / 864e5 + 2440587.5 - 2451545, g = (357.529 + .98560028 * d) * Math.PI / 180; return (((280.459 + .98564736 * d + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) % 360) + 360) % 360; };
  // the marker star of each lodge: right ascension in hours, declination in degrees (J2000)
  const LODGES = [[13.420, -11.16], [14.215, -10.27], [14.848, -16.04], [15.981, -26.11], [16.490, -26.43], [16.864, -38.05], [18.097, -30.42], [18.761, -26.99], [20.350, -14.78], [20.795, -9.50], [21.526, -5.57], [22.096, -.32], [23.079, 15.21], [.221, 15.18], [.953, 23.42], [1.911, 20.81], [2.724, 27.71], [3.748, 24.11], [4.477, 19.18], [5.586, 9.93], [5.679, -1.94], [6.383, 22.51], [8.527, 18.09], [8.628, 5.70], [9.460, -8.66], [9.858, -14.85], [10.996, -18.30], [12.263, -17.54]];
  const lodgeAt = ([ra, dec]) => { const r = Math.PI / 180, a = ra * 15 * r, d = dec * r, e = 23.44 * r; return ((Math.atan2(Math.sin(a) * Math.cos(e) + Math.tan(d) * Math.sin(e), Math.cos(a)) / r + (Date.now() / 31557600000 - 30) * .01397) % 360 + 360) % 360; };
  async function sky(t, tell, edges, names, size, pre) {
    const m = moon(), stars = Array.from({ length: 260 }, () => [rnd(0, 360), rnd(10, 240), rnd(.4, 1.7), rnd(0, 6)]); let view = m.at + pick([-1, 1]) * rnd(110, 170), near = 0, old = t.hand.x;
    const off = d => ((d - view + 540) % 360 + 360) % 360 - 180, X = d => W / 2 + off(d) * 7, wide = i => ((edges[(i + 1) % edges.length] - edges[i]) % 360 + 360) % 360, home = edges.findIndex((e, i) => ((m.at - e) % 360 + 360) % 360 < wide(i));
    t.scene((c, time) => {
      const by = t.hand.x - old; if (t.hand.down) view -= by / 3.2; else if (Math.abs(by) === 22) view += Math.sign(by) * 7; if (!t.hand.down && (t.hand.x < 24 || t.hand.x > W - 24) && Math.abs(by) === 22) t.hand.x = W / 2; old = t.hand.x;
      c.fillStyle = "#050d22"; c.beginPath(); c.roundRect(0, 0, W, H, 12); c.fill(); c.save(); c.clip();
      for (const [d, y, r, k] of stars) { const x = X(d); if (x > -5 && x < W + 5) { c.fillStyle = `rgba(255,244,220,${.55 + .4 * Math.sin(time * 1.5 + k)})`; disc(c, x, y, r); } }
      c.strokeStyle = "#f2a53a66"; c.lineWidth = 1; line(c, [[0, 262], [W, 262]]);
      names.forEach((s, i) => { const x = X(edges[i] + wide(i) / 2), e = X(edges[i]); if (x > -80 && x < W + 80) letters(c, s, x, 294, Math.min(size, Math.max(13, wide(i) * 6)), "#f2c98a"); if (e > 0 && e < W) line(c, [[e, 252], [e, 320]]); });
      const x = X(m.at); if (x > -60 && x < W + 60) { const g = c.createRadialGradient(x, 140, 20, x, 140, 100); g.addColorStop(0, "#fff2cc55"); g.addColorStop(1, "#fff2cc00"); c.fillStyle = g; c.fillRect(x - 100, 40, 200, 200); orb(c, x, 140, 34, m.phase); c.setLineDash([3, 6]); c.strokeStyle = "#fff2cc88"; line(c, [[x, 186], [x, 262]]); c.setLineDash([]); }
      if (near) { c.strokeStyle = LAMP; c.lineWidth = 3; c.beginPath(); c.arc(W / 2, 140, 50, -Math.PI / 2, -Math.PI / 2 + near * 2 * Math.PI); c.stroke(); } c.restore();
    });
    for (let kept = 0; kept < 1;) { await t.run(.08); kept = Math.abs(off(m.at)) < 7 ? kept + .1 : 0; near = clamp(kept); }
    tell({ zh: "找到了。今夜它在这里。", en: "There it is. This is where it stands tonight." }); await t.run(1.2); return pre + String(home + 1).padStart(2, "0");
  }
  const block = (c, x, y, s, flat, a) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.fillStyle = "#b5402c"; c.beginPath(); c.arc(0, 0, 34, 0, Math.PI); c.quadraticCurveTo(0, 14, 34, 0); c.fill(); if (flat) { c.fillStyle = "#e08a64"; c.beginPath(); c.arc(0, 2, 27, .1, Math.PI - .1); c.quadraticCurveTo(0, 15, 27, 5); c.fill(); } else { c.strokeStyle = "#e58b6a88"; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 25, .5, Math.PI - .5); c.stroke(); } c.restore(); };
  const fit = (c, text, x, y, size, wide, fill) => { letters(c, "", x, y, size, fill); const w = c.measureText(text).width; letters(c, text, x, y, Math.min(size, size * wide / w), fill); };
  function hand(c) {  // an open left hand, seen from the palm
    c.fillStyle = "#e3b58f"; const finger = (x, y, w, h, a) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.roundRect(-w / 2, -h, w, h + 24, w / 2); c.fill(); c.strokeStyle = "#b9805a66"; c.lineWidth = 1.5; for (const k of [.36, .68]) line(c, [[-w * .32, -h * k], [w * .32, -h * k]]); c.restore(); };
    c.beginPath(); c.moveTo(212, 132); c.quadraticCurveTo(284, 112, 356, 140); c.quadraticCurveTo(368, 230, 336, 318); c.lineTo(336, 340); c.lineTo(238, 340); c.lineTo(236, 312); c.quadraticCurveTo(204, 262, 206, 200); c.closePath(); c.fill();
    finger(230, 140, 33, 104, -.1); finger(268, 128, 34, 118, -.02); finger(306, 132, 33, 106, .06); finger(341, 148, 28, 80, .15); finger(222, 262, 40, 118, -.78);
  }
  // A pen or a little board that goes where the visitor's own unnoticed drift takes it. Nothing is drawn by lot.
  async function glide(t, tell, { things }, pen) {
    const n = things.length, at = things.map((_, i) => pen ? [W / 2 + 205 * Math.cos(i / n * 6.283 - 1.571), H / 2 + 125 * Math.sin(i / n * 6.283 - 1.571)] : [W / 2 + (i % 3 - 1) * 168, 62 + (i % 3 !== 1) * 12 + Math.floor(i / 3) * 76]);
    const p = { x: W / 2, y: pen ? H / 2 : 240, u: 0, v: 0 }, trail = []; let held = 0, won = -1, base = null;
    t.scene((c, time, dt) => {
      c.fillStyle = pen ? "#efe9dc" : "#7a4a22"; c.beginPath(); c.roundRect(4, 4, W - 8, H - 8, pen ? 4 : 18); c.fill(); if (!pen) { c.strokeStyle = "#2c1606"; c.lineWidth = 2; c.beginPath(); c.roundRect(14, 14, W - 28, H - 28, 12); c.stroke(); letters(c, "A B C D E F G H I J K L M", W / 2, 292, 17, "#2c160699"); letters(c, "N O P Q R S T U V W X Y Z", W / 2, 314, 17, "#2c160699"); }
      if (won < 0) {
        if (t.hand.down) {
          held += dt; if (!base) base = { x: t.hand.x, y: t.hand.y }; const dx = t.hand.x - base.x, dy = t.hand.y - base.y; base.x += dx * .05; base.y += dy * .05;
          const wake = Math.min(1, held / 2.5); p.u += (dx * 5 + Math.sin(time * 1.9) * 34 + Math.sin(time * .73 + 2) * 26) * wake * dt * 3; p.v += (dy * 5 + Math.cos(time * 1.6) * 28 + Math.sin(time * .57) * 22) * wake * dt * 3;
          if (held > 3) { let k = 0; at.forEach((a, i) => { if (Math.hypot(a[0] - p.x, a[1] - p.y) < Math.hypot(at[k][0] - p.x, at[k][1] - p.y)) k = i; }); const pull = Math.min(1.6, (held - 3) * .35); p.u += (at[k][0] - p.x) * pull * dt; p.v += (at[k][1] - p.y) * pull * dt; if (held > 4 && Math.hypot(at[k][0] - p.x, at[k][1] - p.y) < 26) won = k; }
        } else base = null;
        const slow = Math.exp(-dt * 1.5); p.u *= slow; p.v *= slow; p.x = Math.max(24, Math.min(W - 24, p.x + p.u * dt)); p.y = Math.max(24, Math.min(H - 24, p.y + p.v * dt)); if (pen && t.hand.down) trail.push([p.x, p.y]);
      } else { p.x += (at[won][0] - p.x) * .1; p.y += (at[won][1] - p.y) * .1; if (pen) { const a = trail.ring = (trail.ring || 0) + .16; if (a < 6.5) trail.push([at[won][0] + 58 * Math.cos(a), at[won][1] + 20 * Math.sin(a)]); } }
      if (trail.length > 1) { c.strokeStyle = "#1b1f3c"; c.lineWidth = 1.8; c.lineJoin = "round"; line(c, trail); }
      at.forEach((a, i) => fit(c, things[i], a[0], a[1], 19, pen ? 130 : 152, i === won ? "#b5402c" : pen ? "#3a3f63" : "#f6dfb4"));
      if (pen) { c.save(); c.translate(...(won < 0 ? [p.x, p.y] : trail.at(-1) || [p.x, p.y])); c.rotate(.5); c.fillStyle = "#b5402c"; c.fillRect(-5, -108, 10, 92); c.fillStyle = "#d9b26c"; c.beginPath(); c.moveTo(-5, -16); c.lineTo(5, -16); c.lineTo(0, 0); c.fill(); c.restore(); }
      else { c.save(); c.translate(p.x, p.y); c.fillStyle = "#e6c48ad9"; c.beginPath(); c.moveTo(0, -40); c.bezierCurveTo(44, -26, 40, 34, 0, 38); c.bezierCurveTo(-40, 34, -44, -26, 0, -40); c.moveTo(13, 0); c.arc(0, 0, 13, 0, 7, true); c.fill("evenodd"); c.strokeStyle = "#5b3a1c"; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.stroke(); c.restore(); }
    });
    let said = false; while (won < 0) { await t.run(.05); if (held > 3 && !said) { said = true; tell({ zh: "它动了。别松手。", en: "It moves. Keep holding." }); } }
    tell({ zh: "停在这里了。", en: "It stops here." }); await t.run(1.8); return { thing: won };
  }

  // group 0 Chinese arts, 1 Western arts, 2 myth and religion, 3 psychology
  const LIST = [
    { id: "shell", group: 0, name: { zh: "龟卜", en: "Tortoise shell" }, act: { zh: "灼一片龟甲", en: "Burn it until it cracks" },
      how: { zh: "按住龟甲，把它灼热，直到裂开。", en: "Press and hold the shell until the heat cracks it." },
      old: { zh: "五种裂纹出自《尚书·洪范》，样子依汉唐旧注画成。商周时，这件事由专门的卜人来做。", en: "The five cracks are named in the Book of Documents and drawn after its old commentaries. In Shang and Zhou times trained diviners did this." },
      async play(t, tell) {
        const kind = pick(ids("c", 5)), at = { x: W / 2, y: H / 2 }; let heat = 0, open = 0;
        t.scene((c, time) => {
          if (t.hand.down && !open) { at.x += (Math.max(210, Math.min(350, t.hand.x)) - at.x) * .2; at.y += (Math.max(90, Math.min(250, t.hand.y)) - at.y) * .2; }
          c.save(); c.translate(W / 2, H / 2); shell(c); c.restore();
          const g = c.createRadialGradient(at.x, at.y, 2, at.x, at.y, 24 + heat * 60), a = heat * (1 - open * .8); g.addColorStop(0, `rgba(255,120,30,${a})`); g.addColorStop(.4, `rgba(120,40,8,${a * .7})`); g.addColorStop(1, "rgba(120,40,8,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H);
          if (open) { c.save(); c.translate(W / 2, H / 2); c.scale(1.9, 1.9); crack(c, kind, open); c.restore(); } else { c.strokeStyle = "#5b3a1c"; c.lineWidth = 11; c.lineCap = "round"; line(c, [[at.x + 6, at.y - 6], [at.x + 150, at.y - 150]]); c.strokeStyle = `rgb(${120 + heat * 135},${60 + heat * 90},30)`; line(c, [[at.x, at.y], [at.x + 26, at.y - 26]]); if (heat > .5) { c.fillStyle = "#ffcf8a"; disc(c, at.x + Math.sin(time * 30) * 18, at.y - 20 - (time * 60 % 30), 1.6); } }
        });
        await t.hold(2.6, p => { heat = p; }); tell({ zh: "裂了。", en: "It cracks." }); await t.run(1.5, p => { open = Math.max(.01, p); }); await t.run(1.1); return kind;
      } },
    { id: "yarrow", group: 0, name: { zh: "蓍草", en: "Yarrow stalks" }, act: { zh: "分四十九根草", en: "Part forty-nine stalks" },
      how: { zh: "四十九根草，随手一分。分六回，得六爻。", en: "Forty-nine stalks. Part them wherever you like, six times for six lines." },
      old: { zh: "数法依《周易·系辞》：分二、挂一、以四来数。原本每爻要分三回，这里你分第一回，后两回由镜子代劳。", en: "Counted as the Great Treatise of the Changes describes: part in two, set one aside, count by fours. Each line needs three partings. You do the first and the mirror does the other two." },
      async play(t, tell) {
        const lines = []; let cut = 0, gap = 0, gone = 0, left = 49; const sway = Array.from({ length: 49 }, () => rnd(-6, 6));
        t.scene(c => {
          const aim = Math.max(1, Math.min(48, Math.round((t.hand.x - 70) / 420 * 49))), k = gap ? cut : aim;
          for (let i = 0; i < 49; i++) { const x = 70 + i * 8.75 + (i < k ? -1 : 1) * (gap ? 26 * gap : 5), a = i < left ? 1 : 1 - gone; if (a <= 0) continue; c.globalAlpha = a; c.strokeStyle = i % 3 ? "#d8b873" : "#b98f4b"; c.lineWidth = 3.2; c.lineCap = "round"; line(c, [[x + sway[i], 40 + (i * 13 % 17)], [x, 240]]); }
          c.globalAlpha = 1; lines.forEach((l, n) => { c.fillStyle = LAMP; const x = 60 + n * 76; if (l) c.fillRect(x, 292, 60, 9); else { c.fillRect(x, 292, 25, 9); c.fillRect(x + 35, 292, 25, 9); } });
        });
        while (lines.length < 6) {
          await t.tap(); cut = Math.max(1, Math.min(48, Math.round((t.hand.x - 70) / 420 * 49))); let n = 49;
          for (let turn = 0; turn < 3; turn++) { const a = turn ? 1 + Math.floor(rnd(0, 1) * (n - 2)) : Math.min(cut, n - 2), b = n - a - 1; n -= 1 + (a % 4 || 4) + (b % 4 || 4); }  // one stalk set aside, both heaps counted off by fours
          left = n; await t.run(.35, p => { gap = ease(p); }); await t.run(.45, p => { gone = p; }); lines.push(n / 4 % 2);
          tell({ zh: `剩 ${n} 根，每四根一数，数出 ${n / 4}：${n / 4 % 2 ? "阳" : "阴"}爻。`, en: `${n} stalks are left, ${n / 4} fours: ${n / 4 % 2 ? "an unbroken" : "a broken"} line.` });
          await t.run(.35, p => { gap = Math.max(.001, 1 - p); gone = 1 - p; }); gap = 0; gone = 0; left = 49;
        }
        await t.run(.9); return { lines };
      } },
    { id: "coins", group: 0, name: { zh: "铜钱卦", en: "Three coins" }, act: { zh: "掷六次铜钱", en: "Toss them six times" },
      how: { zh: "点一下，掷三枚铜钱。一共掷六次。", en: "Tap to toss three coins. Six times in all." },
      old: { zh: "相传始于汉代的京房，唐宋以后最通行。三枚里有字的一面记二，背面记三，加起来是单数就是阳爻。", en: "Traditionally traced to Jing Fang of the Han, and the common way since Tang and Song. Lettered sides count two, plain sides three. An odd sum is an unbroken line." },
      async play(t, tell) {
        const lines = [], coin = [0, 1, 2].map(i => ({ x: 170 + i * 110, face: true, spin: 0, lift: 0 }));
        t.scene(c => {
          for (const k of coin) { const w = Math.abs(Math.cos(k.spin)) || .05; c.save(); c.translate(k.x, 140 - k.lift); c.scale(1, w); c.fillStyle = "#6d3f17"; disc(c, 0, 4, 44); const g = c.createRadialGradient(-14, -16, 4, 0, 0, 46); g.addColorStop(0, "#efc07a"); g.addColorStop(1, "#a0642a"); c.fillStyle = g; disc(c, 0, 0, 44); c.strokeStyle = "#7a4a1d"; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 38, 0, 7); c.stroke(); c.fillStyle = NIGHT; c.fillRect(-10, -10, 20, 20); c.strokeRect(-10, -10, 20, 20); if (k.face) { letters(c, "明", 0, -23, 17, INK); letters(c, "日", 0, 24, 17, INK); letters(c, "鏡", 24, 0, 17, INK); letters(c, "通", -24, 0, 17, INK); } c.restore(); }
          lines.forEach((l, n) => { c.fillStyle = LAMP; const y = 322 - n * 14; if (l) c.fillRect(230, y, 100, 8); else { c.fillRect(230, y, 42, 8); c.fillRect(288, y, 42, 8); } });
        });
        while (lines.length < 6) {
          await t.tap(); const land = coin.map(() => Math.random() < .5), turns = coin.map(() => 4 + Math.floor(rnd(0, 3)));
          await t.run(.75, p => coin.forEach((k, i) => { k.spin = turns[i] * Math.PI * ease(p); k.lift = Math.sin(p * Math.PI) * (70 + i * 12); if (p > .6) k.face = land[i]; }));
          const sum = land.reduce((s, f) => s + (f ? 2 : 3), 0); lines.push(sum % 2); tell({ zh: `合计 ${sum}：${sum % 2 ? "阳" : "阴"}爻。`, en: `They add up to ${sum}: ${sum % 2 ? "an unbroken" : "a broken"} line.` });
        }
        await t.run(.9); return { lines };
      } },
    { id: "words", group: 0, name: { zh: "字占", en: "Counting the words" }, act: { zh: "写下来，数字数", en: "Write it down and count" }, write: true,
      how: { zh: "把心里这件事写成一句话。字数会变成一卦。", en: "Write what is on your mind as one sentence. The number of words becomes a hexagram." },
      old: { zh: "出自旧题邵雍的《梅花易数》：字数分两半，少的一半作上卦，多的一半作下卦，各除以八看余数。写的话只留在你的浏览器里。", en: "From the Plum Blossom Numerology credited to Shao Yong: halve the count, the smaller half gives the upper trigram and the larger the lower, each by its remainder over eight. What you write stays in your browser." },
      count(text) { const zh = text.match(/\p{Script=Han}/gu) || [], n = zh.length || (text.match(/[\p{L}\p{N}'’-]+/gu) || []).length; return n < 2 ? null : { n, lines: six(Math.floor(n / 2), Math.ceil(n / 2)) }; } },
    { id: "hour", group: 0, name: { zh: "时占", en: "The hour you ask" }, act: { zh: "心里一动，就按下", en: "Press when it feels right" },
      how: { zh: "看着时辰走。什么时候心里一动，就按下去。", en: "Watch the hour go by, and press when it feels right." },
      old: { zh: "也是《梅花易数》的起法：农历年、月、日的数相加得上卦，再加时辰得下卦。同一个时辰里来问，得到的都是同一卦。", en: "Also from the Plum Blossom Numerology: the lunar year, month and day add up to the upper trigram, and the double hour is added for the lower. Everyone who asks within the same double hour gets the same hexagram." },
      async play(t, tell) {
        let shut = 0;
        t.scene(c => {
          const now = new Date(), h = hour(now), turn = ((now.getHours() + 1) % 24 + now.getMinutes() / 60 + now.getSeconds() / 3600) / 24; c.save(); c.translate(W / 2, H / 2);
          for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * 2 * Math.PI - Math.PI / 2, on = h.hour === i + 1; if (on) { c.fillStyle = "#f2a53a33"; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 150, a - Math.PI / 12, a + Math.PI / 12); c.fill(); } letters(c, BRANCH[i], Math.cos(a) * 122, Math.sin(a) * 122, on ? 30 : 21, on ? LAMP : PALE); }
          c.strokeStyle = "#cfd9ee55"; c.lineWidth = 1.5; for (const r of [92, 150]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }
          c.rotate(turn * 2 * Math.PI); c.strokeStyle = LAMP; c.lineWidth = 3; line(c, [[0, 0], [0, -88]]); c.rotate(-turn * 2 * Math.PI + now.getSeconds() / 60 * 2 * Math.PI + now.getMilliseconds() / 6e4 * 2 * Math.PI); c.strokeStyle = PALE; c.lineWidth = 1.2; line(c, [[0, 0], [0, -148]]); c.fillStyle = LAMP; disc(c, 0, 0, 5 + shut * 40); c.restore();
        });
        await t.tap(); const h = hour(), upper = h.year + h.month + h.day; tell({ zh: `${BRANCH[h.year - 1]}年 ${h.month} 月 ${h.day} 日，${BRANCH[h.hour - 1]}时。上卦 ${upper}，下卦 ${upper + h.hour}。`, en: `Lunar month ${h.month}, day ${h.day}, double hour ${h.hour}. Upper number ${upper}, lower number ${upper + h.hour}.` });
        await t.run(1.8, p => { shut = ease(p); }); return { lines: six(upper, upper + h.hour) };
      } },
    { id: "sticks", group: 0, name: { zh: "求签", en: "Fortune sticks" }, act: { zh: "摇签，再掷筊", en: "Shake, then ask the blocks" },
      how: { zh: "按住签筒摇，掉出一支签。再掷筊，问是不是它。", en: "Hold and shake until a stick falls. Then throw the moon blocks to ask whether it is the right one." },
      old: { zh: "庙里求签的走法。筊一平一凸是圣筊，就是这支；两平或两凸要重摇。庙里常要连得三次圣筊，这里一次就算。每支签上写一个古人的故事，也是老规矩。", en: "As it is done in Chinese temples. One flat and one round block means yes. Two alike means shake again. Temples often ask for three in a row, here one is enough. Naming an old story on each stick is also the custom." },
      async play(t, tell) {
        let shake = 0, fall = 0, blocks = null, fly = 0; const wob = Array.from({ length: 22 }, () => rnd(-1, 1));
        t.scene((c, time) => {
          c.save(); c.translate(W / 2 - 60, 200); c.rotate(shake && !fall ? Math.sin(time * 34) * .13 : 0);
          wob.forEach((w, i) => { const up = i === 11 ? shake * 60 : shake ? Math.abs(Math.sin(time * 30 + i)) * 12 : 0; if (i === 11 && fall) return; c.fillStyle = i % 2 ? "#d9b26c" : "#c79a52"; c.fillRect(-48 + i * 4.4, -118 + w * 12 - up, 4, 120); c.fillStyle = "#cf4f33"; c.fillRect(-48 + i * 4.4, -118 + w * 12 - up, 4, 14); });
          const g = c.createLinearGradient(-58, 0, 58, 0); g.addColorStop(0, "#5b2c12"); g.addColorStop(.4, "#a65a2a"); g.addColorStop(1, "#4a220d"); c.fillStyle = g; c.beginPath(); c.roundRect(-58, -30, 116, 140, 8); c.fill(); letters(c, "籤", 0, 40, 40, "#f3d9a0"); c.restore();
          if (fall) { c.fillStyle = "#d9b26c"; plank(c, 350 + fall * 30, 60 + fall * 236, 150, 9, 1.4 - fall * 1.35)(); }
          if (blocks) blocks.forEach((flat, i) => { c.save(); c.translate(420 + i * 74, 170 - Math.sin(fly * Math.PI) * 110); c.rotate(fly * 9 * (i ? 1 : -1) + (i ? .5 : -.4)); c.fillStyle = "#b5402c"; c.beginPath(); c.arc(0, 0, 34, 0, Math.PI); c.quadraticCurveTo(0, 14, 34, 0); c.fill(); if (flat) { c.fillStyle = "#e08a64"; c.beginPath(); c.arc(0, 2, 27, .1, Math.PI - .1); c.quadraticCurveTo(0, 15, 27, 5); c.fill(); } c.restore(); });
        });
        for (;;) {
          fall = 0; blocks = null; await t.stir(2.2, p => { shake = Math.max(.01, p); }); await t.run(.7, p => { fall = Math.max(.01, p * p); }); shake = 0;
          tell({ zh: "掉出一支。点一下，掷筊问是不是它。", en: "One has fallen. Tap to throw the blocks and ask if it is yours." }); await t.tap();
          const flat = [Math.random() < .5, Math.random() < .5]; await t.run(.9, p => { fly = ease(p); blocks = flat; });
          if (flat[0] !== flat[1]) { tell({ zh: "圣筊，就是它。", en: "One flat, one round. This is the one." }); await t.run(1.3); return pick(CHINESE); }
          tell(flat[0] ? { zh: "两面都平，不是这支。再摇一次。", en: "Both flat. Not this one, so shake again." } : { zh: "两面都凸，是笑筊，还没问清楚。再摇一次。", en: "Both round, the laughing answer. Shake again." }); await t.run(1.2);
        }
      } },

    { id: "blocks", group: 0, name: { zh: "掷筊", en: "Moon blocks" }, act: { zh: "潮汕、闽南的跋杯：扔两片月牙", en: "Throw two crescents and ask" },
      how: { zh: "心里问：该看的是不是它？点一下，把两片筊扔出去。", en: "Ask: is this the one to look at? Tap to throw the two blocks." },
      old: { zh: "潮汕、闽南和台湾拜神时都这样问，也叫跋杯、博杯。一平一凸是圣筊，就是“是”；两面都平或都凸，就换一样再问。郑重的事要连得三次圣筊，这里一次就算。", en: "This is how a question is put to the gods in Chaoshan, southern Fujian and Taiwan. One flat and one round means yes. Two alike means ask about the next thing. Serious matters need three in a row, here one is enough." },
      answer: { zh: x => `你问的是“${x}”，两片筊一平一凸。那就先把它看清楚：现在是什么样，最晚哪天要定？`, en: x => `You asked about “${x}”, and one block fell flat, one round. So look at it first: how does it stand now, and by when must it be settled?` },
      async play(t, tell, { things }) {
        const order = things.map((_, i) => i).sort(() => Math.random() - .5); let flat = null, fly = 0, n = 0;
        t.scene(c => {
          const g = c.createRadialGradient(W / 2, 330, 20, W / 2, 330, 320); g.addColorStop(0, "#7a2418"); g.addColorStop(1, "#2a0d14"); c.fillStyle = g; c.beginPath(); c.roundRect(0, 0, W, H, 12); c.fill();
          fit(c, things[order[n]], W / 2, 52, 26, W - 60, "#f3d9a0");
          [0, 1].forEach(i => { const up = flat ? Math.sin(fly * Math.PI) * 120 : 0, s = i ? 1 : -1; block(c, W / 2 + s * (flat ? 44 + fly * 60 : 44), 222 - up, 1.7, flat ? flat[i] : false, flat ? s * fly * 9 + s * .3 : s * .3); });
        });
        for (;;) {
          await t.tap(); flat = [Math.random() < .5, Math.random() < .5]; await t.run(1, p => { fly = ease(p); });
          if (flat[0] !== flat[1]) { tell({ zh: "一平一凸，圣筊。就是它。", en: "One flat, one round. Yes, this one." }); await t.run(1.5); return { thing: order[n] }; }
          tell(flat[0] ? { zh: "两面都平，没应。再问下一样。", en: "Both flat: no yes yet. Ask about the next one." } : { zh: "两面都凸，也没应。再问下一样。", en: "Both round: no yes either. Ask about the next one." }); await t.run(1.3); n = (n + 1) % order.length; flat = null; fly = 0;
        }
      } },
    { id: "lodge", group: 0, name: { zh: "二十八宿", en: "The 28 lodges" }, act: { zh: "看今夜月亮住哪一宿", en: "See where the moon lodges tonight" },
      how: { zh: "左右拖动天空，找到月亮，看它今夜住在哪一宿。", en: "Drag the sky to find the moon and see which lodge it stays in tonight." },
      old: { zh: "中国自己的占星：月亮二十七天多走一圈，差不多一夜换一宿。位置按此刻真算，宿的边界用各宿的距星。每一宿管什么，多数取自《史记·天官书》。", en: "China's own star lore: the moon takes a little over twenty-seven days to go round and moves on about one lodge a night. Its place is worked out for this moment, and each lodge begins at its marker star. Most of what each lodge governs is from the Records of the Grand Historian." },
      play: (t, tell) => sky(t, tell, LODGES.map(lodgeAt), [..."角亢氐房心尾箕斗牛女虚危室壁奎娄胃昴毕觜参井鬼柳星张翼轸"], 30, "l") },
    { id: "pen", group: 0, name: { zh: "笔仙", en: "The spirit pen" }, act: { zh: "握住笔，等它自己走", en: "Hold the pen and let it move" },
      how: { zh: "按住笔，手放松，别用力。心里问：该看哪一样？", en: "Hold the pen loosely and do not push. Ask: which one should I look at?" },
      old: { zh: "和旧时的扶乩是一路：两人扶一支笔，看它自己写什么。笔真的会走，推它的却是自己的手，心理学叫意念动作。这里也一样，页面只是把你手上没察觉的微动放大。不请神，也不请鬼，所以也不用送。", en: "A cousin of fuji, the old spirit writing: two people hold one pen and see what it writes. The pen really moves, and what pushes it is your own hand. Psychologists call it the ideomotor effect. Here too the page only enlarges a drift you do not notice. No spirit is called, so none has to be sent home." },
      answer: { zh: x => `它停在“${x}”。推它过去的是你自己的手，所以不妨问问自己：这一样，你是不是早就有点不放心？`, en: x => `It stopped at “${x}”. Your own hand took it there, so ask yourself: has this one been on your mind already?` },
      play: (t, tell, more) => glide(t, tell, more, true) },

    { id: "tarot", group: 1, name: { zh: "塔罗", en: "Tarot" }, act: { zh: "洗牌、切牌、翻牌", en: "Shuffle, cut, turn" },
      how: { zh: "在桌面上把牌搅乱，再挑一张翻开。", en: "Stir the cards on the table, then turn one over." },
      old: { zh: "二十二张大牌。塔罗原是十五世纪意大利的纸牌游戏，十八世纪末才有人拿它占卜。这里不分正位和逆位。", en: "The 22 major arcana. Tarot began as a card game in fifteenth-century Italy and was used for divination from the late eighteenth. Upright and reversed are not told apart here." },
      async play(t, tell) {
        const cards = Array.from({ length: 22 }, () => ({ x: rnd(90, 470), y: rnd(80, 250), a: rnd(-2, 2) })); let gather = 0, fan = 0, turn = 0, one = -1;
        const back = (c, x, y, a, w = 62) => { c.fillStyle = "#14254d"; const out = plank(c, x, y, w, 98, a); c.strokeStyle = "#f2a53acc"; c.lineWidth = 2; c.strokeRect(-w / 2 + 5, -44, w - 10, 88); c.beginPath(); c.arc(0, 0, w / 5, 0, 7); c.stroke(); out(); };
        t.scene(c => {
          for (const k of cards) if (!gather) { const d = Math.hypot(k.x - t.hand.x, k.y - t.hand.y); if (t.hand.speed > 2 && d < 110) { k.x += (k.x - t.hand.x) / (d + 9) * 7 + rnd(-2, 2); k.y += (k.y - t.hand.y) / (d + 9) * 7 + rnd(-2, 2); k.a += .09; } k.x = Math.max(60, Math.min(500, k.x)); k.y = Math.max(65, Math.min(275, k.y)); }
          if (!fan) cards.forEach((k, i) => back(c, k.x + (W / 2 - k.x + i * .5) * gather, k.y + (H / 2 - k.y - i * .5) * gather, k.a * (1 - gather)));
          else for (let i = 0; i < 5; i++) { const over = Math.abs(t.hand.x - (120 + i * 80)) < 38 && one < 0; if (i === one && turn > .5) { c.fillStyle = "#f1dfb6"; plank(c, W / 2 + (i - 2) * 80 * fan, H / 2 - 14, 62 * (turn * 2 - 1), 98, 0)(); } else back(c, W / 2 + (i - 2) * 80 * fan, H / 2 - (over || i === one ? 14 : 0), 0, i === one ? Math.max(1, 62 * (1 - turn * 2)) : 62); }
        });
        await t.stir(2.6); tell({ zh: "收拢，切牌，摊开五张。挑一张。", en: "Gathered, cut, and five laid out. Pick one." }); await t.run(.8, p => { gather = Math.max(.001, ease(p)); }); await t.run(.5, p => { fan = Math.max(.001, ease(p)); });
        await t.tap(); one = Math.max(0, Math.min(4, Math.round((t.hand.x - 120) / 80))); await t.run(.7, p => { turn = p; }); await t.run(.4); return pick(Array.from({ length: 22 }, (_, i) => `t${String(i).padStart(2, "0")}`));
      } },
    { id: "runes", group: 1, name: { zh: "卢恩木片", en: "Rune lots" }, act: { zh: "撒在白布上，拾三片", en: "Cast on a cloth, lift three" },
      how: { zh: "点一下，把木片撒在白布上。然后抬头看天，凭手感拾起三片。", en: "Tap to scatter the lots on the white cloth. Then look up and lift three by feel." },
      old: { zh: "做法依塔西佗《日耳曼尼亚志》第十章：果树枝削成小片，刻上记号，撒在白布上，望着天拾三次。他没有说记号是卢恩字母，用这二十四个字母是后人的做法。这里读你最后拾起的一片。", en: "After Tacitus, Germania 10: slips cut from a fruit tree, marked, strewn on a white cloth and taken up three times while looking at the sky. He never says the marks were runes. Using these 24 letters is a later practice. Here the last one you lift is read." },
      async play(t, tell) {
        const mark = "ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ", lots = [...mark].map((m, i) => ({ m, i, x: rnd(110, 450), y: rnd(80, 262), a: rnd(-1.5, 1.5), up: 0 })).sort(() => Math.random() - .5), got = []; let cast = 0;
        t.scene(c => {
          c.fillStyle = "#e9e6dd"; c.beginPath(); c.moveTo(70, 44); c.quadraticCurveTo(280, 28, 496, 50); c.quadraticCurveTo(508, 170, 486, 298); c.quadraticCurveTo(270, 312, 62, 292); c.quadraticCurveTo(78, 170, 70, 44); c.fill(); c.strokeStyle = "#b9b4a4"; c.lineWidth = 1; line(c, [[190, 40], [200, 300]]); line(c, [[372, 42], [362, 302]]);
          const near = got.length < 3 && cast >= 1 ? nearest() : null;
          for (const k of lots) { const n = got.indexOf(k), p = cast, x = (W / 2 + (k.x - W / 2) * p) * (1 - k.up) + (180 + n * 100) * k.up, y = (-40 + (k.y + 40) * p) * (1 - k.up) + 165 * k.up; c.fillStyle = k === near ? "#d49a52" : "#9a6a35"; const s = 1 + k.up, out = plank(c, x, y, 22 * s, 40 * s, (k.a + (1 - p) * 8) * (1 - k.up)); if (k.up > .5) letters(c, k.m, 0, 2, 40, "#2b1608"); out(); }
        });
        const nearest = () => lots.filter(k => !got.includes(k)).reduce((a, k) => (Math.hypot(k.x - t.hand.x, k.y - t.hand.y) < Math.hypot(a.x - t.hand.x, a.y - t.hand.y) ? k : a));
        await t.tap(); await t.run(.8, p => { cast = ease(p); }); tell({ zh: "拾三片，一片一片来。", en: "Lift three, one at a time." });
        while (got.length < 3) { await t.tap(); const k = nearest(); got.push(k); lots.splice(lots.indexOf(k), 1); lots.push(k); await t.run(.45, p => { k.up = ease(p); }); }
        await t.run(1.2); return `r${String(got[2].i + 1).padStart(2, "0")}`;
      } },
    { id: "sand", group: 1, name: { zh: "沙占", en: "Sand marks" }, act: { zh: "在沙上点四行", en: "Dot four rows in the sand" },
      how: { zh: "在沙上一下一下地点，别数。停一停，就换下一行，一共四行。", en: "Tap dots into the sand without counting. Pause to start the next row. Four rows." },
      old: { zh: "起于阿拉伯世界，后来传到非洲和欧洲。每行点数是单就记一点，是双就记两点，四行合成十六种图形之一。完整的做法要点十六行，这里只取第一个图形。", en: "It began in the Arab world and spread to Africa and Europe. An odd row counts as one dot and an even row as two, and four rows make one of sixteen figures. The full method takes sixteen rows. Here only the first figure is made." },
      async play(t, tell) {
        const rows = [[], [], [], []], grain = Array.from({ length: 700 }, () => [rnd(24, 536), rnd(20, 320), rnd(.5, 1.5)]); let row = 0, marks = 0;
        t.scene(c => {
          const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#d9b880"); g.addColorStop(1, "#b58d54"); c.fillStyle = g; c.beginPath(); c.roundRect(20, 16, 520, 308, 14); c.fill(); c.fillStyle = "#8d683855"; for (const [x, y, r] of grain) c.fillRect(x, y, r, r);
          if (row < 4) { c.fillStyle = "#fff3"; c.fillRect(34, 32 + row * 72, 400, 62); }
          rows.forEach((r, j) => { r.forEach((x, i) => { c.fillStyle = "#6b4a22"; disc(c, x, 64 + j * 72 + (i * 7 % 9) - 4, 6.5); c.fillStyle = "#e8cc9a88"; c.fillRect(x - 5, 71 + j * 72 + (i * 7 % 9) - 4, 10, 1.5); }); if (j < row) { c.fillStyle = INK; if (r.length % 2) disc(c, 486, 64 + j * 72, 9); else { disc(c, 472, 64 + j * 72, 9); disc(c, 500, 64 + j * 72, 9); } } });
        });
        while (row < 4) {
          const mine = rows[row], add = async () => { await t.tap(); if (mine !== rows[row]) return; marks++; const last = mine.at(-1) ?? 30; mine.push(last > 410 ? 60 + rnd(0, 300) : last + rnd(17, 26)); };
          await add(); for (;;) { const seen = marks; let live = true; const more = () => add().then(() => { if (live) more(); }); more(); do { marks = 0; await t.run(.95); } while (marks); live = false; break; }
          row++; if (row < 4) tell({ zh: `${["一", "二", "三"][row - 1]}行好了，是${mine.length % 2 ? "单" : "双"}数。接着点下一行。`, en: `Row ${row} is ${mine.length % 2 ? "odd" : "even"}. Now the next one.` });
        }
        await t.run(1); return FIGURES[rows.map(r => (r.length % 2 ? 1 : 2)).join("")];
      } },
    { id: "moon", group: 1, name: { zh: "观月", en: "Finding the moon" }, act: { zh: "找今夜的月亮", en: "Find tonight's moon" },
      how: { zh: "左右拖动天空，找到今夜的月亮。", en: "Drag the sky until you find tonight's moon." },
      old: { zh: "月亮的位置是按此刻的时间真算出来的，今天来问的人多半落在同一宫。黄道十二宫起于巴比伦。这里按占星用的十二宫来分，和天上真正的星座如今差了将近一宫。", en: "The moon's place is worked out for this very moment, so most people who ask today get the same sign. The twelve signs began in Babylon. These are the signs astrologers use, which now sit almost one sign away from the constellations." },
      play: (t, tell) => sky(t, tell, SIGNS.map((_, i) => i * 30), SIGNS, 30, "z") },
    { id: "sun", group: 1, name: { zh: "星座", en: "Your sun sign" }, act: { zh: "把太阳转到生日那天", en: "Turn the sun to your birthday" },
      how: { zh: "拖动太阳，转到你生日那天。", en: "Drag the sun round to your birthday." },
      old: { zh: "看的是出生那天太阳在黄道哪一宫，交界的日子每年会差一天。生日只留在这个页面里。1985 年《自然》上的双盲测试没有发现星盘能说准性格，所以这里只把它当成换一双眼睛看同一件事。", en: "This is where the sun stood on the day you were born. The day a sign begins shifts by a day between years. Your birthday stays on this page. A double-blind test in Nature in 1985 did not find that birth charts describe character, so take it as another pair of eyes on the same matter." },
      async play(t, tell, { choose, zh }) {
        let day = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 1)) / 864e5) % 365, old = null, keys = t.hand.x; const R = 118, X = W / 2, Y = H / 2;
        const date = d => new Date(Date.UTC(2001, 0, 1 + d, 12)), at = d => sunAt(date(d)), spot = (deg, r) => { const a = (180 - deg) * Math.PI / 180; return [X + r * Math.cos(a), Y + r * Math.sin(a)]; };
        t.scene((c, time) => {
          const a = Math.atan2(t.hand.y - Y, t.hand.x - X);
          if (t.hand.down) { if (old !== null) { let turn = a - old; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); day = ((day - turn / (2 * Math.PI) * 365) % 365 + 365) % 365; } old = a; } else { if (old === null && Math.abs(t.hand.x - keys) === 22) day = (day + Math.sign(t.hand.x - keys) + 365) % 365; old = null; } keys = t.hand.x; if (!t.hand.down && (keys < 30 || keys > W - 30)) keys = t.hand.x = W / 2;
          const now = at(day), here = Math.floor(now / 30); c.strokeStyle = "#f2a53a66"; c.lineWidth = 1.4; for (const r of [R + 34, R - 14]) { c.beginPath(); c.arc(X, Y, r, 0, 7); c.stroke(); }
          c.fillStyle = "#f2a53a22"; c.beginPath(); c.arc(X, Y, R + 34, Math.PI - here * Math.PI / 6 - Math.PI / 6, Math.PI - here * Math.PI / 6); c.arc(X, Y, R - 14, Math.PI - here * Math.PI / 6, Math.PI - here * Math.PI / 6 - Math.PI / 6, true); c.fill();
          SIGNS.forEach((s, i) => { line(c, [spot(i * 30, R - 14), spot(i * 30, R + 34)]); letters(c, s, ...spot(i * 30 + 15, R + 10), i === here ? 30 : 22, i === here ? LAMP : PALE); });
          const [x, y] = spot(now, R - 42), g = c.createRadialGradient(x, y, 4, x, y, 40); g.addColorStop(0, "#ffd98acc"); g.addColorStop(1, "#ffd98a00"); c.fillStyle = g; c.fillRect(x - 40, y - 40, 80, 80); c.fillStyle = "#ffd98a"; disc(c, x, y, 13 + Math.sin(time * 2));
          letters(c, date(day).toLocaleDateString(zh ? "zh-CN" : "en-GB", { month: "long", day: "numeric", timeZone: "UTC" }), X, Y, zh ? 26 : 21, "#fff");
        });
        await choose([{ zh: "就是这天", en: "This is the day" }]); tell({ zh: "太阳那天在这里。", en: "The sun stood here that day." }); await t.run(.8); return `s${String(Math.floor(at(day) / 30) + 1).padStart(2, "0")}`;
      } },
    { id: "palm", group: 1, name: { zh: "手相", en: "Palm lines" }, act: { zh: "照自己的手描三条线", en: "Trace three lines from your hand" },
      how: { zh: "摊开左手看着。先描智慧线：从虎口往对面，照你手上的样子画。", en: "Look at your open left hand. First trace the head line: from between thumb and finger across the palm, as yours runs." },
      old: { zh: "三条线的看法取自二十世纪初的手相书，作者用的笔名叫 Cheiro。手纹和性格、前程没有查得到的关系。围着拇指的那条生命线，这里不看：我们不谈寿命。不开摄像头，画的线也不离开这个页面。", en: "The three lines are read as in the palmistry books of Cheiro, from the early 1900s. No link between palm lines and character or fortune has been shown. The life line around the thumb is left out, because this mirror does not talk about how long anyone lives. There is no camera, and what you trace stays on this page." },
      async play(t, tell) {
        const done = []; let now = [], ghost = 0;
        const GHOST = [[[214, 196], [270, 206], [330, 226]], [[352, 168], [310, 178], [262, 158], [250, 142]], [[284, 296], [282, 240], [278, 178]]];
        t.scene((c, time) => {
          hand(c); c.lineCap = c.lineJoin = "round"; c.strokeStyle = "#9b6a4877"; c.lineWidth = 2.5; line(c, [[212, 190], [240, 206], [254, 240], [248, 290]].flatMap((p, i, a) => i < 3 ? [p, [(p[0] + a[i + 1][0]) / 2 + 4, (p[1] + a[i + 1][1]) / 2 - 2]] : [p]));
          if (GHOST[ghost] && !now.length) { c.setLineDash([3, 8]); c.lineDashOffset = -time * 14; c.strokeStyle = "#b5402caa"; line(c, GHOST[ghost]); c.setLineDash([]); }
          c.strokeStyle = "#b5402c"; c.lineWidth = 4; for (const s of [...done, now]) if (s.length > 1) line(c, s);
        });
        const stroke = async () => { for (;;) { while (!t.hand.down) await t.run(.01); now = []; while (t.hand.down) { const p = [t.hand.x, t.hand.y], q = now.at(-1); if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 3) now.push(p); await t.run(.01); } const s = now; if (ghost === 2 || s.length > 1 && Math.hypot(s[0][0] - s.at(-1)[0], s[0][1] - s.at(-1)[1]) > 40) { done.push(s); now = []; return s; } now = []; } };
        const wide = s => Math.max(...s.map(p => p[0])) - Math.min(...s.map(p => p[0]));
        const head = await stroke(), ends = [...head].sort((a, b) => a[0] - b[0]), bent = ends.at(-1)[1] - ends[0][1] > wide(head) * .28;
        tell(bent ? { zh: "往下弯的一条。再描感情线：从小指下面往食指方向画。", en: "It slopes down. Now the heart line: from below the little finger towards the first finger." } : { zh: "比较平直的一条。再描感情线：从小指下面往食指方向画。", en: "It runs fairly straight. Now the heart line: from below the little finger towards the first finger." }); ghost = 1;
        const heart = await stroke(), short = Math.min(...heart.map(p => p[0])) > 268;
        tell({ zh: "最后是事业线：从手腕往中指画。手上没有这条，就在手掌上点一下。", en: "Last, the fate line: from the wrist up towards the middle finger. If you have none, just tap the palm." }); ghost = 2;
        const fate = await stroke(), none = fate.length < 2 || Math.hypot(fate[0][0] - fate.at(-1)[0], fate[0][1] - fate.at(-1)[1]) < 40; ghost = 3; await t.run(1);
        return `p${String(1 + bent * 4 + short * 2 + none * 1).padStart(2, "0")}`;
      } },
    { id: "board", group: 1, name: { zh: "通灵板", en: "Talking board" }, act: { zh: "手放上去，等它自己滑", en: "Rest your hand and let it slide" },
      how: { zh: "手指按住小木板，别用力。问它：该看哪一样？", en: "Rest a finger on the little board without pushing. Ask it: which one should I look at?" },
      old: { zh: "十九世纪末在美国流行的客厅游戏。木板真的会自己走，但推它的是你自己：手会做出你没察觉的小动作，法拉第 1853 年用桌子做实验证明过。这里也一样，页面只是把你手上的微动放大。没有请任何人来。", en: "A parlour game from late nineteenth-century America. The board really does move by itself, and the one who moves it is you: hands make small movements their owner does not notice, as Faraday showed with turning tables in 1853. Here too the page only enlarges the small drift of your hand. Nobody has been called." },
      answer: { zh: x => `它停在“${x}”。推它过去的是你自己的手，所以不妨问问自己：这一样，你是不是早就有点不放心？`, en: x => `It stopped at “${x}”. Your own hand took it there, so ask yourself: has this one been on your mind already?` },
      play: (t, tell, more) => glide(t, tell, more, false) },

    { id: "augury", group: 2, name: { zh: "罗马观鸟", en: "Roman augury" }, act: { zh: "用弯杖划开天空", en: "Mark out the sky" },
      how: { zh: "按住，从一头划到另一头，把天空分成两半。然后安静地等鸟来。", en: "Press and draw a line across the sky to divide it. Then wait for the birds in silence." },
      old: { zh: "依李维《罗马史》卷一第十八章：占者执弯杖划分天区，说明要看什么，再等征兆。罗马人以左为吉，左右哪边算数还要看是什么鸟。", en: "After Livy 1.18: the augur divides the sky with a crooked staff, names the signs he asks for, and waits. Romans held the left to be the lucky side, though it also depended on the bird." },
      async play(t, tell) {
        const kind = pick(ids("u", 6)), marks = []; let done = 0, wait = 0, fly = 0;
        t.scene((c, time) => {
          const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#1c3a78"); g.addColorStop(.72, "#c98a52"); g.addColorStop(1, "#f0c27a"); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = "#132244"; c.beginPath(); c.moveTo(0, H); c.lineTo(0, 290); c.quadraticCurveTo(140, 250, 270, 292); c.quadraticCurveTo(420, 262, W, 286); c.lineTo(W, H); c.fill();
          c.strokeStyle = "#fff3d6"; c.lineWidth = 2; if (!done && marks.length > 1) line(c, marks); if (done) { c.globalAlpha = .8; c.setLineDash([7, 7]); line(c, [[W / 2, 285], [W / 2, 285 - done * 275]]); c.setLineDash([]); c.globalAlpha = done; letters(c, AR.left(), 90, 34, 20, "#fff3d6"); letters(c, AR.right(), W - 90, 34, 20, "#fff3d6"); c.globalAlpha = 1; }
          else { const { x, y } = t.hand; c.strokeStyle = "#7a4a1d"; c.lineWidth = 6; c.lineCap = "round"; line(c, [[x, y], [x + 8, y + 90]]); c.beginPath(); c.arc(x + 11, y, 11, Math.PI, Math.PI * 2.6); c.stroke(); }
          c.fillStyle = "#0a1428"; if (fly) flock(c, kind, fly, time, W, H);
        });
        for (;;) { await t.tap(); marks.length = 0; while (t.hand.down) { marks.push([t.hand.x, t.hand.y]); await t.run(.03); if (Math.abs(t.hand.x - marks[0][0]) > 240) break; } const wide = marks.length && Math.abs(t.hand.x - marks[0][0]); if (wide > 240 || wide < 3) break; tell({ zh: "再划长一点，从一头到另一头。", en: "A longer line, from one side to the other." }); }  // a plain press is enough from the keyboard
        await t.run(.7, p => { done = Math.max(.01, ease(p)); }); tell({ zh: "天空分好了。别出声，等。", en: "The sky is divided. Keep silent and wait." }); await t.run(rnd(1.6, 3.2));
        if (kind === "u05") { await t.run(3); tell({ zh: "没有鸟来。这也是一个答案。", en: "No bird comes. That is an answer too." }); await t.run(1.4); } else { await t.run(3.4, p => { fly = Math.max(.001, p); }); await t.run(.4); } return kind;
      } },
    { id: "hens", group: 2, name: { zh: "罗马圣鸡", en: "The sacred chickens" }, act: { zh: "撒一把粮，看它吃不吃", en: "Scatter grain and watch" },
      how: { zh: "点一下，撒一把粮，看圣鸡肯不肯吃。", en: "Tap to scatter grain, and see whether the sacred chickens will eat." },
      old: { zh: "罗马军队出征带着圣鸡。抢着吃、粮粒掉在地上是最好的兆，不肯吃是凶兆，西塞罗两样都记过。", en: "Roman armies took sacred chickens along. Eating so greedily that grain fell to the ground was the best sign, refusing was a bad one. Cicero tells of both." },
      async play(t, tell) {
        const eats = Math.random() < .5, birds = [{ x: 150, v: 1 }, { x: 420, v: -1 }], grain = []; let thrown = 0, near = 0, peck = 0, away = 0;
        t.scene((c, time) => {
          c.fillStyle = "#4b3a22"; c.beginPath(); c.ellipse(W / 2, 268, 250, 52, 0, 0, 7); c.fill();
          grain.forEach((g, i) => { if (peck && i / grain.length < peck * .8) return; c.fillStyle = "#f0cf7c"; c.fillRect(g.x, g.y - (1 - thrown) * 190, 5, 3); });
          birds.forEach((b, i) => hen(c, b.x + (W / 2 - b.v * 74 - b.x) * near - b.v * away * 130, 226 + i * 14, peck && !away ? Math.max(0, Math.sin(time * 11 + i * 2)) * .95 : near && !eats ? .12 * Math.sin(time * 2 + i) : 0, away ? -b.v : b.v));
          if (peck) { c.fillStyle = "#f0cf7c"; for (let i = 0; i < 8; i++) c.fillRect(W / 2 - 50 + i * 14, 240 + ((time * 70 + i * 23) % 40), 4, 3); }
        });
        await t.tap(); for (let i = 0; i < 46; i++) grain.push({ x: W / 2 + rnd(-90, 90), y: 268 + rnd(-22, 26) }); await t.run(.6, p => { thrown = p * p; }); await t.run(1.2, p => { near = ease(p); });
        if (eats) { await t.run(2.4, p => { peck = Math.max(.01, p); }); tell({ zh: "抢着吃，粮粒掉了一地。", en: "They eat so fast that the grain falls to the ground." }); await t.run(1.2); return "k01"; }
        await t.run(1.6); tell({ zh: "看了看，走开了。它不吃。", en: "They look at it and walk away. They will not eat." }); await t.run(1.4, p => { away = ease(p); }); return "ro03";
      } },
    { id: "delphi", group: 2, name: { zh: "德尔斐神谕", en: "The oracle at Delphi" }, act: { zh: "洒水、问神", en: "Sprinkle, then ask" },
      how: { zh: "先往山羊身上洒水。它抖一抖，才准你问。", en: "Sprinkle water on the goat. Only if it shivers may you ask." },
      old: { zh: "古希腊人记下的规矩：山羊被洒水后抖身，才算神答应见你，女祭司随后坐上三足鼎。这里的回答是一个希腊人问神谕的故事，它常常要你自己听懂。原本的山羊要献祭，这里免了。", en: "The old rule: the god received you only if the goat shook when sprinkled. Then the Pythia took her seat on the tripod. The answer here is a Greek story of prophecy, and it is up to you to understand it. The goat was sacrificed in the end. Not here." },
      async play(t, tell) {
        const drops = []; let shiver = 0, fade = 0, mist = 0;
        t.scene((c, time) => {
          if (fade < 1) { c.globalAlpha = 1 - fade; c.fillStyle = "#26375f"; c.beginPath(); c.ellipse(W / 2, 258, 170, 22, 0, 0, 7); c.fill(); goat(c, W / 2 - 10, 206, shiver ? Math.sin(time * 60) * 5 * shiver : 0); c.fillStyle = "#9fd0ff"; for (const d of drops) { d.y += d.v; d.v += .35; disc(c, d.x, d.y, 2.6); } c.globalAlpha = 1; }
          if (fade) { c.globalAlpha = fade; c.strokeStyle = "#c98a3e"; c.lineWidth = 6; c.lineCap = "round"; line(c, [[232, 300], [250, 206]]); line(c, [[328, 300], [310, 206]]); line(c, [[280, 310], [280, 210]]); c.fillStyle = "#c98a3e"; c.beginPath(); c.ellipse(280, 200, 58, 15, 0, 0, 7); c.fill(); c.fillStyle = "#6d3f17"; c.beginPath(); c.ellipse(280, 196, 46, 9, 0, 0, 7); c.fill(); smoke(c, 280, 194, time, .5 + mist); c.fillStyle = "#6f9a5c"; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { c.save(); c.translate(280 + s * (70 + i * 7), 206 - i * 16); c.rotate(s * (.5 + (i % 2) * .9)); c.beginPath(); c.ellipse(0, 0, 5, 14, 0, 0, 7); c.fill(); c.restore(); } c.globalAlpha = 1; }
        });
        for (let n = 1; ; n++) { await t.tap(); for (let i = 0; i < 16; i++) drops.push({ x: W / 2 + rnd(-70, 60), y: rnd(20, 90), v: rnd(1, 3) }); await t.run(.7); if (Math.random() < .45 || n > 2) break; tell({ zh: "它没动。再洒一次。", en: "It does not move. Sprinkle again." }); }
        await t.run(.8, p => { shiver = 1 - p; }); shiver = 0; tell({ zh: "它抖了，神答应见你。按住，把你的事默念一遍。", en: "It shivers. The god will receive you. Press and hold while you put your question." }); await t.run(.8, p => { fade = p; });
        await t.hold(2.4, p => { mist = p; }); await t.run(.7); return pick(GREEK);
      } },
    { id: "lots", group: 2, name: { zh: "希伯来拈阄", en: "Hebrew lots" }, act: { zh: "从衣兜里拈一枚", en: "Draw one from the lap" },
      how: { zh: "把手伸进衣褶里，按住，往上提出一枚。", en: "Reach into the fold of the cloth, press, and lift one lot out." },
      old: { zh: "《箴言》里说签放在怀里，《约拿书》里船上的人也拈过阄。经书没有写签的样子，这里的石片是想象的。每一枚对应一个希伯来先知故事。", en: "Proverbs speaks of the lot cast into the lap, and the sailors in Jonah cast lots too. Scripture does not say what they looked like, so these stones are imagined. Each stands for a story of the Hebrew prophets." },
      async play(t, tell) {
        let lift = 0, x = W / 2; const rest = Array.from({ length: 11 }, () => [rnd(170, 390), rnd(214, 246), rnd(-1, 1)]);
        t.scene(c => {
          if (t.hand.down) x += (Math.max(180, Math.min(380, t.hand.x)) - x) * .15; const stone = (X, y, a, s = 1) => { c.save(); c.translate(X, y); c.rotate(a); c.scale(s, s); c.fillStyle = "#cbbfa3"; c.beginPath(); c.ellipse(0, 0, 19, 12, 0, 0, 7); c.fill(); c.strokeStyle = "#7c705a"; c.lineWidth = 1.6; c.stroke(); c.restore(); };
          c.fillStyle = "#35528f"; c.beginPath(); c.moveTo(70, 160); c.quadraticCurveTo(280, 236, 490, 160); c.lineTo(520, 330); c.lineTo(40, 330); c.fill(); for (const [a, b, r] of rest) stone(a, b, r);
          stone(x, 232 - lift * 150, lift * .4, 1 + lift * 1.6); c.fillStyle = "#4a6bb0"; c.beginPath(); c.moveTo(48, 214); c.quadraticCurveTo(280, 300, 512, 214); c.lineTo(530, H); c.lineTo(30, H); c.fill(); c.strokeStyle = "#ffffff55"; c.lineWidth = 3; for (const k of [0, 14, 28]) { c.beginPath(); c.moveTo(46, 232 + k); c.quadraticCurveTo(280, 318 + k, 514, 232 + k); c.stroke(); }
        });
        await t.hold(1.5, p => { lift = ease(p); }); tell({ zh: "就是这一枚。", en: "This is the one." }); await t.run(1); return pick(HEBREW);
      } },
    { id: "seeress", group: 2, name: { zh: "北欧女先知", en: "The Norse seeress" }, act: { zh: "围成一圈，把歌唱住", en: "Hold the song for her" },
      how: { zh: "按住别松手，替她把歌唱住。歌声合拢，她就开口。", en: "Press and do not let go. Hold the song until the ring closes, and she will speak." },
      old: { zh: "《红发埃里克萨迦》写过一次：女先知执杖坐上高座，女人们围着她唱歌，唱完她才说话。歌词没有传下来，这里只有一圈光。", en: "The Saga of Erik the Red describes it: the seeress sits on a high seat with her staff while the women sing in a ring around her, and then she speaks. The words of the song are lost. Here it is a ring of light." },
      async play(t, tell) {
        let ring = 0;
        t.scene((c, time) => {
          c.save(); c.translate(W / 2, 176); for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * Math.PI - Math.PI / 2, on = i / 24 < ring, s = on ? 1 + .35 * Math.sin(time * 5 + i) : 0; c.fillStyle = on ? `rgba(242,165,58,${.75 + s * .15})` : "#cfd9ee33"; disc(c, Math.cos(a) * 210, Math.sin(a) * 120, 4 + s * 4); if (on) { c.strokeStyle = `rgba(242,165,58,${.12 + .1 * s})`; c.lineWidth = 1.5; line(c, [[Math.cos(a) * 200, Math.sin(a) * 112], [0, -20]]); } }
          c.fillStyle = "#26375f"; c.fillRect(-34, 34, 68, 34); c.fillRect(-26, -46, 6, 84); c.fillRect(20, -46, 6, 84); c.fillStyle = "#0c1733"; c.strokeStyle = `rgba(242,165,58,${.35 + ring * .65})`; c.lineWidth = 2; c.beginPath(); c.moveTo(-28, 62); c.quadraticCurveTo(-24, -14, -11, -30); c.quadraticCurveTo(-15, -62, 0, -64); c.quadraticCurveTo(15, -62, 11, -30); c.quadraticCurveTo(24, -14, 28, 62); c.closePath(); c.fill(); c.stroke(); c.fillStyle = `rgba(255,220,160,${ring})`; disc(c, -4, -46, 1.7); disc(c, 5, -46, 1.7);
          c.strokeStyle = "#a8692b"; c.lineWidth = 4; c.lineCap = "round"; line(c, [[38, 68], [34, -66]]); c.fillStyle = LAMP; disc(c, 34, -70, 6); c.restore();
        });
        await t.hold(3.4, p => { ring = p; }); tell({ zh: "歌停了。她开口了。", en: "The song ends. She speaks." }); await t.run(1.2); return pick(NORSE);
      } },
    { id: "cup", group: 2, name: { zh: "杯中观油", en: "Oil in the cup" }, act: { zh: "往水里滴一滴油", en: "Let a drop fall on water" },
      how: { zh: "点一下，往水里滴一滴油，看它散成什么样子。", en: "Tap to let a drop of oil fall on the water, and watch what it becomes." },
      old: { zh: "巴比伦人看油在水里的变化，《创世记》里约瑟也有一只占卜用的银杯。泥板上的断语这里没有采用，油散开以后，给你一个两河、埃及或波斯的故事。", en: "Babylonians watched oil on water, and Joseph in Genesis has a silver cup for divining. The meanings on the clay tablets are not used here. When the oil has spread you are given a story from Mesopotamia, Egypt or Persia." },
      async play(t, tell) {
        let fall = 0, spread = 0, spot = { x: W / 2, y: H / 2 }; const parts = Array.from({ length: 5 }, (_, i) => ({ a: rnd(0, 6.3), d: i ? rnd(30, 84) : 0, r: i ? rnd(9, 26) : rnd(28, 46), k: rnd(0, 6) }));
        t.scene((c, time) => {
          c.fillStyle = "#8d9ab3"; disc(c, W / 2, H / 2, 158); c.fillStyle = "#c9d2e2"; disc(c, W / 2, H / 2, 150); const g = c.createRadialGradient(W / 2 - 40, H / 2 - 50, 10, W / 2, H / 2, 142); g.addColorStop(0, "#23508c"); g.addColorStop(1, "#0a1a3c"); c.fillStyle = g; disc(c, W / 2, H / 2, 140);
          c.save(); c.beginPath(); c.arc(W / 2, H / 2, 140, 0, 7); c.clip(); if (spread) { c.strokeStyle = `rgba(207,217,238,${.5 * (1 - spread)})`; c.lineWidth = 2; for (const k of [0, .25, .5]) { c.beginPath(); c.arc(spot.x, spot.y, Math.max(0, spread - k) * 260, 0, 7); c.stroke(); } }
          if (spread) for (const p of parts) { const s = ease(spread * 1.3), x = spot.x + Math.cos(p.a + spread) * p.d * s, y = spot.y + Math.sin(p.a + spread) * p.d * s, h = c.createRadialGradient(x - p.r * .3, y - p.r * .3, 1, x, y, p.r * (.4 + s)); h.addColorStop(0, "#ffe9b0ee"); h.addColorStop(.6, "#e9a844bb"); h.addColorStop(.86, "#b6e0c888"); h.addColorStop(1, "#d59ad600"); c.fillStyle = h; c.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * 2 * Math.PI, r = p.r * (.4 + s) * (1 + .13 * Math.sin(a * 3 + time * 1.4 + p.k)); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); }
          c.restore(); if (!spread) { const x = fall ? spot.x : t.hand.x, y = fall ? spot.y - (1 - fall) * 90 : t.hand.y - 90; c.fillStyle = LAMP; c.beginPath(); c.moveTo(x, y - 18); c.quadraticCurveTo(x + 12, y + 4, x, y + 8); c.quadraticCurveTo(x - 12, y + 4, x, y - 18); c.fill(); }
        });
        const at = await t.tap(), d = Math.hypot(at.x - W / 2, at.y - H / 2), k = Math.min(1, 80 / (d || 1)); spot = { x: W / 2 + (at.x - W / 2) * k, y: H / 2 + (at.y - H / 2) * k };
        await t.run(.4, p => { fall = Math.max(.01, p * p); }); await t.run(3.6, p => { spread = Math.max(.001, p); }); return pick(OLDEST);
      } },
    { id: "mirror", group: 2, name: { zh: "黑曜石镜", en: "The obsidian mirror" }, act: { zh: "一直看着，等雾散", en: "Keep looking into it" },
      how: { zh: "按住镜面，一直看着它，等烟散开。", en: "Press the glass and keep looking until the smoke clears." },
      old: { zh: "阿兹特克的神叫「烟雾之镜」，祭司看黑曜石镜。其中一面后来到了英国人约翰·迪伊手里。烟散以后，给你一个来自美洲、印度、凯尔特、斯拉夫、莎士比亚或近代的预言故事。", en: "An Aztec god is called Smoking Mirror, and priests looked into mirrors of obsidian. One of them came to John Dee in England. When the smoke clears you are given a story of prophecy from the Americas, India, the Celts, the Slavs, Shakespeare or modern times." },
      async play(t, tell) {
        let clear = 0;
        t.scene((c, time) => {
          c.save(); c.translate(W / 2, H / 2 + 6); c.fillStyle = "#6b4a22"; disc(c, 0, 0, 152); c.fillRect(-15, -168, 30, 30); const g = c.createRadialGradient(-50, -60, 6, 0, 0, 142); g.addColorStop(0, "#4b5672"); g.addColorStop(.35, "#10131c"); g.addColorStop(1, "#05060a"); c.fillStyle = g; disc(c, 0, 0, 142); c.beginPath(); c.arc(0, 0, 142, 0, 7); c.clip();
          c.globalAlpha = clear; const f = c.createRadialGradient(0, 20, 2, 0, 20, 70); f.addColorStop(0, "#ffe2a6"); f.addColorStop(.3, "#f2a53a99"); f.addColorStop(1, "#f2a53a00"); c.fillStyle = f; c.fillRect(-140, -140, 280, 280); c.globalAlpha = 1;
          for (let i = 0; i < 26; i++) { const a = i * 2.4 + time * .25, r = 20 + (i * 47 % 110) + clear * 130; c.fillStyle = `rgba(190,200,220,${.13 * (1 - clear * .7)})`; disc(c, Math.cos(a) * r, Math.sin(a * 1.3) * r, 46); } c.restore();
        });
        await t.hold(3.2, p => { clear = p; }); tell({ zh: "烟散了，有东西在里面。", en: "The smoke has cleared. There is something in it." }); await t.run(1.1); return pick(REST);
      } },

    { id: "type", group: 3, name: { zh: "十六型人格", en: "Sixteen types" }, act: { zh: "MBTI 那一路，八道题", en: "In the manner of MBTI, eight questions" },
      how: { zh: "就想着手上这件事来选，靠哪边近就点哪边。", en: "Keep this matter in mind and choose the side that is closer to you." },
      old: { zh: "四对字母来自迈尔斯和布里格斯，她们依据的是荣格 1921 年的《心理类型》。题目是我们自己写的，不是官方的 MBTI 测验。这类测验隔几周再做，不少人会换一型，所以别拿它给人定性。", en: "The four pairs of letters come from Myers and Briggs, who built on Jung's Psychological Types of 1921. The questions are our own and this is not the official MBTI. Many people get another type when they repeat such a test some weeks later, so do not use it to label anyone." },
      ask: [["先找人聊一圈", "先自己想一阵", "Talk it over with people", "Think it over alone"], ["先看手头有什么、缺什么", "先想它最后会变成什么样", "See what is there and what is missing", "Picture what it could become"], ["出了分歧，先讲道理", "出了分歧，先顾人", "In a dispute, reasons first", "In a dispute, people first"], ["早早定下来才踏实", "留着余地才踏实", "At ease once it is settled", "At ease while it is open"],
        ["人多的时候更有劲", "一个人的时候更有劲", "More energy in company", "More energy alone"], ["信做过的、见过的", "信直觉和苗头", "Trust what has been done", "Trust a hunch"], ["宁可说得直一点", "宁可说得软一点", "Rather blunt", "Rather gentle"], ["按计划走，改动会烦", "边走边改，计划会闷", "Changes to a plan annoy me", "Fixed plans bore me"]],
      score(v) { const poles = [["E", "I"], ["S", "N"], ["T", "F"], ["J", "P"]], sum = [0, 1, 2, 3].map(i => v[i] + v[i + 4]), code = sum.map((s, i) => poles[i][s > 0 ? 1 : 0]).join(""); return { id: `m${String(TYPES.indexOf(code) + 1).padStart(2, "0")}`, bars: sum.map((s, i) => [poles[i][0], poles[i][1], (s + 4) / 8]) }; } },
    { id: "five", group: 3, name: { zh: "大五人格", en: "The big five" }, act: { zh: "心理学家更认的一种，十道题", en: "The one psychologists use, ten questions" },
      how: { zh: "靠哪边近就点哪边，不用多想。", en: "Choose the side that is closer to you. Do not think long." },
      old: { zh: "五个维度在许多国家重复得出过，对工作表现等有一定的预测力，是心理学研究里用得最多的一种。这里只有十道自己写的短题，得到的是粗略样子，不是诊断。结果取你最偏的那一头。", en: "These five dimensions have been found again in many countries and predict things such as job performance to some degree. They are the ones research uses most. These are ten short questions of our own, so the result is a rough picture and not a diagnosis. The sign is the side you lean to most." },
      ask: [["喜欢用过的办法", "喜欢没试过的办法", "Prefer ways I know", "Prefer ways I have not tried"], ["东西随手放", "东西各归各位", "Leave things where they fall", "Put things in their place"], ["聚会上多半在听", "聚会上多半在说", "Mostly listen at parties", "Mostly talk at parties"], ["先看条件对不对", "先看对方难不难", "Check the terms first", "Check how the other side feels first"], ["事到临头才紧张", "早早就开始担心", "Worry only at the last moment", "Worry long before"],
        ["不太看展览、听怪音乐", "爱看展览、听怪音乐", "Not much for odd art and music", "Drawn to odd art and music"], ["常拖到最后一天", "常提前做完", "Often finish on the last day", "Often finish early"], ["认识新的人很累", "认识新的人来劲", "Meeting people tires me", "Meeting people wakes me up"], ["不合理就直说", "先忍一忍再说", "Say so when it is unfair", "Let it pass at first"], ["出了错很快就忘", "出了错会想很久", "Forget mistakes quickly", "Think about mistakes for long"]],
      score(v) { const names = [["守旧", "开放", "Familiar", "Open"], ["随性", "尽责", "Easy-going", "Orderly"], ["内向", "外向", "Quiet", "Outgoing"], ["讲理", "随和", "Tough", "Agreeable"], ["沉稳", "敏感", "Steady", "Sensitive"]], sum = names.map((_, i) => v[i] + v[i + 5]), most = sum.reduce((b, s, i) => Math.abs(s) > Math.abs(sum[b]) ? i : b, 0); return { id: `f${String(most * 2 + (sum[most] > 0 ? 1 : 2)).padStart(2, "0")}`, bars: sum.map((s, i) => [{ zh: names[i][0], en: names[i][2] }, { zh: names[i][1], en: names[i][3] }, (s + 4) / 8]) }; } },
    { id: "ink", group: 3, name: { zh: "墨迹", en: "Inkblot" }, act: { zh: "滴墨、对折，说你看见什么", en: "Drip, fold, say what you see" },
      how: { zh: "在纸上点几滴墨。点够五滴，纸就对折。", en: "Drip ink on the paper. After five drops the paper folds." },
      old: { zh: "对折墨迹本来是十九世纪的游戏。1921 年，罗夏拿它来做心理测验。这张墨迹是你刚滴出来的，不是他的图版，也没有对错和诊断，只看你先看见了什么。", en: "Folded inkblots were a nineteenth-century game before Rorschach made them a psychological test in 1921. This blot is yours and not one of his plates. Nothing is right, wrong or diagnosed. It only takes what you saw first." },
      async play(t, tell, { choose }) {
        const drops = []; let fold = 0; const blot = (x, y) => { drops.push([x, y, rnd(20, 34)]); for (let i = 0; i < 16; i++) { const a = rnd(0, 6.3), far = rnd(10, 62), s = rnd(2, 15) * (1 - far / 90); drops.push([x + Math.cos(a) * far, y + Math.sin(a) * far, s]); } };
        t.scene(c => {
          c.fillStyle = "#efe9dc"; c.beginPath(); c.roundRect(20, 10, W - 40, H - 20, 4); c.fill(); c.save(); c.clip(); c.filter = "blur(5px) contrast(1)"; c.fillStyle = "#1b1f3c";
          for (const [x, y, r] of drops) { disc(c, x, y, r * (1 + fold * .35)); if (fold > .5) disc(c, W - x, y, r * (1 + fold * .35)); } c.filter = "none"; for (const [x, y, r] of drops) { disc(c, x, y, r * .86); if (fold > .5) disc(c, W - x, y, r * .86); }
          c.restore(); c.strokeStyle = "#c9bfa9"; c.lineWidth = 1; line(c, [[W / 2, 10], [W / 2, H - 10]]);
          if (fold && fold < 1) { const k = Math.cos(fold * Math.PI); c.fillStyle = "#ddd4c0"; if (k > 0) c.fillRect(W / 2, 10, (W / 2 - 20) * k, H - 20); else c.fillRect(W / 2 + (W / 2 - 20) * k, 10, -(W / 2 - 20) * k, H - 20); }
        });
        for (let i = 0; i < 5; i++) { const p = await t.tap(); blot(Math.max(60, Math.min(W - 60, p.x)), Math.max(50, Math.min(H - 50, p.y))); }
        await t.run(.4); await t.run(1.3, p => { fold = p; }); tell({ zh: "你先看见了什么？", en: "What do you see first?" });
        return `i${String(1 + await choose([["会飞的东西", "Something that flies"], ["两个人", "Two people"], ["野兽", "A beast"], ["面具", "A mask"], ["花", "A flower"], ["地图", "A map"], ["机器", "A machine"], ["就是墨", "Just ink"]].map(([zh, en]) => ({ zh, en })))).padStart(2, "0")}`;
      } },
    { id: "echo", group: 3, name: { zh: "词语联想", en: "Word association" }, act: { zh: "找出你卡住的那个词", en: "Find the word you stall on" },
      how: { zh: "看到一个词，脑子里一冒出别的东西就马上点。先点一下开始。", en: "When a word appears, tap the moment anything comes to mind. Tap once to start." },
      old: { zh: "荣格二十世纪初的做法：念一个词，记下多久才答得上来。答得特别慢的词，往往连着放不下的事。这里只量一轮，词本身长一点也会慢，所以当成提醒就好。时间不离开这个页面。", en: "Jung did this in the early 1900s: say a word and time the answer. A word that takes unusually long often touches something unsettled. This is one short round, and longer words are slower too, so take it as a nudge. The times stay on this page." },
      answer: { zh: (x, s) => `六个词里，你在“${x}”上停得最久，用了 ${s} 秒。那里有什么是你还没想清楚的？`, en: (x, s) => `Of the six, you paused longest at “${x}”: ${s} seconds. What about it have you not thought through?` },
      async play(t, tell, { things }) {
        const order = things.map((_, i) => i).sort(() => Math.random() - .5), took = []; let word = "", since = 0;
        t.scene(c => { c.fillStyle = "#050d22"; c.beginPath(); c.roundRect(0, 0, W, H, 12); c.fill(); if (word) fit(c, word, W / 2, H / 2 - 16, 44, W - 60, "#fff"); else { c.fillStyle = PALE; disc(c, W / 2, H / 2 - 16, 4); }
          took.forEach((s, i) => { c.fillStyle = "#8fb2ff"; const h = Math.min(60, s * 24); c.fillRect(W / 2 - 105 + i * 36, 316 - h, 24, h); }); });
        await t.tap(); tell({ zh: "一冒出东西就点。", en: "Tap as soon as something comes." });
        for (const i of order) { word = ""; await t.run(rnd(.7, 1.3)); word = things[i]; since = performance.now(); await t.tap(); took.push((performance.now() - since) / 1000); }
        word = ""; await t.run(.7); const slow = took.indexOf(Math.max(...took)); return { thing: order[slow], with: took[slow].toFixed(1) };
      } },
  ];
  const AR = { zh: true, left: () => (AR.zh ? "左" : "Left"), right: () => (AR.zh ? "右" : "Right") };
  const FIGURES = Object.fromEntries("1111 2222 2112 1221 2211 1122 2121 1212 1222 2221 1121 1211 2122 2212 2111 1112".split(" ").map((k, i) => [k, `g${String(i + 1).padStart(2, "0")}`]));
  function orb(c, x, y, r, phase) {  // the lit part of the moon, new at 0 and full at 180
    c.fillStyle = "#26304a"; disc(c, x, y, r); const lit = phase < 180 ? 1 : -1, k = Math.cos(phase * Math.PI / 180); c.fillStyle = "#fff2cf"; c.beginPath(); c.arc(x, y, r, -Math.PI / 2, Math.PI / 2, lit < 0); c.ellipse(x, y, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, lit > 0 ? k > 0 : k < 0); c.fill();
  }
  function flock(c, kind, p, time) {
    const flap = n => .6 + 1.4 * Math.sin(time * 7 + n), side = { u01: -1, u04: -1, u02: 1, u03: 1 }[kind];
    if (kind === "u06") { for (let i = 0; i < 12; i++) bird(c, 60 + (i % 6) * 84 + p * 40, 60 + Math.floor(i / 6) * 66 + (i % 3) * 14 + (1 - ease(p * 1.5)) * -200, 22, flap(i)); return; }
    const x = W / 2 + side * (310 - 180 * ease(p)); if (kind === "u01" || kind === "u02") return bird(c, x, 130 - Math.sin(p * 3) * 30, 48, flap(0) * .6);
    bird(c, x, 150, 24, p < .6 ? flap(0) * 1.5 : .3); if (p > .5) { c.strokeStyle = "#0a1428"; c.lineWidth = 2.5; for (const k of [18, 32, 46]) { c.beginPath(); c.arc(x - side * 20, 146, k * (.6 + .4 * Math.sin(time * 9)), side > 0 ? 2.6 : -.5, side > 0 ? 3.7 : .6); c.stroke(); } }
  }
  function sigil(id, name) {  // a small picture of the sign, for the page that reads it
    const letter = id[0] === "r" && /^r\d/.test(id) ? [...name][0] : /^[zs]\d/.test(id) ? SIGNS[+id.slice(1) - 1] : null;
    if (letter) { const e = document.createElement("div"); e.className = "sigil letter"; e.textContent = letter; e.setAttribute("aria-hidden", "true"); return e; }
    if (!/^[cgu]\d/.test(id)) return null;
    const canvas = document.createElement("canvas"), c = canvas.getContext("2d"); canvas.width = canvas.height = 240; canvas.className = "sigil"; c.scale(2, 2);
    if (id[0] === "c") { c.fillStyle = BONE; c.beginPath(); c.roundRect(0, 0, 120, 120, 14); c.fill(); c.translate(60, 60); crack(c, id, 1); }
    if (id[0] === "g") { c.fillStyle = LAMP; [...Object.keys(FIGURES).find(k => FIGURES[k] === id)].forEach((n, i) => { if (n === "1") disc(c, 60, 18 + i * 28, 8); else { disc(c, 42, 18 + i * 28, 8); disc(c, 78, 18 + i * 28, 8); } }); }
    if (id[0] === "u") { c.fillStyle = PALE; if (id === "u05") { c.strokeStyle = PALE; c.setLineDash([5, 5]); line(c, [[60, 8], [60, 112]]); } else if (id === "u06") for (let i = 0; i < 12; i++) bird(c, 18 + (i % 4) * 28, 26 + Math.floor(i / 4) * 34, 11, 1); else bird(c, 60, 66, id < "u03" ? 50 : 32, 1); }
    return canvas;
  }
  // 拆签: worldly reasons why each rite can seem to be right. None of them is evidence, and none of them moves a chance.
  const WHY = {
    shell: { zh: "龟甲的裂纹要由人来读。读的人往往早就知道王在担心什么，天气、收成、边境的消息也先到他耳朵里。", en: "A crack needs a reader. The readers often knew what the king was worried about, and heard first of weather, harvest and border." },
    yarrow: { zh: "分四十九根草要很久。人安静坐上一阵，本来就更容易把事情想清楚。", en: "Parting forty-nine stalks takes a long time. Somebody who sits quietly that long tends to see a matter more clearly anyway." },
    coins: { zh: "卦辞说得宽，几乎每件事都能对上一句。对上的那句，多半是你心里本来就最在意的。", en: "The lines are broad enough to fit almost any matter. The one that seems to fit is usually about what you already cared about most." },
    words: { zh: "你怎么写这件事，本身就在说话：先写谁，漏了谁，用了什么词。", en: "How you wrote it already says something: whom you put first, whom you left out, which word you chose." },
    hour: { zh: "人常在事情快到眼前时才去问。问的时辰，记下的是你什么时候开始坐不住。", en: "People tend to ask when a matter comes close. The hour marks when you could no longer sit still." },
    sticks: { zh: "去求签的人，多半已经拖了一阵。走到庙里、说出口，这件事才算真正开始办。", en: "Those who go for a stick have often put the matter off. Going there and saying it aloud is where it really begins." },
    blocks: { zh: "筊一落地，你心里先松了还是沉了，那一下比正反面更说明你想要什么。", en: "As the blocks land, you feel relief or a sinking. That moment says more about what you want than the sides do." },
    lodge: { zh: "看月亮住哪一宿，原本是排农时用的。哪天宜动土、宜出门，背后常是农忙、雨季和路好不好走。", en: "Lodges helped to time the farming year. Behind a good day to build or travel there was often harvest, rain and the state of the roads." },
    pen: { zh: "笔会动，是因为握笔的手有自己察觉不到的小动作。它写出来的，是握笔的人心里已经有的。", en: "The pen moves because hands make small movements nobody notices. What it writes was already in the mind of those who hold it." },
    tarot: { zh: "牌面是人人都会遇到的处境：离开、等待、失去、重来。你觉得它说中了，是你把自己的事放了进去。", en: "The cards show what happens to everybody: leaving, waiting, losing, starting again. It strikes home because you put your own story in." },
    runes: { zh: "三片木头要你自己连成一个故事。你连的方式，露出了你觉得哪件事会牵动哪件事。", en: "Three slips need you to join them into a story. How you join them shows what you think leads to what." },
    sand: { zh: "随手点的点数不是真随机，人有自己的习惯。真正有用的是后面那一步：逼你按格子把事情一处处看过去。", en: "Dots made by hand are never quite random. The useful part comes after: the houses make you look at the matter one place at a time." },
    moon: { zh: "月亮圆缺以前就是日历。月圆夜路亮，人出门、赶集、聚会都多，事情自然也多。", en: "The moon was the calendar. Full moons lit the roads, so people travelled, traded and met, and more things happened." },
    sun: { zh: "生日不会塑造性格，但会定下别的事：入学时你在班里是大的还是小的，你出生那阵家里在忙什么。", en: "A birthday does not shape character, but it settles other things: whether you were among the oldest in class, and what your family was busy with that season." },
    palm: { zh: "手上留着的是你做过的事：干什么活，哪只手用得多。看手相的人，看的常常是这些。", en: "A hand keeps what you have done with it: the work, the side you use. That is often what a palm reader is really looking at." },
    board: { zh: "几个人的手放在一起，谁都觉得不是自己在推。滑过去的方向，常是大家心里都有、没人说出口的那个答案。", en: "With several hands on it, each feels that somebody else is pushing. It often slides to the answer all of them had and nobody said." },
    augury: { zh: "观鸟让大事多等一天。等的这一天里，消息会到，火气会下去，反对的人也有个体面的理由开口。", en: "Watching birds made great matters wait a day. In that day news came, tempers cooled, and those against it had a decent reason to speak." },
    hens: { zh: "鸡吃不吃，看的是喂没喂饱。谁管着鸡，谁就多少能左右开不开战。", en: "Whether the chickens eat depends on whether they were fed. Whoever kept them had some say in whether there was a battle." },
    delphi: { zh: "各地的人都到德尔斐来问事，也带来各地的消息。神谕答得好，可能是因为那里的人知道得多。", en: "People came to Delphi from everywhere with questions, and with news. If the answers were good, it may be because so much was known there." },
    lots: { zh: "拈阄不看谁有势力。大家肯照办，是因为谁都没法说它偏心。", en: "A lot does not care who is powerful. People abide by it because nobody can call it unfair." },
    seeress: { zh: "全村围坐着听，听完就有了同一个打算。冬天熬得过去，靠的可能正是这个一起。", en: "The whole farm sat and listened, and afterwards had one plan. Getting through the winter may have hung on that." },
    cup: { zh: "油怎么散，看水温、杯口和手抖不抖。手抖，往往是因为问的事要紧。", en: "How oil spreads depends on the water, the cup and the shake of a hand. A hand often shakes because the matter counts." },
    mirror: { zh: "暗处盯着镜面看久了，人会看见并不在那里的东西。看见什么，多半和你正惦记的事有关。", en: "Stare into a dark mirror long enough and you see things that are not there. What you see is often close to what is on your mind." },
    type: { zh: "题是你自己答的，结果自然像你。它把你刚说过的话，换个名字还给你。", en: "You answered the questions, so the result looks like you. It hands back what you just said under another name." },
    five: { zh: "它量的是你平时怎么做事，不是命。同一个人换个处境，做法也会变。", en: "It measures how you usually act, not your fate. The same person acts differently in another situation." },
    ink: { zh: "墨迹里什么也没有。你先看见的东西，多半是这几天一直在你眼前的。", en: "There is nothing in the blot. What you see first has often been in front of you these last days." },
    echo: { zh: "在一个词上卡住，可能是它碰到了心事，也可能只是词生。值得问一句：为什么是它？", en: "Stalling on a word may mean it touches something, or only that the word is rare. Worth asking: why this one?" },
  };
  const GROUPS = [{ zh: "东方玄学", en: "Chinese arts" }, { zh: "西方神秘术", en: "Western arts" }, { zh: "神话与宗教", en: "Myth and religion" }, { zh: "心理学", en: "Psychology" }];
  return { list: LIST, why: WHY, groups: GROUPS, sigil, moon, hour, six, figures: FIGURES,
    begin(rite, zh, tell, more) { AR.zh = zh; const t = Table(zh ? rite.how.zh : rite.how.en); return { table: t, sign: rite.play(t, tell, { ...more, zh }) }; } };
})();
