// Notes from people trying the demo. Shown only when the address has ?team. Nothing is sent anywhere:
// notes stay in this browser until the visitor copies them.
if (new URLSearchParams(location.search).has("team")) (() => {
  const zh = (a, b) => (lang === "zh" ? a : b), KEY = "mirror-notes";
  const screens = {
    door: ["首页", "Front page"], alone: ["自己的事", "Own matter"], ask: ["问", "Question"], plan: ["照", "Plan"], chain: ["依据", "Evidence"], omen: ["兆", "Sign"], walk: ["走", "Walking"], bend: ["改", "Your own change"],
    fork: ["岔口", "Fork"], end: ["结局", "Ending"], above: ["全部的路", "All roads"], real: ["真实结果", "What happened"], why: ["原因", "Causes"], build: ["正在推演", "Working"], load: ["正在推演", "Working"],
  };
  const kinds = [["没看懂", "Unclear"], ["不好看", "Looks wrong"], ["用不上", "Not useful"], ["会想用", "I'd use this"], ["愿意付钱", "I'd pay for this"], ["别的", "Other"]];
  let notes = [], kind = 0, started = false;
  try { notes = JSON.parse(localStorage.getItem(KEY)) || []; } catch {}
  started = notes.length > 0;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(notes)); } catch {} };
  const place = () => {
    if (scrollY > innerHeight * .6) return zh("成绩和说明", "Results");
    const q = view === "door" ? null : questions[at], name = screens[view] || [view, view];
    return zh(...name) + (q ? zh("，", ", ") + (own?.question || say(DAYS[at]?.ask || q.ask || q.question)) : "");
  };
  const box = document.createElement("section"), tab = button("team-tab", () => show(box.hidden));
  box.className = "team"; box.hidden = true;
  const text = document.createElement("textarea"); text.rows = 3; text.maxLength = 600;
  const all = () => zh("明日镜试用意见", "Notes on Tomorrow Mirror") + "\n" + notes.map((n, i) => `${i + 1}. [${n.kind}] ${n.text}${lang === "zh" ? `（${n.where}）` : ` (${n.where})`}`).join("\n");
  function show(open) { box.hidden = !open; tab.setAttribute("aria-expanded", open); if (open) { draw(); if (matchMedia("(hover: hover)").matches) text.focus({ preventScroll: true }); } }
  const cross = () => { const b = button("team-x", () => { show(false); tab.focus(); }, "×"); b.setAttribute("aria-label", zh("关掉", "Close")); return b; };
  function draw() {
    tab.textContent = zh("提意见", "Give feedback") + (notes.length ? ` ${notes.length}` : "");
    if (box.hidden) return;
    if (!started) {
      box.replaceChildren(cross(), el("p", "", zh("挑一件你自己也会遇到的事，一直走到结局。路上哪里不对，就点「提意见」记一条。走完把意见复制到群里。", "Pick something you might face yourself and walk it to the end. Wherever something is off, press “Give feedback”. When you finish, copy your notes into the group chat.")),
        button("go", () => { started = true; show(false); }, zh("开始", "Start")));
      return;
    }
    const where = el("p", "team-where", zh("你在：", "You are on: ") + place());
    text.placeholder = zh("这一屏哪里不对？你会怎么改？", "What is wrong here? What would you change?");
    text.setAttribute("aria-label", text.placeholder);
    const row = el("div", "team-kinds", ...kinds.map((k, i) => { const b = button("", () => { kind = i; draw(); }, zh(...k)); b.setAttribute("aria-pressed", i === kind); return b; }));
    const add = button("go", () => {
      const words = text.value.trim(); if (!words) { text.focus(); return; }
      notes.push({ kind: zh(...kinds[kind]), text: words, where: place() }); text.value = ""; save(); draw();
    }, zh("记下这条", "Save this note"));
    const list = el("ol", "team-list", ...notes.map((n, i) => el("li", "", `${n.kind}${zh("：", ": ")}${n.text} `, button("team-drop", () => { notes.splice(i, 1); save(); draw(); }, zh("删掉", "Remove")))));
    const copy = button("team-copy", async () => {
      try { await navigator.clipboard.writeText(all()); copy.textContent = zh("已复制，去群里粘贴", "Copied. Paste it in the group chat"); }
      catch { const out = el("textarea", ""); out.value = all(); out.rows = 6; copy.replaceWith(out); out.select(); }
    }, zh(`复制全部 ${notes.length} 条，发到群里`, `Copy all ${notes.length} to send`));
    box.replaceChildren(
      cross(), where, row, text, add, ...(notes.length ? [list, copy] : []), button("team-close", () => { show(false); tab.focus(); }, zh("收起", "Close")));
  }
  box.addEventListener("keydown", e => { if (e.key === "Escape") { show(false); tab.focus(); } });
  document.body.append(tab, box); started ? draw() : show(true); text.blur();
  // The screen can change while the panel is open: keep the "you are on" line true without touching what is being typed.
  const update = () => { const w = box.querySelector(".team-where"); if (w && !box.hidden) w.textContent = zh("你在：", "You are on: ") + place(); };
  new MutationObserver(update).observe($("words"), { childList: true });
  addEventListener("scroll", update, { passive: true });
  $("lang").addEventListener("click", draw);
})();
