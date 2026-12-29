"use strict";
// Earthquakes cannot be forecast; typhoons are counted for the same season in past years. Counts only, each with its source.
const QUAKES = 150, TYPHOONS = [.3, .3, .3, .6, 1, 1.7, 3.7, 5.7, 5, 3.4, 2.2, 1];  // M6+ a year worldwide (USGS 2000-2021); formed a month in the western North Pacific (JMA 1991-2020)
const hazardEn = { title: { quake: "Nobody can forecast an earthquake", storm: "Typhoons: count past years, then follow the official forecast" },
  quake: (n, k) => `The world has about ${QUAKES} earthquakes of magnitude 6 or more a year, so about ${k} in the ${n} days until then. Which place and which day cannot be known, so the mirror gives no chance.`,
  storm: (n, k) => `In past years about ${k} typhoons formed in the western North Pacific in these ${n} days of the year. Few of them reach any one city, so this is not the chance for yours.`,
  first: "Official warnings come first.", affected: "I mean something of mine it could affect. Look ahead", links: { quake: [["USGS: can you predict earthquakes?", "https://www.usgs.gov/faqs/can-you-predict-earthquakes"], ["USGS: counts by year", "https://www.usgs.gov/programs/earthquake-hazards/lists-maps-and-statistics"]], storm: [["Official typhoon track, China", "http://typhoon.nmc.cn/"], ["Hong Kong Observatory", "https://www.hko.gov.hk/en/informtc/tcMain.htm"], ["Japan Meteorological Agency: monthly averages", "https://www.data.jma.go.jp/typhoon/statistics/average/average.html"]] } };
const hazardZh = { title: { quake: "地震没有人能提前预报", storm: "台风：先数往年，再看官方预报" },
  quake: (n, k) => `全世界每年约有 ${QUAKES} 次 6 级以上地震，照这个频率，从今天到那天的 ${n} 天里大约有 ${k} 次。落在哪里、哪一天，科学上没法预先知道，所以镜子不给可能性。`,
  storm: (n, k) => `往年同样这 ${n} 天里，西北太平洋平均生成约 ${k} 个台风。到得了某一座城市的只是少数，所以这不是你那里的可能性。`,
  first: "有官方预警时，以预警为准。", affected: "我问的是会受影响的事，继续照", links: { quake: [["美国地质调查局：地震能预报吗", hazardEn.links.quake[0][1]], ["美国地质调查局：每年次数", hazardEn.links.quake[1][1]]], storm: [["中央气象台台风网", hazardEn.links.storm[0][1]], ["香港天文台", "https://www.hko.gov.hk/tc/informtc/tcMain.htm"], ["日本气象厅：每月平均", hazardEn.links.storm[2][1]]] } };
const T = {
  en: {
    lead: "What have you got coming up?", leadNote: "Put it in the mirror and live it once before it happens. See where it is likely to go wrong, and which small step today helps most.",
    test: "Put the mirror to the test", testNote: "Real days from last autumn, already settled. Guess, walk in, then compare with what really happened.", by: d => `by ${d}`, left: n => `${n} days to go`,
    alone: {
      note: "No chance is given here: the model that works out new matters is not running on this page. What follows is yours to fill in, and it stays in this browser.",
      near: "Close to yours, already worked out", nearNote: "Not your matter, but the weak links are often the same.", none: "Nothing in the list comes close to it.",
      weak: "Where could it go wrong?", weakHint: "The one thing that, if it slips, takes the rest with it", when: "How will you notice?", whenHint: "e.g. the sign maker has not confirmed by Friday", then: "What do you do then?", thenHint: "e.g. open with a printed banner",
      look: "Look again on these days", first: "Has the weak link held? If not, start the other way now.", second: "Last day on which a change still helps. Keep going, or give something up?", last: "The day itself. Write down how it went.", save: "Save the days to my calendar", again: "Change what I wrote",
      no: "The mirror does not answer matters of life and death, illness, lawsuits or investments. Please ask someone who is trained for it.", care: "This sounds heavy. Please talk to someone now: a person you trust, or the emergency or crisis line where you live. The mirror is not the right place for this.",
    },
    mine: "Say it in one sentence, with the day it has to be done", mineHint: "e.g. Next Saturday I have a market stall. Can I sell 60 boxes of cookies?", mineDay: "The day it has to be done", mineGo: "Look ahead", minePast: "Choose a day at least three days from now, and within a year.", mineWhen: "By which day will it be settled? Choose it here.", counted: d => `Counted to ${d}. If that is wrong, change the date.`, keptOwn: "Matters you have looked at", keptNote: "Kept in this browser only.", keptDrop: "Clear them", mineFail: "The mirror could not build this one. Try again.",
    building: ["Looking up what it hangs on", "Laying out where things stand today", "Looking for the steps you can take", "Trying each step on every road"], buildSent: "What you write goes to our model, and search words made from it to a search engine. Our server forgets it within half an hour; the result is kept only in this browser. Leave out names, addresses and phone numbers.", buildNote: "This takes two to three minutes.",
    unpick: "Taking the sign apart", unpickOwn: "And behind your own matter, more likely: ", unpickNote: "A guess at why the rite can seem right.", helps: "in your favour", hurts: "against you",
    why: { wait: "Looking for what may lie behind it", waitNote: "About ten seconds.", seem: x => `What everybody says: ${x.replace(/\.$/, "")}. What it may really be:`, guess: "This is a guess, not a fact. To check it: ", unsure: "Can't say", skip: "Skip the questions and look ahead", back: "One back", of: (i, n) => `${i} of ${n}`,
      counted: "Counted in, from what you said", none: "You did not say", chain2: "What may lie behind it", chain2Note: "The model's own guesses at causes that are easy to miss. Your answers went into every road below; the guesses themselves are not evidence.", you: "You said: ", gone: "That took too long and the mirror let go of it. Look ahead once more." },
    gut: "Gut feeling: will it work out?", asIs: (p, y) => `As things stand: ${p} for “${y}”`, gutYes: "You felt it would work out.", gutNo: "You felt it would not.",
    weak: "Where it is likely to go wrong", weakAt: (d, p) => `Around ${d}, ${p} likely`, weakDrop: (a, b) => `If it does, your chance falls from ${a} to ${b}.`,
    best: "What helps most today", bestNone: "No single step moves this much. The first one still costs least to try.", cost: "It costs you", ready: "Ready to send", copy: "Copy the message", copied: "Copied", gain: n => (n > 0 ? `+${n}%` : n < 0 ? `−${-n}%` : "0"), others: "Other steps",
    look: "When to look again", still: "On course if:", not: "If not:", other: "Something else", cal: "Put these days in my calendar", watchSoon: "Coming later: on these days the mirror asks you how it is going, and works the rest out again.",
    walkStep: "Take this step and walk in", signFor: "Ask for a sign", signTab: "Ask for a sign first", signLead: "Moon blocks, tarot, palm lines, the spirit pen: twenty-seven ways. Choose one, then choose what to ask about. A sign points at one thing. If you then act on it, the road branches.", chosen: x => `You chose ${x}. Now choose what to ask about.`, unchoose: "Never mind", after: x => `Next comes ${x}.`, toPlan: "Back to my plan", signed: (n, x) => `Your sign, ${n}, points at “${x}”.`, untested: "These chances are the mirror's own working. For personal matters nobody has checked them yet, so use them to compare steps, not as a promise.", whatNow: "What if I",
    pick: "Choose a day",
    lang: "中文", code: "Code and model weights on GitHub", load: "The mirror is still misty. One moment.",
    broken: "This day could not be loaded. Choose another one, or reload the page.",
    news: "In the news", searching: "Searching for", kept: "Kept", nothing: "Nothing usable found. Going on with what is usual for such matters.", noNews: "No news from that week bears on this.", rules: "What counts as Yes", source: "Original question",
    guess: "What do you think?", yes: "Yes", no: "No", back: "Other days",
    next: d => `By ${d}, what happens?`, self: "Let chance choose", likely: p => `${p} likely`,
    seen: "You arrive at one possible tomorrow", rise: "See the other roads", was: p => `was ${p}`,
    all: (p, y) => `${p} of the light ends at “${y}”`, allNote: "The wider a road, the likelier the mirror thinks it is. Gold leads to Yes, blue to No.",
    what: "What if, back then", asWas: "Nothing changed", moved: (a, b) => a === b ? `Still ${b}. This change is absorbed on the way.` : `It was ${a}. With this change it is ${b}.`,
    omen: "Ask for a sign before you go in?", very: "Very much this side", bit: "Somewhat this side", omenNote: "Twenty-seven ways, from tortoise shells to personality tests. Pick one and do it with your own hand. The sign points at one thing. If you act on it, the road branches.",
    ways: "Or let the mirror choose", rites: "Try another rite", write: "What is on your mind? One sentence.", count: "Count the words", few: "Write a little more, at least two words.", from: x => `Source: ${x}`,
    noSign: "Go in without a sign", drawn: "You drew", points: x => `It points at: ${x}`, branch: "What this sign can change", sees: (x, y) => `It points at “${x}”. Having seen it, you may do one thing more: ${y}.`, unseen: "If you leave it", seen2: "If you act on it", branchNote: "An assumption of the model, not a fortune. The act changes the road, not the sign. A rite that points elsewhere opens another branch.", takeIt: "Act on it and walk on", leaveIt: "Only look, change nothing",
    bend: "Move one small thing?", bendNote: "Each of these could easily have gone the other way that day. Move one and follow the ripple.", bendHere: "Move one small thing here", sign: n => `Your sign, ${n}`,
    keep: "Change nothing and go in", go: "Go on as it is", own: "Or write your own", ownHint: "e.g. A storm closes the airport for two days", send: "Drop it in", weigh: "The mirror is weighing it.",
    ownOff: "On your own machine with a model running, you can write any small event here.", ownFail: "The mirror lost track of your change. Write it again, or carry on without it.", grow: "The ripple is still spreading.",
    reach: { none: "It does not get this far", faint: "A faint ripple gets here", clear: "The ripple gets here", strong: "It hits hard here" },
    turn: (d, a, b) => `Your road was decided most around ${d}: the chance of Yes went from ${a} to ${b}.`, back2: (n, x, a, b) => `Your sign was ${n}. It pointed at “${x}”. Moving that one thing takes the chance of Yes from ${a} to ${b}.`,
    voice: "Hear her", mic: "Speak to choose", micType: "Speak to type", back1: "Back", walkedOn: "The way you came. Choose a step to go back to it.", straight2: "Walk the mirror's roads from that day", withStep: (x, p, q) => `With this step: ${p} → ${q}`, pressStep: "Choose a step to see at once what it does.", decide: "I have a decision to make", decideNote: "Your own matter and its day: where it may go wrong, which step to take first, and dates for your calendar.", play: "Just try it", playNote: "Guess an event that is already settled, or draw a sign. A few clicks to a result.", others2: "Or look at someone else's",
    proofLine: "On public events that are already settled, its chances do not yet beat saying fifty-fifty every time. So look at the link it points to, not only at the number.", detail: "Details", hazard: hazardEn, deaf: "The microphone could not be used. You can click instead.", micNote: "Your browser turns speech into text and may send the recording to its maker.", heard: x => `Heard “${x}”. Say one of the choices on the screen.`,
    again: "Walk again", into: "Walk into this world", reveal: "What really happened?",
    real: d => `The real world, ${d}`, right: "You called it.", wrong: "You expected the other one.",
    you: "You", mirror: "The roads in the mirror", model: "Our trained model", market: "Prediction market", said: p => `${p} Yes`,
    only: "Only the ending can be checked. How the world got there on each road is imagined.",
    changed: "This is about the world as it was, without your change.", tally: (a, b) => `${a} right out of ${b} so far.`,
    another: "Choose another day", proof: "How accurate is it?", echo: "An old story with the same shape", echoNote: "The story is here for its shape. It does not change any chance.",
    resultsTitle: "It does not beat a coin yet", howTitle: "How it works",
    how0: "A world model takes the world as it is and one action, and works out the world that follows, step after step. Here the world is a real day: its news, and three things that describe the situation. The action is the one thing you change. The model gives the ways things could go next and how likely each is, and carries on from there. The ending is then checked against what really happened.",
    how1: "Every day is replayed as it was. The news comes from the version of Wikipedia's current events pages that existed that day, so nothing written later can slip in.",
    how2: "The world in the mirror is played by Qwen4-35B-A3B. It names three things that describe the situation and six that can be moved. For each of three periods it gives three ways things could go, with a cause and a chance for each, seeing only what has already happened on that road: 27 roads. Each small change is then followed through the same roads, fork by fork. It can act only through something it has already altered, so it may grow, or be swallowed on the way. The model is never shown the result.",
    how4: "The twenty-seven rites and tests are here for the way people have always looked at what is coming. Each follows its old sources, and says so where it does not. They point at one part of the world. If you act on what you saw, the model follows that branch; that is an assumption, not fortune-telling.",
    how3: "“Our trained model” is an earlier one: a 27-billion-parameter language model tuned on thousands of events that had already been settled. It gives one chance per question, and the results above are its results. The walks you see here are rolled out by Qwen4 as released, not by that model. Neither model sees the market price, which is here for comparison.",
    foot: "Questions and answers from ForecastBench, news from Wikipedia, both under CC BY-SA 4.0. The roads and the retold stories are written by a model and can be wrong. Nothing here is advice.",
    date: (y, m, d) => `${d} ${["January","February","March","April","May","June","July","August","September","October","November","December"][m - 1]} ${y}`,
    short: (m, d) => `${d} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][m - 1]}`,
  },
  zh: {
    lead: "你手上有什么快到日子的事？", leadNote: "把它放进镜子，在它发生之前先走一遍。看看哪里最可能出岔子，今天做哪件小事最管用。",
    test: "考考这面镜子", testNote: "去年秋天的真实日子，结果都已揭晓。先猜，再走进去，最后和真实结果对一对。", by: d => `${d}前`, left: n => `还有 ${n} 天`,
    alone: {
      note: "这里不给可能性：推演新事情的模型没有接在这个网页上。下面几栏由你来填，只留在你的浏览器里。",
      near: "和你这件最像、已经推演过的", nearNote: "不是你的事，但容易出错的地方常常一样。", none: "列表里没有和它相近的事。",
      weak: "最可能卡在哪里？", weakHint: "哪一样一拖，后面全跟着拖", when: "到时候怎么看得出来？", whenHint: "例如：周五前招牌厂还没回话", then: "那时你就做什么？", thenHint: "例如：先挂打印的横幅开张",
      look: "这几天回来看一眼", first: "最容易卡住的那一样，稳住了吗？没有，就现在换办法。", second: "再往后，改什么都难来得及。照原样走，还是舍掉一样？", last: "到日子了。记下结果如何。", save: "把这几天存进日历", again: "改一改我写的",
      no: "生死、疾病、官司和投资的事，镜子不回答。请去问懂行的人。", care: "这听起来很沉重。请现在就找人说说：你信得过的人，或者当地的急救、心理援助热线。这面镜子帮不上这件事。",
    },
    mine: "用一句话说说你的事，带上日子", mineHint: "例如：下周六摆摊，60 盒饼干能卖完吗", mineDay: "哪天之前要办成", mineGo: "照一照", minePast: "请选三天以后、一年以内的日子。", mineWhen: "哪天见分晓？在这里选一下。", counted: d => `按 ${d} 算，不对就改日期。`, keptOwn: "你照过的事", keptNote: "只存在你这个浏览器里。", keptDrop: "清掉", mineFail: "镜子没能照出这件事，请再试一次。",
    building: ["正在查这件事靠什么成", "正在摆出现在的情形", "正在找你能做的几步", "正在把每一步放到每条路上试"], buildSent: "你写的话会交给我们的模型，由它写成的检索词会发给搜索引擎；服务器最多记半小时，结果只存在你自己的浏览器里。请不要写姓名、地址和电话号码。", buildNote: "大约要两三分钟。",
    unpick: "拆签：它为什么会显得准", unpickOwn: "放到你这件事上，更可能的原因是：", unpickNote: "这是对仪式为什么显得准的推测。", helps: "有利", hurts: "不利",
    why: { wait: "正在找这件事背后的原因", waitNote: "大约十秒。", seem: x => `大家都会说：${x.replace(/。$/, "")}。其实可能是：`, guess: "这是推测，不是事实。想核对：", unsure: "说不准", skip: "不答了，直接往后推", back: "回上一条", of: (i, n) => `第 ${i} 条，共 ${n} 条`,
      counted: "你说的这些，已经算进去了", none: "你没有说", chain2: "背后可能的原因", chain2Note: "这几条是模型推测的、容易被忽略的原因。你的回答进了下面每一条路；推测本身不算证据。", you: "你说：", gone: "放得太久，镜子已经忘了这件事。请再照一次。" },
    gut: "凭感觉，这事能成吗？", asIs: (p, y) => `照现在这样走，「${y}」的可能性是 ${p}`, gutYes: "你凭感觉觉得能成。", gutNo: "你凭感觉觉得悬。",
    weak: "最容易出岔子的地方", weakAt: (d, p) => `${d}前后，可能性 ${p}`, weakDrop: (a, b) => `真这样的话，把握会从 ${a} 掉到 ${b}。`,
    best: "今天做什么最管用", bestNone: "没有哪一步能明显改变结果，先做最省事的就好。", cost: "要花", ready: "现在就能发出去的话", copy: "复制这段话", copied: "已复制", gain: n => (n > 0 ? `+${n}%` : n < 0 ? `−${-n}%` : "0"), others: "其他几步",
    look: "哪天该回头看一眼", still: "看到这个就放心：", not: "没有的话：", other: "换一件事", cal: "把这几天放进我的日历", watchSoon: "以后会有：到了这几天，镜子主动来问你进展，再把后面的路重新推一遍。",
    walkStep: "带上这一步，走进去看看", signFor: "问一个兆", signTab: "先问一个兆", signLead: "掷筊、塔罗、手相、笔仙，一共二十七种。先挑一种，再选要问的事。兆会指向一件事，你去动它，路就分出去了。", chosen: x => `你挑了「${x}」。现在选一件要问的事。`, unchoose: "不问了", after: x => `选好以后，就做「${x}」。`, toPlan: "回到我的安排", signed: (n, x) => `你的兆「${n}」，指向「${x}」。`, untested: "这些可能性是镜子自己推演的，个人的事还没有人核对过。拿来比较哪一步更值得做就好，别当成保证。", whatNow: "如果我现在",
    pick: "选一天",
    lang: "English", code: "GitHub 上的代码与模型权重", load: "镜中还有雾，请稍等。",
    broken: "这一天没有载入成功。换一天，或者刷新页面。",
    news: "当时的新闻", searching: "正在搜", kept: "留下", nothing: "没有查到用得上的。下面按这类事通常的情况推。", noNews: "那一周没有与此直接相关的新闻。", rules: "怎样算「会」", source: "查看原题",
    guess: "你觉得呢？", yes: "会", no: "不会", back: "换一天",
    next: d => `到 ${d}，会发生什么？`, self: "听天由命", likely: p => `可能性 ${p}`,
    seen: "你走到了一种可能的明天", rise: "看看其他的路", was: p => `原来 ${p}`,
    all: (p, y) => `${p} 的光，落在「${y}」`, allNote: "路越宽，镜子认为越可能。金色通向「会」，蓝色通向「不会」。",
    what: "如果当时", asWas: "什么都没改", moved: (a, b) => a === b ? `还是 ${b}。这个改动在半路就被吸收了。` : `原来 ${a}，改了以后 ${b}。`,
    omen: "入镜之前，要问一个兆吗？", very: "很靠这边", bit: "有点靠这边", omenNote: "二十七种，从龟甲到人格测验。挑一种，亲手做一遍。兆会指向一件事。你看见了，去动它，路就分出去了。",
    ways: "让镜子替我挑一种", rites: "换一种仪式", write: "心里是什么事？写成一句话。", count: "数一数", few: "再多写一点，至少两个字。", from: x => `出处：${x}`,
    noSign: "不问，直接进去", drawn: "你得到的是", points: x => `它指向：${x}`, branch: "这支兆会改变什么", sees: (x, y) => `它指向「${x}」。你看见了，就可能多做一件事：${y}。`, unseen: "看过就算", seen2: "去动它", branchNote: "这是模型的假设，不是算命：改变路的是你多做的那件事，不是签。换一种仪式，指到别处，分出的又是另一条路。", takeIt: "去动它，往前走", leaveIt: "只看，不动",
    bend: "要动一件小事吗？", bendNote: "这些事那天本来都可能是另一个样子。动其中一件，跟着涟漪走。", bendHere: "在这里动一件小事", sign: n => `你的兆：${n}`,
    keep: "什么都不改，直接进去", go: "照原样走下去", own: "或者自己写一件", ownHint: "例如：一场暴雨让机场停摆两天", send: "投进镜中", weigh: "镜子在掂量这件事。",
    ownOff: "在自己的电脑上接一个模型运行，这里就能写下任何一件小事。", ownFail: "镜子跟丢了你写的这件事。可以重写一次，或者就这样走下去。", grow: "涟漪还在扩散。",
    reach: { none: "涟漪没有传到这里", faint: "隐约传到了这里", clear: "涟漪传到了这里", strong: "在这里掀起了浪" },
    turn: (d, a, b) => `你这条路，在 ${d} 前后走定了大半：「会」的可能性从 ${a} 变成 ${b}。`, back2: (n, x, a, b) => `你的兆是「${n}」，它指向「${x}」。动了这一件，「会」的可能性从 ${a} 到 ${b}。`,
    voice: "听她说", mic: "说话来选", micType: "说话来填", back1: "返回", walkedOn: "你走过的路，点一步就回到那里。", straight2: "回到那天，走一遍镜子推的路", withStep: (x, p, q) => `带上这一步：${p} → ${q}`, pressStep: "点一步，马上看到它把可能性推到多少。", decide: "我要做决定", decideNote: "说一件自己的事和日子：哪里会出岔子，先做哪一步，哪天再看一眼。", play: "测着玩", playNote: "猜一件已有结果的事，或者抽一支兆，点几下就有结果。", others2: "或者先看看别人的事",
    proofLine: "拿已经有结果的公共事件考它，它的把握还没有赢过每次都说「一半一半」。所以先看它指出的那一环，别只看那个数。", detail: "详细", hazard: hazardZh, deaf: "麦克风用不了，直接点选也行。", micNote: "语音由你的浏览器转成文字，录音可能会传给浏览器厂商。", heard: x => `听到「${x}」。请说出屏幕上的一个选项。`,
    again: "再走一次", into: "走进这个世界", reveal: "后来真的发生了什么？",
    real: d => `真实世界，${d}`, right: "你猜对了。", wrong: "你猜的是另一边。",
    you: "你", mirror: "镜中的路", model: "我们训练的模型", market: "预测市场", said: p => `${p} 会`,
    only: "能核对的只有结局。每条路上的经过都是想象出来的。",
    changed: "这里说的是没有改动过的世界。", tally: (a, b) => `到现在，${b} 天里你猜对了 ${a} 天。`,
    another: "再选一天", proof: "它到底准不准？", echo: "一个走势相似的老故事", echoNote: "故事只用来对照走势，不改变任何可能性。",
    resultsTitle: "目前还没赢过抛硬币", howTitle: "它是怎么做的",
    how0: "世界模型是这样一种模型：给它现在的世界和一个动作，它推演出接下来的世界，再一步步推下去。这里的世界是真实的一天：当天的新闻，加上描述局势的三件事。动作就是你改动的那件事。模型给出接下来的几种走法和各自的可能性，再接着往下走，最后拿结局去和真实结果核对。",
    how1: "每一天都按当时的样子重放。新闻取自维基百科「新闻动态」页面在当天的历史版本，之后写进去的内容不会混进来。",
    how2: "镜中的世界由 Qwen4-35B-A3B 推演。它先列出描述局势的三件事和六件可以动的东西，再分三段往前走：每一段给出三种走法，各有原因和可能性，而且只看得到这条路上已经发生的事，一共 27 条路。每个小改动再沿着同样的路一个岔口一个岔口地追下去，它只能通过已经改变了的东西起作用，所以可能越传越大，也可能半路被吸收。推演时没有给它看结果。",
    how4: "二十七种仪式和测验放在这里，因为人类一直用它们打量将要发生的事。每一种都照老规矩的做法来，和原来不一样的地方会写明。它们指向世界的某一处；你看见了去动它，模型就沿着那条分支推下去。这是假设，不是替你算命。",
    how3: "「我们训练的模型」是较早的一个：270 亿参数的语言模型，用数千件已揭晓的事件训练过，每道题给出一个概率，上面的成绩是它的。这里看到的推演，用的是没有训练过的 Qwen4，不是它。两个模型都没有看过市场价格，市场只用来对照。",
    foot: "题目与答案来自 ForecastBench，新闻来自维基百科，均为 CC BY-SA 4.0。镜中的路和故事转述由模型写成，部分中文为机器翻译，可能有错。本页内容不构成任何建议。",
    date: (y, m, d) => `${y} 年 ${m} 月 ${d} 日`, short: (m, d) => `${m} 月 ${d} 日`,
  },
};
// How each day is asked on the page: number of the question, the question, and what each answer means.
const DAYS = Object.fromEntries([
  [0, "法国会公开指责外国煽动骚乱吗？", "公开指责了", "没有指责", "Will France blame a foreign country for the unrest?", "France blamed one", "France blamed no one"],
  [1, "美国和伊朗，12 月前会重新开战吗？", "重新开战", "没有开战", "Will the US and Iran be at war again by December?", "War again", "No return to war"],
  [2, "美国 10 月底前会宣布结束对伊朗的封锁吗？", "宣布结束封锁", "封锁没有结束", "Will the US end its blockade of Iran by November?", "An end was announced", "The blockade went on"],
  [3, "9 月底前会有外国势力介入加沙吗？", "有外国介入", "没有外国介入", "Will a foreign force enter Gaza by October?", "One did", "None did"],
  [4, "俄罗斯会爆发全国性的反政府起义吗？", "爆发了起义", "没有起义", "Will a nationwide uprising break out in Russia?", "It broke out", "There was none"],
  [5, "以色列和伊朗的停火，能撑到 11 月底吗？", "停火撑住了", "停火没撑住", "Will the Israel–Iran ceasefire last through November?", "The ceasefire held", "The ceasefire broke"],
  [6, "民主党能拿下佛罗里达的参议院席位吗？", "民主党赢了", "民主党没赢", "Will the Democrats win Florida’s Senate race?", "The Democrats won", "They did not win"],
  [7, "塞尔维亚大选，投票率会落在 62%–66% 吗？", "落在其中", "不在其中", "Will Serbia’s turnout land between 62 and 66%?", "It landed there", "It did not"],
  [8, "霍尔木兹海峡，11 月能恢复通航吗？", "恢复通航", "没有恢复", "Will ships pass Hormuz normally again by December?", "Shipping is back to normal", "Shipping is not back"],
  [9, "以色列和伊朗的停火，能撑到 9 月底吗？", "停火撑住了", "停火没撑住", "Will the Israel–Iran ceasefire last through September?", "The ceasefire held", "The ceasefire broke"],
  [10, "习近平会在 10 月底前访问美国吗？", "成行了", "没有成行", "Will Xi Jinping visit the US by November?", "The visit took place", "There was no visit"],
  [11, "12 月，美联储会按兵不动吗？（9 月时问）", "利率不变", "利率变了", "Will the Fed hold rates in December? (asked in September)", "Rates were held", "Rates moved"],
  [12, "欧洲央行 10 月会加息吗？", "加息了", "没有加息", "Will the European Central Bank raise rates in October?", "It raised them", "It did not"],
  [13, "舒默会在中期选举前卸任少数党领袖吗？", "卸任了", "没有卸任", "Will Schumer stop leading the Senate minority before the midterms?", "He stepped down", "He stayed"],
  [14, "2026 年，大西洋飓风会超过 10 个吗？", "超过 10 个", "没到 11 个", "Will 2026 bring more than 10 Atlantic hurricanes?", "More than 10", "10 or fewer"],
  [15, "人民党会成为西班牙大选的第一大党吗？", "成了第一大党", "没成第一大党", "Will the PP come first in Spain’s election?", "The PP came first", "It did not"],
  [16, "加拿大央行 12 月会加息吗？", "加息了", "没有加息", "Will the Bank of Canada raise rates in December?", "It raised them", "It did not"],
  [17, "巴基斯坦会在 11 月中旬前打击阿富汗吗？", "动手了", "没有动手", "Will Pakistan strike Afghanistan by mid-November?", "It did", "It did not"],
  [18, "全美停飞那天，会确认是人为失误吗？", "确认是人为失误", "没有确认", "Will human error be confirmed behind the US ground stop?", "It was confirmed", "It was not"],
  [19, "人民党能在卡塞雷斯省拿到最多席位吗？", "拿到最多", "没拿到最多", "Will the PP win the most seats in Cáceres?", "It won the most", "It did not"],
  [20, "武契奇的阵营会赢得塞尔维亚大选吗？", "拿到最多席位", "没拿到最多席位", "Will Vučić’s list come first in Serbia’s election?", "It came first", "It did not"],
  [21, "以色列和伊朗的停火，能撑到 10 月底吗？", "停火撑住了", "停火没撑住", "Will the Israel–Iran ceasefire last through October?", "The ceasefire held", "The ceasefire broke"],
  [22, "俄罗斯和乌克兰，11 月底前会坐下来谈吗？", "谈了", "没有谈", "Will Russia and Ukraine meet for talks by December?", "They met", "They did not meet"],
  [23, "10 月之后，美国利率上限会高过 4.5% 吗？", "高过 4.5%", "没有高过", "Will the US rate be above 4.5% after October?", "Above 4.5%", "Not above"],
  [24, "12 月，美联储会按兵不动吗？（10 月时问）", "利率不变", "利率变了", "Will the Fed hold rates in December? (asked in October)", "Rates were held", "Rates moved"],
  [25, "12 月，美联储会加息 25 个基点吗？", "加了 25 个基点", "没有加 25 个基点", "Will the Fed raise rates by a quarter point in December?", "It did", "It did not"],
  [26, "瑞士人会同意加税来补养老金吗？", "公投通过", "公投没通过", "Will the Swiss vote for higher VAT to fund pensions?", "The vote passed", "The vote failed"],
  [27, "瑞士人会投票改掉「结婚多缴税」吗？", "公投通过", "公投没通过", "Will the Swiss vote to end the tax on being married?", "The vote passed", "The vote failed"],
  [28, "自由党－国家党能赢下维多利亚州吗？", "席位最多", "席位不是最多", "Will the Liberal–National coalition come first in Victoria?", "It came first", "It did not"],
  [29, "瑞士人会投票限制放烟花吗？", "公投通过", "公投没通过", "Will the Swiss vote to restrict fireworks?", "The vote passed", "The vote failed"],
  [30, "以色列大选，「犹太力量」会拿到 8 到 9 席吗？", "8 到 9 席", "不是 8 到 9 席", "Will Otzma win 8 or 9 seats in Israel’s election?", "8 or 9 seats", "Some other number"],
  [31, "以色列大选，拉姆党会正好拿到 6 席吗？", "正好 6 席", "不是 6 席", "Will Ra’am win exactly 6 seats in Israel’s election?", "Exactly 6", "Some other number"],
  [32, "以色列大选，预备役军人党能进议会吗？", "进了议会", "没进议会", "Will Israel’s Reservists party win a seat?", "It won a seat", "It won none"],
  [33, "工人社会党会成为西班牙大选的第一大党吗？", "成了第一大党", "没成第一大党", "Will the PSOE come first in Spain’s election?", "The PSOE came first", "It did not"],
  [34, "加拿大央行 12 月会按兵不动吗？", "利率不变", "利率变了", "Will the Bank of Canada hold rates in December?", "Rates were held", "Rates moved"],
  [35, "伊朗会在 11 月底前打击阿联酋吗？", "动手了", "没有动手", "Will Iran strike the United Arab Emirates by December?", "It did", "It did not"],
].map(([i, z, zy, zn, e, ey, en]) => [i, { ask: { zh: z, en: e }, yes: { zh: zy, en: ey }, no: { zh: zn, en: en } }]));
const TOPICS = [
  [{ zh: "战争与和平", en: "War and peace" }, [8, 22, 5, 35, 17, 2, 21, 3]],
  [{ zh: "选举", en: "Elections" }, [15, 33, 19, 20, 7, 28, 6, 13, 32, 30, 31]],
  [{ zh: "利率", en: "Interest rates" }, [25, 24, 11, 23, 16, 34, 12]],
  [{ zh: "社会与自然", en: "Society and nature" }, [14, 29, 26, 27, 18, 0, 4]],
];
// Plans of ordinary people, by the part of life they belong to. They come after the public questions in the list.
const LIFE = [
  [{ zh: "自己的事", en: "My own life" }, ["wedding", "home", "exam", "japan", "agent", "renovation", "concert"]],
  [{ zh: "开店做生意", en: "Shops and guests" }, ["cafe", "restaurant", "retail", "hotel", "tour", "launch"]],
  [{ zh: "工厂、货和工地", en: "Making and moving" }, ["samples", "factory", "export", "logistics", "building", "energy", "farm", "fishery"]],
  [{ zh: "作品和研究", en: "Creative work and research" }, ["design", "game", "video", "software", "thesis", "research"]],
  [{ zh: "带人办事", en: "Teams and events" }, ["hiring", "teacher", "sport", "charity", "museum"]],
];
const $ = id => document.getElementById(id);
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k !== null && k !== undefined)); return e; };
const button = (cls, act, ...kids) => { const b = el("button", cls, ...kids); b.type = "button"; b.onclick = act; return b; };
const pct = p => `${Math.round(p * 100)}%`;
const chance = ways => ways.reduce((s, w) => s + w.p * (w.next ? chance(w.next) : +w.yes), 0);
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = ms => new Promise(r => setTimeout(r, still ? 0 : ms));
let lang = new URLSearchParams(location.search).get("lang") || (navigator.language.startsWith("zh") ? "zh" : "en");
let questions = [], results = null, world = null;
let mode = null, draft = null, past = [], rating = null, cause = null, redraw = () => {}, view = "door", at = 5, own = null, picked = 0, plans = {}, topic = 0, day = null, change = 0, path = [], guess = null, turn = 0, omen = null, table = null, riteLine = "", live = false, symbols = null, rite0 = null, chosen = null;
const judged = new Map();  // question number: was the visitor right
const t = () => T[lang], say = o => (o && typeof o === "object" ? o[lang] || o.en : o || "");
const when = (d, long) => { const [y, m, n] = d.split("-").map(Number); return long ? t().date(y, m, n) : t().short(m, n); };
const personal = () => !!questions[at]?.ask;  // someone's plan, not a public question: nothing has happened yet
const ending = yes => say(DAYS[at][yes ? "yes" : "no"]);
const gap = () => (lang === "zh" ? "" : " ");

try { world = World($("world"), still); } catch (e) { console.error(e); }
if (!world) document.body.classList.add("flat");

let keeper = null;
try { keeper = Keeper($("keeper"), still); } catch (e) { console.error(e); $("keeper").remove(); }

// ---- the keeper speaks a line or two about each screen, and a choice can be spoken instead of clicked
const Ear = window.SpeechRecognition || window.webkitSpeechRecognition, tongue = () => (lang === "zh" ? "zh-CN" : "en-US");
const SPEECH = {
  door: () => tr("你来了。手上有什么快到日子的事？", "There you are. What have you got coming up?", "放进镜子里，我陪你先走一遍。", "Put it in the mirror, and I will walk through it with you first."),
  ask: () => [say(DAYS[at].ask), ...(personal() ? tr("凭感觉，你觉得能成吗？", "Go with your gut. Will it work out?") : tr("你觉得呢？", "What do you think?"))],
  why: () => cause ? [`${say(cause.really).replace(/[。.]$/, "")}${tr("。", ".")}`, say(cause.ask)] : [],
  build: () => tr("好，给我一两分钟。我把每一步，都放到每条路上试一试。", "Good. Give me a minute or two. I will try each step on every road."),
  plan() {
    const list = ranked(), now = list.find(x => x.i === picked), step = x => tr(`${say(x.a.label)}。`, `${say(x.a.label)}.`, `这样把握有 ${pct(chance(day.trees[x.i]))}。`, `That takes your chance to ${pct(chance(day.trees[x.i]))}.`);
    if (now) return step(now);
    return [...tr(`照现在这样走，把握有 ${pct(chance(day.trees[0]))}。`, `As things stand, your chance is ${pct(chance(day.trees[0]))}.`, "最容易出岔子的，是这里。", "This is where it is likely to go wrong."), toldOf(weakest().w),
      ...(list[0].by < 2 ? tr("没有哪一步能明显改变结果，先做最省事的就好。", "No single step moves this much. Start with the easiest.") : [...tr("今天最管用的，是这一步。", "This is the step that helps most today."), ...step(list[0])]),
      ...tr("要说的话，我替你写好了。", "I have written the message for you.")];
  },
  omen: () => (omen ? [`${say(omen.name)}${tr("。", ".")}`, say(omen.reading)] : riteLine ? [riteLine] : tr("兆不会告诉你结果。它告诉你，该看哪里。", "A sign won't tell you what will happen. It shows you where to look.")),
  bend: () => tr("动一件小事，然后跟着涟漪走。", "Move one small thing, and follow the ripple."),
  fork: () => [change && effect() ? say(effect().link) : "", ...tr("往哪边走？", "Which way?")],
  walk: () => [path.length ? toldOf(walked().at(-1)) : ""],
  end: () => tr("你走到了，一种可能的明天。", "You have reached one possible tomorrow."),
  above: () => [change && day.effects[change] ? say(day.effects[change].link) : "", ...(change ? [] : tr("路越宽，越可能走到。", "The wider the road, the likelier it is."))],
  real: () => [guess === (questions[at].outcome === 1) ? t().right : t().wrong, ...tr("能核对的只有结局。路上的经过，都是想象出来的。", "Only the ending can be checked. The roads there are imagined.")],
};
const toldOf = w => `${say(w.label).replace(/[。.]$/, "")}${tr("。", ".")}`;  // the short name of a turn; the screen has the rest
const tr = (...pairs) => pairs.filter((_, i) => i % 2 === (lang === "zh" ? 0 : 1));
let aloud = false, spoken = Promise.resolve(), lastSaid = "", ear = null;
let recorded = new Set(), speaks = false, sound = null, meter = null, playing = null, saying = 0;  // speaks: a server can say any line
const clips = new Map();
const nameOf = text => { let h = 0xcbf29ce484222325n; for (const b of new TextEncoder().encode(text)) h = BigInt.asUintN(64, (h ^ BigInt(b)) * 0x100000001b3n); return h.toString(16).padStart(16, "0"); };
const waiting = []; let asking = false;  // lines for the server, one at a time, the most urgent first
async function askNext() {
  if (asking || !waiting.length) return;
  asking = true; const [text, done] = waiting.shift();
  try { const r = await fetch("say", { method: "POST", body: text }); done(r.ok ? await r.arrayBuffer() : null); } catch { done(null); }
  asking = false; askNext();
}
function clip(text) {  // the sound of a line, or null if she cannot say it here
  const name = nameOf(text);
  if (!clips.has(name)) clips.set(name, (recorded.has(name) ? fetch(`voice/${name}.mp3`).then(r => r.arrayBuffer()) : speaks ? new Promise(done => { waiting.push([text, done]); askNext(); }) : Promise.resolve(null))
    .then(b => sound.decodeAudioData(b)).catch(() => { clips.delete(name); return null; }));
  return clips.get(name);
}
function urgent(list) {  // what she is about to say goes before what was prepared for later
  const sounds = list.map(clip), first = waiting.filter(w => list.includes(w[0])), rest = waiting.filter(w => !list.includes(w[0]));
  waiting.splice(0, waiting.length, ...first, ...rest); return sounds;
}
const ahead = () => { if (aloud && day && view === "ask" && personal()) SPEECH.plan().forEach(clip); };
const wave = new Float32Array(512);
const loudness = () => { meter.getFloatTimeDomainData(wave); return Math.min(1, 6 * Math.sqrt(wave.reduce((s, x) => s + x * x, 0) / wave.length)); };
const play = buffer => new Promise(done => { playing = sound.createBufferSource(); playing.buffer = buffer; playing.connect(meter); playing.onended = done; playing.start(); });
function hush() { saying++; playing?.stop(); playing = null; keeper?.talk(null); }
function tell(again) {
  if (!aloud) return;
  const list = (SPEECH[view]?.() || []).filter(Boolean), all = list.join(" ");
  if (!all || (all === lastSaid && !again)) return;
  hush(); lastSaid = all;
  const mine = saying, sounds = urgent(list), late = view === "walk" ? 4000 : 0;  // the walk goes on if a line takes too long
  spoken = (async () => {
    for (const s of sounds) { const b = await (late ? Promise.race([s, new Promise(r => setTimeout(r, late))]) : s); if (mine !== saying) return; if (b) { keeper?.talk(loudness); await play(b); if (mine !== saying) return; } }
    keeper?.talk(null);
  })();
}
function match(text) {  // the choice on the screen that was meant, if any
  const has = q => [...$("words").querySelectorAll(q)], low = text.toLowerCase().replace(/[。，,.!！?？\s]+/g, " ").trim(), choices = has(".way, .thing, .sign, .gate, .day, .if");
  if (view === "ask") { if (/不|^no\b|won't|not/.test(low)) return has(".big.no")[0]; if (/会|能|^yes|will/.test(low)) return has(".big.yes")[0]; }
  const n = low.match(/^(?:第|选|我选|the |number |option )*([一二三四五六1-6]|first|second|third|fourth|fifth|sixth|one|two|three)(?: ?[条个张件路]| one| road)?$/);
  if (n) { const i = ["一1firstone", "二2secondtwo", "三3thirdthree", "四4fourth", "五5fifth", "六6sixth"].findIndex(x => x.includes(n[1])); if (choices[i]) return choices[i]; }
  if (/随便|随机|听天由命|chance|random/.test(low) && view === "fork") return has(".plain")[0];
  const bits = x => { const y = x.toLowerCase(); return lang === "zh" ? [...y.replace(/\s/g, "")].map((c, i, a) => c + (a[i + 1] || "")).slice(0, -1) : y.match(/[a-z']{3,}/g) || []; }, said = bits(low);
  const best = has("button").map(b => { const l = new Set(bits(b.textContent)); return [said.filter(x => l.has(x)).length / Math.max(1, Math.min(said.length, l.size)), b]; }).sort((a, b) => b[0] - a[0])[0];
  if (best?.[0] >= .5) return best[1];
  return /^(好|继续|走|下一步|ok|okay|go|next|continue)/.test(low) ? has(".go")[0] : null;
}
function listen() {
  if (ear) return ear.stop();
  hush(); ear = new Ear(); ear.lang = tongue(); ear.interimResults = false;
  $("heard").textContent = t().micNote; $("mic").setAttribute("aria-pressed", true);
  ear.onresult = e => {
    const text = e.results[0][0].transcript.trim(), hit = match(text);
    if (hit) { $("heard").textContent = text; return hit.click(); }
    if (live && view === "fork" && !change && /^(如果|假如|要是|if|what if)/i.test(text)) bend();
    const own = $("words").querySelector(".own");
    if (own) { own.value = text; $("heard").textContent = ""; own.dispatchEvent(new Event("input")); return own.focus(); }
    $("heard").textContent = t().heard(text);
  };
  ear.onerror = e => { $("heard").textContent = e.error === "no-speech" || e.error === "aborted" ? "" : t().deaf; };
  ear.onend = () => { ear = null; $("mic").setAttribute("aria-pressed", false); setTimeout(() => { if (!ear) $("heard").textContent = ""; }, 5000); };
  ear.start();
}
const canSpeak = () => { $("voice").hidden = !window.AudioContext || !speaks && !recorded.size; };
$("mic").hidden = !Ear;
$("voice").onclick = () => {
  if (!sound) { sound = new AudioContext(); meter = sound.createAnalyser(); meter.fftSize = 512; meter.connect(sound.destination); }  // only allowed after a click
  aloud = !aloud; if (aloud) { tell(true); ahead(); } else hush(); page.names();
};
$("mic").onclick = listen;

const stored = {};
// A day's worlds are a file of their own. The ways of every fork already run from No on the left to Yes on the right.
const fetchDay = i => stored[i] ||= fetch(`data/worlds/${i}.json?v=1246`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(e => { delete stored[i]; throw e; });

const ways = () => path.reduce((list, i) => list[i].next, day.trees[change]);
const walked = () => { let list = day.trees[change]; return path.map(i => { const w = list[i]; list = w.next; return w; }); };

function show(name, ...kids) {
  table?.end(); table = null;
  const fresh = view !== name || name === "omen";
  view = name; $("stage").dataset.view = name; $("stage").dataset.side = ["door", "ask", "omen", "bend", "plan", "why", "build", "alone", "chain"].includes(name) ? "left" : "foot";
  $("words").replaceChildren(...kids.filter(Boolean)); $("stage").dataset.part = ""; if (fresh) $("words").scrollTop = 0;
  $("chances").replaceChildren();
  state(); keeper?.glow(name === "omen" ? 1 : 0); tell(); remember(name); page.names();
}
// The way back: one button in one place, and every screen that can be stood on is remembered as it was.
const STAY = ["door", "ask", "plan", "omen", "chain", "bend", "fork", "end", "above", "real"];
function remember(name) {
  if (STAY.includes(name)) {
    const key = name === "door" ? `door ${mode || ""}` : [name, at, ["bend", "fork", "end"].includes(name) ? path.join("") : "", name === "omen" ? (rating ? "rite" : omen ? "told" : "") : ""].join(" ");
    if (past.at(-1)?.key.endsWith(" rite") && !key.endsWith(" rite")) past.pop();
    const n = past.findIndex(x => x.key === key); if (n >= 0) past.length = n;
    past.push({ key, view: name, mode, topic, at, day, change, path: [...path], omen, picked, guess });
  }
  $("back").hidden = name === "door" && !mode;
}
function goBack() {
  const now = past.at(-1); if (now?.view === view) past.pop();
  const s = past.at(-1); if (!s) return home();
  turn++; hush(); rating = null; if (s.change !== 7 || s.day !== day) stopLive();
  ({ mode, topic, at, day, change, omen, picked, guess } = s); path = [...s.path];
  if (s.view === "door") { day = null; door(); world?.door(still ? 0 : 1.2); if (!mode) backdrop(); return focus(); }
  if (s.view === "ask") return choose(at);
  world?.tree(day.trees[change]);
  if (["fork", "end"].includes(s.view) || s.view === "bend" && path.length) world?.stand(path.length, path.reduce((b, i) => (b + i) * 3, 0) / 3);
  else if (s.view === "above") world?.rise(path.length === 3 ? world.leafRoad(...path) : []);
  else if (s.view !== "real") world?.door(still ? 0 : 1);
  ({ plan, omen: omen ? told : foresee, chain, bend, fork, end, above, real: settled })[s.view](); focus();
}
function footsteps() {  // the steps walked so far
  if (!path.length) return null;
  const list = el("ol", "walked", ...walked().map((w, k) => el("li", "", button("plain", () => { turn++; path = path.slice(0, k); world?.stand(k, path.reduce((b, i) => (b + i) * 3, 0) / 3); fork(); }, el("time", "", when(day.days[k + 1])), " ", say(w.label)))));
  list.setAttribute("aria-label", t().walkedOn); list.title = t().walkedOn; return list;
}
// What the change did at the fork the visitor stands at, and the same fork in the unchanged world.
const effect = () => (path.length ? walked().at(-1).effect : day.effects[change]);
const unchanged = () => path.reduce((list, i) => list[i].next, day.trees[0]);
const focus = () => $("words").querySelector("h1, h2")?.focus({ preventScroll: true });
const title = (tag, text, cls) => { const h = el(tag, cls, text); h.tabIndex = -1; return h; };

function state() {  // the three things that describe the world, at this point of the road
  const box = $("state");
  if (!day || !["fork", "walk", "end"].includes(view)) return box.replaceChildren();
  const steps = walked(), cur = steps.length ? steps.at(-1).state : day.state.map(s => s.now), old = steps.length > 1 ? steps.at(-2).state : day.state.map(s => s.now);
  box.replaceChildren(...day.state.map((s, i) => el("div", steps.length && cur[i].en !== old[i].en ? "moved" : "", el("dt", "", say(s.name)), el("dd", "", say(cur[i]).replace(/^[^:：]{1,40}[:：]\s*(?=\S)/, "")))));  // the name is already above it
}

function door() {
  if (!questions.length) return show("door", title("h1", t().lead), el("p", "note", t().leadNote));
  const gate = (name, head, note) => button("gate", () => { mode = name; topic = 0; door(); focus(); }, el("strong", "", head), el("span", "", note));
  const row = i => button("day", () => choose(i), el("time", "", personalAt(i) ? t().by(when(questions[i].closes)) : when(questions[i].asked)), el("span", "", say(DAYS[i].ask)));
  const kept = questions.map((q, i) => q.mine ? i : -1).filter(i => i >= 0).reverse();
  if (!mode) return show("door", title("h1", t().lead), el("div", "gates", gate("decide", t().decide, t().decideNote), gate("play", t().play, t().playNote)),
    kept.length ? el("section", "kept", el("h2", "", t().keptOwn), ...kept.map(row), el("p", "note", t().keptNote, " ", button("plain", () => { questions = questions.filter(q => !q.mine); try { localStorage.removeItem(KEEP); } catch {} door(); focus(); }, t().keptDrop))) : null);
  const groups = mode === "decide" ? LIFE.map(([name, ids]) => [say(name), ids.map(k => plans[k]).filter(i => i !== undefined)]).filter(g => g[1].length) : [[t().test, TOPICS.flatMap(x => x[1]).filter((x, i, a) => a.indexOf(x) === i)], [t().signTab, null]];
  topic = Math.min(topic, groups.length - 1);
  const tabs = el("div", "tabs", ...groups.map(([name], i) => { const b = button("tab", () => { topic = i; door(); $("words").querySelectorAll(".tab")[i].focus({ preventScroll: true }); }, name); b.setAttribute("aria-pressed", i === topic); return b; }));
  if (!groups[topic][1]) { show("door", title("h1", t().omen), el("p", "note", t().signLead), tabs, rites(r => { chosen = r; mode = "decide"; topic = 0; door(); focus(); })); $("stage").dataset.part = "choose"; return; }
  const days = el("div", "days", ...groups[topic][1].map(row));
  if (mode === "play") return show("door", title("h1", t().test), el("p", "note", t().testNote), tabs, days);
  show("door", title("h1", t().lead), chosen ? el("p", "points", t().chosen(say(chosen.name)), " ", button("plain", () => { chosen = null; door(); focus(); }, t().unchoose)) : null, mine(), el("p", "ask", t().others2), tabs, days);
}
// The visitor's own matters stay in their own browser, the newest five.
const KEEP = "mirror-mine";
const keep = async () => { try { const list = questions.map((q, i) => [q, i]).filter(x => x[0].mine).slice(-5); if (!list.length) return localStorage.removeItem(KEEP); localStorage.setItem(KEEP, JSON.stringify(await Promise.all(list.map(async ([q, i]) => ({ q, world: await stored[i] }))))); } catch (e) { console.warn(e); } };
const recall = () => { try { for (const { q, world } of JSON.parse(localStorage.getItem(KEEP)) || []) if (q?.ask && world?.trees) { const i = questions.push(q) - 1; DAYS[i] = q; stored[i] = Promise.resolve(world); } } catch (e) { console.warn(e); } };
const personalAt = i => !!questions[i].ask;
const soon = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const plus = n => soon(n), FEASTS = [["元旦|new year's day", "2027-01-01"], ["除夕|年三十", "2027-02-05"], ["春节|春節|大年初一", "2027-02-06"], ["元宵", "2027-02-20"], ["清明", "2027-04-05"], ["五一|劳动节|勞動節", "2027-05-01"], ["端午", "2027-06-09"], ["中秋", "2027-09-15"], ["国庆|國慶", "2027-10-01"]];
const digit = x => +x || { 一: 1, 两: 2, 兩: 2, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 半: 0, a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 }[x.toLowerCase()];
function relative(text) {  // "下周六", "three weeks from now": counted from today, weeks begin on Monday
  const today = (new Date().getDay() + 6) % 7, N = "(\\d{1,3}|[一两兩二三四五六七八九十])", E = "(\\d{1,3}|an?|one|two|three|four|five|six|seven|eight|nine|ten)", has = p => text.match(new RegExp(p, "i"));
  const month = n => { const d = new Date(), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(new Date().setHours(0, 0, 0, 0))) / 864e5); };
  let m;
  if (m = has("(?<![每上])(下*)(?:个|個)?(?:这|這|本)?(?:周|週|星期|礼拜|禮拜)([一二三四五六日天末])(?!年)")) { const w = m[2] === "末" ? 5 : m[2] === "天" ? 6 : "一二三四五六日".indexOf(m[2]), n = m[1].length; return plus(n ? 7 * n + w - today : (w - today + 7) % 7); }
  if (m = has("\\b(next |this |on |by |coming )?(mon|tues|wednes|thurs|fri|satur|sun)day\\b(?!s)")) { const w = ["mon", "tues", "wednes", "thurs", "fri", "satur", "sun"].indexOf(m[2].toLowerCase()); return plus(/next/i.test(m[1] || "") ? 7 + w - today : (w - today + 7) % 7); }
  if (m = has("大后天|大後天")) return plus(3); if (m = has("后天|後天|day after tomorrow")) return plus(2); if (m = has("明天|明晚|tomorrow")) return plus(1);
  if (m = has(N + "\\s*天(?:之|以)?(?:后|後|内|內)") || has("(?:in|within) " + E + " days?") || has(E + " days from")) return plus(digit(m[1]));
  if (m = has(N + "\\s*(?:个|個)?(?:周|週|星期|礼拜|禮拜)(?:之|以)?(?:后|後|内|內)") || has("(?:in|within) " + E + " weeks?") || has(E + " weeks? from")) return plus(7 * digit(m[1]));
  if (m = has(N + "\\s*(?:个|個)月(?:之|以)?(?:后|後|内|內)") || has("(?:in|within) " + E + " months?") || has(E + " months? from")) return plus(month(digit(m[1])));
  if (m = has("下(?:个|個)?月\\s*(\\d{1,2}|底|初|中)?")) { const d = new Date(), y = d.getFullYear(), k = d.getMonth() + 1, last = new Date(y, k + 1, 0).getDate(), n = Math.min(last, { 初: 5, 中: 15 }[m[1]] || +m[1] || last); return plus(Math.round((new Date(y, k, n) - new Date(y, d.getMonth(), d.getDate())) / 864e5)); }
  if (m = has("next month")) return plus(month(1));
  if (m = has("月底|end of the month")) { const d = new Date(); return plus(new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate()); }
  const feast = FEASTS.find(([k, d]) => d > soon(0) && has(k)); return feast ? feast[1] : null;
}
const dayIn = text => named(text) || relative(text);
function named(text) {  // a month named in a sentence, if it lies within the range of the date box
  const n = { 十二: 12, 十一: 11, 十: 10, 九: 9, 八: 8, 七: 7, 六: 6, 五: 5, 四: 4, 三: 3, 两: 2, 二: 2, 一: 1 };
  const zh = text.match(/(\d{1,2}|十[一二]?|[一二三四五六七八九])\s*月(?!租|薪)(?:份)?\s*(\d{1,2}(?=\s*[日号號])|[一二三四五六七八九十]{1,3}(?=\s*[日号號])|初|上旬|中|底|末|下旬)?/), months = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
  const name = "(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)(?:uary|ruary|ch|il|e|y|ust|t|tember|ober|ember)?\\b", en = text.match(new RegExp(`(?:(\\d{1,2})(?:st|nd|rd|th)?(?: of)? |\\b(?:in|by|on|early|mid|late|end of|before|until|this|next)[ -])${name}(?: (\\d{1,2})\\b)?`, "i"));
  const num = x => x && ([...x].includes("十") ? (n[x.split("十")[0]] || 1) * 10 + (n[x.split("十")[1]] || 0) : n[x]);
  let m, d;
  if (zh) { m = +zh[1] || n[zh[1]]; d = { 初: 5, 上旬: 10, 中: 15, 底: 28, 末: 28, 下旬: 28 }[zh[2]] || +zh[2] || num(zh[2]) || 28; }
  else if (en) { m = months.indexOf(en[2].toLowerCase()) + 1; d = +en[1] || +en[3] || (/early/i.test(en[0]) ? 5 : /mid/i.test(en[0]) ? 15 : 28); }
  if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
  for (const y of m === new Date().getMonth() + 1 ? [0] : [0, 1]) { const s = `${new Date().getFullYear() + y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`; if (s >= soon(1) && s <= soon(365) && new Date(s).getUTCDate() === d) return s; }
  return null;
}
function mine() {  // the visitor's own matter and its day
  const box = el("input", "own"), date = el("input", "own until"), said = el("p", "note"); box.maxLength = 200; box.placeholder = t().mineHint; box.setAttribute("aria-label", t().mine);
  Object.assign(date, { type: "date", min: soon(3), max: soon(365), required: true }); date.setAttribute("aria-label", t().mineDay);
  const spell = d => `${when(d, true)}${lang === "zh" ? "（" : " ("}${new Date(`${d}T12:00`).toLocaleDateString(tongue(), { weekday: "long" })}${lang === "zh" ? "）" : ")"}`;
  date.onchange = () => { date.chosen = !!date.value; said.textContent = ""; };
  box.oninput = () => { if (date.chosen) return; const d = dayIn(box.value); date.value = d || ""; said.textContent = d ? t().counted(spell(d)) : ""; };  // the day they wrote, unless they set one
  if (draft) { box.value = draft.text; date.value = draft.closes; date.chosen = true; said.textContent = draft.why || ""; }
  const form = el("form", "write", box, date, Object.assign(el("button", "go", t().mineGo), { type: "submit" }));
  form.noValidate = true;
  form.onsubmit = e => { e.preventDefault(); if (!box.value.trim()) return box.focus(); if (!date.value || date.value < soon(3) || date.value > soon(365)) { said.textContent = date.value ? t().minePast : t().mineWhen; return date.focus(); }
    const text = box.value.trim(), closes = date.value, go = () => (live ? build : alone)(text, closes), danger = asksHazard(text); draft = { text, closes }; danger ? hazard(danger, text, closes, go) : go(); };
  said.setAttribute("role", "status"); return el("div", "mine", el("p", "ask", t().mine), form, said, live ? el("p", "note", t().buildSent) : null);
}
const asksHazard = text => { const m = text.match(/地震|台风|颱風|earthquake|typhoon|hurricane/i); return m && /概率|機率|几率|可能性|会不会|會不會|会有|會有|有没有|有沒有|会来|會來|会发生|發生|登陆|登陸|chance|likely|probab|will there|hit\b|happen/i.test(text) ? (/震|quake/i.test(m[0]) ? "quake" : "storm") : null; };
function hazard(kind, text, closes, go) {
  const h = t().hazard, n = Math.round((Date.parse(closes) - Date.parse(soon(0))) / 864e5), round = x => x < 10 ? Math.round(x * 10) / 10 : Math.round(x);
  let k = QUAKES * n / 365; if (kind === "storm") { k = 0; for (let i = 1; i <= n; i++) { const d = new Date(`${soon(i)}T12:00`); k += TYPHOONS[d.getMonth()] / new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); } }
  ++turn; stopLive(); scrollTo(0, 0);
  show("alone", el("p", "date", text), title("h1", h.title[kind]), el("p", "event", h[kind](n, round(k))), el("p", "ask", h.first), el("ul", "news", ...h.links[kind].map(x => el("li", "", link(x)))), el("div", "pair", button("plain", go, h.affected)));
  focus();
}
// Without a model nothing is worked out. The visitor still leaves with the weak link, a plan for it and the days to look again.
const HEAVY = /自杀|自殺|自残|轻生|輕生|不想活|想死|suicid|kill myself|self.?harm|end my life/i;
const BARRED = /癌|肿瘤|腫瘤|手术|手術|病情|治好|确诊|確診|怀孕|懷孕|死亡|去世|寿命|壽命|官司|诉讼|訴訟|判刑|坐牢|股票|股市|炒股|基金(?:涨|跌|收益)|比特币|比特幣|加密|期货|期貨|彩票|赌|賭|cancer|tumou?r|surgery|illness|disease|diagnos|pregnan|\bdie\b|death|lawsuit|court case|prison|\b(?:stocks|shares|stock (?:market|price))\b|\b(?:buy|sell) (?:\w+ )?stock\b|bitcoin|crypto|lottery|gambl|\bbet\b/i;
const KINDS = [  // what a matter is about, and the prepared plans of that kind
  [/婚|求婚|生日宴|wedding|marri|party/i, ["wedding"]], [/展会|参展|參展|样品|樣品|trade fair|sample/i, ["samples", "export"]],
  [/(开|開).{0,6}(张|張|业|業|店)|(店|铺|鋪|馆|館|咖啡|奶茶|花店|工作室).{0,12}(开|開|签|簽|装|裝)|shop|caf[eé]|store|studio/i, ["cafe", "restaurant"]], [/菜单|菜單|餐厅|餐廳|饭店|飯店|外卖|外賣|restaurant|menu/i, ["restaurant", "cafe"]],
  [/库存|庫存|清仓|清倉|服装|服裝|卖完|賣完|stock|clothes/i, ["retail", "launch"]], [/回家|车票|車票|抢票|搶票|春运|春運|年夜|train ticket|home for/i, ["home"]], [/旅行|旅游|旅遊|出国|出國|签证|簽證|机票|機票|樱花|櫻花|travel|trip|visa|flight|holiday/i, ["japan", "home"]],
  [/论文|論文|毕业|畢業|答辩|答辯|投稿|thesis|paper|dissertation|graduat/i, ["thesis", "research"]], [/考试|考試|考研|考公|考证|考證|高考|雅思|托福|驾照|駕照|比赛|比賽|竞赛|競賽|exam|test|competition|contest/i, ["exam"]], [/基金|课题|課題|申请|申請|经费|經費|grant|funding|application/i, ["research"]],
  [/新品|上架|发布|發布|众筹|眾籌|launch|release|crowdfund/i, ["launch", "software"]], [/上线|上線|软件|軟件|小程序|网站|網站|app\b|software|website/i, ["software", "game"]], [/游戏|遊戲|\bgame/i, ["game"]],
  [/演出|音乐会|音樂會|演唱|票房|话剧|話劇|concert|show|gig/i, ["concert"]], [/视频|視頻|直播|粉丝|粉絲|赞助|贊助|video|sponsor|channel/i, ["video"]], [/尾款|欠款|欠薪|回款|到账|到賬|invoice|owe|get paid|pay me/i, ["design", "logistics"]], [/工资|工資|薪|payroll|wages|salary/i, ["logistics"]],
  [/装修|裝修|暖气|暖氣|新房|搬家|renovat|kitchen|moving/i, ["renovation", "agent"]], [/租|押金|房东|房東|rent|deposit|landlord|lease/i, ["agent"]], [/工地|施工|地基|交房|浇|澆|construction|foundation|building/i, ["building"]], [/光伏|太阳能|太陽能|安装|安裝|solar|install/i, ["energy", "renovation"]],
  [/工厂|工廠|产线|產線|验收|驗收|投产|投產|factory|production/i, ["factory"]], [/报关|報關|清关|清關|船期|集装箱|集裝箱|物流|发货|發貨|快递|快遞|container|customs|ship|deliver/i, ["export", "logistics"]],
  [/种|種|果园|果園|收成|farm|harvest|crop/i, ["farm"]], [/养鱼|養魚|鱼塘|魚塘|养殖|養殖|fish/i, ["fishery"]], [/民宿|酒店|客房|guesthouse|hotel|airbnb/i, ["hotel"]], [/带团|帶團|跟团|跟團|tour/i, ["tour"]], [/招聘|招人|招到|找工作|面试|面試|入职|入職|hir|recruit|job/i, ["hiring"]],
  [/义卖|義賣|募捐|慈善|charity|fund.?rais/i, ["charity"]], [/志愿|志願|跑步|马拉松|馬拉松|volunteer|marathon|race/i, ["sport"]], [/展览|展覽|画展|畫展|开幕|開幕|exhibition|museum/i, ["museum"]], [/研学|研學|春游|春遊|报名|報名|班级|班級|enrol|sign up|pupil|class/i, ["teacher", "tour"]],
];
const near = text => [...new Set(KINDS.filter(([cue]) => cue.test(text)).flatMap(x => x[1]))].map(id => plans[id]).filter(i => i !== undefined).slice(0, 2);
function alone(text, closes) {
  const a = t().alone, back = button("plain", () => { mode = "decide"; topic = 0; door(); $("words").querySelector(".own").focus(); }, a.again);
  chosen = null; ++turn; stopLive(); scrollTo(0, 0);
  if (HEAVY.test(text) || BARRED.test(text)) { show("alone", title("h1", text), el("p", "event", HEAVY.test(text) ? a.care : a.no), el("div", "pair", button("plain", home, t().other))); return focus(); }
  const days = Math.round((Date.parse(closes) - Date.parse(soon(0))) / 864e5), dates = [soon(Math.round(days / 3)), soon(Math.round(days * 2 / 3)), closes], like = near(text);
  const field = (name, hint) => { const box = el("textarea", "own"); box.rows = 2; box.maxLength = 200; box.placeholder = hint; const l = el("label", "", el("b", "", name), box); return [l, box]; };
  const [weak, w] = field(a.weak, a.weakHint), [sign, s] = field(a.when, a.whenHint), [then, d] = field(a.then, a.thenHint);
  const plan = () => [[a.weak, w], [a.when, s], [a.then, d]].filter(x => x[1].value.trim()).map(x => `${x[0]} ${x[1].value.trim()}`).join("\n");
  show("alone", el("p", "date", `${when(closes, true)}${lang === "zh" ? "，" : ", "}${t().left(days)}`), title("h1", text), el("p", "note", a.note), el("div", "sheet",
    el("section", "weak", weak, sign, then),
    el("section", "act", el("h2", "", a.near), el("p", "note", like.length ? a.nearNote : a.none), el("div", "days", ...like.map(i => button("day", () => choose(i), el("time", "", t().by(when(questions[i].closes))), el("span", "", say(DAYS[i].ask)))))),
    el("section", "look", el("h2", "", a.look), el("ul", "", ...[a.first, a.second, a.last].map((x, i) => el("li", "", el("time", "", when(dates[i])), el("p", "", x)))), button("plain", () => save(`mine-${closes}`, [a.first, a.second, a.last].map((x, i) => [dates[i], text, `${x}\n${plan()}`])), a.save))),
    el("div", "pair", back, button("plain", home, t().other)));
  focus();
}
async function build(text, closes) {  // the model builds the visitor's own world while they wait
  stopLive(); const mineTurn = ++turn, ctl = stream = new AbortController(), draw = (n, ...more) => show("build", title("h1", text), el("ol", "steps", ...t().building.map((x, i) => el("li", i < n ? "done" : i === n ? "now" : "", x))), el("p", "note", t().buildNote), ...more);
  const asked = []; let looked = null;
  const sources = () => looked ? looked.length ? [el("p", "ask", t().kept), el("ul", "news", ...looked.map(x => el("li", "", say(x.text), " ", link([x.title, x.url]))))] : [el("p", "note", t().nothing)] : [];
  own = null; chosen = null; show("build", title("h1", text), el("p", "event", t().why.wait), el("p", "note", t().why.waitNote));
  const back = why => { if (mineTurn !== turn) return; mode = "decide"; topic = 0; draft = { text, closes, why: why || t().mineFail }; door(); };
  const send = async body => { const r = await fetch("live", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: ctl.signal }); if (r.status === 410) throw new Error("gone"); if (!r.ok) throw new Error(r.status); return lines(r); };
  try {
    let key = null;
    for await (const part of await send({ plan: text, closes })) {
      if (mineTurn !== turn) return;
      if (part.verdict && part.verdict !== "ok") return back(say(part.why));
      if (part.plan) { own = part.plan; key = part.key; }
    }
    if (!key) throw new Error("cut short");
    const said = await behind(text, own.behind); if (mineTurn !== turn) return;
    draw(0); focus();
    for await (const part of await send({ key, said })) {
      if (mineTurn !== turn) return;
      if (part.plan) own = part.plan;
      if (part.asked) { asked.push(...part.asked); draw(0, el("p", "ask", t().searching), el("ul", "news", ...asked.map(x => el("li", "", el("b", "", say(x.factor)), " ", x.query)))); }
      if (part.looked) { looked = part.looked.facts; draw(1, ...sources()); }
      if (part.step) draw(part.step + 1, ...sources());
      if (part.world) {
        const i = questions.length;
        questions[i] = { ...own, mine: true }; DAYS[i] = own; stored[i] = Promise.resolve(part.world); draft = null; keep(); return choose(i);
      }
    }
    throw new Error("cut short");
  } catch (e) { back(e.message === "gone" ? t().why.gone : ""); }
}
function behind(text, causes) {  // three causes that are easy to miss, one at a time, each with a question back
  const said = causes.map(() => null), w = () => t().why;
  return new Promise(done => {
    const ask1 = i => {
      const c = cause = causes[i]; if (!c) { cause = null; return done(said); }
      const pick = k => { said[i] = k; ask1(i + 1); }, choice = (label, k) => button("if", () => pick(k), label);
      redraw = () => ask1(i);
      show("why", el("p", "date", text), el("p", "note", w().of(i + 1, causes.length)), el("p", "seem", w().seem(say(c.seem))), title("h1", say(c.really)),
        el("ol", "because", ...c.chain.map(x => el("li", "", say(x)))), el("p", "note", w().guess, say(c.check)),
        el("p", "ask", say(c.ask)), el("div", "steps6", ...c.answers.map((x, k) => choice(say(x.label), k)), choice(w().unsure, null)),
        el("div", "pair", i ? button("plain", () => ask1(i - 1), w().back) : null, button("plain", () => { cause = null; done(said); }, w().skip)));
      $("words").scrollTop = 0; tell(); focus();
    };
    ask1(0);
  });
}
const answered = q => (q.behind || []).filter(c => Number.isInteger(c.said));
async function* lines(answer) {
  const reader = answer.body.pipeThrough(new TextDecoderStream()).getReader(); let rest = "";
  for (;;) { const { value, done } = await reader.read(); if (done) return; const all = (rest + value).split("\n"); rest = all.pop(); for (const l of all) if (l) yield JSON.parse(l); }
}
async function choose(i) {
  if (questions[i].mine) own = questions[i];
  at = i; picked = 0; change = 0; path = []; guess = null; omen = null; day = null; stopLive();
  const mine = ++turn; scrollTo(0, 0); ask();
  world?.door(view === "door" ? 1.2 : 0);
  try { const d = await fetchDay(i); if (mine !== turn) return; day = d; world?.tree(d.trees[0], true); ahead(); }
  catch { if (mine === turn) $("words").append(el("p", "note", t().broken)); return; }
}
function ask() {
  const q = questions[at], rules = say(q.criteria || q.background);
  if (personal()) {
    const days = Math.round((Date.parse(q.closes) - Date.parse(soon(0))) / 864e5);
    show("ask", el("p", "date", `${when(q.closes, true)}${days > 0 ? (lang === "zh" ? "，" : ", ") + t().left(days) : ""}`), title("h1", say(DAYS[at].ask)), el("p", "case", say(q.background)), el("p", "ask", t().gut),
      el("div", "pair", ...[false, true].map(y => button(`big ${y ? "yes" : "no"}`, () => enter(y), ending(y)))), chosen ? el("p", "points", t().after(say(chosen.name))) : button("plain", () => ready(foresee), t().signTab), el("details", "", el("summary", "", t().rules), el("p", "", say(q.text))), button("plain", home, t().other));
    return focus();
  }
  show("ask", el("p", "date", when(q.asked, true)), title("h1", say(DAYS[at].ask)),
    q.news.length ? el("ul", "news", ...q.news.slice(0, 2).map(n => el("li", "", say(n.text)))) : el("p", "note", t().noNews),
    el("p", "ask", t().guess),
    el("div", "pair", ...[false, true].map(y => button(`big ${y ? "yes" : "no"}`, () => enter(y), ending(y)))),
    el("details", "", el("summary", "", t().rules), el("p", "", rules || say(q.text)), Object.assign(el("a", "", t().source), { href: q.url, target: "_blank", rel: "noopener" })),
    button("plain", home, t().back));
  focus();
}
async function enter(y) { guess = y; const rite = chosen; chosen = null; await ready(rite ? () => { fetchOmens().catch(() => {}); perform(rite); } : personal() ? plan : reveal); }
async function ready(then) {  // go on as soon as the day is here
  const mine = turn;
  if (!day) { show("load", el("p", "event", t().load)); try { await fetchDay(at); } catch { return ask(); } if (mine !== turn) return; await wait(50); }
  then();
}

// ---- what a person can use: where it is likely to go wrong, the step that helps most, and the days to look again
function weakest() {  // the turn that costs the plan most, counting how likely it is to come to it
  let worst = null;
  const look = (list, reach, level) => { const before = chance(list); for (const w of list) { const after = w.next ? chance(w.next) : +w.yes, loss = reach * w.p * (before - after); if (!worst || loss > worst.loss) worst = { loss, level, w, before, after, p: reach * w.p }; if (w.next && level < 1) look(w.next, reach * w.p, level + 1); } };
  look(day.trees[0], 1, 0); return worst;
}
const ranked = () => { const before = Math.round(100 * chance(day.trees[0])); return day.actions.slice(0, 6).map((a, i) => ({ a, i: i + 1, by: Math.round(100 * chance(day.trees[i + 1])) - before })).sort((x, y) => y.by - x.by); };
function plan() {
  const list = ranked(), now = list.find(x => x.i === picked) || list[0], a = now.a, q = questions[at], w = weakest(), p = chance(day.trees[0]);
  const used = picked ? now : null, link1 = used && day.effects[used.i];
  change = 0; path = []; world?.tree(day.trees[used ? used.i : 0]);
  const send = button("go", async () => { try { await navigator.clipboard.writeText(say(a.send)); send.textContent = t().copied; } catch { getSelection().selectAllChildren(message); } }, t().copy), message = el("p", "message", say(a.send));
  const step = x => { const b = button("if", () => { picked = x.i; plan(); $("words").querySelector("[aria-pressed=true]").focus({ preventScroll: true }); }, say(x.a.label), el("b", x.by > 0 ? "up" : x.by < 0 ? "down" : "", t().gain(x.by))); b.setAttribute("aria-pressed", x === now); return b; };
  const dates = (day.watch || []).map((x, i) => el("li", "", el("time", "", when(day.days[i + 1])), el("p", "", el("b", "", t().still), " ", say(x.sign)), el("p", "", el("b", "", t().not), " ", say(x.otherwise))));
  show("plan", title("h1", used ? t().withStep(say(a.label), pct(p), pct(chance(day.trees[used.i]))) : t().asIs(pct(p), ending(true))), el("p", used ? "event" : "note", used ? `${say(a.label)}${lang === "zh" ? "。" : ". "}${link1 ? say(link1.link) : ""}` : guess === null ? "" : guess ? t().gutYes : t().gutNo),
    omen ? el("p", "points", t().signed(say(omen.name), say(day.things[omen.thing].name))) : q.mine ? null : button("plain", foresee, t().signFor),
    el("div", "sheet",
      el("section", "weak", el("h2", "", t().weak), el("p", "event", say(w.w.event)), el("p", "note", `${t().weakAt(when(day.days[w.level + 1]), pct(w.p))}${lang === "zh" ? "。" : ". "}${t().weakDrop(pct(w.before), pct(w.after))}`),
        ...(q.mine && answered(q).length ? [el("p", "ask", t().why.counted), el("ul", "facts", ...answered(q).map(c => el("li", "", say(c.ask), " ", el("b", "", say(c.answers[c.said].label)), t()[c.answers[c.said].pull] ? el("span", c.answers[c.said].pull, t()[c.answers[c.said].pull]) : null)))] : [])),
      el("section", "act", el("h2", "", t().best), el("p", "note", list[0].by < 2 ? t().bestNone : t().pressStep), el("div", "steps6", ...list.map(step)), el("p", "event", say(a.text)), el("p", "note", `${t().cost}${lang === "zh" ? "：" : ": "}${say(a.cost)}`), a.send ? el("div", "letter", el("small", "", t().ready), message, send) : null),
      dates.length ? el("section", "look", el("h2", "", t().look), el("ul", "", ...dates), button("plain", calendar, t().cal), el("p", "note", t().watchSoon)) : null),
    el("div", "pair", button("go", () => { change = now.i; world?.tree(day.trees[change]); walkIn(); }, t().walkStep), button("plain", () => openChain(plan, now.i), lang === "zh" ? "这个数是怎么来的" : "Where this number comes from"), button("plain", home, t().other)), el("p", "note", t().untested));
  focus();
}
// ---- 证: every number on one page, from the facts to the check. What a sign said stands beside it; only an act on it moves the number.
const PAPERS = {
  outside: ["Flyvbjerg 2006", "https://arxiv.org/abs/1302.3642"], cause: ["Pearl 2009", "https://doi.org/10.1214/09-SS057"], brier: ["Brier 1950", "https://doi.org/10.1175/1520-0493(1950)078%3C0001:VOFEIT%3E2.0.CO;2"],
  steps: ["Gollwitzer & Sheeran 2006", "https://doi.org/10.1016/S0065-2601(06)38002-1"], training: ["Mellers et al. 2014", "https://doi.org/10.1177/0956797614524255"],
};
const PAST = { rate: .199, n: 2681 };  // market questions in data/train.jsonl.gz, all settled by 2026-06-30: share that ended in yes
const CHECKED = { brier: .255, n: 36, right: 19 };  // the unchanged worlds of the public days here, against what happened
let rates = null, trail = null, back = null;
const link = ([name, url]) => { const a = el("a", "", name); a.href = url; a.target = "_blank"; a.rel = "noopener"; return a; };
const likeliest = list => list.reduce((b, w, i) => (w.p > list[b].p ? i : b), 0);
function openChain(from, i) { back = from; change = i; trail = null; path = []; chain(); focus(); $("words").scrollTop = 0; if (!rates) fetch("data/base_rates.json").then(r => r.json()).catch(() => ({})).then(r => { rates = r; if (view === "chain") chain(); }); }
function chain() {
  const q = questions[at], zh = lang === "zh", tree = day.trees[change], a = day.actions[change - 1], before = chance(day.trees[0]), now = chance(tree), top = $("words").scrollTop, mine = view === "chain";
  if (!trail) { trail = []; for (let list = tree; list; list = list[trail.at(-1)].next) trail.push(likeliest(list)); }
  const c = zh ? {
    h: `「${pct(now)}」是怎么来的`, lead: a ? `${personal() ? "假设你做了这一步" : "假设只变了这一样"}：${say(a.label)}。` : "先什么都不改。", back: "回去",
    kind: { guess: "推测", fact: "事实", looked: "查证", past: "统计", model: "模型推演", sum: "计算", check: "核对" },
    looked: "模型自己去查了什么", lookedNote: (e, d) => `先由模型列出这件事靠什么成，再用 ${e} 逐项去搜，只看 ${when(d)} 之前的网页。留下的每一条都核对过：原句和数字确实在那一页上。编号和下面推演里的依据对得上。`, none3: "没有查到用得上的", threw: n => `另有 ${n} 条对不上原文，已经丢掉`, basis: "依据",
    facts: "现在是什么情况", told: "模型对现状的理解（你没写到的，是它的假设）", past: "同类的事，过去成了多少",
    none: "没有找到可靠的同类统计，所以这一环是空的。下面的数只来自模型的推演，请更保守地看。",
    pub: `训练用的 ${PAST.n} 道公开预测题里，最后答案为「是」的占 ${pct(PAST.rate)}。先从这个数出发，再看这件事有什么不同。`, pubClass: "已有结果的公开预测题",
    gap: (m, r) => m === r ? `不改任何东西时，模型给 ${m}%，和过去一样。` : `不改任何东西时，模型给 ${m}%，比过去${m > r ? "高" : "低"} ${Math.abs(m - r)} 个点。${Math.abs(m - r) > 25 ? "差得不小，要看这件事是不是真有那么不同。" : ""}`,
    why: "先看同类，再看自己，是纠正「觉得自己这次不一样」的老办法：", roll: "一步推一步，会走到哪里", pick: "每一段有三种走法，点一下就换路。", because: "因为", was: x => `不改时 ${x}`,
    calc: "把路加起来", one: (x, r, y) => `这条路：${x} ＝ ${r}，走到「${y}」。`, all: (n, y, r) => `一共 27 条路，其中 ${n} 条走到「${y}」。把它们的机会加起来，就是 ${r}。`,
    cmp: "只动一样，再算一遍", cmpNote: "事实不变，只换掉一个动作，其余重推。两次的差，就算作这个动作的作用：", still: "不改", did: "改了", none2: "现在看的就是不改的样子。回去选一步，这里会放上两次的对照。", plans: "把打算写成「到了什么时候，就做什么」，比只有目标更容易做到，94 项检验合起来是中到大的作用：",
    chk: "拿真实结果核对", hidden: "这件事已经有结果。先看完，再揭晓。", mineChk: "这件事还没发生，没有人核对过。到了日子回来对一下，才知道这面镜子准不准。",
    score: `现在推演用的是还没训练过的 Qwen4。${CHECKED.n} 件已有结果的公共事件里，它猜对方向的有 ${CHECKED.right} 件，误差分 ${CHECKED.brier}，还没有赢过抛硬币（0.250，越低越好）。`, by: "打分的办法：", train: "学过看同类、再打分改进的人，预测会更准：",
    side: "平行参照", sideNote: "兆本身不进计算。它指到的那件事，你去动了，数才会变。", point: "它指向", best: "推演里最有用的一步，动的是", same: "两边指到了同一样东西。六样里碰巧也会有一样，这不能当证据。", differ: "两边指的不是同一样。以推演为准，兆只提醒你多看一眼。", noBest: "推演里没有哪一步明显有用。", empty: "你还没有问过兆。", ask: "问一个兆",
  } : {
    h: `Where the ${pct(now)} comes from`, lead: a ? `${personal() ? "If you take this step" : "Suppose only this changes"}: ${say(a.label)}.` : "With nothing changed yet.", back: "Back",
    kind: { guess: "Guess", fact: "Fact", looked: "Looked up", past: "Statistics", model: "Model", sum: "Arithmetic", check: "Check" },
    looked: "What the model looked up", lookedNote: (e, d) => `The model first named what this hangs on, then searched ${e} for each part, using only pages from before ${when(d)}. For every fact kept, its words and numbers were checked to be on that page. The numbers match the grounds given in the steps below.`, none3: "nothing usable found", threw: n => `${n} more did not match the page and were thrown out`, basis: "Grounds",
    facts: "How things stand", told: "How the model sees it now (what you did not write is its guess)", past: "How often things like this worked out",
    none: "We found no reliable figures for similar cases, so this link is empty. The numbers below come from the model alone. Trust them less.",
    pub: `Of ${PAST.n.toLocaleString("en")} public forecasting questions used in training, ${pct(PAST.rate)} ended in yes. Start from there, then ask what is different this time.`, pubClass: "Settled public questions",
    gap: (m, r) => m === r ? `With nothing changed the model says ${m}%, the same as the past.` : `With nothing changed the model says ${m}%, ${Math.abs(m - r)} points ${m > r ? "above" : "below"} the past.${Math.abs(m - r) > 25 ? " That is a wide gap. Ask whether this case is really so different." : ""}`,
    why: "Looking at similar cases first is a known cure for “this time is different”: ", roll: "One step leads to the next", pick: "Each stretch can go three ways. Choose one to change the road.", because: "Because", was: x => `${x} unchanged`,
    calc: "Adding up the roads", one: (x, r, y) => `This road: ${x} = ${r}. It ends in “${y}”.`, all: (n, y, r) => `There are 27 roads, and ${n} of them end in “${y}”. Their chances add up to ${r}.`,
    cmp: "Change one thing, run it again", cmpNote: "Same facts, one different action, everything after it worked out again. The difference is counted as what the action does: ", still: "Unchanged", did: "Changed", none2: "This is the unchanged case. Go back and choose a step to see the two side by side.", plans: "Plans written as “when this happens, I do that” are carried out more often than goals alone. Pooled over 94 tests the effect is medium to large: ",
    chk: "Checked against what happened", hidden: "This one is settled. Look around first, then see the outcome.", mineChk: "This has not happened yet, so nobody has checked it. Come back on the day and compare. That is how you learn whether the mirror is any good.",
    score: `The roads come from Qwen4 before any training of ours. On ${CHECKED.n} settled public events it leaned the right way on ${CHECKED.right}, with an error score of ${CHECKED.brier}: it does not beat a coin yet (0.250, lower is better).`, by: "How the score works: ", train: "People taught to look at similar cases and to keep score forecast better: ",
    side: "Beside it", sideNote: "Not part of the sum. The sign itself adds no number. The chance moves when you act on what it points at.", point: "It points at", best: "The most useful step in the model moves", same: "Both point at the same thing. With six things that happens by luck too, so it proves nothing.", differ: "They point at different things. Go with the chain. The sign only asks you to look twice.", noBest: "No step helps clearly in the model.", empty: "You have not asked for a sign.", ask: "Ask for a sign",
  };
  const head = (kind, text) => el("h2", "", el("small", kind, c.kind[kind]), text), cite = (text, ...papers) => el("p", "note cite", text, ...papers.flatMap((k, i) => [i ? (zh ? "、" : ", ") : null, link(PAPERS[k])]));
  const step = (kind, text, ...kids) => el("li", kind, head(kind, text), ...kids), bar = (name, p) => { const i = el("i"); i.style.width = pct(p); return el("div", "two", el("span", "", name), el("div", "", i), el("b", "", pct(p))); };
  // 1 facts, 2 the past
  const news = q.news || [], looked = day.looked, known = [...news, ...(looked ? looked.facts : [])], r = personal() ? rates?.[q.id] : { rate: PAST.rate, class: c.pubClass, fact: c.pub }, base = r && (r.rate !== null || say(r.fact)) ? r : null;
  const past = !base ? [el("p", "event", personal() && !rates && !q.mine ? "…" : c.none)] : [
    base.rate !== null ? el("p", "rate", el("b", "", pct(base.rate)), " ", say(base.class)) : null, el("p", "event", say(base.fact)), base.differs ? el("p", "note", say(base.differs)) : null,
    base.url ? el("p", "note cite", link([base.source, base.url])) : null, base.rate !== null ? el("p", "event", c.gap(Math.round(before * 100), Math.round(base.rate * 100))) : null];
  // 3 the roads
  const legs = []; let list = tree, plain = day.trees[0], how = change ? day.effects[change] : null, p = 1; const ps = [];
  trail.forEach((k, level) => {
    const w = list[k], here = list, was = plain;
    legs.push(el("div", "leg", el("time", "", when(day.days[level + 1])), how && how.reach !== "none" ? el("p", `ripple ${how.reach}`, el("b", "", t().reach[how.reach]), " ", say(how.link)) : null,
      el("div", "picks", ...here.map((x, i) => { const b = button("if", () => { trail = [...trail.slice(0, level), i]; for (let l = here[i].next; l; l = l[trail.at(-1)].next) trail.push(likeliest(l)); chain(); $("words").querySelectorAll(".picks")[level].children[i].focus({ preventScroll: true }); }, say(x.label), el("b", "", pct(x.p)), change && pct(x.p) !== pct(was[i].p) ? el("s", "", c.was(pct(was[i].p))) : null); b.setAttribute("aria-pressed", i === k); return b; })),
      el("p", "event", el("em", "", c.because), " ", say(w.because)), el("p", "note", say(w.event)), looked && w.news.some(n => known[n - 1]) ? el("p", "note cite", c.basis, " ", ...w.news.filter(n => known[n - 1]).flatMap(n => [`[${n}] `, known[n - 1].url ? link([known[n - 1].title || new URL(known[n - 1].url).hostname, known[n - 1].url]) : say(known[n - 1].text).slice(0, 40), " "])) : null));
    p *= w.p; ps.push(pct(w.p)); how = w.effect; plain = plain[k].next; list = w.next;
  });
  let last = tree, leaf; trail.forEach(k => { leaf = last[k]; last = leaf.next; });
  let roads = 0; const count = l => l.forEach(w => (w.next ? count(w.next) : (roads += +w.yes))); count(tree);
  // the sign, beside
  const best = ranked()[0], where = omen && say(day.things[omen.thing].name);
  const side = el("aside", "beside", el("h2", "", c.side), el("p", "note", c.sideNote), ...(omen ? [
    omen.rite ? el("p", "", `${say(omen.rite.name)}${zh ? "：" : ": "}${say(omen.rite.how)}`) : null, el("p", "sign", say(omen.own ? day.things[omen.thing].name : omen.name)), omen.own ? null : el("p", "note", say(omen.sense)),
    el("p", "", `${c.point}${zh ? "：" : ": "}`, el("b", "", where)), el("p", "", best.by < 2 ? c.noBest : `${c.best}${zh ? "：" : ": "}`, best.by < 2 ? null : el("b", "", say(day.things[best.i - 1].name))), best.by < 2 ? null : el("p", "note", best.i - 1 === omen.thing ? c.same : c.differ)]
    : [el("p", "", c.empty), q.mine ? null : button("plain", () => { change = 0; foresee(); focus(); }, c.ask)]).filter(Boolean));
  show("chain", title("h1", c.h), el("p", "event", c.lead), el("div", "proof2", el("ol", "links",
    step(q.mine ? "model" : "fact", q.mine ? c.told : c.facts, el("ul", "facts", ...day.state.map(s => el("li", "", el("b", "", say(s.name)), " ", say(s.now)))), ...news.slice(0, 3).map(n => el("p", "note cite", `${when(n.date)}${zh ? "，" : ", "}${say(n.text).slice(0, 160)} `, n.url ? link([new URL(n.url).hostname.replace(/^www\./, ""), n.url]) : null))),
    q.behind?.length ? step("guess", t().why.chain2, el("p", "note", t().why.chain2Note), el("ul", "facts", ...q.behind.map(x => el("li", "", el("b", "", say(x.really)), el("p", "note", x.chain.map(c => bare(say(c))).join(zh ? "；" : "; ") + (zh ? "。" : ".")), el("p", "note", t().why.you, Number.isInteger(x.said) ? say(x.answers[x.said].label) : t().why.none, zh ? "。" : ". ", t().why.guess, say(x.check)))))) : null,
    looked ? step("looked", c.looked, el("p", "note", c.lookedNote(looked.engine, looked.before)), el("ul", "facts", ...looked.asked.map((x, i) => {
      const got = looked.facts.map((f, k) => [f, news.length + k + 1]).filter(([f]) => f.factor === i);
      return el("li", "", el("b", "", say(x.factor)), " ", el("span", "note", `「${x.query}」`), ...(got.length ? got.map(([f, n]) => el("p", "", `[${n}] ${say(f.text)} `, link([f.title, f.url]))) : [el("p", "note", c.none3)]), x.dropped ? el("p", "note", c.threw(x.dropped)) : null);
    }))) : null,
    step("past", c.past, ...past.filter(Boolean), cite(c.why, "outside")),
    step("model", c.roll, el("p", "note", c.pick), ...legs),
    step("sum", c.calc, el("p", "event", c.one(ps.join(" × "), p < .005 ? "<1%" : pct(p), ending(leaf.yes))), el("p", "event", c.all(roads, ending(true), pct(now)))),
    step("sum", c.cmp, ...(change ? [bar(c.still, before), bar(c.did, now), cite(c.cmpNote, "cause"), personal() ? cite(c.plans, "steps") : null] : [el("p", "event", c.none2)]).filter(Boolean)),
    step("check", c.chk, el("p", "event", personal() ? c.mineChk : c.hidden), el("p", "note", c.score), cite(c.by, "brier"), cite(c.train, "training"))), side),
    el("div", "pair", button("go", () => { const to = back; back = null; path = []; if (to === plan && change) picked = change; to(); focus(); $("words").scrollTop = 0; }, c.back)));
  $("words").scrollTop = mine ? top : 0;
}
function calendar() {
  const q = questions[at];
  save(q.id, [...day.watch.map((x, i) => [day.days[i + 1], say(q.ask), `${t().still} ${say(x.sign)}\n${t().not} ${say(x.otherwise)}`]), [q.closes, say(q.ask), say(q.text)]]);
}
function save(id, list) {  // [date, name, text]: a file that any calendar can open
  const esc = x => x.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n"), bare = d => d.replaceAll("-", ""), stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
  const event = ([d, name, text]) => ["BEGIN:VEVENT", `UID:${bare(d)}-${id}@tomorrow-mirror`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${bare(d)}`, `SUMMARY:${esc(name)}`, `DESCRIPTION:${esc(text)}`, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(name)}`, "TRIGGER:PT9H", "END:VALARM", "END:VEVENT"];
  const all = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Tomorrow Mirror//EN", ...list.flatMap(event), "END:VCALENDAR"];
  const fold = l => (l.match(/[^]{1,24}/gu) || [""]).join("\r\n ");  // no line over 75 bytes
  const a = Object.assign(el("a"), { href: URL.createObjectURL(new Blob([all.map(fold).join("\r\n") + "\r\n"], { type: "text/calendar" })), download: `${id}.ics` });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const onward = () => (personal() ? plan() : bend());

// ---- 兆: a sign from an old tradition. It points at one of the six things and never touches a chance.
// King Wen's number of a hexagram: row = lower trigram, column = upper trigram, both read from the bottom line up, unbroken = 1.
const KING = { 111: [1, 34, 5, 26, 11, 9, 14, 43], 100: [25, 51, 3, 27, 24, 42, 21, 17], "010": [6, 40, 29, 4, 7, 59, 64, 47], "001": [33, 62, 39, 52, 15, 53, 56, 31], "000": [12, 16, 8, 23, 2, 20, 35, 45], "011": [44, 32, 48, 18, 46, 57, 50, 28], 101: [13, 55, 63, 22, 36, 37, 30, 49], 110: [10, 54, 60, 41, 19, 61, 38, 58] };
const UPPER = ["111", "100", "010", "001", "000", "011", "101", "110"];
const hexagram = lines => `h${String(KING[lines.slice(0, 3).join("")][UPPER.indexOf(lines.slice(3).join(""))]).padStart(2, "0")}`;
const linesOf = id => { for (const low in KING) { const i = KING[low].indexOf(+id.slice(1)); if (i >= 0) return [...low, ...UPPER[i]].map(Number); } };
const figure = lines => el("div", "hexagram", ...lines.map(l => el("i", l ? "whole" : "split")).reverse());
const any = list => list[Math.floor(Math.random() * list.length)];

const rites = then => el("div", "signs", ...Rites.groups.map((name, i) => el("div", "tradition", el("h2", "", say(name)), ...Rites.list.filter(r => r.group === i).map(r => button("sign", () => then(r), el("strong", "", say(r.name)), el("small", "", say(r.act)))))));
function foresee() { rating = null; omen = null;
  if (omen) return told();
  riteLine = ""; fetchOmens().catch(() => {});
  show("omen", title("h1", t().omen), el("p", "note", t().omenNote), rites(perform),
    el("div", "pair", button("plain", () => perform(any(Rites.list)), t().ways), button("plain", onward, t().noSign)));
  $("stage").dataset.part = "choose"; focus();
}
const readings = {};
const signs = () => symbols ||= fetch("data/symbols.json").then(r => r.json()).catch(e => { symbols = null; throw e; });
const ownOmens = async () => {  // nobody has read the signs for a matter that is minutes old: the sense of the sign is known, and its number picks the thing to look at
  const all = await signs(), things = day.things;
  return [all, Object.fromEntries(Object.entries(all).map(([id, x]) => {
    const thing = [...id].reduce((n, c) => (n * 31 + c.charCodeAt()) % 9973, 7) % things.length, y = things[thing];
    return [id, { thing, zh: `签的意思是：${bare(x.sense.zh)}。放到你这件事上，就看看「${bare(y.name.zh)}」，推演里它现在是：${bare(y.now.zh)}。这一点，你自己核对过吗？`,
      en: `The sign means: ${bare(x.sense.en)}. In your matter, look at “${bare(y.name.en)}”. The run takes it to be: ${bare(y.now.en)}. Have you checked that yourself?` }];
  }))];
};
const fetchOmens = () => questions[at].mine ? ownOmens() : readings[at] ||= Promise.all([symbols ||= fetch("data/symbols.json").then(r => r.json()), fetch(`data/omens/${at}.json`).then(r => r.json())]).catch(e => { delete readings[at]; symbols = null; throw e; });
async function perform(rite) { rite0 = rating = rite; omen = null;  // the visitor does it with their own hand, and it ends in a sign
  const line = el("p", "line", say(rite.how)), hint = x => { line.textContent = say(x); riteLine = say(x); tell(); };
  line.setAttribute("aria-live", "polite"); riteLine = say(rite.how);
  const back = button("plain", foresee, t().rites), old = el("p", "note", say(rite.old));
  if (rite.write) {
    const box = el("input", "own"), form = el("form", "write", box, el("button", "go", t().count)); box.maxLength = 200; box.placeholder = t().write; box.setAttribute("aria-label", t().write);
    form.onsubmit = async e => {
      e.preventDefault(); const mine = turn, got = rite.count(box.value); if (!got) return hint({ zh: T.zh.few, en: T.en.few });
      box.disabled = true; const { n, lines } = got; hint({ zh: `一共 ${n} 个字：上卦 ${Math.floor(n / 2)}，下卦 ${Math.ceil(n / 2)}。`, en: `${n} words: ${Math.floor(n / 2)} above, ${Math.ceil(n / 2)} below.` });
      form.after(figure(lines)); await wait(2200); if (mine === turn && view === "omen" && box.isConnected) seal(hexagram(lines));
    };
    show("omen", title("h1", say(rite.name)), line, form, old, back); $("stage").dataset.part = "rite"; return box.focus({ preventScroll: true });
  }
  if (rite.ask) return quiz(rite, line, old, back);
  const picks = el("div", "picks"), choose = list => new Promise(done => { picks.replaceChildren(...list.map((x, i) => button("pick", () => { picks.replaceChildren(); done(i); }, say(x)))); });
  const { table: board, sign } = Rites.begin(rite, lang === "zh", hint, { choose, things: day.things.map(x => say(x.name)) });
  show("omen", title("h1", say(rite.name)), line, board.canvas, picks, old, back);
  table = board; $("stage").dataset.part = "rite"; board.canvas.focus({ preventScroll: true });
  const got = await sign; if (table === board) got.thing >= 0 ? point(rite, got) : seal(got.lines ? hexagram(got.lines) : got);  // a rite that was left never ends
}
function quiz(rite, line, old, back) {  // one pair of statements at a time, four steps from one side to the other
  const given = [], left = el("strong"), right = el("strong"), count = el("p", "note"), n = lang === "zh" ? 0 : 2;
  const next = () => { const q = rite.ask[given.length]; if (!q) { const r = rite.score(given); return seal(r.id, r.bars); } left.textContent = q[n]; right.textContent = q[n + 1]; count.textContent = `${given.length + 1} / ${rite.ask.length}`; };
  const steps = [-2, -1, 1, 2].map((v, i) => { const b = button(`step step${i}`, () => { given.push(v); next(); }); b.setAttribute("aria-label", [`${t().very}`, `${t().bit}`, `${t().bit}`, `${t().very}`][i]); return b; });
  const card = el("div", "quiz", left, el("div", "scale", ...steps), right); left.id = "side0"; right.id = "side1"; steps.forEach((b, i) => b.setAttribute("aria-describedby", `side${i >> 1}`));
  show("omen", title("h1", say(rite.name)), line, card, count, old, back); $("stage").dataset.part = "rite"; next(); steps[0].focus({ preventScroll: true });
}
const both = f => ({ zh: f("zh"), en: f("en") });
function point(rite, got) {  // rites that answer with one of the six things themselves
  const x = day.things[got.thing].name; omen = { id: rite.id, own: true, rite, thing: got.thing, name: rite.name, text: { zh: "", en: "" }, reading: both(l => rite.answer[l](x[l], got.with)) }; told();
}
async function seal(id, bars) {
  const mine = turn;
  try { const [all, here] = await fetchOmens(); if (mine !== turn) return; omen = { id, bars, rite: rite0, ...all[id], thing: here[id].thing, reading: here[id] }; told(); } catch { if (mine === turn) onward(); }
}
const bare = s => s.trim().replace(/[。.；;]+$/, "");  // so that a mark is never set twice
function unpicked() {  // the sign first, then the worldly reasons it can seem right, then the causes behind this very matter
  const why = omen.rite && Rites.why[omen.rite.id], c = questions[at].behind?.[0]; if (!why) return [];
  return [el("section", "unpick", el("p", "", say(why)), c ? el("p", "", t().unpickOwn, el("b", "", bare(say(c.really))), lang === "zh" ? "。" : ".") : null, el("p", "note", t().unpickNote))];
}
function told() {
  rating = null; const k = omen.thing + 1, had = chance(day.trees[0]), then = chance(day.trees[k]), fx = day.effects[k], c = x => el("dd", "", pct(x));
  const story = /^[a-z]{2}\d/.test(omen.id);
  show("omen", el("p", "date", t().drawn), el("div", "drawn", /^h\d/.test(omen.id) ? figure(linesOf(omen.id)) : omen.own ? null : Rites.sigil(omen.id, omen.name.zh), title("h1", say(omen.own ? day.things[omen.thing].name : omen.name))), omen.own ? null : el("p", "old", say(omen.text)), omen.bars ? el("div", "bars", ...omen.bars.flatMap(([a, b, v]) => { const dot = el("i"); dot.style.left = `${v * 100}%`; return [el("span", "", a.zh ? say(a) : a), el("b", "", dot), el("span", "", b.zh ? say(b) : b)]; })) : null,
    el("p", "event", say(omen.reading)), el("section", "branch", el("h2", "", t().branch), el("p", "", t().sees(say(day.things[omen.thing].name), bare(say(day.actions[omen.thing].label)))),
      el("dl", "said", el("div", "", el("dt", "", t().unseen), c(had)), el("div", then !== had ? "near" : "", el("dt", "", t().seen2), c(then))), fx ? el("p", "", say(fx.link)) : null, el("p", "note", t().branchNote)),
    el("div", "pair", button("go", () => { if (personal()) { picked = k; return plan(); } change = k; path = []; world?.tree(day.trees[k]); walkIn(); }, t().takeIt), button("plain", () => { picked = 0; onward(); }, t().leaveIt)),
    el("details", "", el("summary", "", t().unpick), ...unpicked(), story ? el("p", "note", t().from(say(omen.sense))) : null), el("div", "pair", button("plain", () => openChain(told, 0), lang === "zh" ? "科学依据在哪里" : "Where is the science?"), button("plain", () => { omen = null; foresee(); }, t().rites)));
  focus();
}

// ---- 改: one small change, from the six that are ready or in the visitor's own words
function bend() {
  const first = !path.length, box = el("input", "own"), told = el("p", "note"); box.maxLength = 200; box.placeholder = t().ownHint; box.setAttribute("aria-label", t().own);
  const things = day.things.map((x, i) => {
    const b = button(`thing${omen?.thing === i ? " pointed" : ""}`, () => { change = i + 1; world?.tree(day.trees[change]); walkIn(); }, el("small", "", say(x.name)), el("strong", "", say(day.actions[i].label)), omen?.thing === i ? el("em", "", t().sign(say(omen.name))) : null);
    return b;
  });
  const form = el("form", "write", box, Object.assign(el("button", "go", t().send), { type: "submit" }));
  form.onsubmit = async e => { e.preventDefault(); if (!box.value.trim() || form.inert) return; form.inert = true; told.textContent = t().weigh; const no = await follow(box.value.trim()); if (!form.isConnected) return; form.inert = false; if (no) { told.textContent = no; box.focus(); } };
  show("bend", title("h1", first ? t().bend : t().bendHere), first ? el("p", "note", t().bendNote) : el("p", "event", say(walked().at(-1).event)), first ? el("div", "things", ...things) : null,
    live && !questions[at].mine ? el("p", "ask", t().own) : null, live && !questions[at].mine ? form : first ? el("p", "note", t().ownOff) : null, live ? told : null, button("plain", first ? walkIn : fork, first ? t().keep : t().go));
  focus();
}
async function walkIn() { const mine = turn; if (path.length) return fork(); show("walk"); await world?.enter(); if (mine === turn) fork(); }

// The visitor's own change is followed by the model while they walk. Its world starts as a copy and is overwritten fork by fork.
let stream = null, steps = [];
function stopLive() { stream?.abort(); stream = null; steps = []; }
async function follow(text) {  // resolves to nothing once the change is taken, or to the reason why it is not
  stopLive(); const mine = turn, from = [...path], number = at, d = day, ctl = stream = new AbortController();
  let judged, done = []; const verdict = new Promise(r => { judged = r; }), waits = [0, 1, 2].map(i => (i < from.length ? null : new Promise((ok, no) => { done[i] = { ok, no }; })));
  waits.forEach(w => w?.catch(() => {}));
  const take = part => {
    if (part.verdict) { if (part.verdict === "ok") { steps = waits; d.actions[6] = { label: part.label, text: part.event, why: part.why }; d.trees[7] = structuredClone(d.trees[0]); d.effects[7] = null; } return judged(part.verdict === "ok" ? "" : say(part.why)); }
    let nodes = [from.reduce((n, i) => n.next[i], { next: d.trees[7], root: true })];
    for (let k = from.length; k < part.step; k++) nodes = nodes.flatMap(n => n.next);
    part.forks.forEach((f, j) => { if (nodes[j].root) d.effects[7] = f.effect; else nodes[j].effect = f.effect; f.ways.forEach((w, k) => Object.assign(nodes[j].next[k], w)); });
    done[part.step].ok(); if (change === 7 && day === d) world?.tree(d.trees[7]);
  };
  (async () => {
    const r = await fetch("live", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: number, text, path: from }), signal: ctl.signal });
    if (!r.ok) throw new Error(r.status);
    for await (const part of lines(r)) take(part);
    throw new Error("cut short");  // harmless when everything has arrived
  })().catch(e => { judged(t().ownFail); done.forEach(x => x?.no(e)); });
  const no = await verdict; if (no) return no;
  if (mine !== turn || ctl.signal.aborted) return "";
  change = 7; world?.tree(d.trees[7]); walkIn(); return "";
}
async function arrived(level) {  // wait for the ripple; false if it never gets here
  if (change !== 7 || !steps[level]) return true;
  const slow = setTimeout(() => show("walk", el("p", "event", say(day.actions[6].why)), el("p", "note", t().grow)), 300);
  try { await steps[level]; return true; } catch { return false; } finally { clearTimeout(slow); }
}

async function fork() {
  const mine = turn; const came = await arrived(path.length); if (mine !== turn) return;
  if (!came) { change = 0; world?.tree(day.trees[0]); }
  const list = ways(), plain = unchanged(), e = change ? effect() : null, level = path.length, first = path.reduce((b, i) => (b + i) * 3, 0), last = walked().at(-1);
  world?.pick(level - 1, first / 3);
  const go = i => step(i), luck = () => { let u = Math.random(), i = 0; while (i < 2 && (u -= list[i].p) > 0) i++; go(i); };
  show("fork", came ? null : el("p", "note", t().ownFail), e ? el("p", `ripple ${e.reach}`, el("b", "", t().reach[e.reach]), " ", say(e.link)) : last && el("p", "event", say(last.event)), title("h2", t().next(when(day.days[level + 1]))),
    el("div", "ways", ...list.map((w, i) => {
      const b = button("way", () => go(i), el("span", "", say(w.label)), el("small", "", t().likely(pct(w.p)), change && pct(w.p) !== pct(plain[i].p) ? el("s", "", t().was(pct(plain[i].p))) : null)), side = w.next ? chance(w.next) : +w.yes;
      b.style.setProperty("--lean", pct(side));
      b.onpointerenter = b.onfocus = () => world?.hover(level, first, i);
      b.onpointerleave = b.onblur = () => world?.hover(level, first, null);
      return b;
    })), footsteps(), el("div", "pair", button("plain", luck, t().self), !change && !questions[at].mine && (live && level || !level) ? button("plain", bend, t().bendHere) : null));
  $("chances").replaceChildren(...list.map(w => el("b", "", pct(w.p))));
  if (aloud) list.forEach(w => clip(toldOf(w)));  // so that she can go on without a pause
  focus();
}
async function step(i) {
  const level = path.length, road = path.reduce((b, k) => (b + k) * 3, 0) + i, w = ways()[i], mine = turn;
  path.push(i); world?.pick(level, road);
  show("walk", el("p", "event", say(w.event)));
  await Promise.all([world?.walk(level, road), wait(3400), spoken]);
  if (mine === turn) level < 2 ? fork() : arrived(2).then(() => mine === turn && end());
}
function end() {
  const w = walked().at(-1);
  show("end", el("p", "date", `${when(day.days[3], true)}`), title("h1", say(w.outcome || w.label), w.yes ? "yes" : "no"), el("p", "event", say(w.event)),
    el("p", "note", `${t().seen}${lang === "zh" ? "：" : ": "}${ending(w.yes)}`), footsteps(), button("go", rise, t().rise));
  focus();
}
function rise() { world?.rise(path.length === 3 ? world.leafRoad(...path) : []); above(); focus(); }
function above() {
  const p = chance(day.trees[change]), before = chance(day.trees[0]), s = day.story, e = change ? day.effects[change] : null;
  const options = day.trees.map((tree, i) => {
    const a = day.actions[i - 1], by = Math.round(100 * chance(tree)) - Math.round(100 * before);
    const b = button("if", () => { if (change === i) return; change = i; path = []; world?.tree(tree); world?.rise([]); above(); $("words").querySelector("[aria-pressed=true]").focus({ preventScroll: true }); }, a ? say(a.label) : t().asWas, i ? el("b", by > 0 ? "up" : by < 0 ? "down" : "", by > 0 ? `+${by}` : by < 0 ? `−${-by}` : "0") : null);
    b.setAttribute("aria-pressed", i === change); return b;
  });
  show("above", title("h2", t().all(pct(p), ending(true))), el("p", "note", change ? t().moved(pct(before), pct(p)) : t().allNote), e ? el("p", `ripple ${e.reach}`, el("b", "", t().reach[e.reach]), " ", say(e.link)) : null, footsteps(),
    el("div", "ifs", el("p", "", personal() ? t().whatNow : t().what), ...options),
    el("div", "pair", personal() ? button("go", () => { picked = change <= 6 ? change : 0; plan(); }, t().toPlan) : button("go", reveal, t().reveal), button("plain", again, change ? t().into : t().again), button("plain", () => openChain(above, change), lang === "zh" ? "这个数是怎么来的" : "Where this number comes from")),
    el("details", "echo", el("summary", "", t().echo), el("p", "", el("strong", "", say(s.title)), " ", say(s.facts)), el("p", "", say(day.echo)), el("p", "note", `${say(s.source)} ${t().echoNote}`)));
}
async function again() { path = []; walkIn(); }
async function reveal() {
  const mine = turn, q = questions[at], yes = q.outcome === 1, had = change; road = path.length === 3 ? turning() : road; change = 0; path = [];
  show("walk"); if (had) world?.tree(day.trees[0]);
  judged.has(at) || judged.set(at, guess === yes);
  world?.dawn(yes); await wait(2200);
  if (mine === turn) { settled(had); focus(); }
}
let hadChange = 0, road = null;
function turning() {  // the step of the walked road that decided most
  const at = [chance(day.trees[change]), ...walked().map(w => (w.next ? chance(w.next) : +w.yes))].slice(0, 3);
  const i = at.length < 3 ? 0 : Math.abs(at[1] - at[0]) >= Math.abs(at[2] - at[1]) ? 0 : 1;
  return [day.days[i + 1], pct(at[i]), pct(at[i + 1])];
}
function settled(had = hadChange) {
  hadChange = had;
  const q = questions[at], yes = q.outcome === 1, ok = [...judged.values()].filter(Boolean).length;
  const row = (k, v, near) => el("div", near ? "near" : "", el("dt", "", k), el("dd", "", v)), good = p => (p > .5) === yes;
  const p = chance(day.trees[0]);
  show("real", el("p", "date", t().real(when(q.resolved, true))), title("h1", ending(yes), yes ? "yes" : "no"),
    el("p", "event", `${guess === yes ? t().right : t().wrong}${judged.size > 1 ? (lang === "zh" ? "" : " ") + t().tally(ok, judged.size) : ""}`),
    el("dl", "said", row(t().mirror, t().said(pct(p)), good(p)), row(t().model, t().said(pct(q.world)), good(q.world)), row(t().market, t().said(pct(q.market)), good(q.market))),
    road && road[1] !== road[2] ? el("p", "note", t().turn(when(road[0]), road[1], road[2])) : null,
    omen ? el("p", "note", t().back2(say(omen.name), say(day.things[omen.thing].name), pct(p), pct(chance(day.trees[omen.thing + 1])))) : null,
    el("p", "note", `${had ? t().changed + (lang === "zh" ? "" : " ") : ""}${t().only}`),
    el("div", "pair", button("go", () => { home(); mode = "play"; topic = 0; door(); focus(); }, t().another), button("plain", () => { turn++; change = 0; path = []; omen = null; world?.tree(day.trees[0]); world?.door(still ? 0 : 1); foresee(); }, t().straight2),
      button("plain", () => { $("proof").querySelector("details").open = true; $("proof").scrollIntoView({ behavior: still ? "auto" : "smooth" }); }, t().proof)));
}
function home() {
  turn++; stopLive(); mode = null; rating = null; path = []; change = 0; omen = null; chosen = null; road = null; day = null; door(); world?.door(still ? 0 : 1.6); focus();
  backdrop();
}
const backdrop = () => fetchDay(TOPICS[0][1][0]).then(d => { if (view === "door") world?.tree(d.trees[0], true); }).catch(() => {});

if (world) world.onframe = () => {  // keep each chance on its road
  const marks = $("chances").children; if (!marks.length || view !== "fork") return;
  const level = path.length, first = path.reduce((b, i) => (b + i) * 3, 0);
  [...marks].forEach((m, i) => { const [x, y] = world.at(level, first + i, .42); m.style.transform = `translate(${x}px, ${y}px) translate(-50%, -130%)`; });
};

page.names = () => {
  $("voice").textContent = t().voice; $("voice").setAttribute("aria-pressed", aloud); $("back").textContent = t().back1;
  $("mic").textContent = $("words").querySelector(".own") ? t().micType : t().mic; $("mic").hidden = !Ear || ["walk", "load", "build"].includes(view);
};
function page() {
  page.names();
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  document.querySelectorAll("[data-t]").forEach(e => { e.textContent = t()[e.dataset.t]; });
  $("lang").textContent = t().lang;
  if (!questions.length) return;
  $("results-note").textContent = say(results.note);
  const top = Math.max(...results.rows.map(r => r.brier));
  $("results").replaceChildren(...results.rows.map(r => {
    const bar = el("div", "bar"); bar.style.width = `${100 * r.brier / top}%`;
    return el("div", `row ${r.kind || ""}`, el("span", "", say(r.name)), el("div", "track", bar), el("b", "", r.brier.toFixed(3)));
  }));
  ({ door, why: redraw, ask, omen: foresee, plan, chain, bend, fork, end, above, real: settled }[view] || (() => {}))();
}
$("lang").onclick = () => { if (view === "walk") return; hush(); lang = lang === "zh" ? "en" : "zh"; page(); };
$("home").onclick = home; $("back").onclick = goBack;

world?.door(0);
page();
Promise.all(["data/questions.json", "data/results.json", "data/plans.json"].map(u => fetch(u).then(r => r.json()))).then(([q, r, more]) => {
  questions = [...q, ...more]; results = r; more.forEach((x, i) => { plans[x.id] = q.length + i; DAYS[q.length + i] = x; }); recall(); page();
  fetch("live").then(r => r.ok && r.json()).then(r => { live = !!r?.live; speaks = !!r?.voice; canSpeak(); if (live && view === "door") door(); }).catch(() => {});
  fetch("voice/index.json").then(r => r.ok ? r.json() : []).then(r => { recorded = new Set(r); canSpeak(); }).catch(() => {});
  const asked = Number(new URLSearchParams(location.search).get("q"));
  if (asked >= 1 && asked <= questions.length) choose(asked - 1); else backdrop();
}).catch(() => { $("words").replaceChildren(el("p", "event", "The questions could not be loaded. Reload the page, or run python3 -m http.server inside docs/ if you opened the file directly.")); });

// Held upright, the keeper stands above the words: she takes the room they leave, and steps out when there is too little.
function room() {
  const words = $("words"), first = words.firstElementChild; if (!first) return;
  const top = $("keeper").offsetTop, left = first.getBoundingClientRect().top + words.scrollTop - $("stage").getBoundingClientRect().top - top + 24;
  $("stage").style.setProperty("--room", `${Math.max(0, left)}px`); $("stage").classList.toggle("crowded", left < 150);
}
new MutationObserver(room).observe($("words"), { childList: true, subtree: true });
new ResizeObserver(room).observe($("words")); $("words").addEventListener("toggle", room, true); document.fonts?.ready.then(room);
