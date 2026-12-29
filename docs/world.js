// The world inside the mirror, drawn with WebGL2 and no library.
// Roads of light on still water: a road's width follows its chance, its colour how likely it leads to Yes.
// World(canvas) returns null when the browser has no WebGL2; the page works without it.
"use strict";
function World(canvas, still) {
  const gl = canvas.getContext("webgl2", { stencil: true, antialias: true, powerPreference: "high-performance" });
  if (!gl) return null;

  const NOISE = `
  float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
  float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+17.; a*=.5; } return s; }`;
  const PLACE = `
  uniform mat4 vp; uniform vec4 ends; uniform vec3 wide; uniform float flip;
  vec3 onRoad(float t,float side,out float half_){
    t*=1.+12./(ends.w-ends.y); float u=min(t,1.), s=u*u*(3.-2.*u);  // a road runs on for 12 beyond the fork and fades under the next three
    vec2 p=vec2(mix(ends.x,ends.z,s),mix(ends.y,ends.w,t)), d=normalize(vec2((ends.z-ends.x)*6.*u*(1.-u),ends.w-ends.y));
    half_=wide.x*.5+wide.y; p+=vec2(d.y,-d.x)*side*half_; return vec3(p.x,.02,p.y); }`;
  const program = (v, f) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([k, s]) => {
      const sh = gl.createShader(k); gl.shaderSource(sh, `#version 300 es\nprecision highp float;\n${s}`); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    });
    gl.bindAttribLocation(p, 0, "a"); gl.bindAttribLocation(p, 1, "b"); gl.linkProgram(p);
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    return { p, u };
  };

  const SKY = program(`in vec2 a; out vec2 q; void main(){ q=a; gl_Position=vec4(a,0,1); }`, `
  in vec2 q; out vec4 o;
  uniform vec3 eye,right,up,fwd,sun; uniform vec2 lens,shift; uniform float time,inside,dawn;
  ${NOISE}
  vec3 sky(vec3 d,float fine){
    float h=max(d.y,0.), az=max(dot(normalize(d.xz+1e-4),normalize(sun.xz)),0.);
    vec3 night=mix(vec3(.085,.15,.33),vec3(.022,.05,.135),pow(h,.5));
    vec3 dusk=mix(vec3(.20,.23,.42),vec3(.035,.075,.19),pow(h,.42));
    dusk+=vec3(1.,.5,.13)*exp(-h*9.)*(.16+.62*pow(az,3.));
    vec3 day=mix(vec3(.60,.52,.55),vec3(.085,.17,.40),pow(h,.36));
    day+=vec3(1.,.56,.2)*exp(-h*6.)*(.12+.95*pow(az,5.));
    vec3 c=mix(night,mix(dusk,day,dawn),inside);
    vec2 cp=d.xz/(d.y+.09);
    float cl=smoothstep(.46,.86,fbm(cp*vec2(.32,.95)+time*.006))*smoothstep(.0,.07,h)*exp(-h*2.6);
    c+=cl*inside*mix(vec3(.30,.17,.13),vec3(.62,.32,.16),dawn)*(.35+az);
    float s=dot(d,normalize(sun));
    c+=dawn*(vec3(1.,.86,.58)*smoothstep(.9991,.9996,s)*2.+vec3(1.,.55,.2)*pow(max(s,0.),90.)*.7);
    if(fine>.5){
      vec2 g=vec2(atan(d.x,d.z)*70.,asin(clamp(d.y,-1.,1.))*70.); vec2 id=floor(g); float r=hash(id);
      vec2 at=vec2(hash(id+3.1),hash(id+7.7))*.7+.15;
      float tw=.65+.35*sin(time*(1.+2.*r)+r*50.);
      c+=step(.86,r)*(1.-smoothstep(0.,.09,length(fract(g)-at)))*tw*(r-.8)*6.*smoothstep(.03,.3,h)*(1.-.9*dawn)*vec3(.85,.92,1.);
    }
    return c; }
  void main(){
    vec2 k=(q-shift)*lens; vec3 d=normalize(fwd+right*k.x+up*k.y), c;
    if(d.y>0.) c=sky(d,1.);
    else {
      float t=eye.y/max(-d.y,1e-4); vec2 p=eye.xz+d.xz*t; float far=exp(-t*.018);
      vec2 w=p*.55, e=vec2(.06,0.); float m=time*.22;
      #define W(x) (noise((x)+m)+.5*noise((x)*2.3-m*1.4))
      float n0=W(w); vec2 n=vec2(W(w+e.xy)-n0,W(w+e.yx)-n0)/e.x;
      vec3 r=reflect(d,normalize(vec3(-n.x*.045*far,1.,-n.y*.045*far))); r.y=abs(r.y)+.004;
      float f=.24+.76*pow(1.-max(-d.y,0.),3.);
      c=mix(vec3(.012,.03,.085),sky(r,0.),f)*.88;
      c=mix(c,sky(vec3(d.x,.004,d.z),0.),1.-exp(-t*.0035));
    }
    c*=1.-.22*dot(q*vec2(.8,.7),q*vec2(.8,.7));
    c+=(hash(gl_FragCoord.xy+fract(time))-.5)/160.;
    o=vec4(c,1); }`);

  const ROAD = program(`in vec2 a; out vec3 v; ${PLACE} void main(){ float h; vec3 p=onRoad(a.x,a.y,h); v=vec3(a.x,a.y*h,p.z); gl_Position=vp*vec4(p,1); }`, `
  in vec3 v; out vec4 o; uniform vec3 wide,tint; uniform vec4 look; uniform vec4 ends; ${NOISE}
  void main(){
    float w=wide.x*.5, d=abs(v.y), aa=fwidth(d)+.02, t=look.x;
    float core=1.-smoothstep(w-aa,w+aa,d), halo=exp(-max(d-w,0.)*2.2/max(wide.y,.01))*(1.-smoothstep(.6,1.,(d-w)/wide.y));
    float run=fbm(vec2(v.y*1.6/(1.+w*.4)+ends.z,v.z*.16-t*1.5)), thread=pow(noise(vec2(v.y*5./(1.+w*.5)+ends.x,v.z*.09-t*2.2)),3.);
    float edge=exp(-abs(d-w)*5./(.4+w*.25));
    vec3 c=tint*(core*(.20+.55*run+.85*thread)+edge*.55+halo*.30);
    c+=vec3(1.,.95,.85)*core*thread*.35;
    float cut=1.-smoothstep(look.z-9.,look.z,v.z);
    float head=exp(-pow((v.z-look.z+5.)/4.,2.))*step(look.z,900.);
    float join=(ends.y<0.?1.:smoothstep(0.,12.,v.z-ends.y))*(1.-smoothstep(0.,12.,v.z-ends.w));
    o=vec4((c+tint*head*core*1.5)*cut*join*look.y,0); }`);

  const BEAM = program(`in vec2 a; out vec2 v; uniform mat4 vp; uniform vec3 at,eye; uniform vec2 size; uniform float flip,time;
  void main(){ vec2 d=normalize(at.xz-eye.xz); vec3 p=at+vec3(d.y,0,-d.x)*a.y*size.x; float y=a.x*size.y; p.x+=flip<0.?sin(y*2.+time*2.)*.16:0.; p.y=y*flip; v=a; gl_Position=vp*vec4(p,1); }`, `
  in vec2 v; out vec4 o; uniform vec3 tint; uniform float glow;
  void main(){ float x=abs(v.y); float c=exp(-x*x*60.)*1.1+exp(-x*5.)*.38*(1.-x); o=vec4(mix(tint,vec3(1.,.96,.9),exp(-x*x*90.)*.55)*c*pow(1.-v.x,1.7)*glow,0); }`);

  const DOT = program(`in vec4 a; in vec4 b; out vec4 v; uniform mat4 vp; uniform float px; void main(){ gl_Position=vp*vec4(a.xyz,1); gl_PointSize=clamp(px*a.w/gl_Position.w,1.5,26.); v=b; }`,
    `in vec4 v; out vec4 o; void main(){ float d=length(gl_PointCoord-.5)*2.; o=vec4(mix(v.rgb,vec3(1),.45*exp(-d*d*9.))*v.a*(exp(-d*d*5.)-.0067),0); }`);

  const GOLD = program(`in vec3 a; in vec3 b; out vec3 n,p; uniform mat4 vp; uniform float flip,time; void main(){ p=a; n=b; vec3 q=a; if(flip<0.){ q.x+=sin(a.y*3.+time*1.7)*.035*min(a.y,3.); q.y=-q.y; } gl_Position=vp*vec4(q,1); }`, `
  in vec3 n,p; out vec4 o; uniform vec3 eye; uniform float alpha,time;
  void main(){ vec3 N=normalize(n),V=normalize(eye-p),R=reflect(-V,N);
    vec3 g=vec3(.95,.62,.20);
    float sky=.10+.30*smoothstep(-.3,1.,R.y), glow=pow(max(dot(R,normalize(vec3(p.x*-.16,-.05,1.))),0.),2.5), key=pow(max(dot(R,normalize(vec3(-.55,.65,-.7))),0.),14.);
    float band=.5+.5*sin(R.y*9.+R.x*5.), rim=pow(1.-max(dot(N,V),0.),3.);
    vec3 c=g*(sky*.8+band*.16)+vec3(1.,.66,.26)*glow*.75+vec3(1.,.9,.7)*key*1.2+g*rim*.35;
    o=vec4(c,alpha); }`);
  const HOLE = program(`in vec2 a; uniform mat4 vp; uniform float flip,time; void main(){ vec3 q=vec3(a.x*3.85,6.3+a.y*5.85,-14.); if(flip<0.){ q.x+=sin(q.y*3.+time*1.7)*.035*min(q.y,3.); q.y=-q.y; } gl_Position=vp*vec4(q,1); }`,
    `out vec4 o; void main(){ o=vec4(0); }`);

  // ---- shapes
  const shape = (data, size, normals) => {
    const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, normals === "live" ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    const st = normals ? size * 8 : 0;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, size, gl.FLOAT, false, st, 0);
    if (normals) { gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, size, gl.FLOAT, false, st, size * 4); }
    return { vao, buf, n: data.length / (normals ? 2 * size : size) };
  };
  const strip = shape(new Float32Array(Array.from({ length: 61 }, (_, i) => [i / 60, -1, i / 60, 1]).flat()), 2);
  const full = shape(new Float32Array([-1, -1, 3, -1, -1, 3]), 2);
  const disc = shape(new Float32Array([0, 0, ...Array.from({ length: 97 }, (_, i) => [Math.cos(i * Math.PI / 48), Math.sin(i * Math.PI / 48)]).flat()]), 2);
  const tris = [];
  function tube(points, radius, closed) {  // a round bar that follows the points
    const rings = points.map((p, i) => {
      const a = points[closed ? (i - 1 + points.length) % points.length : Math.max(0, i - 1)], b = points[closed ? (i + 1) % points.length : Math.min(points.length - 1, i + 1)];
      const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d) || 1, n = [d[1] / l, -d[0] / l];
      return Array.from({ length: 13 }, (_, k) => { const c = Math.cos(k * Math.PI / 6), s = Math.sin(k * Math.PI / 6), r = radius(i / points.length); return [p[0] + n[0] * c * r, p[1] + n[1] * c * r, p[2] + s * r, n[0] * c, n[1] * c, s]; });
    });
    for (let i = 0; i < rings.length - (closed ? 0 : 1); i++) for (let k = 0; k < 12; k++) {
      const A = rings[i], B = rings[(i + 1) % rings.length];
      tris.push(...A[k], ...B[k], ...A[k + 1], ...A[k + 1], ...B[k], ...B[k + 1]);
    }
  }
  const oval = (r, z, n = 160) => Array.from({ length: n }, (_, i) => { const t = i * 2 * Math.PI / n; return [Math.cos(t) * (3.85 + r), 6.3 + Math.sin(t) * (5.85 + r), -14 + z]; });
  tube(oval(.42, 0, 640), t => .31 + .028 * Math.cos(t * 2 * Math.PI * 64), true);
  tube(oval(.06, -.12), () => .12, true);
  tube(oval(.82, .02), () => .11, true);
  const turned = [[0, .5], [.05, .34], [.1, .22], [.2, .17], [.3, .3], [.34, .16], [.5, .15], [.56, .34], [.6, .34], [.66, .15], [.84, .14], [.9, .28], [.94, .12], [.97, .24], [1, .02]];
  const lathe = t => { const i = Math.max(1, turned.findIndex(p => p[0] >= t)), a = turned[i - 1], b = turned[i], k = (t - a[0]) / (b[0] - a[0]), s = k * k * (3 - 2 * k); return a[1] + (b[1] - a[1]) * s; };
  [-1, 1].forEach(s => {
    tube(Array.from({ length: 90 }, (_, i) => [s * 5.35, i * 9.6 / 89, -14]), lathe);
    tube(Array.from({ length: 12 }, (_, i) => [s * (4.6 + i * .7 / 11), 6.3, -14]), () => .16);
    tube(Array.from({ length: 30 }, (_, i) => { const t = i / 29 * Math.PI * 1.7; return [s * (.35 + .5 * Math.sin(t) + t * .22), 12.75 + .42 * Math.cos(t) * (1 - t / 9) + .15, -14]; }), t => .17 * (1 - .7 * t));
  });
  tube(Array.from({ length: 24 }, (_, i) => [0, 12.7 + i * 1.15 / 23, -14]), t => .34 * Math.sin(Math.PI * Math.min(1, t * 1.03)) + .01);
  const frame = shape(new Float32Array(tris), 3, true);
  const DOTS = 520, dots = new Float32Array(DOTS * 8), dotShape = shape(dots, 4, "live");

  // ---- state
  const Z = [0, 70, 115, 141], BLUE = [.30, .58, 1], GOLDEN = [1, .62, .16];
  const tint = y => { const k = Math.min(1, Math.max(0, (y - .5) * 1.5 + .5)), m = 4 * k * (1 - k) * .22; return BLUE.map((b, i) => b + (GOLDEN[i] - b) * k + m * (1 - b)); };
  const chance = w => w.reduce((s, x) => s + x.p * (x.next ? chance(x.next) : +x.yes), 0);
  const width = p => 5.4 * p ** .6;
  let roads = [], tree = null, travellers = [], tall = false;
  const now = { inside: 0, dawn: 0, grow: 1e3, sun: [0, .05, 1], pos: [0, 3.4, -41], aim: [0, 5.6, -14], shift: [0, 0], beam: 1 };
  let moves = [], time = 0, last = 0, scale = 1, slow = 0, shown = true, vp = new Float32Array(16), size = [1, 1];

  function lay(ways) {  // index: 0-2 first period, 3-11 second, 12-38 third
    const out = Array(39), spread = tall ? 78 : 140;
    (function put(list, level, base, x, w, lo, hi, p) {
      const widths = list.map(k => width(p * k.p)), sum = widths.reduce((a, b) => a + b);
      let edge = -Math.min(1, w / sum) * sum / 2, a = lo;
      list.forEach((k, i) => {
        const b = a + (hi - lo) * (.24 + .28 * k.p), id = [0, 3, 12][level] + base * 3 + i, mid = (a + b) / 2, fit = widths[i] * Math.min(1, w / sum);
        const yes = k.next ? chance(k.next) : +k.yes;
        out[id] = { e: [x + edge + fit / 2, Z[level], mid * spread, Z[level + 1]], w: widths[i], yes, c: tint(yes), p: p * k.p, leaf: !k.next, level };
        edge += fit;
        if (k.next) put(k.next, level + 1, base * 3 + i, mid * spread, widths[i], a, b, p * k.p);
        a = b;
      });
    })(ways, 0, 0, 0, width(1), -.5, .5, 1);
    return out;
  }
  const ease = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
  function move(name, seconds, step) {  // one running change per name; a new one takes over
    moves.filter(m => m.name === name).forEach(m => m.done());
    moves = moves.filter(m => m.name !== name);
    return new Promise(done => { if (still || !seconds) { step(1); done(); wake(); } else moves.push({ name, seconds, step, t: 0, done }); });
  }
  const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
  const to = (key, value, seconds) => { const a = now[key]; return move(key, seconds, t => { now[key] = Array.isArray(a) ? mix(a, value, ease(t)) : a + (value - a) * ease(t); }); };
  const camera = (pos, aim, seconds) => { const p = now.pos, q = now.aim; return move("camera", seconds, t => { now.pos = mix(p, pos, ease(t)); now.aim = mix(q, aim, ease(t)); }); };
  const light = f => roads.forEach((r, i) => { r.want = f(r, i); });

  function send(d, fresh) {  // give a traveller a new way through the world
    let list = tree, base = 0; d.path = [];
    for (let level = 0; level < 3; level++) {
      let u = Math.random(), i = 0;
      while (i < 2 && (u -= list[i].p) > 0) i++;
      d.path.push([0, 3, 12][level] + base * 3 + i); base = base * 3 + i; list = list[i].next;
    }
    d.z = fresh ? Math.random() * 141 : -14; d.v = 9 + Math.random() * 9; d.side = (Math.random() - .5) * .8; d.y = .15 + Math.random() ** 3 * 1.6;
  }

  const stance = level => tall ? [[24, 12], [17, 9], [12, 6.5]][level] : [[17, 9.5], [12, 6.6], [8.5, 4.4]][level];
  const atFork = (x, level) => { const [b, h] = stance(level), z = Z[level]; return [[x, h, z - b], [x, 0, z + (Z[level + 1] - z) * .62]]; };
  const along = (r, t) => { const s = t * t * (3 - 2 * t), e = r.e; return [e[0] + (e[2] - e[0]) * s, e[1] + (e[3] - e[1]) * t]; };

  // ---- drawing
  function matrix() {
    const f = now.aim.map((_, i) => now.aim[i] - now.pos[i]), fl = Math.hypot(...f), F = f.map(x => x / fl);
    const rl = Math.hypot(F[2], F[0]), R = [-F[2] / rl, 0, F[0] / rl].map(x => -x), U = [F[1] * R[2] - F[2] * R[1], F[2] * R[0] - F[0] * R[2], F[0] * R[1] - F[1] * R[0]];
    const asp = size[0] / size[1], tan = Math.tan((tall ? 68 : 50) * Math.PI / 360), P = now.pos, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const x = [...R, -dot(R, P)], y = [...U, -dot(U, P)], w = [...F, -dot(F, P)], n = .1, fr = 900;
    for (let i = 0; i < 4; i++) {
      vp[i * 4] = x[i] / (tan * asp) + now.shift[0] * w[i]; vp[i * 4 + 1] = y[i] / tan + now.shift[1] * w[i];
      vp[i * 4 + 2] = (fr + n) / (fr - n) * w[i] - (i === 3 ? 2 * fr * n / (fr - n) : 0); vp[i * 4 + 3] = w[i];
    }
    return { R, U, F, lens: [tan * asp, tan] };
  }
  const use = (P, set) => { gl.useProgram(P.p); for (const k in set) { const v = set[k], l = P.u[k]; if (l === undefined) continue; if (typeof v === "number") gl.uniform1f(l, v); else if (v.length === 16) gl.uniformMatrix4fv(l, false, v); else gl[`uniform${v.length}fv`](l, v); } };
  const draw = (s, mode) => { gl.bindVertexArray(s.vao); gl.drawArrays(mode, 0, s.n); };

  function lights(alpha) {
    use(ROAD, { vp });
    const ribbon = (e, w, c, a, grow) => { use(ROAD, { ends: e, wide: [w, 1.1 + w * .55, 0], tint: c, look: [time, a, grow, 0] }); draw(strip, gl.TRIANGLE_STRIP); };
    ribbon([0, -14, 0, 0], width(1), root, alpha, now.grow);
    roads.forEach(r => { if (r.lit > .01) ribbon(r.e, r.w, r.c, alpha * r.lit * (.7 + .3 * r.p ** .3), now.grow); });
    use(BEAM, { vp, eye: now.pos, time });
    if (now.grow > 141) roads.forEach(r => {
      if (!r.leaf || r.lit < .02) return;
      const s = r.p ** .5, set = { at: [r.e[2], 0, r.e[3]], tint: r.c, size: [2.2 + 5 * s, 7 + 44 * s] };
      [[1, .95], [-1, .42]].forEach(([flip, g]) => { use(BEAM, { ...set, flip, glow: alpha * g * now.beam * Math.min(1.6, r.lit) * (.45 + .75 * s) }); draw(strip, gl.TRIANGLE_STRIP); });
    });
    use(DOT, { vp, px: size[1] * (tall ? .8 : 1) });
    gl.bindVertexArray(dotShape.vao); gl.drawArrays(gl.POINTS, 0, DOTS);
  }
  let root = tint(.5);

  function paint(t) {
    requested = false;
    const gap = Math.min(.05, (t - last) / 1000 || .016); last = t; if (!still) time += gap;
    if (!shown || document.hidden) return;
    moves.forEach(m => { m.t = Math.min(1, m.t + gap / m.seconds); m.step(m.t); if (m.t >= 1) m.done(); });
    moves = moves.filter(m => m.t < 1);
    const k = still ? 1 : 1 - Math.exp(-gap * 5);
    roads.forEach(r => {
      r.lit += (r.want - r.lit) * k; r.w += (r.to.w - r.w) * k * .6; r.p += (r.to.p - r.p) * k * .6;
      for (let i = 0; i < 4; i++) r.e[i] += (r.to.e[i] - r.e[i]) * k * .6;
      for (let i = 0; i < 3; i++) r.c[i] += (r.to.c[i] - r.c[i]) * k * .6;
    });
    travellers.forEach((d, i) => {
      if (!still) d.z += d.v * gap;
      if (d.z > 141) send(d);
      const level = d.z < 70 ? 0 : d.z < 115 ? 1 : 2, r = roads[d.path[level]], u = (d.z - Z[level]) / (Z[level + 1] - Z[level]);
      const [x, z] = d.z < 0 ? [0, d.z] : along(r, u), w = d.z < 0 ? width(1) : r.w;
      dots.set([x + d.side * w, d.y, z, .55, ...(d.z < 0 ? root : r.c), d.z > now.grow - 6 ? 0 : .9 * Math.min(1, r.lit)], i * 8);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, dotShape.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dots);

    const { R, U, F, lens } = matrix(), P = now.pos, before = !through && P[2] < -14;
    const near = before ? Math.max(0, Math.min(1, 1 - (-14 - P[2] - 1) / 9)) : 1;  // the outside melts into the inside on the way in
    gl.viewport(0, 0, canvas.width, canvas.height); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST);
    gl.clearStencil(0); gl.clear(gl.STENCIL_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const back = inside => { use(SKY, { eye: P, right: R, up: U, fwd: F, lens, shift: now.shift, sun: now.sun, time, inside, dawn: now.dawn }); draw(full, gl.TRIANGLES); };
    back(near);
    if (before) {
      gl.enable(gl.STENCIL_TEST); gl.colorMask(false, false, false, false); gl.stencilFunc(gl.ALWAYS, 1, 1); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
      [1, -1].forEach(flip => { use(HOLE, { vp, flip, time }); draw(disc, gl.TRIANGLE_FAN); });
      gl.colorMask(true, true, true, true); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); gl.stencilFunc(gl.EQUAL, 1, 1);
      back(1);
    }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    if (roads.length) {
      if (before) { lights(1); gl.stencilFunc(gl.NOTEQUAL, 1, 1); if (near > .01) lights(near); gl.disable(gl.STENCIL_TEST); } else lights(1);
    }
    gl.disable(gl.STENCIL_TEST);
    if (before) {
      use(ROAD, { vp, ends: [0, -40, 0, -14], wide: [2.6, 3.4, 0], tint: [1, .62, .2], look: [time, .34 * (1 - near), 1e3, 0] }); draw(strip, gl.TRIANGLE_STRIP);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST);
      use(GOLD, { vp, eye: P, time, flip: -1, alpha: .38 }); draw(frame, gl.TRIANGLES);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      use(GOLD, { vp, eye: P, time, flip: 1, alpha: 1 }); draw(frame, gl.TRIANGLES);
    }
    onframe && onframe();
    if (!still) { slow = slow * .95 + gap * .05; if (slow > .03 && scale > .5) { scale *= .8; slow = .016; fit(); } wake(); }
    else if (roads.some(r => Math.abs(r.lit - r.want) > .01)) wake();
  }
  let stood = null;  // how to take up the present place again
  let requested = false, onframe = null, through = false;  // through: the visitor is inside the mirror
  const wake = () => { if (!requested) { requested = true; requestAnimationFrame(paint); } };
  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(1.75, devicePixelRatio || 1) * scale, was = tall;
    size = [w, h]; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); tall = w < h * .85 || w <= 544;
    if (was !== tall) { if (tree) api.tree(tree); if (stood) stood(); }  // turned on its side: lay the world out again and stand in the same place
    wake();
  }
  const api = {
    get tall() { return tall; },
    tree(ways, fresh) {  // show another world; roads slide from the old one to the new
      tree = ways; const next = lay(ways); root = tint(chance(ways));
      if (fresh || !roads.length) roads = next.map(r => ({ ...r, e: [...r.e], c: [...r.c], lit: 1, want: 1, to: r }));
      else roads.forEach((r, i) => { r.to = next[i]; if (still) Object.assign(r, next[i], { e: [...next[i].e], c: [...next[i].c] }); r.leaf = next[i].leaf; r.yes = next[i].yes; });
      if (fresh || !travellers.length) travellers = Array.from({ length: DOTS }, () => { const d = {}; send(d, true); return d; });
      wake();
    },
    door(seconds) {  // in front of the mirror
      stood = () => api.door(.6); through = false; now.grow = 1e3; light(() => 1); to("dawn", 0, seconds); to("sun", [0, .05, 1], seconds);
      to("shift", tall ? [0, .34] : [.44, .02], seconds);
      return camera(tall ? [0, 4.2, -46] : [-1.5, 3.6, -39], [0, 6.1, -14], seconds);
    },
    async enter() {
      const turn = seconds => to("shift", [0, tall ? .36 : .22], seconds); turn(3.6); stood = () => turn(.6);
      await camera([0, 5.4, -15], [0, 4, 30], 2.4); through = true; stood = () => { turn(.6); camera(...atFork(0, 0), .6); };
      await camera(...atFork(0, 0), 1.9);
    },
    pick(level, i) { light((r, n) => { let a = n - [0, 3, 12][r.level]; if (r.level < level) return r.want; for (let k = r.level; k > level; k--) a = Math.floor(a / 3); return a === i ? 1.15 : .16; }); wake(); },
    hover(level, first, i) { roads.forEach((r, n) => { const a = n - [0, 3, 12][level]; if (r.level === level && a >= first && a < first + 3) r.want = i === null ? 1 : a - first === i ? 1.7 : .5; }); wake(); },
    walk(level, i) {  // along road i of this period, to the next fork or to the light at its end
      const r = roads[[0, 3, 12][level] + i], p0 = now.pos, a0 = now.aim, end = level === 2;
      const goal = () => end ? [[r.to.e[2] - 1.5, 3, r.to.e[3] - (tall ? 24 : 19)], [r.to.e[2], 7, r.to.e[3]]] : atFork(r.to.e[2], level + 1), [p1, a1] = goal();
      stood = () => { to("shift", [0, tall ? .36 : .22], .6); camera(...goal(), .6); };
      return move("camera", 3.4, t => {
        const u = ease(t), s = Math.sin(Math.PI * u), [x, z] = along(r, u), low = [x, 2.6, z - 7], ahead = [...along(r, Math.min(1, u + .3))];
        now.pos = mix(mix(p0, p1, u), [low[0], low[1], mix(p0, p1, u)[2]], s * .75);
        now.aim = mix(mix(a0, a1, u), [ahead[0], .5, Math.max(ahead[1], now.pos[2] + 14)], s * .6);
      });
    },
    stand(level, i) {  // at a fork that was reached before, or at the end of a road
      const goal = () => { const r = level && roads[[0, 3, 12][level - 1] + i]; return level === 3 ? [[r.to.e[2] - 1.5, 3, r.to.e[3] - (tall ? 24 : 19)], [r.to.e[2], 7, r.to.e[3]]] : atFork(level ? r.to.e[2] : 0, level); };
      through = true; stood = () => { to("shift", [0, tall ? .36 : .22], .6); camera(...goal(), .6); }; to("dawn", 0, .8); to("shift", [0, tall ? .36 : .22], 1.2);
      return camera(...goal(), 1.2);
    },
    rise(path) {  // the whole world from above, the walked road brightest
      stood = () => api.rise(path); through = true; light((r, n) => path.includes(n) ? 1.8 : .75); to("dawn", 0, 2); to("shift", [0, tall ? .38 : .2], 2.8);
      return camera(tall ? [0, 118, -72] : [0, 66, -58], [0, 0, tall ? 88 : 84], 3.2);
    },
    grow() { now.grow = -14; return to("grow", 150, 2.6).then(() => { now.grow = 1e3; }); },
    async dawn(yes) {  // turn to the day it was settled
      stood = () => api.dawn(yes); through = true; const ends = roads.filter(r => r.leaf && (r.yes === 1) === yes), sum = ends.reduce((s, r) => s + r.to.p, 0) || 1;
      const x = ends.reduce((s, r) => s + r.to.p * r.to.e[2], 0) / sum;
      light(r => { const share = yes ? r.yes : 1 - r.yes; return r.leaf ? (share ? 1.35 : .04) : .08 + 1.1 * share; });
      to("shift", [0, tall ? .1 : -.02], 3); to("sun", [x / 170, .075, 1], 1.2); to("dawn", 1, 4);
      return camera([x * .25, tall ? 34 : 25, tall ? -46 : -26], [x * .45, 8, 120], 4);
    },
    at(level, i, t) {  // where a point of a road is on the screen, in CSS pixels
      const [x, z] = along(roads[[0, 3, 12][level] + i], t), m = k => vp[k] * x + vp[8 + k] * z + vp[12 + k];
      return [(m(0) / m(3) + 1) / 2 * size[0], (1 - m(1) / m(3)) / 2 * size[1], m(3)];
    },
    leafRoad: (a, b, c) => [a, 3 + 3 * a + b, 12 + 9 * a + 3 * b + c],
    set onframe(f) { onframe = f; },
  };
  try { fit(); } catch { return null; }
  new ResizeObserver(fit).observe(canvas);
  new IntersectionObserver(e => { shown = e[0].isIntersecting; if (shown) { last = performance.now(); wake(); } }).observe(canvas);
  document.addEventListener("visibilitychange", () => { last = performance.now(); wake(); });
  return api;
}
