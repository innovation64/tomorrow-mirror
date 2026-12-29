// voice: the microphone stays open while she talks. Speak over her and she stops, as in a real conversation.
window.voice = (() => {
  const RATE = 16000, FRAME = 320, BASE = location.hostname.endsWith("github.io") ? "https://mirror.davenger.top" : "";
  let lines = new AbortController();   // lines asked for and not yet spoken
  const post = (path, body, drop) => fetch(BASE + path, { method: "POST", headers: { "Content-Type": "text/plain" }, body, signal: drop ? AbortSignal.any([drop, AbortSignal.timeout(60000)]) : AbortSignal.timeout(20000) }).then(r => { if (!r.ok) throw new Error(r.status); return r; });
  const work = `registerProcessor("ear", class extends AudioWorkletProcessor { constructor() { super(); this.step = sampleRate / ${RATE}; this.at = 0; this.sum = 0; this.n = 0; this.out = new Float32Array(${FRAME}); this.k = 0; }
    process(ins) { const c = ins[0][0]; if (c) for (const v of c) { this.sum += v; this.n++; if (++this.at >= this.step) { this.at -= this.step; this.out[this.k++] = this.sum / this.n; this.sum = this.n = 0; if (this.k === ${FRAME}) { this.port.postMessage(this.out.slice()); this.k = 0; } } } return true; } });`;
  let ctx = null, gain = null, meter = null, stream = null, playing = null, hooks = {}, on = false;
  // one frame is 20 ms
  let floor = .004, voiced = 0, quiet = 0, talking = false, cut = false, said = [], before = [], real = 0;

  function frame(x) {
    let e = 0; for (const v of x) e += v * v; const level = Math.sqrt(e / x.length), bar = Math.max(.007, floor * 3.2) * (playing ? 1.7 : 1), loud = level > bar;   // some of her own voice is left after echo removal
    if (!loud) floor += (level - floor) * (level < floor ? .2 : .01);
    if (!talking) {
      before.push(x); if (before.length > 25) before.shift(); voiced = loud ? voiced + 1 : Math.max(0, voiced - 1);
      if (voiced >= 7) { talking = true; cut = false; said = before; before = []; real = voiced; quiet = 0; if (playing) duck(.12); hooks.state?.("hear"); }
      return;
    }
    said.push(x); if (loud) { real++; quiet = 0; } else quiet++;
    if (!cut && real >= 15) { cut = true; stop(); hooks.cut?.(); }
    if (quiet >= 36 || said.length >= 750) { const clip = said, enough = cut; talking = false; voiced = 0; said = []; if (enough) send(clip); else { duck(1); hooks.state?.("on"); } }
  }
  const duck = v => gain?.gain.setTargetAtTime(v, ctx.currentTime, .03);
  function wav(frames) {
    const n = frames.length * FRAME, b = new DataView(new ArrayBuffer(44 + n * 2)), s = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    s(0, "RIFF"); b.setUint32(4, 36 + n * 2, true); s(8, "WAVEfmt "); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, RATE, true); b.setUint32(28, RATE * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); s(36, "data"); b.setUint32(40, n * 2, true);
    let o = 44; for (const f of frames) for (const v of f) { b.setInt16(o, Math.max(-1, Math.min(1, v)) * 32767, true); o += 2; } return b.buffer;
  }
  async function send(clip) {
    hooks.state?.("think"); let text = null; try { text = (await (await post("/ear?" + hooks.lang(), wav(clip))).json()).text; } catch (e) { console.warn("ear:", e.message); }
    if (!on) return; hooks.state?.(talking ? "hear" : "on"); hooks.heard?.(text);
  }
  function stop() { const p = playing; playing = null; if (p) { p.src.onended = null; try { p.src.stop(); } catch { } p.done(false); } }

  return {
    get on() { return on; }, get deaf() { return !stream; }, frame, stop,
    ready: () => fetch(BASE + "/live").then(r => r.ok ? r.json() : {}).then(x => !!x.voice).catch(() => false),
    async open(h) {
      hooks = h; ctx ||= new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume();
      if (!gain) { gain = ctx.createGain(); meter = ctx.createAnalyser(); meter.fftSize = 512; gain.connect(meter).connect(ctx.destination); }
      on = true; floor = .004; voiced = 0; talking = false; said = []; before = [];
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
        if (!on) return this.close();
        if (!ctx.ear) { const u = URL.createObjectURL(new Blob([work], { type: "text/javascript" })); await ctx.audioWorklet.addModule(u); ctx.ear = true; }
        const node = new AudioWorkletNode(ctx, "ear", { numberOfOutputs: 1 }); node.port.onmessage = e => on && frame(e.data); ctx.createMediaStreamSource(stream).connect(node).connect(ctx.destination); hooks.state?.("on");
      } catch (e) { console.warn("microphone:", e.message); stream?.getTracks().forEach(x => x.stop()); stream = null; hooks.state?.("deaf"); }
    },
    close() { on = false; this.drop(); stream?.getTracks().forEach(x => x.stop()); stream = null; hooks.state?.("off"); },
    fetch: text => post("/say", text.slice(0, 600), lines.signal).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).catch(e => { if (e.name !== "AbortError") console.warn("say:", e.message); return null; }),
    drop() { stop(); lines.abort(); lines = new AbortController(); },
    // settles with true when the line was heard to its end, false when it was cut or could not be made
    async play(sound, current) { const b = await sound; if (!b || !on || !current() || talking) return false; stop(); duck(1);
      return new Promise(done => { const src = ctx.createBufferSource(); src.buffer = b; src.connect(gain); const me = { src, done }; src.onended = () => { if (playing === me) playing = null; done(true); }; playing = me; src.start(); }); },
    level() { if (!playing) return null; const d = new Uint8Array(meter.fftSize); meter.getByteTimeDomainData(d); let e = 0; for (const v of d) e += (v - 128) ** 2; return Math.min(1, Math.sqrt(e / d.length) / 128 * 5); },
  };
})();
