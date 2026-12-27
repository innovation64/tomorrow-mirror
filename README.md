<p align="center"><img src="docs/images/logo.svg" alt="Tomorrow Mirror logo: an oval gold mirror in which a path splits in two, one branch ending in a rising sun" width="130"></p>

<h1 align="center">Tomorrow Mirror</h1>

<p align="center"><b>A world model of real events that you can check against history.</b><br>
Pick a past day. Show the model only what was known then. Ask what happens next. Score it against what did.</p>

<p align="center">
<a href="https://innovation64.github.io/tomorrow-mirror/">Play the demo</a> &nbsp;|&nbsp;
<a href="https://github.com/innovation64/tomorrow-mirror/releases">Model weights</a> &nbsp;|&nbsp;
<a href="data/README.md">Data</a> &nbsp;|&nbsp;
<a href="README.zh.md">中文</a>
</p>

<p align="center">
<a href="https://github.com/innovation64/tomorrow-mirror/actions/workflows/test.yml"><img src="https://github.com/innovation64/tomorrow-mirror/actions/workflows/test.yml/badge.svg" alt="Tests"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/code-Apache--2.0-blue" alt="Code licence: Apache 2.0"></a>
<a href="data/README.md"><img src="https://img.shields.io/badge/data-CC%20BY--SA%204.0-blue" alt="Data licence: CC BY-SA 4.0"></a>
</p>

<p align="center"><img src="docs/images/hero.jpg" alt="Four people in a library at dusk look into a tall gold mirror that shows branching paths" width="100%"></p>

<p align="center"><a href="https://innovation64.github.io/tomorrow-mirror/"><img src="docs/images/demo.gif" alt="The web demo: read the news of 9 July 2026, set your forecast, see the agents' reasons, then the result and everyone's score" width="100%"></a></p>

Anyone can ask a language model about the future. The hard part is knowing whether to believe the answer. Tomorrow Mirror replays real questions from the day they were asked, with the news that was public that week, and keeps score.

This repository has everything needed to do that:

- **A world model with open weights.** Qwen3.5-4B tuned on 10,797 settled questions to give the probability of an event.
- **Four agents that argue.** A historian, an insider, a newsreader and a sceptic each give a chain of reasons, cite the news item behind each step, read each other, and revise.
- **A crowd that learns whom to trust.** It weighs each forecaster by its record on questions already settled at that moment.
- **A dataset.** 14,202 real questions with dated news, market prices and outcomes.
- **A game.** Make your own forecast in the browser, then see how you did against the agents and the market.

## Results

Average Brier score on questions the model had never seen, asked from July to December 2026. Lower is better.

| Forecaster | 779 market questions | 2,626 statistics questions |
|---|---:|---:|
| Always 50% | 0.250 | 0.250 |
| How often such questions came true in the past | 0.280 | 0.231 |
| Qwen3.5-4B before tuning | 0.304 | 0.270 |
| Four role agents, averaged | 0.275 | not run |
| Whole crowd: agents and world model | 0.247 | not run |
| **World model (ours)** | **0.240** | **0.205** |
| Market price | **0.136** | none |

World model and crowd figures are averages over three training runs; the runs differ by less than 0.01. Brackets below are 95% intervals.

**What works.** Tuning helps a lot: the score on market questions falls by 0.064 [0.041, 0.083]. On statistics questions, such as whether a stock or temperature will be higher by a date, the model beats the past rate by 0.026 [0.007, 0.046].

**What does not work yet.**
- On market questions the lead over always saying 50% is 0.010 [-0.012, 0.037], too small to be sure of. The market is far ahead.
- Each role agent alone scores worse than 50%, and reading each other made three of the four worse. Adding them to the crowd does not improve on the world model.
- News made no measurable difference. Only 82 of the 779 market questions had any related news.

**Being rerun.** In this first run the agents sometimes miscounted the days left before a deadline. The code now tells them the number. The agent and crowd figures above are from before that fix and will be replaced by the new run, better or worse.

Closing the gap to the market price is the open challenge of this repository. Every forecast is in `results/`, so you can test an idea against these numbers with one command.

## Try it

**In the browser.** [Open the demo](https://innovation64.github.io/tomorrow-mirror/). Nothing to install.

**Replay a small example.** Needs only Python 3.10 or later.

```bash
git clone https://github.com/innovation64/tomorrow-mirror && cd tomorrow-mirror
python3 -m mirror replay examples/toy.json
```

**Ask your own question.** The first run downloads the base model and the search model (about 10.5 GB together) and our weights (37 MB).

```bash
pip install -r requirements.txt
python3 -m mirror ask "Will ... happen by 31 March 2027?" --closes 2027-03-31
```

It fetches the past week's news, picks what is related, and prints a probability. An NVIDIA GPU with 12 GB or more is recommended. Without one it runs on the processor, much more slowly.

**Add the agents.** They talk to any server with an OpenAI-style chat API:

```bash
python3 -m sglang.launch_server --model-path Qwen/Qwen3.5-9B --port 8000 --reasoning-parser qwen3
export MIRROR_API=http://127.0.0.1:8000/v1
python3 -m mirror ask "Will ... happen by 31 March 2027?" --closes 2027-03-31 --agents
```

For a hosted service, set `MIRROR_API`, `MIRROR_KEY` and `MIRROR_MODEL`. Add `MIRROR_PLAIN=1` if it rejects structured output.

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

## How it works

<p align="center"><img src="docs/images/story.jpg" alt="Four scenes: a morning desk with newspapers, four people arguing at a round table, a gold mirror showing branching paths, and a scale beside a calendar at sunrise" width="100%"></p>

1. **Go back to the day.** News comes from Wikipedia's current events pages, each in the version saved before the question was asked.
2. **Forecast.** The world model reads the date, the question and the news, and we read the probability from its odds between "Yes" and "No". The agents write their reasons, then revise after reading each other.
3. **Combine.** The crowd averages the forecasts, giving more weight to members that have done well so far.
4. **Score.** The outcome is revealed and every forecaster gets a Brier score: the squared gap between forecast and result. 0 is perfect, and always saying 50% scores 0.25.

Four rules keep the score honest:

- News must be older than the question. Loading a file that breaks this is an error.
- Test questions were asked from July 2026 on: four months after the base model came out, and after every training question had been settled.
- No forecaster is ever shown a market price. During training, the world model's target on market questions is 30% the outcome and 70% the market price on the day of the question, because one outcome alone is a noisy lesson. On test questions the price is used only for comparison.
- Settings were chosen on part of the training period. The test questions played no part in any choice. The world model ran on them once; the agents are being run a second time, for the reason given under Results.

[Design notes](docs/design.md) (Chinese) go into more detail.

## Reproduce it

```bash
python3 scripts/train_world_model.py --out weights/seed0 --seed 0 --balance --teacher 0.7 --epochs 1    # 15 minutes on one RTX 5090
python3 scripts/predict.py data/test.jsonl.gz results/world_seed0.json --adapter weights/seed0
MIRROR_API=http://127.0.0.1:8000/v1 python3 scripts/run_roles.py data/test.jsonl.gz results/roles.jsonl
python3 scripts/evaluate.py
```

`evaluate.py` alone recomputes the results table from the forecasts saved in `results/`. To rebuild the dataset from its sources, see the notes at the top of `scripts/fetch_news.py` and `scripts/build_dataset.py`.

| Path | What is in it |
|---|---|
| `mirror/` | the library: news, world model, agents, crowd, scoring |
| `scripts/` | build data, train, predict, evaluate, build the demo |
| `data/` | the questions, [described here](data/README.md) |
| `results/` | every forecast behind the results table |
| `docs/` | the web demo and design notes |
| `tests/` | includes checks that no news item is newer than its question |

## Limits

- It is far behind market prices, as the results show.
- The test questions were asked on only 10 different days, so the intervals are rough.
- News covers major world events only. Most market questions have no related item.
- It answers yes/no questions only.
- An agent's reasons are text written by a model. We check that the news it cites exists, not that the reasons are what drove its number.
- This is a research prototype. Do not use it to trade, bet or make decisions that affect people.

## Paper

A paper about this work will be made public on arXiv. The link will be added here when it is out.

## Contributing

New roles, news sources and languages are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md). Built for the Hackbridge × neXus AI Hackathon 2027, World Model track.

## Licence and thanks

Code and model weights: [Apache 2.0](LICENSE). Data: [CC BY-SA 4.0](data/README.md#licence). Questions come from [ForecastBench](https://www.forecastbench.org) and news from [Wikipedia](https://en.wikipedia.org/wiki/Portal:Current_events). The base models are [Qwen3.5](https://huggingface.co/Qwen/Qwen3.5-9B). Illustrations were made with ChatGPT.
