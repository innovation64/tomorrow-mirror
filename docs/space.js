"use strict";
// Walking into a painting. Every place is one painting, unfolded into a room: floor, ceiling, walls and a far end.
// Seen from where the painter stood it is the painting; one step aside and near things move past far ones.
// People and things stand on the floor. What the model makes rises out of the ground, what it changes flares, what it takes away dissolves.
function Space(canvas, still) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false });
  if (!gl) throw new Error("no WebGL2");
  const W = 1536, H = 1024, F = 1150, ROOT = "images/play/";
  // vp: where the parallel lines meet; wall: the far end (left, right, top, bottom); eye: height in metres; out: under the open sky; win: panes on the far end; dark: painted as night already
  const PLACES = {
    shop: { vp: [745, 455], wall: [425, 1050, 60, 570], eye: 1.5, win: [[440, 80, 790, 430]] },
    street: { vp: [1000, 455], wall: [900, 1075, 120, 500], eye: 1.5, out: 1 },
    office: { scale: .8, vp: [700, 390], wall: [90, 1110, 20, 625], eye: 1.35, win: [[90, 20, 1090, 440]] },
    home: { scale: .85, vp: [690, 420], wall: [190, 1300, -60, 605], eye: 1.35, win: [[405, 40, 780, 370]], dark: 1 },
    class: { vp: [860, 420], wall: [610, 1500, 40, 580], eye: 1.5, win: [] },
    station: { vp: [300, 480], wall: [230, 420, 330, 545], eye: 1.6, out: 1 },
    rain: { vp: [960, 455], wall: [800, 1110, 60, 500], eye: 1.5, out: 1, dark: 1 },
    desk: { scale: .42, vp: [770, 330], wall: [110, 1420, -80, 660], eye: 1.1, win: [[300, 0, 1330, 540]], dark: 1 },
    hall: { vp: [770, 440], wall: [250, 1300, 60, 580], eye: 1.6, dark: 1 },
    cafe: { scale: .72, vp: [760, 430], wall: [180, 1180, -60, 690], eye: 1.35, win: [[230, 0, 1130, 440]] },
    kitchen: { vp: [810, 400], wall: [630, 1010, 100, 610], eye: 1.5, dark: 1 },
    park: { vp: [560, 515], wall: [60, 1500, -400, 545], eye: 1.5, out: 1 },
  };
  const LIGHT = { dawn: [1.0, .9, .94], morning: [1, 1, 1], noon: [1.05, 1.04, 1.0], dusk: [1.04, .84, .72], night: [.42, .5, .78] };
  const TALL = { small: .55, medium: 1.05, large: 1.65 };
  const quiet = still || matchMedia("(prefers-reduced-motion: reduce)").matches;

  const make = (vs, fs) => {
    const p = gl.createProgram();
    for (const [k, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const o = gl.createShader(k); gl.shaderSource(o, "#version 300 es\nprecision highp float;\n" + s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[n] = gl.getUniformLocation(p, n); }
    return { p, u };
  };
  // the window onto the painting: centre and half size in painting pixels
  const CAM = `uniform vec3 cam; uniform vec2 vp, mid, half_; uniform float turn;
    vec4 see(vec3 p) { vec3 q = p - cam; float c = cos(turn), s = sin(turn); q.xz = vec2(c * q.x - s * q.z, s * q.x + c * q.z);
      float w = -q.z; return vec4(((vp.x - mid.x) * w + ${F}. * q.x) / half_.x, ((mid.y - vp.y) * w + ${F}. * q.y) / half_.y, w * .998 - .08, w); }`;
  const AIR = `uniform vec3 light; uniform float haze, wave, t; uniform vec3 waveAt;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    vec3 air(vec3 c, vec3 p) {
      c *= light;
      c = mix(c, vec3(.74, .78, .84) * (light * .6 + .3), clamp(haze * (1. - exp(p.z * .16)), 0., .85));
      float d = distance(p, waveAt) - wave, ring = exp(-d * d * 5.) * step(0., wave) * exp(-wave * .09);   // the maker's hand passes through
      vec2 g = abs(fract((abs(p.y) < .001 ? p.xz : p.xy + p.z * .5) * 2.) - .5); float line = smoothstep(.46, .5, max(g.x, g.y));
      return c + ring * (vec3(1., .72, .32) * (.22 + .8 * line)) + step(0., wave) * exp(-d * d * .6) * step(d, 0.) * line * vec3(.5, .33, .12) * exp(-wave * .12); }`;
  const room = make(`in vec3 a; out vec3 p; ${CAM} void main() { p = a; gl_Position = see(a); }`,
    `in vec3 p; out vec4 o; uniform sampler2D pic; uniform vec2 vp; uniform float eye, far, wet; uniform vec4 win[2]; ${AIR}
     void main() {
      vec2 q = vp + ${F}. * vec2(p.x, eye - p.y) / -p.z, uv = clamp(q / vec2(${W}., ${H}.), .002, .998);
      vec3 c = texture(pic, uv, -.4).rgb;
      if (wet > 0. && p.z < -far + .02) for (int i = 0; i < 2; i++) if (q.x > win[i].x && q.x < win[i].z && q.y > win[i].y && q.y < win[i].w) {
        float k = floor(q.x / 5.), y = fract(q.y / 260. - t * (1.4 + hash(vec2(k, 1.))) + hash(vec2(k, 7.)));
        c = mix(c, c * .75 + .12, wet * .7) + wet * .35 * smoothstep(.9, 1., y) * step(.55, hash(vec2(k, 3.))); }
      o = vec4(air(c, p), 1.); }`);
  const card = make(`in vec3 a; out vec2 uv; out vec3 p; uniform vec3 at; uniform vec2 size; uniform float lean, lift, flat_; ${CAM}
     void main() { uv = vec2(a.x + .5, 1. - a.y); vec2 q = a.xy * size;
      p = flat_ > .5 ? at + vec3(a.x * size.x, .004, (a.y - .5) * size.y) : at + vec3(q.x + lean * a.y, q.y + lift, 0.); gl_Position = see(p); }`,
    `in vec2 uv; in vec3 p; out vec4 o; uniform sampler2D pic; uniform float grow, gone, flare, dim, foot, shade, show; ${AIR}
     void main() {
      if (shade > 0.) { float d = length((uv - .5) * 2.); o = vec4(0., 0., 0., shade * grow * (1. - gone) * pow(max(0., 1. - d), 1.4)); return; }
      vec4 c = texture(pic, uv); float h = 1. - uv.y, n = noise(uv * 26.) * .6 + noise(uv * 70.) * .4;
      float up = grow * 1.25 - h - .12 * n, a = smoothstep(0., .02, up), edge = grow < 1. ? smoothstep(.16, 0., up) * a : 0.;
      float off = gone * 1.15 - .1 - n * .8 - .25 * (1. - h) + .1, b = 1. - smoothstep(0., .03, off), burn = gone > 0. ? smoothstep(-.12, 0., off) * b : 0.;
      if (foot > 0.) a *= smoothstep(0., foot, h);
      vec3 k = air(c.rgb * dim, p) + vec3(1., .7, .3) * (edge * 1.4 + burn * 1.5 + flare * (.35 + .3 * sin(h * 30. - t * 9.)));
      o = vec4(k, c.a * a * b * show); }`);
  const drops = make(`in vec4 a; out float k; uniform float t, kind, fall; ${CAM}
     void main() { vec3 p = a.xyz; float v = kind < .5 ? 7. : kind < 1.5 ? .9 : .12;
      p.y = mod(p.y - t * v * (.7 + .6 * a.w), 5.) - .2; p.x += kind > .5 ? .35 * sin(t * .7 + a.w * 40.) : 0.; p.x = mod(p.x + fall * t * (.6 + a.w) + 6., 12.) - 6.;
      if (kind < .5 && gl_VertexID % 2 == 1) p += vec3(-.02 * fall - .01, .28, 0.);
      vec4 q = see(p + vec3(cam.x, 0., cam.z)); gl_Position = q; gl_PointSize = clamp((kind < 1.5 ? 26. : kind < 2.5 ? 9. : 34.) / q.w, 1.5, 26.); k = clamp(1.4 - q.w * .1, .15, 1.); }`,
    `in float k; out vec4 o; uniform float kind; uniform vec3 light;
     void main() { float d = kind < .5 ? 0. : length(gl_PointCoord - .5) * 2.; vec3 c = kind < .5 ? vec3(.75, .84, 1.) : kind < 1.5 ? vec3(1.) : kind < 2.5 ? vec3(1., .86, .6) : vec3(.93, .72, .55);
      o = vec4(c * (light * .7 + .3), (kind < .5 ? .34 : kind < 1.5 ? .85 : kind < 2.5 ? .35 : .8) * k * (1. - smoothstep(.55, 1., d))); }`);
  const sparks = make(`in vec4 a; uniform float t; uniform vec3 at; uniform vec2 size; ${CAM} void main() { float s = fract(a.w + t * .55); vec3 p = at + vec3((a.x / 6.) * size.x * (1.1 + s), s * size.y * 1.5, a.z * .05 + .1); vec4 q = see(p); gl_Position = q; gl_PointSize = 30. * (1. - s) / q.w; }`,
    `out vec4 o; uniform float power; void main() { float d = length(gl_PointCoord - .5) * 2.; o = vec4(vec3(1., .75, .38) * power * (1. - smoothstep(0., 1., d)), 0.); }`);
  const veil = make(`in vec3 a; void main() { gl_Position = vec4(a.x * 4., a.y * 4. - 2., 0., 1.); }`, `out vec4 o; uniform vec4 c; void main() { o = c; }`);

  const mesh = (data, n) => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, n, gl.FLOAT, false, 0, 0); return { v, b, n: data.length / n }; };
  for (const x of [room, card, drops, sparks, veil]) { gl.bindAttribLocation(x.p, 0, "a"); gl.linkProgram(x.p); for (const n in x.u) x.u[n] = gl.getUniformLocation(x.p, n); }
  const quad = mesh([-.5, 0, 0, .5, 0, 0, -.5, 1, 0, -.5, 1, 0, .5, 0, 0, .5, 1, 0], 3);
  let dust = []; for (let i = 0; i < 900; i++) { const p = [Math.random() * 12 - 6, Math.random() * 5, -.6 - Math.random() * 9, Math.random()]; dust.push(...p, ...p); }
  dust = mesh(dust, 4);
  const texture = (img, mip) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return x; };
  const pics = {};
  const load = name => pics[name] ??= new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete pics[name]; no(new Error(name)); }; i.src = ROOT + name; });
  const art = fetch(ROOT + "art.json").then(r => r.json());

  // ---- rooms
  const rooms = {};
  const enter = name => rooms[name] ??= load(name + ".webp").then(img => {
    const k = PLACES[name], [vx, vy] = k.vp, [l, r, t, b] = k.wall, far = k.eye * F / (b - vy), at = (px, py, z) => [(px - vx) * z / F, k.eye - (py - vy) * z / F, -z];
    const L = at(l, 0, far)[0], R = at(r, 0, far)[0], T = at(0, t, far)[1], B = 0, n = -.06, N = 28, v = [];
    const wall = (a, b, c, d) => { for (let i = 0; i < N; i++) { const s = (i / N) ** 1.6, e = ((i + 1) / N) ** 1.6, m = (p, q, f) => p.map((x, j) => x + (q[j] - x) * f), A = m(a, b, s), A2 = m(a, b, e), D = m(d, c, s), D2 = m(d, c, e); v.push(...A, ...A2, ...D2, ...A, ...D2, ...D); } };
    v.push(L, B, -far, R, B, -far, R, T, -far, L, B, -far, R, T, -far, L, T, -far);
    wall([L, B, n], [L, B, -far], [R, B, -far], [R, B, n]); wall([L, T, n], [L, T, -far], [R, T, -far], [R, T, n]);
    wall([L, B, n], [L, B, -far], [L, T, -far], [L, T, n]); wall([R, B, n], [R, B, -far], [R, T, -far], [R, T, n]);
    return { ...k, name, far, L, R, T, tex: texture(img, true), mesh: mesh(v, 3) };
  });

  // ---- what stands in it
  const cards = new Map();   // key → {…}
  // what no painting shows is made of light: its emoji, softly glowing
  function lit(emoji) { const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = c.height = 360; g.textAlign = "center"; g.textBaseline = "middle"; g.font = '230px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; g.shadowColor = "#ffd48a"; g.shadowBlur = 46; g.fillStyle = "#ffe9c4"; g.fillText(emoji, 180, 200); g.shadowBlur = 14; g.fillText(emoji, 180, 200); return c; }
  async function drawn(form, label, emoji) {
    const cut = (await art).kit[form], [k, x, y, w, h] = cut || [0, 0, 0, 360, 360], img = cut ? await load(`kit${k}.webp`) : lit(emoji || "✨"), c = document.createElement("canvas"), pad = label ? 46 : 0;
    const ON = { sign: [.08, .16, .84, .4], banner: [.1, .14, .8, .36], whiteboard: [.12, .14, .76, .5], van: [.5, .3, .42, .26] }[form];
    c.width = w; c.height = h + (ON ? 0 : pad); const g = c.getContext("2d"), top = c.height - h; g.drawImage(img, x, y, w, h, 0, top, w, h);
    if (label) {
      const [bx, by, bw, bh] = ON ? [ON[0] * w, ON[1] * h, ON[2] * w, ON[3] * h] : [0, 0, w, 40];
      let s = ON ? Math.min(bh * .62, 64) : 30; const font = () => g.font = `700 ${s}px Alegreya, "Songti SC", "Noto Serif SC", serif`;
      font(); while (s > 12 && g.measureText(label).width > bw * .94) { s -= 2; font(); }
      g.textAlign = "center"; g.textBaseline = "middle";
      if (!ON) { const m = Math.min(w, g.measureText(label).width + 22); g.fillStyle = "#0b1a3ad9"; g.fillRect((w - m) / 2, 0, m, 38); }
      g.fillStyle = form === "banner" || !ON ? "#ffe9c4" : form === "whiteboard" ? "#1d3f7a" : "#3b2412"; g.fillText(label, bx + bw / 2, by + bh / 2 + 1);
    }
    return { tex: texture(c), ratio: w / c.height, extra: c.height / h };
  }
  // places on the floor, first come first served: share of the width at that depth, depth as a share of the room
  const SPOTS = [[-.1, .45], [-.85, .5], [.62, .5], [-.45, .8], [.28, .85], [.98, .75], [-1.1, .85]];
  const floor = (r, i) => { const [x, z] = SPOTS[i % SPOTS.length], d = Math.max(2.3, Math.min(r.far - .25, r.far < 9 ? r.far * z + .3 : 2.6 + z * 4.6)), wide = Math.min(2.6, d * .62);
    return [Math.max(r.L + .35, Math.min(r.R - .35, (r.L > -9 && r.R < 9 ? Math.max(-1.2, Math.min(1.2, (r.L + r.R) / 2)) : 0) + x * wide)), 0, -d]; };
  let here = null, next = null, things = [], folk = [], speaker = null, talkers = [], panel = .3, clock = "morning", sky = "clear", token = 0;
  async function put(t, how) {
    const key = "t" + t.id, old = cards.get(key), d = await drawn(t.form, t.label, t.emoji);
    if (!things.some(x => x.id === t.id) || !here || t.place !== here.name) { gl.deleteTexture(d.tex); return; }
    const used = [...cards.values()].filter(c => c.kind === "thing" && c !== old && c.gone === 0).map(c => c.slot); let slot = old ? old.slot : 0; if (!old) while (used.includes(slot)) slot++;
    if (old) gl.deleteTexture(old.tex);
    const tall = (TALL[t.size] || 1) * (here.scale || 1) * ({ sign: .8, van: 1.15, papers: .7, gift: .8, cat: .8, bed: .7, sofa: .85, laptop: .7, other: 1.25 }[t.form] || 1) * d.extra;
    cards.set(key, { kind: "thing", id: t.id, name: t.name, slot, at: floor(here, slot), tex: d.tex, size: [tall * d.ratio, tall], grow: how === "make" ? 0 : 1, gone: 0, flare: how === "alter" ? 1.6 : how === "make" ? .8 : 0, spark: how ? 1 : 0, wait: how === "make" ? .25 : 0 });
  }
  const side = c => { const other = [...cards.values()].find(x => x !== c && talkers.includes(x.name) && x.side); return other && other.side < .5 ? .63 : .39; };
  function drop(key) { const c = cards.get(key); if (c && !c.gone) c.gone = .001; }
  async function meet() {
    const all = (await art).cast;
    for (const [i, p] of folk.entries()) {
      const key = "p" + p.name; if (p.sprite === "none") continue;
      if (!cards.has(key)) { const img = await load(p.sprite + ".webp"); if (!folk.includes(p) || cards.has(key)) continue;
        const [w, hh] = all[p.sprite]; cards.set(key, { kind: "person", id: key, name: p.name, at: [0, 0, -2], tex: texture(img, true), ratio: w / hh, size: [1, 1], grow: 1, gone: 0, flare: 0, spark: 0, wait: 0, dim: 1, show: 0, hop: 0, fresh: true }); }
      const c = cards.get(key); c.face = p.face; c.i = i;
    }
  }
  // ---- the camera
  const cam = { x: 0, y: 0, z: 0, turn: 0 }, want = { x: 0, y: 0, z: 0, turn: 0 }, look = { x: 0, y: 0 }, drag = { x: 0 };
  let time = 0, last = 0, wave = -1, black = 1, blackTo = 0, days = 0, light = [1, 1, 1], haze = 0, wet = 0, view = null, seen = null;
  const ease = (a, b, k) => a + (b - a) * k;
  function through(x, w, h) {   // which part of the painting the screen shows
    const a = w / h, s = Math.min(W * .47 / a, H * .47), hx = s * a, hy = s, roam = Math.max(0, W / 2 - hx - 8);
    const tall = a < .9, base = tall ? Math.max(W / 2 - roam, Math.min(W / 2 + roam, x.vp[0])) : W / 2;
    const cx = Math.max(W / 2 - roam, Math.min(W / 2 + roam, base + drag.x * roam + look.x * Math.min(roam, 34))), cy = H / 2 + (H / 2 - hy) * look.y * .7;
    return { mid: [cx, cy], half: [hx, hy] };
  }
  const project = p => { const q = [p[0] - cam.x, p[1] - view.eye - cam.y, p[2] - cam.z], c = Math.cos(cam.turn), s = Math.sin(cam.turn), x = c * q[0] - s * q[2], z = s * q[0] + c * q[2], w = -z;
    return w < .2 ? null : [.5 + ((view.vp[0] - view.mid[0]) * w + F * x) / view.half[0] / w / 2, .5 - ((view.mid[1] - view.vp[1]) * w + F * q[1]) / view.half[1] / w / 2]; };

  function frame(ms) {
    if (!still) requestAnimationFrame(frame);
    const dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms;
    if (!here || document.hidden || !canvas.clientWidth) return;
    time += dt;
    const r = Math.min(innerWidth < 700 ? 1.5 : 1.75, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * r), h = Math.round(canvas.clientHeight * r);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const k = 1 - Math.exp(-dt * 2.2), b = quiet ? 0 : 1;
    for (const n of ["x", "y", "z", "turn"]) cam[n] = ease(cam[n], want[n] + b * ({ x: look.x * .16 + Math.sin(time * .31) * .03, y: -look.y * .05 + Math.sin(time * .8) * .008, z: Math.sin(time * .22) * .05, turn: look.x * .035 }[n]), next ? 1 - Math.exp(-dt * 3) : k);
    black = quiet ? blackTo : black + Math.max(-dt * 1.9, Math.min(dt * 1.9, blackTo - black));
    if (wave >= 0) { wave += dt * 5; if (wave > 22) wave = -1; }
    let c = LIGHT[clock] || LIGHT.morning;
    if (days > 0) { days = Math.max(0, days - dt * 1.1); const s = days % 1; c = ["night", "dawn", "noon", "dusk", "night"].map(x => LIGHT[x]).reduce((a, x, i) => { const f = Math.max(0, 1 - Math.abs(s * 4 - i)); return a.map((v, j) => v + x[j] * f); }, [0, 0, 0]); }
    const grey = { cloudy: .9, rain: .8, snow: .95, fog: .92 }[sky] || 1, soft = here.dark ? .4 : 1;
    light = light.map((v, i) => ease(v, (1 + (c[i] - 1) * soft) * (1 + (grey - 1) * soft), days > 0 ? .5 : k));
    haze = ease(haze, sky === "fog" ? (here.out ? .95 : .3) : here.out && (sky === "rain" || sky === "snow") ? .3 : 0, k); wet = ease(wet, sky === "rain" ? 1 : 0, k);
    const m = through(here, w, h); view = { ...m, vp: here.vp, eye: here.eye };
    gl.viewport(0, 0, w, h); gl.clearColor(.03, .06, .14, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const use = x => { gl.useProgram(x.p); const u = x.u;
      if (u.cam) { gl.uniform3f(u.cam, cam.x, here.eye + cam.y, cam.z); gl.uniform2f(u.vp, ...here.vp); gl.uniform2f(u.mid, ...m.mid); gl.uniform2f(u.half_, ...m.half); gl.uniform1f(u.turn, cam.turn); }
      if (u.light) gl.uniform3f(u.light, ...light); if (u.t) gl.uniform1f(u.t, time);
      if (u.haze) { gl.uniform1f(u.haze, haze); gl.uniform1f(u.wave, wave); gl.uniform3f(u.waveAt, 0, 0, -.5); } return u; };
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    let u = use(room); gl.bindTexture(gl.TEXTURE_2D, here.tex); gl.uniform1f(u.eye, here.eye); gl.uniform1f(u.far, here.far); gl.uniform1f(u.wet, here.win ? wet : 0);
    gl.uniform4fv(u.win, new Float32Array([...(here.win?.[0] || [0, 0, 0, 0]), ...(here.win?.[1] || [0, 0, 0, 0])])); gl.bindVertexArray(here.mesh.v); gl.drawArrays(gl.TRIANGLES, 0, here.mesh.n);
    gl.enable(gl.BLEND);
    for (const [key, c] of cards) {
      if (c.wait > 0) { c.wait -= dt; continue; }
      c.grow = quiet ? 1 : Math.min(1, c.grow + dt * (c.kind === "person" ? 1.6 : .75)); c.flare = Math.max(0, c.flare - dt * .7); c.spark = Math.max(0, c.spark - dt * .4);
      if (c.gone) { c.gone += quiet ? 1 : dt * .8; c.spark = Math.max(c.spark, .8 - c.gone); if (c.gone >= 1) { gl.deleteTexture(c.tex); cards.delete(key); } }
    }
    // people: side by side at arm's length, spread over what the screen shows
    const list = [...cards.values()].filter(c => c.kind === "person"), narrow = m.half[0] < 420, near = narrow ? talkers.slice(0, 1) : talkers;
    for (const c of list) {
      const on = c.name === speaker, k2 = near.indexOf(c.name), z = on ? 1.7 : 2.05, left = m.mid[0] - m.half[0] - here.vp[0];
      const s = c.side ?? (c.side = side(c)), goal = [(left + 2 * m.half[0] * (narrow ? .36 : s)) * z / F, 0, -z]; if (c.fresh || c.show < .02) { c.at = [goal[0] - .25, 0, -z - .3]; c.fresh = false; }
      c.at = c.at.map((v, i) => ease(v, goal[i], 1 - Math.exp(-dt * 4)));
      c.show = quiet ? +(k2 >= 0) : ease(c.show, k2 >= 0 ? 1 : 0, 1 - Math.exp(-dt * 5)); c.dim = ease(c.dim, on ? 1 : .6, k * 2);
      const tall = 2 * m.half[1] * z / F, bottom = here.eye + (here.vp[1] - m.mid[1] - m.half[1]) * z / F, up = Math.max(0, panel - .2), h = tall * ((on ? .9 : .86) - up);   // the cut of the picture stays behind the words
      c.size = [h * c.ratio, h];
      c.lift = bottom + up * tall + (quiet ? 0 : -.012 + .006 * Math.sin(time * 1.4 + c.i * 2) + (on && c.face === "glad" ? .012 * Math.abs(Math.sin(time * 4)) : on && c.face === "surprised" ? .02 * Math.exp(-c.hop * 3) * Math.abs(Math.sin(c.hop * 12)) : 0));
      c.hop += dt; c.lean = quiet ? 0 : .012 * Math.sin(time * .7 + c.i) + (on && c.face === "worried" ? -.02 : 0);
    }
    const all = [...cards.values()].filter(c => !(c.wait > 0)).sort((a, b) => a.at[2] - b.at[2]);
    gl.bindVertexArray(quad.v);
    for (const c of all) {
      u = use(card); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.bindTexture(gl.TEXTURE_2D, c.tex); gl.uniform1f(u.grow, c.grow); gl.uniform1f(u.gone, c.gone); gl.uniform1f(u.flare, c.flare); gl.uniform1f(u.dim, c.dim ?? 1); gl.uniform1f(u.show, c.show ?? 1);
      if (c.kind === "thing") { gl.uniform3f(u.at, c.at[0], 0, c.at[2]); gl.uniform2f(u.size, c.size[0] * 1.25, .5); gl.uniform1f(u.flat_, 1); gl.uniform1f(u.shade, .55); gl.drawArrays(gl.TRIANGLES, 0, 6); }
      gl.uniform1f(u.shade, 0); gl.uniform1f(u.flat_, 0); gl.uniform3f(u.at, ...c.at); gl.uniform2f(u.size, ...c.size); gl.uniform1f(u.lean, c.lean || 0); gl.uniform1f(u.lift, c.lift || 0); gl.uniform1f(u.foot, 0); gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (c.spark > 0 && !quiet) { u = use(sparks); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform3f(u.at, ...c.at); gl.uniform2f(u.size, ...c.size); gl.uniform1f(u.power, c.spark * .8); gl.bindVertexArray(dust.v); gl.drawArrays(gl.POINTS, 0, 160); gl.bindVertexArray(quad.v); }
    }
    if (!quiet) {
      const kind = here.out ? { rain: 0, snow: 1, wind: 3 }[sky] ?? 2 : 2, n = [1800, 1500, 90, 160][kind];
      u = use(drops); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1f(u.kind, kind); gl.uniform1f(u.fall, sky === "wind" ? 2.4 : kind === 0 ? .5 : .1); gl.bindVertexArray(dust.v); gl.drawArrays(kind === 0 ? gl.LINES : gl.POINTS, 0, n);
    }
    if (black > .001) { u = use(veil); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.uniform4f(u.c, .03, .06, .14, black); gl.bindVertexArray(quad.v); gl.drawArrays(gl.TRIANGLES, 0, 6); }
    if (seen) seen(all.filter(c => !c.gone && (c.kind === "thing" || c.show > .6)).map(c => ({ kind: c.kind, id: c.id, name: c.name, at: project([c.at[0], (c.lift || 0) + c.size[1] * (c.kind === "person" ? 1.0 : 1.02), c.at[2]]) })).filter(x => x.at));
  }
  requestAnimationFrame(frame);
  const wait = s => new Promise(r => setTimeout(r, quiet ? 0 : s * 1000));

  // ---- a finger or the mouse turns the head
  let held = null, moved = 0;
  canvas.addEventListener("pointerdown", e => { held = [e.clientX, drag.x]; moved = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", e => { if (held) { moved = Math.max(moved, Math.abs(e.clientX - held[0])); drag.x = Math.max(-1, Math.min(1, held[1] - (e.clientX - held[0]) / innerWidth * (innerWidth < innerHeight ? 1.6 : 1.2))); } });
  canvas.addEventListener("pointerup", () => { held = null; });
  addEventListener("pointermove", e => { if (e.pointerType === "mouse") { look.x = (e.clientX / innerWidth - .5) * 2; look.y = (e.clientY / innerHeight - .5) * 2; } }, { passive: true });
  addEventListener("deviceorientation", e => { if (e.gamma != null && innerWidth < 900) { look.x = Math.max(-1, Math.min(1, e.gamma / 28)); } }, { passive: true });
  canvas.addEventListener("wheel", e => { want.z = Math.max(-here.far * .35, Math.min(.0, want.z + Math.sign(e.deltaY) * .18)); }, { passive: true });

  return {
    // walk on: through the far end of this place, into the next one
    async go(place, at, weather) {
      clock = at || clock; sky = weather || sky;
      if (!PLACES[place]) place = "home";
      if (here && here.name === place && !next) return;
      const mine = ++token, room = enter(place);
      if (here) { next = place; want.z = -Math.min(here.far * .55, 3.2); await wait(.55); blackTo = 1; await wait(.55); }
      const r = await room; if (mine !== token) return;
      here = r; next = null; for (const [k, c] of cards) if (c.kind === "thing") { gl.deleteTexture(c.tex); cards.delete(k); }
      Object.assign(cam, { x: 0, y: 0, z: quiet ? 0 : .55, turn: 0 }); Object.assign(want, { x: 0, y: 0, z: 0, turn: 0 }); drag.x = 0; blackTo = 0;
      await Promise.all(things.filter(t => t.place === place).map(t => put(t)));
    },
    set(at, weather) { clock = at || clock; sky = weather || sky; },
    // everything that exists, without a show (first sight, going back)
    async things(list) { things = list; for (const [k, c] of cards) if (c.kind === "thing") { gl.deleteTexture(c.tex); cards.delete(k); } if (here) await Promise.all(things.filter(t => t.place === here.name).map(t => put(t))); },
    // the maker's hand
    async works(ops, list) {
      things = list; const mine = ops.filter(w => here && w.place === here.name); if (mine.length) wave = 0;
      for (const w of mine) { if (w.op === "remove") drop("t" + w.id); else { await put(list.find(t => t.id === w.id) || w, w.op); await wait(.45); } }
      for (const c of cards.values()) if (c.kind === "thing" && !list.some(t => t.id === c.id)) drop("t" + c.id);
      return mine;
    },
    async people(list) { folk = list; for (const [k, c] of cards) if (c.kind === "person" && !list.some(p => "p" + p.name === k)) drop(k); await meet(); },
    speak(name, face) { const c = cards.get("p" + name); speaker = c ? name : null;
      if (c && !talkers.includes(name)) { talkers = [name, ...talkers].slice(0, 2); c.side = null; } if (!name) talkers = []; if (c) { c.face = face; c.hop = 0; } },
    wave() { wave = 0; }, pass(n) { if (!quiet) days = Math.min(6, Math.max(1, Math.round(n))); }, step(f) { want.z = f; }, watch(f) { seen = f; }, moved: () => moved > 6, panel(f) { panel = f; },
    get place() { return here?.name; }, places: Object.keys(PLACES),
  };
}
