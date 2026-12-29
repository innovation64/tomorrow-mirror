"use strict";
// The keeper of the mirror: one painting that breathes, blinks, looks at the pointer and speaks.
// A shader bends the picture; closed eyes and open mouth are patches taken from two other versions of the same painting.
function Keeper(canvas, still) {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true });
  if (!gl) throw new Error("no WebGL");
  const VS = "attribute vec2 a; varying vec2 p; void main() { p = vec2(a.x * .5 + .5, .5 - a.y * .5) * vec2(1024., 1536.); gl_Position = vec4(a, 0., 1.); }";
  const FS = `precision highp float; varying vec2 p; uniform sampler2D body, face; uniform vec2 look; uniform float t, shut, open, glow, tilt;
    float box(vec2 q, vec2 lo, vec2 hi, float s) { vec2 e = smoothstep(lo, lo + s, q) * (1. - smoothstep(hi - s, hi, q)); return e.x * e.y; }
    void main() {
      vec2 q = p;
      float head = 1. - smoothstep(540., 700., q.y), chest = smoothstep(560., 760., q.y) * (1. - smoothstep(1050., 1500., q.y));
      q.y += chest * (2.5 + 2.5 * sin(t * 1.5));
      q.y += head * (1.5 + 1.5 * sin(t * 1.5 - .5));
      vec2 n = q - vec2(512., 640.); float a = tilt * head;
      q = vec2(512., 640.) + vec2(cos(a) * n.x - sin(a) * n.y, sin(a) * n.x + cos(a) * n.y);
      vec2 f = (q - vec2(516., 420.)) / vec2(230., 300.);
      float near = max(0., 1. - dot(f, f));
      q -= head * look * (4. + 13. * near);
      float side = smoothstep(150., 270., abs(q.x - 512.)) * smoothstep(300., 560., q.y) * (1. - smoothstep(560., 640., q.y));
      float lock = box(q, vec2(270., 560.), vec2(400., 1010.), 60.);
      q.x += (side * 5. + lock * 4.) * sin(t * 1.1 + q.y * .008);
      vec4 c = texture2D(body, q / vec2(1024., 1536.));
      vec3 eyes = texture2D(face, (q - vec2(360., 270.)) / vec2(312., 290.)).rgb, mouth = texture2D(face, (q - vec2(390., 440.) + vec2(0., 130.)) / vec2(312., 290.)).rgb;
      c.rgb = mix(c.rgb, eyes * c.a, shut * box(q, vec2(361., 271.), vec2(671., 398.), 14.));
      c.rgb = mix(c.rgb, mouth * c.a, open * box(q, vec2(391., 442.), vec2(649., 598.), 14.));
      float d = length(q - vec2(514., 985.));
      c.rgb += vec3(1., .68, .28) * glow * (.55 * exp(-d * d / 9000.) + .25 * exp(-d * d / 60000.)) * c.a;
      gl_FragColor = c * (1. - smoothstep(1330., 1530., p.y));
    }`;
  const prog = gl.createProgram();
  for (const [kind, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(prog, s);
  }
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, "a"); gl.linkProgram(prog); gl.useProgram(prog); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries(["body", "face", "look", "t", "shut", "open", "glow", "tilt"].map(n => [n, gl.getUniformLocation(prog, n)]));
  gl.uniform1i(at.body, 0); gl.uniform1i(at.face, 1);
  const picture = (src, unit) => new Promise((ok, no) => { const i = new Image(); i.onload = () => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, unit === 0);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    ok(); }; i.onerror = no; i.src = src; });
  const now = { look: [0, 0], open: 0, glow: 0, tilt: 0 }, want = { look: [0, 0], glow: 0 };
  let talking = null, blink = 2, time = 0, last = 0, ready = false, glance = 0;
  function frame(ms) {
    if (!still) requestAnimationFrame(frame);
    const dt = Math.min(.05, (ms - last) / 1000 || .016); last = ms;
    if (!canvas.clientWidth || document.hidden) return;
    time += dt;
    const w = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio || 1)), h = Math.round(w * 1.5);
    if (canvas.width !== w) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    const slow = 1 - Math.exp(-dt * 4), quick = 1 - Math.exp(-dt * 26);
    if (time > glance) want.look = [Math.sin(time * .37) * .35, Math.sin(time * .23) * .2];  // nobody moves the pointer: let the eyes wander
    now.look = now.look.map((v, i) => v + (want.look[i] - v) * slow);
    now.tilt += ((talking ? Math.sin(time * 1.9) * .018 : Math.sin(time * .5) * .008) + now.look[0] * .02 - now.tilt) * slow;
    now.glow += (want.glow - now.glow) * slow;
    now.open += ((talking ? talking() : 0) - now.open) * quick;
    blink -= dt; if (blink < -.17) blink = 1.8 + 4 * Math.random();
    const shut = blink < 0 ? Math.sin(Math.min(1, -blink / .17) * Math.PI) : 0;
    gl.uniform2f(at.look, ...now.look); gl.uniform1f(at.t, still ? 0 : time); gl.uniform1f(at.shut, still ? 0 : Math.min(1, shut * 1.4)); gl.uniform1f(at.open, now.open); gl.uniform1f(at.glow, now.glow); gl.uniform1f(at.tilt, still ? 0 : now.tilt);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  Promise.all([picture("images/keeper.webp", 0), picture("images/keeper-face.webp", 1)]).then(() => { ready = true; canvas.classList.add("here"); requestAnimationFrame(frame); }).catch(() => canvas.remove());
  addEventListener("pointermove", e => {
    const r = canvas.getBoundingClientRect(); glance = time + 4;
    want.look = [Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (innerWidth * .4))), Math.max(-1, Math.min(1, (e.clientY - r.top - r.height * .28) / (innerHeight * .5)))];
  }, { passive: true });
  return { wear: src => picture(src, 0), talk(loudness) { talking = still ? null : loudness; }, glow(v) { want.glow = v; } };
}
