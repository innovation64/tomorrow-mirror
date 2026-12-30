<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-white.svg"><img src="docs/images/logo.svg" alt="Tomorrow Mirror logo: a sun rising inside an oval mirror" width="130"></picture></p>

<h1 align="center">Tomorrow Mirror</h1>

<p align="center"><b>A world model of real events that you can check against history.</b><br>
Pick a past day. Show the model only what was known then. Ask what happens next. Score it against what did.</p>

<p align="center">
<a href="https://innovation64.github.io/tomorrow-mirror/">Play the demo</a> &nbsp;|&nbsp;
Model: <a href="https://huggingface.co/innovation64/Tomorrow-Mirror-27B">Hugging Face</a>, <a href="https://modelscope.cn/models/innovation64/Tomorrow-Mirror-27B">ModelScope</a> &nbsp;|&nbsp;
Dataset: <a href="https://huggingface.co/datasets/innovation64/Tomorrow-Mirror">Hugging Face</a>, <a href="https://modelscope.cn/datasets/innovation64/Tomorrow-Mirror">ModelScope</a> &nbsp;|&nbsp;
<a href="README.zh.md">中文</a>
</p>

<p align="center">
<a href="https://github.com/innovation64/tomorrow-mirror/actions/workflows/test.yml"><img src="https://github.com/innovation64/tomorrow-mirror/actions/workflows/test.yml/badge.svg" alt="Tests"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/code-Apache--2.0-blue" alt="Code licence: Apache 2.0"></a>
<a href="data/README.md"><img src="https://img.shields.io/badge/data-CC%20BY--SA%204.0-blue" alt="Data licence: CC BY-SA 4.0"></a>
</p>

<p align="center"><img src="docs/images/hero.jpg" alt="Four people in a library at dusk look into a tall gold mirror that shows branching paths" width="100%"></p>

<p align="center"><a href="https://innovation64.github.io/tomorrow-mirror/"><img src="docs/images/demo.gif" alt="The web demo: say what you are about to do, walk into the world the model builds, look ahead and rewrite it" width="100%"></a></p>

## Walk it before you live it

You have something with a date on it that you can only do once: a shop to open, an interview, a move. Say it in one sentence. The model builds that world on the spot, with its places, people and things, and you walk in.

- **Do something, in your own words.** The world answers, days pass, people react, money runs down. Other people carry on with their own business while you do.
- **Look ahead.** The model walks each choice eight times to the end and counts how often it works out.
- **Go back and choose differently.** Every moment is kept. Branch from any of them and compare.
- **Rewrite the world.** Say "a glowing tree grows at the door" and it stands there from then on.
- **Tell it what really happened,** and it goes on from there.
- **Leave with one step to take today.**

Your worlds are saved in your browser. A mirror number, with no phone or email, carries them to another device; they are encrypted before they leave yours.

### How the world works

The model proposes and the program decides. A world is a state: a few quantities, people who want something, unknown things that each have a chance and a day, and a date. For every act, the model writes what follows from it. The program then applies the changes within limits, draws the unknowns, moves the calendar and counts the walks.

| Design | Why |
|---|---|
| The world is computed one stretch at a time | Your next act can be anything, so no tree prepared in advance could hold it. |
| Unknowns are written down first and drawn by the program | The model cannot quietly let everything go your way. |
| People act on their own while you do | The world does not wait for you, and neither does the real one. |
| Looked-up facts count only if their words and numbers are on the page | A made-up fact would steer every later step. |
| The state travels signed in your browser, not on our server | You can go back to any moment, and nobody can alter a state on the way. |

The code is in [`scripts/sim.py`](scripts/sim.py), [`scripts/lookup.py`](scripts/lookup.py) and [`scripts/serve_live.py`](scripts/serve_live.py).

The counts come from the model's own walks. They are not real-world odds, and for personal matters they have not been tested against real outcomes. The live world runs on one server and may be offline at times. The [earlier demo](https://innovation64.github.io/tomorrow-mirror/classic.html), with public days whose outcomes are known, works without it.

## Why check it

Anyone can ask a language model about the future. The hard part is knowing whether to believe the answer. Tomorrow Mirror replays real questions from the day they were asked, with the news that was public that week, and keeps score.

The repository also holds the forecasting model, its data and its scores:

- **A world model with open weights.** [Tomorrow-Mirror-27B](MODEL_CARD.md) is Qwen3.8-27B tuned on 10,797 settled questions to give the probability of an event.
- **Four agents that argue.** A historian, an insider, a newsreader and a sceptic each give a chain of reasons, cite the news item behind each step, read each other, and revise.
- **A crowd that learns whom to trust.** It weighs each forecaster by its record on questions already settled at that moment.
- **A dataset.** [Described here](data/README.md): 13,199 real questions with dated news, market prices and outcomes.
- **A test you can play.** Guess how a real day ended, walk the roads, then see how you did against the mirror, our model and the market.

## Results

Average Brier score on questions the model had never seen, asked from 20 August to 1 December 2026. Lower is better.

| Forecaster | 518 market questions | 1,884 statistics questions |
|---|---:|---:|
| Always 50% | 0.250 | 0.250 |
| How often past questions came true, one rate for all | 0.312 | 0.232 |
| The same, one rate for each kind of question | – | 0.226 |
| Qwen3.8-27B before tuning | 0.323 | 0.254 |
| Four role agents, averaged | 0.303 | not run |
| Whole crowd: agents and world model | 0.264 | not run |
| **World model (ours)** | **0.258** | **0.213** |
| Market price | **0.145** | none |

World model and crowd figures are averages over three training runs; the runs differ by less than 0.01. Brackets below are 95% intervals.

**What works.** Tuning helps a lot: the score on market questions falls by 0.065 [0.043, 0.080]. On statistics questions, such as whether a stock or temperature will be higher by a date, the model beats one past rate for all questions by 0.019 [0.007, 0.035]. Against a past rate for each kind of question it is 0.013 ahead, and that lead is not certain [−0.005, 0.026].

**What does not work yet.**
- On market questions the model does not beat always saying 50%: it is 0.008 worse [0.034 worse to 0.028 better]. The market is far ahead.
- Each role agent alone scores worse than 50%, and reading each other made three of the four worse. Adding them to the crowd does not improve on the world model.
- News made no measurable difference. Only 36 of the 518 market questions had any related news.
- A bigger base model is not enough. Our first version, built on a 4B model, scored 0.256 and 0.219 on these same questions: the 27B model is better on statistics and no better on markets.

Closing the gap to the market price is the open challenge of this repository. Every forecast is in `results/`, so you can test an idea against these numbers with one command.

## Try it

**In the browser.** [Open the demo](https://innovation64.github.io/tomorrow-mirror/), or use the [second address](https://mirror.davenger.top/) if GitHub is slow for you. Nothing to install.

**Replay a small example.** Needs only Python 3.10 or later.

```bash
git clone https://github.com/innovation64/tomorrow-mirror && cd tomorrow-mirror
python3 -m mirror replay examples/toy.json
```

**Ask your own question.** The first run downloads the base model and the search model (about 57 GB together) and our weights (139 MB).

```bash
pip install -r requirements.txt
python3 -m mirror ask "Will ... happen by 31 March 2027?" --closes 2027-03-31
```

It fetches the past week's news, picks what is related, and prints a probability. The model has 27 billion parameters, so plan for an NVIDIA GPU with 64 GB or more. The browser demo and the small example above need no GPU.

**Add the agents.** They talk to any server with an OpenAI-style chat API:

```bash
python3 -m sglang.launch_server --model-path Qwen/Qwen3.8-27B --port 8000 --reasoning-parser qwen3
export MIRROR_API=http://127.0.0.1:8000/v1
python3 -m mirror ask "Will ... happen by 31 March 2027?" --closes 2027-03-31 --agents
```

For a hosted service, set `MIRROR_API`, `MIRROR_KEY` and `MIRROR_MODEL`. Add `MIRROR_PLAIN=1` if it rejects structured output.

**Run the live world yourself.** It needs a server with an OpenAI-style API that can keep to a JSON schema. The demo uses Qwen4-35B-A3B on vLLM. The model and the speaking voice share one 80 GB card, with the model started as `vllm serve … --engram-config '{"cpu_offload":true}' --gpu-memory-utilization 0.89 --max-num-seqs 32 --max-num-batched-tokens 4096 --max-model-len 24576`, which keeps its 41 GB look-up table in main memory. With six people playing at once a step takes about 14 seconds instead of 9 on two cards; for one person the two are close.

```bash
python3 scripts/serve_live.py --url http://127.0.0.1:8000/v1 --model MODEL    # then open http://127.0.0.1:8378
```

Search works without a key, through OpenAlex and Wikipedia. Set `TAVILY_API_KEY` to search the open web instead, and `MIRROR_KEY` if your model server asks for a key. For voice, start [`scripts/serve_voice.py`](scripts/serve_voice.py) and [`scripts/serve_ear.py`](scripts/serve_ear.py) and pass their addresses with `--voice` and `--ear`. The speaking voice needs a GPU; listening can run on the processor with `--device cpu`. Making your own event on the earlier demo page does not work yet, because its table of old stories is not published.

**Use the world model in Python.**

```python
from mirror.weights import adapter
from mirror.world import WorldModel

model = WorldModel(adapter())
print(model.probabilities([{
    "asked": "2026-12-27", "text": "Will ... happen by 31 March 2027?", "closes": "2027-03-31",
    "news": [{"date": "2026-12-26", "text": "..."}],
}]))
```

## The world in the mirror

| Part of the world model | In the mirror |
|---|---|
| State | what is known on the day, and three things that describe the situation |
| Action | one small thing you change, out of six |
| Transition | three ways the next stretch could go, each with a cause and a chance |
| Rollout | three stretches, so 27 roads from today to the date |
| Cause and effect | each change is followed through the same roads, and can act only through something it has already altered |
| Check | the ending of each road against what really happened |

This world is played by [Qwen4-35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B) as released. We have not trained it for this yet.

**How far to trust it.** On 36 past days, 33 of them in the demo, its Brier score is 0.255, and always saying 50% scores 0.250, so its chances are not yet better than a coin. The chances for personal plans have not been tested at all. Use it to find what could go wrong and what to ask about, not as odds. The results table above belongs to the separate forecasting model, Tomorrow-Mirror-27B.

### Where a number comes from

The page lays out six links and says what kind each one is: the facts today, how often similar things worked out in published figures, the model's steps, your change, what research says about acting on it, and the day to check. Where we found no reliable figures, it says so.

Beside this chain, never inside it, are 27 rites and tests people have used to face what is coming: tortoise shell, yarrow stalks, moon blocks, tarot, runes, Roman augury, palm lines, personality tests and more. You perform them by hand. They point at a part of the world to look at. They never change a chance, and they do not tell your fortune.

## How the forecasts are made

<p align="center"><img src="docs/images/story.jpg" alt="Four scenes: a morning desk with newspapers, four people arguing at a round table, a gold mirror showing branching paths, and a scale beside a calendar at sunrise" width="100%"></p>

1. **Go back to the day.** News comes from Wikipedia's current events pages, each in the version saved before the question was asked.
2. **Forecast.** The world model reads the date, the question and the news, and we read the probability from its odds between "Yes" and "No". The agents write their reasons, then revise after reading each other.
3. **Combine.** The crowd averages the forecasts, giving more weight to members that have done well so far.
4. **Score.** The outcome is revealed and every forecaster gets a Brier score: the squared gap between forecast and result. 0 is perfect, and always saying 50% scores 0.25.

Four rules keep the score honest:

- News must be older than the question. Loading a file that breaks this is an error.
- Test questions were asked from 20 August 2026 on: after the base model came out, and after every training question had been settled. This is also why we do not use the newer Qwen4: it came out after the last test question was asked, so it may already know some of the answers.
- No forecaster is ever shown a market price. During training, the world model's target on market questions is 30% the outcome and 70% the market price on the day of the question, because one outcome alone is a noisy lesson. On test questions the price is used only for comparison.
- Settings were chosen on part of the training period. An earlier version of this project used a smaller, older model and was scored on a test set that included these questions. We then moved to Qwen3.8 because it is newer and stronger, kept every training setting, and fixed the start date of the test set before scoring the new model.

[Design notes](docs/design.md) (Chinese) go into more detail.

## Reproduce it

```bash
python3 scripts/train_world_model.py --out weights/seed0 --seed 0 --balance --teacher 0.7 --epochs 1    # 50 minutes on one H100
python3 scripts/predict.py data/test.jsonl.gz results/world_seed0.json --adapter weights/seed0
MIRROR_API=http://127.0.0.1:8000/v1 python3 scripts/run_roles.py data/test.jsonl.gz results/roles.jsonl
python3 scripts/evaluate.py
```

Training needs a GPU with 80 GB. Install the two optional packages named in `requirements.txt` first, or it will be several times slower; the first run then spends some minutes compiling.

`evaluate.py` alone recomputes the results table from the forecasts saved in `results/`. To rebuild the dataset from its sources, see the notes at the top of `scripts/fetch_news.py` and `scripts/build_dataset.py`.

| Path | What is in it |
|---|---|
| `mirror/` | the library: news, world model, agents, crowd, scoring |
| `scripts/` | build data, train, predict, evaluate; the live world, its search and its voice |
| `data/` | the questions, [described here](data/README.md) |
| `results/` | every forecast behind the results table |
| `docs/` | the web demo and design notes |
| `tests/` | includes checks that no news item is newer than its question |

## Limits

- It is far behind market prices, as the results show.
- The test questions were asked on only 7 different days, so the intervals are rough.
- News covers major world events only. Most market questions have no related item.
- It answers yes/no questions only.
- The branching world in the demo is untrained and has not beaten a coin on past days. Only endings can be checked; the roads between are imagined.
- An agent's reasons are text written by a model. We check that the news it cites exists, not that the reasons are what drove its number.
- This is a research prototype. Do not use it to trade, bet or make decisions that affect people.

## Paper

A paper about this work will be made public on arXiv. The link will be added here when it is out.

## Contributing

New roles, news sources and languages are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md). Built for the Hackbridge × neXus AI Hackathon 2027, World Model track.

## Licence and thanks

Code and model weights: [Apache 2.0](LICENSE). Data: [CC BY-SA 4.0](data/README.md#licence). Questions come from [ForecastBench](https://www.forecastbench.org) and news from [Wikipedia](https://en.wikipedia.org/wiki/Portal:Current_events). The base model is [Qwen3.8](https://huggingface.co/Qwen/Qwen3.8-27B), and the world in the demo is played by [Qwen4](https://huggingface.co/Qwen/Qwen4-35B-A3B). Illustrations were made with ChatGPT.
