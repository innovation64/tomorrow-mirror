"use strict";
// Tomorrow Mirror, the walk-in world. A sentence about something of your own becomes a small world the model keeps in numbers,
// people and things. Every act is sent with the world's state; the model answers with the next state, and the page shows it.
const $ = id => document.getElementById(id), BASE = location.hostname.endsWith("github.io") ? "https://mirror.davenger.top" : "";
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.flat().filter(k => k !== null && k !== undefined && k !== false)); return e; };
const button = (cls, act, ...kids) => { const b = el("button", cls, ...kids); b.type = "button"; b.onclick = act; return b; };
const wait = ms => new Promise(r => setTimeout(r, ms)), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const keep = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch { return null; } };
let lang = new URLSearchParams(location.search).get("lang")?.match(/^(zh|en)$/)?.[0] || keep("mirror-lang") || (/^zh/i.test(navigator.language) ? "zh" : "en");
const T = {
  zh: { name: "明日镜", world: "世界", mine: "我的镜子", other: "English", head: "有件事只能做一次？先在这里走一遍。",
    why: "说出你的事，模型当场造出那个世界。你走进去试，看会卡在哪，换一种做法比一比，再回来做今天这一步。",
    hint: "比如：三月一号前，我想把面馆开起来", start: "走进去", send: "去做", egs: [["开一家小店", "三月一号前，我想在小区门口把面馆开起来，手上有八万块"], ["准备一场面试", "三周后我有一场产品经理的面试，我以前是做客服的"], ["搬去新城市", "两个月内我想搬去杭州，找到工作和住处"]],
    act: "做一件事", truth: "现实里发生了", god: "改写世界", hints: { act: "你想怎么做？说给这个世界听", truth: "现实里真的发生了什么？世界会照着改", god: "你说什么，这里就成真：比如“下一场大雪”" },
    past: "回看", auto: "让时间自己走", autoOn: "时间在自己走，点此停下", look: "照一照后面", omen: "求个兆", wear: "换装", classic: "68 个公共日子和研究结果", privacy: "你写的事会发给我们的模型，用来造这个世界；服务器不留底，存档只在你的浏览器里，除非你开镜号。",
    you: "你", keeper: "镜中人", building: "镜子正在造出这个世界……", asking: q => `去查：${q}`, found: n => `查到 ${n} 处可用的资料`,
    left: n => n > 0 ? `还有 ${n} 天` : "就是今天", day: "第", made: { make: x => `“${x}”出现了`, alter: x => `“${x}”变了样`, remove: x => `“${x}”不见了` }, comes: x => `${x} 走进了这件事`, days: n => `过了 ${n} 天`,
    of: (a, b) => `${b} 条路里成 ${a} 条`, looking: "正在往后走 32 条路……", ahead: "往后会怎样", note: "这是模型把每种做法各走 8 遍数出来的，不是真实概率，也还没用真实结果检验过。", hinge: (w, a, b) => `最大的岔口是“${w}”：它发生时 ${Math.round(a * 100)}% 走成，不发生时 ${Math.round(b * 100)}%。`, same: "照现在这样过",
    fail: "镜子那头没有回音。世界停在刚才，可以再试一次。", again: "再试一次", crowd: "现在来照镜子的人多，等一分钟再试。", yes: "走成了", no: "没走成", back: "回到某一步，换个走法", on: "往后接着过", today: "今天就做这一步", todayWhy: "这条路上，它第一个推动了事情。", pickNode: "点上面的圆点，回到那一天。",
    drawer: "这个世界现在的样子", drawerNote: "这些数由模型保存着，你每做一件事，它就据此推出下一个状态。", last: "刚才这一步", acted: "你做的", because: "所以", now: "现在的量", target: "目标", people: "人", trust: "信任", wants: "想要", cond: "条件", unknown: "还没揭晓的事", chance: (c, d) => `模型估 ${c}%，约${d}见分晓`, came: "发生了", not: "没发生", facts: "查到的资料", mean: "同一时间，别处", ways: "走过的路", stands: "这里立着的东西", going: "还在路上", wayTo: "走到这里", youAre: "它眼里的你",
    saved: "存在这台设备上的世界", none: "还没有。说出一件事，世界会自动存下来。", id: "镜号", idWhy: "想换一台设备接着走，就开一个镜号。不用手机号、邮箱和密码。世界会先在你的浏览器里加密再上传，我们只存一团打不开的数据。180 天不用会自动删掉。", make: "开一个镜号", enter: "用镜号登录", code: "MJ-XXXX-XXXX-XXXX", yours: "你的镜号", idKeep: "请抄下来。丢了没人能找回，包括我们。", out: "在这台设备上退出", forget: "删除云端存档", bad: "没有找到这个镜号的存档，请检查有没有抄错。", synced: "已同步", gone: "云端存档已删除", del: "删除", open: "接着走", fresh: "说一件新的事", copy: "复制", copied: "复制好了", noCrypto: "这个浏览器不支持加密，开不了镜号。", big: "存档太大，只同步了最近的几个世界。",
    outfits: "给镜中人换一身", auto2: "跟着场景自动换", wears: { robe: "星袍", winter: "冬衣", work: "工装", feast: "节庆", night: "夜里" }, riteNote: "兆不改变这个世界里的概率。但你看见了它，就会注意到不一样的东西，做法可能因此分岔。", rites: "换一种", count: "起卦", write: "写下一句话", few: "再多写几个字", takeIt: "带着它走下去", very: "很像", bit: "有点像", drew: n => `我求到的是「${n}」`,
    close: "关上", refuse: "这面镜子不照这件事。", date: d => `${d.getMonth() + 1}月${d.getDate()}日`, week: d => "周" + "日一二三四五六"[d.getDay()], met: n => `${n} 项已成`, mic: { off: "语音", on: "在听", hear: "听到了", think: "在认", deaf: "只出声" }, micNote: "直接说话就行，她说到一半也能打断。声音送到我们的服务器认成字，不留底。", noMic: "没有拿到麦克风，她会说话，你打字。", deafNow: "刚才没听清，再说一遍。", when: d => `${d.getMonth() + 1}月${d.getDate()}日存` },
  en: { name: "Tomorrow Mirror", world: "World", mine: "My mirror", other: "中文", head: "Only get to do it once? Walk through it here first.",
    why: "Say what is coming up. The model builds that world on the spot. You walk in, find where it sticks, try another way, and come back with one step for today.",
    hint: "For example: I want my noodle shop open by March 1", start: "Walk in", send: "Do it", egs: [["Open a small shop", "I want to open a small noodle shop by March 1 with 11,000 dollars"], ["Get through an interview", "In three weeks I have a product manager interview; I used to work in customer support"], ["Move to a new city", "Within two months I want to move to Berlin and find a job and a flat"]],
    act: "Do something", truth: "This really happened", god: "Rewrite the world", hints: { act: "What do you do?", truth: "What really happened? The world will be corrected", god: "Say it and it is so here: “let it snow for three days”" },
    past: "Look back", auto: "Let time run", autoOn: "Time is running, stop it", look: "Look ahead", omen: "Draw a sign", wear: "Outfit", classic: "68 public dates and research results", privacy: "What you write goes to our model to build this world. The server keeps nothing; worlds stay in your browser unless you make a mirror number.",
    you: "You", keeper: "The keeper", building: "The mirror is making this world…", asking: q => `Looking up: ${q}`, found: n => `Found ${n} usable source${n > 1 ? "s" : ""}`,
    left: n => n > 0 ? `${n} day${n > 1 ? "s" : ""} left` : "Today is the day", day: "Day", made: { make: x => `“${x}” appears`, alter: x => `“${x}” changes`, remove: x => `“${x}” is gone` }, comes: x => `${x} enters the story`, days: n => n === 1 ? "1 day passes" : `${n} days pass`,
    of: (a, b) => `${a} of ${b} roads work out`, looking: "Walking 32 roads ahead…", ahead: "What may follow", note: "The model walked each way 8 times and counted. This is not a real probability and has not been tested against real outcomes.", hinge: (w, a, b) => `The biggest fork is “${w}”: ${Math.round(a * 100)}% work out if it happens, ${Math.round(b * 100)}% if not.`, same: "Going on as now",
    fail: "No answer from the other side. The world is as it was; try again.", again: "Try again", crowd: "Many people are at the mirror. Try again in a minute.", yes: "It worked out", no: "It did not work out", back: "Go back and try another way", on: "Live on from here", today: "The step for today", todayWhy: "On this road, it was the first thing that moved the matter.", pickNode: "Choose a dot above to go back to that day.",
    drawer: "This world right now", drawerNote: "The model keeps these numbers. Each act is applied to them to work out the next state.", last: "The latest step", acted: "You did", because: "So", now: "Quantities", target: "target", people: "People", trust: "trust", wants: "wants", cond: "Conditions", unknown: "Not known yet", chance: (c, d) => `model says ${c}%, known around ${d}`, came: "happened", not: "did not happen", facts: "Facts looked up", mean: "Meanwhile, elsewhere", ways: "Roads you have walked", stands: "What stands here", going: "still under way", wayTo: "got to", youAre: "How it sees you",
    saved: "Worlds on this device", none: "None yet. Say what is coming up and your world saves itself.", id: "Mirror number", idWhy: "To go on from another device, make a mirror number. No phone, e-mail or password. Worlds are encrypted in your browser before upload; we only hold data we cannot open. Unused for 180 days, it is deleted.", make: "Make a mirror number", enter: "Sign in with a number", code: "MJ-XXXX-XXXX-XXXX", yours: "Your mirror number", idKeep: "Write it down. Nobody can recover it, including us.", out: "Sign out on this device", forget: "Delete the online copy", bad: "Nothing is stored under this number. Check it for typing mistakes.", synced: "Synced", gone: "The online copy is deleted", del: "Delete", open: "Go on", fresh: "Say something new", copy: "Copy", copied: "Copied", noCrypto: "This browser cannot encrypt, so no mirror number here.", big: "Too large: only the latest worlds were synced.",
    outfits: "Dress the keeper", auto2: "Follow the scene", wears: { robe: "Star robe", winter: "Winter", work: "Workday", feast: "Festive", night: "Night" }, riteNote: "A sign does not change the odds in this world. But having seen it, you notice other things, and what you do may branch from there.", rites: "Another one", count: "Cast it", write: "Write one sentence", few: "A few more words", takeIt: "Go on with it", very: "very true", bit: "somewhat true", drew: n => `I drew “${n}”`,
    close: "Close", refuse: "This mirror does not show that.", date: d => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }), week: d => d.toLocaleDateString("en-GB", { weekday: "short" }), met: n => `${n} done`, mic: { off: "Voice", on: "Listening", hear: "Go on", think: "One moment", deaf: "Sound only" }, micNote: "Just talk. You can cut in while she speaks. Your voice goes to our server to become text and is not kept.", noMic: "No microphone. She will speak and you can type.", deafNow: "That did not come through. Please say it again.", when: d => `saved ${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` } };
const t = () => T[lang], say = x => (typeof x === "string" ? x : x?.[lang] ?? "");

// ---- the stage: a scene one walks through, and the keeper of the mirror
let space = null, keeper = null, demo = 0, speech = 0;
try { space = Space($("space"), still); } catch (e) { console.warn("no 3D here:", e.message); $("space").remove(); document.body.style.background = "#0b1a3a url(images/play/shop.webp) 50% 30% / cover"; }
try { keeper = Keeper($("keeper"), still); } catch { $("keeper").remove(); }
const labels = new Map();
space?.watch(list => {
  const seen = new Set();
  for (const x of list) if (x.kind === "thing" && G) { seen.add(x.id); let s = labels.get(x.id); if (!s) { s = el("span", ""); labels.set(x.id, s); $("tags").append(s); }
    if (s.textContent !== x.name) s.textContent = x.name; const [a, b] = x.at; s.style.transform = `translate(calc(${(a * innerWidth).toFixed(1)}px - 50%), ${(b * innerHeight).toFixed(1)}px)`; s.style.opacity = a > .02 && a < .98 && b > .16 && b * innerHeight < $("panel").getBoundingClientRect().top - 26 ? 1 : 0; }
  for (const [id, s] of labels) if (!seen.has(id)) { s.remove(); labels.delete(id); }
});
new ResizeObserver(() => space?.panel(Math.min(.62, $("panel").offsetHeight / innerHeight))).observe($("panel"));
const SHOW = [["shop", "morning", "clear", [["sign", "开业", "medium"], ["steamers", "", "medium"], ["lanterns", "", "medium"], ["flowers", "", "small"]]], ["office", "noon", "clear", [["whiteboard", "", "medium"], ["laptop", "", "small"], ["table", "", "medium"]]], ["home", "dusk", "rain", [["boxes", "", "medium"], ["suitcase", "", "small"], ["lamp", "", "medium"]]], ["street", "night", "snow", [["stall", "", "large"], ["lanterns", "", "medium"], ["queue", "", "medium"]]]];
async function drift() { const me = ++demo; if (!space) return; space.people([]);  // the first screen makes little worlds by itself, so that one sees what this is
  for (let i = 0; me === demo; i = (i + 1) % SHOW.length) { const [place, clock, sky, made] = SHOW[i]; await space.things([]); await space.go(place, clock, sky); const list = [];
    for (const [form, label, size] of made) { if (me !== demo) return; const x = { id: `demo-${form}`, name: "", form, place, size, label: lang === "zh" ? label : label && "OPEN" }; list.push(x); await space.works([{ op: "make", ...x }], [...list]); if (!still) await wait(700); }
    if (still) return; await wait(6500); } }

// Outfits follow the scene unless the visitor chooses.
let wearing = "robe", chosen = keep("mirror-wear");
function wear(name) { if (!keeper || name === wearing) return; wearing = name; keeper.wear(name === "robe" ? "images/keeper.webp" : `images/play/keeper-${name}.webp`)?.catch(() => {}); }
function dress(set, date) { if (chosen) return wear(chosen); const md = date ? (date.getMonth() + 1) * 100 + date.getDate() : 0;
  wear(set?.clock === "night" ? "night" : set?.weather === "snow" ? "winter" : md >= 1224 || md === 101 || md === 214 ? "feast" : ["shop", "office", "kitchen", "desk", "class"].includes(set?.place) ? "work" : md && (md < 301 || md > 1130) ? "winter" : "robe"); }

// ---- the wire
let wire = null;
async function call(body, take, own) { const ctl = own || (wire = new AbortController()); let got = false;
  const soon = p => { let bell; return Promise.race([p, new Promise((_, no) => { bell = setTimeout(() => { no(new Error("no answer for 75 s")); ctl.abort(); }, 75000); })]).finally(() => clearTimeout(bell)); };
  const r = await soon(fetch(`${BASE}/sim`, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(body), signal: ctl.signal }));
  if (!r.ok) throw Object.assign(new Error(r.status), { crowd: r.status === 429 || r.status === 503 });
  const reader = r.body.pipeThrough(new TextDecoderStream()).getReader(); let rest = "";
  for (;;) { const { done, value } = await soon(reader.read()); rest += value || ""; const rows = rest.split("\n"); rest = done ? "" : rows.pop(); for (const row of rows) if (row.trim()) { const part = JSON.parse(row); if (part.error) throw new Error(part.error); got = true; take(part); } if (done) break; }
  if (!got) throw new Error("empty"); }

// ---- the world as a tree of moments
let G = null, busy = false, auto = false, mode = "act";
const node = (i = G.at) => G.nodes[i], S = () => (node().read ||= JSON.parse(node().state));
const day = (s, n = s.t) => { const [y, m, d] = s.start.split("-").map(Number); return new Date(y, m - 1, d + Math.floor(n)); };
const path = (i = G.at) => { const p = []; for (; i !== null && i !== undefined; i = G.nodes[i].parent) p.unshift(i); return p; };
const leaves = () => G.nodes.map((n, i) => i).filter(i => !G.nodes.some(n => n.parent === i));
const worlds = () => { try { return JSON.parse(keep("mirror-worlds")) || []; } catch { return []; } };
function store() { if (!G) return; const mine = { ...G, when: Date.now(), nodes: G.nodes.map(({ read, ...n }) => n) };
  let list = [mine, ...worlds().filter(w => w.id !== G.id)].slice(0, 8); while (list.length && !keep("mirror-worlds", JSON.stringify(list))) list.pop(); later(); }

// ---- talk: one line at a time, as in a visual novel
const queue = []; let typing = null, shown = null, onEmpty = null, timer = 0; const past = [];
const cast = name => S().cast.find(c => c.name === name);
const speaking = who => who === "keeper" ? t().keeper : who === "you" ? t().you : who === "narrator" ? "" : who;
function talk(who, text, face, extra) { if (text) queue.push({ who, text, face, ...extra }), sounds(); if (!shown) next(); }
// her voice is made two lines ahead, no more: the visitor may cut in
const sounds = q => { if (voice?.on) for (const x of [q || shown, ...queue.slice(0, 2)]) if (x && x.who !== "you") x.sound ??= voice.fetch(x.text); };
function next() {
  clearTimeout(timer); while (auto && queue.length > 3 && !queue[0].run) past.push(queue.shift()); const q = queue.shift(); shown = q || null; $("more").hidden = true;
  if (!q) { $("panel").classList.toggle("busy", busy); $("more").hidden = !busy; if (!busy && onEmpty) { const f = onEmpty; onEmpty = null; f(); } return; }
  voice?.stop(); sounds(q); const heard = q.sound && voice.on ? voice.play(q.sound, () => shown === q) : null;
  q.run?.(); past.push(q); $("who").textContent = speaking(q.who); $("who").className = q.who === "you" ? "you" : ""; $("text").className = q.who === "narrator" ? "told" : "";
  const person = G?.nodes.length && cast(q.who); $("keeper")?.classList.toggle("back", !!G && q.who !== "keeper"); space?.speak(person && person.sprite !== "none" ? q.who : null, q.face);
  keeper?.talk(q.who === "keeper" ? () => voice?.level() ?? (typing ? .35 + .3 * Math.sin(performance.now() / 70) + .2 * Math.sin(performance.now() / 31) : 0) : null);
  const chars = [...q.text], per = still ? 0 : lang === "zh" ? 34 : 17; let i = 0; const began = performance.now(); clearInterval(typing);
  const end = () => { clearInterval(typing); typing = null; $("text").textContent = q.text; $("more").hidden = false; const wait = 500 + chars.length * (lang === "zh" ? 45 : 20); if (heard) heard.then(ok => { if (shown === q && voice.on) timer = setTimeout(next, ok ? 220 : wait); }); else if (auto || q.quick || voice?.on) timer = setTimeout(next, wait); if (!queue.length && !busy && !(auto && heard && voice.on)) { if (onEmpty) next(); } };
  $("text").textContent = ""; if (!per) return end();
  typing = setInterval(() => { i = Math.floor((performance.now() - began) / per); if (i >= chars.length) return end(); $("text").textContent = chars.slice(0, i).join(""); }, 30); q.end = end;
}
function tap() { if (typing) return shown.end(); if (shown) next(); }
$("box").onclick = tap; $("space")?.addEventListener("click", () => { if (G && !space?.moved?.()) tap(); });
document.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && !/INPUT|BUTTON|A|SUMMARY/.test(e.target.tagName) && !$("sheet").open && G) { e.preventDefault(); tap(); } });
function hush() { voice?.drop(); queue.length = 0; clearInterval(typing); typing = null; clearTimeout(timer); shown = null; onEmpty = null; }
function toast(text, cls = "") { const li = el("li", cls, text); $("hand").append(li); while ($("hand").children.length > 4) $("hand").firstChild.remove(); setTimeout(() => li.remove(), still ? 6000 : 5400); }

// ---- first screen
function home() {
  wire?.abort(); wire = null; hush(); auto = busy = false; store(); G = null; ahead = null; $("ahead").hidden = true; document.body.dataset.view = "start"; $("line").hidden = $("world").hidden = $("goal").hidden = true; $("hand").replaceChildren(); $("keeper")?.classList.remove("back");
  words(); $("who").textContent = ""; $("text").className = ""; $("text").textContent = t().head; $("panel").querySelector(".why")?.remove(); $("box").after(el("p", "why", t().why)); $("more").hidden = true;
  const last = worlds()[0]; $("offer").replaceChildren(...(last ? [button("pick", () => resume(last), `${t().open}：${last.title}`.replace("：", lang === "zh" ? "：" : ": "))] : []), ...t().egs.map(([a, b]) => button("pick", () => begin(b), a)));
  $("say").value = ""; $("say").disabled = $("send").disabled = false; $("say").placeholder = t().hint; $("say").setAttribute("aria-label", t().hint); $("send").textContent = t().start; tools(); dress(null, new Date()); drift();
}
function words() { document.documentElement.lang = lang === "zh" ? "zh-CN" : "en"; document.title = lang === "zh" ? "明日镜 Tomorrow Mirror" : "Tomorrow Mirror 明日镜"; $("home").querySelector("b").textContent = t().name; $("home").setAttribute("aria-label", t().name); $("world").textContent = t().world; $("mine").textContent = t().mine; $("lang").textContent = t().other;
  $("how").replaceChildren(...["act", "god", "truth"].map(m => { const b = button("", () => { mode = m; words(); $("say").focus(); }, t()[m]); b.setAttribute("role", "radio"); b.setAttribute("aria-checked", m === mode); return b; })); if (G) { $("say").placeholder = t().hints[mode]; $("say").setAttribute("aria-label", t().hints[mode]); $("send").textContent = t().send; } }
function tools() { const k = (f, x, on) => button(on ? "on" : "", f, x), free = busy || (G && S().over);
  $("tools").replaceChildren(...(G?.nodes.length ? [k(lookAhead, t().look), k(() => { auto = !auto; tools(); if (auto) { if (shown && !typing) next(); else if (!busy && !queue.length) step("", "act"); } }, auto ? t().autoOn : t().auto, auto), k(omens, t().omen), k(backlog, t().past), k(outfits, t().wear)] : G ? [] : [el("p", "note", t().privacy, " "), (() => { const a = el("a", "", t().classic); a.href = "classic.html"; a.style.color = "var(--cold)"; return a; })()]));
  if (G?.nodes.length) { $("tools").children[0].disabled = free; $("tools").children[2].disabled = free; if (S().over) $("tools").children[1].disabled = true; } }
const lock = on => { busy = on; $("say").disabled = $("send").disabled = on || !!(G?.nodes.length && S().over); if (on) $("offer").replaceChildren(); tools(); };

// ---- open: from one sentence to a world
async function begin(text) { text = text.trim(); if (!text || busy) return; demo++; hush(); past.length = 0; G = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, text, lang, title: text.slice(0, 30), nodes: [], at: null };
  document.body.dataset.view = "play"; $("panel").querySelector(".why")?.remove(); mode = "act"; words(); $("say").value = ""; lock(true); space?.things([]); talk("you", text, null, { quick: true }); talk("keeper", t().building, "calm", { quick: true });
  const mine = G; let no = null, first = null;
  try { await call({ do: "open", text, lang }, p => { if (G !== mine) return;
      if (p.verdict && p.verdict !== "ok") no = p.why || t().refuse;
      if (p.hello) p.hello.forEach(h => talk("keeper", h, "glad"));
      search(p); if (p.state) first = p; });
  } catch (e) { if (G === mine) sorry(e, () => { G = null; busy = false; begin(text); }); return; }
  if (G !== mine) return;
  if (no || !first) { hush(); lock(false); home(); $("text").textContent = no || t().fail; $("say").value = text; return; }
  G.nodes.push({ parent: null, state: first.state, sig: first.sig, act: "", mode: "open" }); G.at = G.tip = 0; const s = S(); G.title = s.title || G.title; board(); busy = false; step("", "act", true); }
function search(p) { if (p.asked) toast(t().asking(p.asked)); const n = p.found?.length || p.found; if (n > 0) toast(t().found(n)); }
function sorry(e, again) { console.warn("sim:", e.message); auto = false; busy = false; hush(); lock(false); const said = e.crowd ? t().crowd : t().fail; talk("keeper", said, "worried"); $("offer").replaceChildren(button("pick", again, t().again)); }

// ---- step: the visitor acts, the model derives the next state and reshapes the world
async function step(act, how, first) { if (busy || !G) return; act = act.trim(); if (S().over || how !== "act" && !act) return; closeAhead(); hush0(first); lock(true); const mine = G, from = G.at, base = node(); let end = null, no = null, set = null, arrived = Promise.resolve(), before = S(), lines = 0;
  if (act) talk("you", act, null, { quick: true }); else if (!first && !shown) next();
  try { await call({ do: "step", state: base.state, sig: base.sig, act, mode: how }, p => { if (G !== mine) return;
      if (p.verdict && p.verdict !== "ok") no = p.why || t().refuse;
      if (p.again) for (let i = queue.length; i--;) if (queue[i].step === from) queue.splice(i, 1);
      if (p.set) { set = p.set; arrived = arrived.then(async () => { if (G !== mine) return; await space?.things(before.things); await space?.go(set.place, set.clock, set.weather); }); dress(set, day(before)); }
      if (p.line) { lines++; talk(p.line.who, p.line.text, p.line.face, { step: from }); }
      search(p); if (p.scene) end = p; });
  } catch (e) { if (G === mine) sorry(e, () => step(act, how, first)); return; }
  if (G !== mine) return;
  if (no || !end) { lock(false); hush(); talk("keeper", no || t().fail, "worried"); if (act) $("say").value = act; return choices(); }
  const n = { parent: from, state: end.state, sig: end.sig, act, mode: how, scene: end.scene, changed: end.changed, met: end.met, settled: end.settled, parts: end.parts, days: end.days, works: end.works };
  G.nodes.push(n); G.at = G.tip = G.nodes.length - 1; mode = "act"; words(); store(); const s = S(), was = before;
  arrived.then(async () => { if (G !== mine) return; space?.people(s.cast.filter(c => c.sprite !== "none")); if (end.days) space?.pass(end.days);
    for (const w of end.works) toast(t().made[w.op](w.name), w.op === "remove" ? "gone" : "made"); await space?.works(end.works, s.things); space?.set(set.clock, set.weather); });
  board(n); for (const c of end.comes || []) toast(t().comes(c)); if (s.goal && end.days) toast(t().days(end.days));
  talk("narrator", end.scene.event); if (end.scene.meanwhile?.length) talk("narrator", `${t().mean}：${end.scene.meanwhile.map(m => `${m.who}${lang === "zh" ? "，" : ": "}${m.did}`).join(lang === "zh" ? "；" : "; ")}`.replace("：", lang === "zh" ? "：" : ": "));
  for (const u of end.settled || []) talk("narrator", `${u.what}${lang === "zh" ? "：" : ": "}${u.came ? t().came : t().not}`, null, { run: () => toast(u.what, u.came ? "made" : "gone") });
  lock(false); onEmpty = () => { if (G !== mine) return; choices(); if (first) lookAhead(true); if (auto && !S().over) timer = setTimeout(() => auto && !busy && step("", "act"), 1600); }; if (waiting) skim(); if (!shown) next();
}
const hush0 = first => { if (!first) { hush(); } };
function choices() { const s = S(), n = node(), now = waiting; waiting = null; if (now) return obey(now); if (s.over) return ending();
  $("offer").replaceChildren(...(n.scene?.choices || []).map((c, i) => { const b = button("pick", () => step(c, "act"), el("span", "", c)); b.dataset.i = i; return b; })); badges(); $("keeper")?.classList.remove("back"); space?.speak(null); }

// ---- what stands where: timeline, goal, conditions
function board(n) { const s = S(); $("line").hidden = $("world").hidden = $("goal").hidden = false;
  const p = path(G.tip ?? G.at), dots = p.map(i => { const x = G.nodes[i], st = i === G.at ? s : (x.read ||= JSON.parse(x.state)), b = button([i === G.at ? "now" : "", x.mode === "god" ? "god" : "", G.nodes.filter(y => y.parent === i).length > 1 ? "fork" : ""].join(" ").trim(), () => visit(i)); b.title = `${t().date(day(st))} ${x.act || x.scene?.event || G.title}`; b.setAttribute("aria-label", b.title); return b; });
  $("line").replaceChildren(...dots, el("span", "", `${t().date(day(s))} ${t().week(day(s))}`)); $("line").querySelector(".now")?.scrollIntoView({ block: "nearest", inline: "center" });
  const moved = new Set((n?.parts || []).map(x => x[0])), m = s.meters[0], rows = s.parts.length ? s.parts.map(x => [x.what, x.far, `${x.far}%`, moved.has(x.what)]) : s.meters.map((x, i) => [x.name, 100 * Math.min(1, Math.max(0, (x.now - (s.down && !i ? x.max : x.min)) / ((x.target - (s.down && !i ? x.max : x.min)) || 1))), `${x.now} / ${x.target} ${x.unit}`, n?.changed?.some(c => c.meter === i)]);
  const away = Math.max(0, Math.ceil(s.total - s.t)); $("goal").replaceChildren(el("h1", "", s.title || s.goal.text), el("p", "left", s.over ? (s.over === "yes" ? s.goal.yes : s.goal.no) : t().left(away)),
    el("ul", "parts", ...rows.map(([a, far, txt, mv]) => { const li = el("li", `${far >= 100 ? "done" : ""}${mv ? " moved" : ""}`, el("span", "", a), el("b", "", txt)); li.style.setProperty("--far", far); return li; }))); }
async function visit(i) { if (busy && wire) wire.abort(); busy = false; auto = false; hush(); closeAhead(); $("sheet").close(); if (!path(G.tip ?? i).includes(i)) G.tip = i; G.at = i; const s = S(), sc = node().scene; board(); lock(false); ahead = node().ahead || null;
  if (!sc) { if (s.t === s.from) return step("", "act", true); return choices(); }
  await space?.things(s.things); space?.go(sc.place, sc.clock, sc.weather); space?.people(s.cast.filter(c => c.sprite !== "none")); dress(sc, day(s)); onEmpty = choices; talk("narrator", sc.event); }
function resume(w) { demo++; hush(); past.length = 0; G = structuredClone(w); if (G.lang !== lang) { lang = G.lang; keep("mirror-lang", lang); } document.body.dataset.view = "play"; $("panel").querySelector(".why")?.remove(); words(); visit(G.at ?? 0); }
function ending() { const s = S(), good = s.over === "yes", p = path().map(i => G.nodes[i]), key = p.find(n => n.act && n.mode === "act" && (n.parts?.length || n.changed?.length)) || p.find(n => n.act && n.mode === "act"), firstChoice = p.find(n => n.scene)?.scene.choices[0]; auto = false; tools(); $("keeper")?.classList.remove("back"); space?.speak(null);
  $("who").textContent = good ? t().yes : t().no; $("text").className = ""; $("text").textContent = `${t().today}${lang === "zh" ? "：" : ": "}${key?.act || firstChoice || ""}\n${key ? t().todayWhy : ""}`;
  $("offer").replaceChildren(button("pick", () => { toast(t().pickNode); $("line").querySelector("button")?.focus(); ways(); }, t().back), button("pick", onward, t().on)); }
async function onward() { if (busy) return; lock(true); const mine = G, base = node(); hush(); let got = null; talk("keeper", "……", "calm", { quick: true });
  try { await call({ do: "onward", state: base.state, sig: base.sig }, p => { if (p.state) got = p; }); } catch (e) { if (G === mine) sorry(e, onward); return; }
  if (G !== mine || !got) return; G.nodes.push({ parent: G.at, state: got.state, sig: got.sig, act: "", mode: "open" }); G.at = G.tip = G.nodes.length - 1; store(); board(); (got.hello || []).forEach(h => talk("keeper", h, "glad")); busy = false; step("", "act", true); }

// ---- look ahead: every way is walked eight times under the same luck, and counted
const HUES = ["#8fb8ff", "#f2a53a", "#8fd3b0", "#b9c3d8"]; let ahead = null, looking = null;
function closeAhead() { $("ahead").hidden = true; looking?.abort(); looking = null; ahead = null; }
async function lookAhead(quiet) { if (busy || looking || !G || S().over) return; if (node().ahead) { ahead = node().ahead; draw(); return badges(); }
  const mine = node(), acts = [...(mine.scene?.choices || []), ""], ctl = looking = new AbortController(), live = { acts, roads: [], done: null }; ahead = live; draw(quiet === true && innerWidth < 760);
  try { await call({ do: "foresee", state: mine.state, sig: mine.sig, acts }, p => { if (looking !== ctl) return; if (p.road) live.roads.push(p.road); if (p.futures) live.done = p; if (!$("ahead").hidden) draw(); badges(); }, ctl);
    if (looking !== ctl) return; looking = null; if (live.done) live.done = { futures: live.done.futures.map(f => ({ yes: f.yes, of: f.of, hinge: f.hinge })) }; mine.ahead = live; store(); draw($("ahead").hidden); badges(); } catch (e) { if (looking === ctl) { looking = null; $("ahead").hidden = true; ahead = null; if (quiet !== true) toast(e.crowd ? t().crowd : t().fail, "bad"); } } }
function badges() { if (!ahead) return; const rate = i => { const r = ahead.roads.filter(x => x.act === i); return [r.filter(x => x.yes).length, r.length]; }; const best = Math.max(...ahead.acts.slice(0, -1).map((_, i) => rate(i)[0]));
  document.querySelectorAll("#offer .pick[data-i]").forEach(b => { const [y, n] = rate(+b.dataset.i); if (!n) return; b.querySelector("em")?.remove(); b.append(el("em", "", t().of(y, n))); b.classList.toggle("best", !!ahead.done && y === best && y > 0); b.style.borderLeftColor = HUES[b.dataset.i]; }); }
function fan(a) { const s = S(), m = s.meters[0], W = 480, H = 150, n = Math.max(1, ...a.roads.map(r => r.values.length)), all = [m.now, m.target, ...a.roads.flatMap(r => r.values)], lo = Math.min(...all), hi = Math.max(...all), span = hi - lo || 1, X = i => 8 + i / n * (W - 70), Y = v => H - 22 - (v - lo) / span * (H - 40);
  const seen = {}, lines = a.roads.map(r => { const k = seen[r.act] = (seen[r.act] || 0) + 1, off = (r.act - 1.5) * 1.6 + (k - 4.5) * .7; return `<path d="M${X(0)} ${Y(m.now)}${r.values.map((v, i) => `L${X(i + 1).toFixed(1)} ${(Y(v) + off).toFixed(1)}`).join("")}" fill="none" stroke="${HUES[r.act]}" stroke-width="${r.yes ? 1.8 : 1.1}" opacity="${r.yes ? .85 : .4}"/>`; });
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${t().ahead}"><path d="M8 ${Y(m.target)}H${W - 62}" stroke="#fff" stroke-dasharray="3 5" opacity=".7"/><text x="${W - 58}" y="${Y(m.target) + 5}" fill="#fff" font-size="13">${t().target} ${m.target}</text>${lines.join("")}<circle cx="8" cy="${Y(m.now)}" r="4" fill="#fff"/><text x="8" y="${H - 3}" fill="#c9d6ee" font-size="13">${t().date(day(s))}</text><text x="${X(n)}" y="${H - 3}" fill="#c9d6ee" font-size="13" text-anchor="end">${t().date(day(s, s.total))}</text></svg>`; }
function draw(hide) { if (!ahead) return; $("ahead").hidden = !!hide; const chart = el("div"); chart.innerHTML = fan(ahead); const f = ahead.done?.futures, h = f?.map(x => x.hinge).filter(Boolean).sort((a, b) => Math.abs(b.with - b.without) - Math.abs(a.with - a.without))[0], base = ahead.roads.filter(r => r.act === ahead.acts.length - 1);
  $("ahead").replaceChildren(...[el("h2", "", ahead.done ? t().ahead : t().looking), Object.assign(button("shut", () => { $("ahead").hidden = true; }, "✕"), { ariaLabel: t().close }), chart, base.length ? el("p", "key", el("span", "", Object.assign(el("i"), { style: `background:${HUES[3]}` }), `${t().same}${lang === "zh" ? "：" : ": "}${t().of(base.filter(r => r.yes).length, base.length)}`)) : null, h ? el("p", "", t().hinge(h.what, h.with, h.without)) : null, el("p", "", t().note)].filter(Boolean)); }

// ---- drawers
const sheet = (title, ...kids) => { const d = $("sheet"); d.replaceChildren(el("h2", "", title), Object.assign(button("shut", () => d.close(), "✕"), { ariaLabel: t().close }), ...kids.flat().filter(Boolean)); if (!d.open) d.showModal(); d.scrollTop = 0; return d; };
$("sheet").addEventListener("click", e => { if (e.target === $("sheet")) $("sheet").close(); }); $("sheet").addEventListener("close", () => { riting = null; });
const flat = rows => el("ul", "flat", ...rows), sep = () => (lang === "zh" ? "：" : ": ");
function world() { const s = S(), n = node(), near = u => t().date(day(s, u.day)), link = f => { const a = el("a", "", f.title || f.url); a.href = /^https?:/.test(f.url) ? f.url : "#"; a.target = "_blank"; a.rel = "noopener noreferrer"; return a; };
  sheet(t().drawer, el("p", "note", t().drawerNote), el("p", "", s.goal.text),
    n.scene ? [el("h3", "", t().last), el("p", "", `${t().acted}${sep()}${n.act || t().same}`), el("p", "", `${t().because}${sep()}${n.scene.because}`), flat((n.changed || []).map(c => el("li", "", `${s.meters[c.meter]?.name}  ${c.from} → ${c.to} ${s.meters[c.meter]?.unit || ""}`, el("small", "", c.why))).concat((n.parts || []).map(([w, a, b]) => el("li", "", `${w}  ${a}% → ${b}%`)), (n.met || []).filter(m => m.from !== m.to).map(m => el("li", "", `${s.cast[m.person]?.name} ${t().trust}  ${m.from} → ${m.to}`))))] : null,
    el("h3", "", t().now), flat(s.meters.map(m => el("li", "", `${m.name}${sep()}${m.now} ${m.unit}`, el("small", "", `${t().target} ${m.target} ${m.unit}`)))),
    s.parts.length ? [el("h3", "", t().cond), el("ul", "parts", ...s.parts.map(x => { const li = el("li", x.far >= 100 ? "done" : "", el("span", "", x.what), el("b", "", `${x.far}%`)); li.style.setProperty("--far", x.far); return li; }))] : null,
    el("h3", "", t().unknown), flat(s.unknowns.map(u => el("li", "", u.what, el("small", "", u.came === null ? t().chance(u.chance, near(u)) : u.came ? t().came : t().not)))),
    el("h3", "", t().people), flat(s.cast.map(c => el("li", "", `${c.name}  ${t().trust} ${c.trust}`, el("small", "", `${t().wants} ${c.wants}${lang === "zh" ? "；" : "; "}${c.now}`)))),
    s.things.length ? [el("h3", "", t().stands), el("p", "", s.things.map(x => x.name).join(lang === "zh" ? "、" : ", "))] : null, s.facts.length ? [el("h3", "", t().facts), flat(s.facts.map(f => el("li", "", f.fact, el("small", "", link(f)))))] : null, s.you ? [el("h3", "", t().youAre), el("p", "", s.you)] : null,
    leaves().length > 1 ? [el("h3", "", t().ways), wayList()] : null); }
const wayList = () => flat(leaves().map(i => { const x = G.nodes[i], s = x.read ||= JSON.parse(x.state), acts = path(i).map(k => G.nodes[k].act).filter(Boolean); return el("li", "", button("plain", () => visit(i), `${s.over ? (s.over === "yes" ? t().yes : t().no) : t().going}${sep()}${t().wayTo} ${t().date(day(s))}`), el("small", "", acts.slice(-3).join(lang === "zh" ? "；" : "; "))); }));
function ways() { sheet(t().back, flat(path().filter(i => G.nodes[i].scene && !G.nodes[i].read?.over).map(i => { const x = G.nodes[i], s = x.read ||= JSON.parse(x.state); return el("li", "", button("plain", () => visit(i), t().date(day(s))), el("small", "", x.scene.event)); })), leaves().length > 1 ? [el("h3", "", t().ways), wayList()] : null); }
function backlog() { const s = G.nodes.length ? path().map(i => G.nodes[i]).filter(n => n.scene) : []; sheet(t().past, flat(s.map(n => { const st = n.read ||= JSON.parse(n.state); return el("li", "", el("strong", "", t().date(day(st))), n.act ? el("p", "", `${t().you}${sep()}${n.act}`) : null, el("p", "note", n.scene.event)); }))); $("sheet").scrollTop = 1e6; }
function outfits() { const pick = w => { chosen = w; keep("mirror-wear", w); w ? wear(w) : dress(node()?.scene, day(S())); outfits(); }; sheet(t().outfits, el("div", "row", button("plain", () => pick(null), t().auto2)), el("div", "wears", ...Object.entries(t().wears).map(([k, name]) => { const i = el("img"); i.src = k === "robe" ? "images/keeper.webp" : `images/play/keeper-${k}.webp`; i.alt = ""; const b = button("", () => pick(k), i, name); b.setAttribute("aria-pressed", wearing === k); return b; }))); }

// ---- signs: the visitor performs an old rite by hand; seeing the sign is an act that can branch the road
const KING = { 111: [1, 34, 5, 26, 11, 9, 14, 43], 100: [25, 51, 3, 27, 24, 42, 21, 17], "010": [6, 40, 29, 4, 7, 59, 64, 47], "001": [33, 62, 39, 52, 15, 53, 56, 31], "000": [12, 16, 8, 23, 2, 20, 35, 45], "011": [44, 32, 48, 18, 46, 57, 50, 28], 101: [13, 55, 63, 22, 36, 37, 30, 49], 110: [10, 54, 60, 41, 19, 61, 38, 58] };
const hexagram = l => `h${String(KING[l.slice(0, 3).join("")][["111", "100", "010", "001", "000", "011", "101", "110"].indexOf(l.slice(3).join(""))]).padStart(2, "0")}`;
let riting = null, symbols = null, script = null;
const loadRites = () => script ||= new Promise((ok, no) => { const s = el("script"); s.src = "rites.js?v=1305"; s.onload = ok; s.onerror = () => { script = null; no(); }; document.head.append(s); });
async function omens() { if (busy) return; await loadRites(); sheet(t().omen, el("p", "note", t().riteNote), ...Rites.groups.flatMap((g, i) => [el("h3", "", say(g)), el("div", "rites", ...Rites.list.filter(r => r.group === i).map(r => button("", () => rite(r), say(r.name), el("small", "", say(r.act)))))])); }
async function rite(r) { const me = riting = {}, line = el("p", "", say(r.how)), hint = x => { line.textContent = say(x); }, stage = el("div"), picks = el("div", "picks"), foot = el("p", "note", say(r.old)); line.setAttribute("aria-live", "polite");
  sheet(say(r.name), line, stage, picks, foot, button("plain", omens, t().rites)); let got;
  if (r.write) got = await new Promise(done => { const box = el("input"), f = el("form", "", box, el("div", "row", el("button", "go", t().count))); box.maxLength = 200; box.placeholder = t().write; box.setAttribute("aria-label", t().write); f.onsubmit = e => { e.preventDefault(); const x = r.count(box.value); x ? done({ lines: x.lines }) : (line.textContent = t().few); }; stage.append(f); box.focus(); });
  else if (r.ask) got = await new Promise(done => { const given = [], k = lang === "zh" ? 0 : 2, ask = () => { const q = r.ask[given.length]; if (!q) { picks.replaceChildren(); return done(r.score(given).id); } line.textContent = `${given.length + 1} / ${r.ask.length}`; stage.replaceChildren(); picks.replaceChildren(...[[q[k], -2, "very"], [q[k], -1, "bit"], [q[k + 1], 1, "bit"], [q[k + 1], 2, "very"]].map(([x, v, w]) => button("", () => { given.push(v); ask(); }, x, " ", el("small", "", t()[w])))); }; ask(); });
  else { const names = S().parts.length ? S().parts.map(p => p.what) : S().unknowns.map(u => u.what), six = Array.from({ length: 6 }, (_, i) => names[i % names.length]), { table, sign } = Rites.begin(r, lang === "zh", hint, { choose: list => new Promise(done => picks.replaceChildren(...list.map((x, i) => button("", () => { picks.replaceChildren(); done(i); }, say(x))))), things: six }); stage.append(table.canvas); table.canvas.focus(); got = await sign; if (got.thing >= 0) got = { name: r.name, text: { zh: `它指向“${six[got.thing]}”`, en: `It points at “${six[got.thing]}”` } }; }
  if (riting !== me || !$("sheet").open) return; symbols ||= await fetch("data/symbols.json").then(x => x.json()); const x = got.name ? got : symbols[got.lines ? hexagram(got.lines) : got]; if (!x) return omens(); const name = say(x.name), sense = say(x.sense) || say(x.text);
  picks.replaceChildren(); foot.replaceWith(el("h3", "", t().drew(name)), el("p", "", say(x.text)), x.sense ? el("p", "note", say(x.sense)) : "", el("div", "row", button("go", () => { $("sheet").close(); step(`${say(r.name)}${sep()}${name}。${sense}`.slice(0, 290), "omen"); }, t().takeIt)), el("p", "note", t().riteNote)); }

// ---- my mirror: worlds on this device, and an anonymous number for other devices
const ABC = "ABCDEFGHJKMNPQRSTVWXYZ0123456789", canLock = !!(window.crypto?.subtle && window.CompressionStream); let syncing = 0;
const tidy = c => { const x = c.toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1").replace(/U/g, "V").replace(/[^A-Z0-9]/g, "").replace(/^MJ/, ""); return x.length === 12 ? `MJ-${x.slice(0, 4)}-${x.slice(4, 8)}-${x.slice(8)}` : null; };
async function keys(code) { const e = new TextEncoder(), k = await crypto.subtle.importKey("raw", e.encode(code), "PBKDF2", false, ["deriveBits"]), b = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: e.encode("tomorrow-mirror/worlds/1"), iterations: 310000 }, k, 512)); return { id: [...b.slice(0, 32)].map(x => x.toString(16).padStart(2, "0")).join(""), key: await crypto.subtle.importKey("raw", b.slice(32), "AES-GCM", false, ["encrypt", "decrypt"]) }; }
const pipe = async (data, s) => new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(s)).arrayBuffer());
const b64 = u => { let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
async function push(code) { const { id, key } = await keys(code); let list = worlds(), cut = false; for (;;) { const iv = crypto.getRandomValues(new Uint8Array(12)), zip = await pipe(new TextEncoder().encode(JSON.stringify(list)), new CompressionStream("gzip")), c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, zip)), all = new Uint8Array(12 + c.length); all.set(iv); all.set(c, 12); const blob = b64(all); if (blob.length <= 690000 || list.length < 2) { let ok; await call({ do: "keep", id, blob }, p => { ok = p.kept; }, new AbortController()); if (!ok) throw new Error("not kept"); return cut; } list = list.slice(0, -1); cut = true; } }
async function pull(code) { const { id, key } = await keys(code); let blob = null; await call({ do: "fetch", id }, p => { blob = p.blob; }, new AbortController()); if (!blob) return null; const all = Uint8Array.from(atob(blob), c => c.charCodeAt(0)); return JSON.parse(new TextDecoder().decode(await pipe(await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(0, 12) }, key, all.slice(12)), new DecompressionStream("gzip")))); }
function later() { const code = keep("mirror-code"); if (!code || !canLock) return; clearTimeout(syncing); syncing = setTimeout(async () => { try { await push(code); } catch (e) { console.warn("sync:", e.message); } }, 5000); }
function merge(list) { const by = new Map(); for (const w of [...worlds(), ...list]) if (!(by.get(w.id)?.when >= w.when)) by.set(w.id, w); let all = [...by.values()].sort((a, b) => b.when - a.when).slice(0, 8); while (all.length && !keep("mirror-worlds", JSON.stringify(all))) all.pop(); }
function mine(note) { store(); const code = keep("mirror-code"), box = el("input"), told = el("p", "note", typeof note === "string" ? note : ""); told.setAttribute("aria-live", "polite"); box.placeholder = t().code; box.setAttribute("aria-label", t().enter); box.autocomplete = "off";
  const run = f => async e => { e?.preventDefault?.(); if (!canLock) { told.textContent = t().noCrypto; return; } told.textContent = "……"; try { await f(); } catch (x) { console.warn(x.message); told.textContent = x.crowd ? t().crowd : x.said || t().fail; } };
  const login = el("form", "", box, el("div", "row", el("button", "plain", t().enter))); login.onsubmit = run(async () => { const c = tidy(box.value), got = c && await pull(c); if (!got) throw Object.assign(new Error("none"), { said: t().bad }); merge(got); keep("mirror-code", c); mine(t().synced); });
  sheet(t().mine, el("div", "row", button("go", () => { $("sheet").close(); home(); $("say").focus(); }, t().fresh)), el("h3", "", t().saved), worlds().length ? flat(worlds().map(w => { const s = JSON.parse(w.nodes[w.at ?? 0]?.state || "{}"); return el("li", "", el("strong", "", w.title), el("small", "", `${s.over ? (s.over === "yes" ? T[lang].yes : T[lang].no) : t().going}${lang === "zh" ? "，" : ", "}${t().when(new Date(w.when))}`), el("div", "row", button("plain", () => { $("sheet").close(); resume(w); }, t().open), button("plain", () => { keep("mirror-worlds", JSON.stringify(worlds().filter(x => x.id !== w.id))); if (G?.id === w.id) { G = null; home(); } later(); mine(); }, t().del))); })) : el("p", "note", t().none),
    el("h3", "", code ? t().yours : t().id), ...(code ? [el("p", "code", code), el("p", "note", t().idKeep), el("div", "row", button("plain", () => navigator.clipboard?.writeText(code).then(() => { told.textContent = t().copied; }), t().copy), button("plain", () => { keep("mirror-code", null); clearTimeout(syncing); mine(); }, t().out), button("plain", run(async () => { clearTimeout(syncing); const { id } = await keys(code); await call({ do: "forget", id }, () => {}, new AbortController()); keep("mirror-code", null); mine(t().gone); }), t().forget))]
      : [el("p", "note", t().idWhy), el("div", "row", button("go", run(async () => { const c = tidy([...crypto.getRandomValues(new Uint8Array(12))].map(x => ABC[x % 32]).join("")), cut = await push(c); keep("mirror-code", c); mine(cut ? t().big : t().synced); }), t().make)), login]), told, el("p", "note", t().privacy)); }

// ---- by voice: say it instead of typing it, at any moment
let waiting = null;
function skim() { voice.drop(); for (const q of queue) { q.run?.(); past.push(q); } queue.length = 0; if (typing) shown.end(); else if (shown) next(); }
function obey(text) {
  const s = S(), picks = node().scene?.choices || [], bare = text.replace(/[\s，。！？、,.!?]/g, ""), is = x => x.test(bare);
  const n = /^(?:我?(?:就)?选)?第?([一二三123])(?:个|条|项)?(?:吧)?$/.exec(bare)?.[1] || /^(?:the|take|ichoose|i'?lltake)*(first|second|third|one|two|three)(?:one)?$/i.exec(bare)?.[1]?.toLowerCase();
  const i = n ? [/[一1]|first|one/, /[二2]|second|two/, /[三3]|third|three/].findIndex(x => x.test(n)) : -1;
  if (is(/^(停|停下|停一下|等等|等一下|stop|wait)$/i)) { auto = false; return tools(), choices(); }
  if (is(/^(回到?上一步|退回去|回去|goback)$/i)) return node().parent == null ? choices() : visit(node().parent);
  if (s.over) return is(/接着|继续|goon|continue/i) ? onward() : ending();
  if (i >= 0 && picks[i]) return step(picks[i], "act");
  if (is(/^(往?后面会?怎么?样|以后会?怎么?样|照一照后面|往后看看?|照一照|lookahead|whathappensnext)$/i)) { choices(); return lookAhead(); }
  step(text.slice(0, 300), mode);
}
function heard(text) {
  if (text === null) return toast(t().deafNow); if (!text) return; $("sheet").open && $("sheet").close();
  if (!G) return begin(text); toast(lang === "zh" ? `“${text}”` : `“${text}”`); if (busy || !G.nodes.length) { waiting = text; return; }
  skim(); obey(text);
}
const micWord = m => { $("mic").dataset.state = m; $("mic").textContent = t().mic[m]; $("mic").setAttribute("aria-pressed", m !== "off"); if (m === "deaf") toast(t().noMic); };
$("mic").onclick = () => { if (voice.on) return voice.close(); voice.open({ heard, state: micWord, lang: () => lang, cut: () => { if (!busy && G?.nodes.length) skim(); } }); toast(t().micNote); };
const askVoice = () => voice?.ready().then(ok => { $("mic").hidden = !ok; if (!voice.on) micWord("off"); }); askVoice();
$("act").onsubmit = e => { e.preventDefault(); const v = $("say").value.trim(); if (!v || busy) return; if (!G) return begin(v); const m = mode; $("say").value = ""; step(v, m); };
$("home").onclick = () => home(); $("world").onclick = world; $("mine").onclick = () => mine();
$("lang").onclick = () => { lang = lang === "zh" ? "en" : "zh"; keep("mirror-lang", lang); micWord($("mic").dataset.state || "off"); if (!G) return home(); words(); board(); tools(); };
home();
