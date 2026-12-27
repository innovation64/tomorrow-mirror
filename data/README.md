# Data

Also published on [Hugging Face](https://huggingface.co/datasets/innovation64/Tomorrow-Mirror) and [ModelScope](https://modelscope.cn/datasets/innovation64/Tomorrow-Mirror).

| File | Rows | Market questions | Asked |
|---|---|---|---|
| `train.jsonl.gz` | 10,797 | 2,681 | 2024-07-12 to 2026-06-11, all settled before 2026-07-01 |
| `test.jsonl.gz` | 2,402 | 518 | 2026-08-20 to 2026-12-01 |

One JSON object per line:

| Field | Meaning |
|---|---|
| `id`, `source`, `url` | where the question comes from |
| `asked` | the day the forecast is made; everything shown to a forecaster is older than this |
| `text`, `background`, `criteria`, `closes` | the question and how it is decided |
| `news` | up to five items from the seven days before `asked`, each with its date, text, link and similarity to the question |
| `market` | the market's or community's probability on `asked` (market questions only). For comparison; never shown to a forecaster |
| `reference` | the latest value of the series on `asked` (statistics questions only) |
| `resolved`, `outcome` | the settling date, and 1 for Yes or 0 for No |

## How it was made

- Questions, prices and outcomes come from [ForecastBench](https://github.com/forecastingresearch/forecastbench-datasets), commit `2d0276e`.
- News comes from Wikipedia's [Current events](https://en.wikipedia.org/wiki/Portal:Current_events) pages, each at the last revision saved before `asked`.
- Questions asked before 2026-07-01 but settled after it are left out of both files.
- A market question is kept only if its closing date has passed. Questions that settle early have usually settled Yes, so keeping those and dropping the ones still open would tilt the answers.
- In the test file each market question appears once, on the first day it was asked.

## Know before you use it

- **News is sparse.** Only 36 of the 518 test market questions have a related item. Wikipedia's page covers large world events, not sport fixtures or single companies.
- **One source is new in the test set.** 243 of the 518 test market questions come from Kalshi, which has none in training.
- **The share of Yes moved.** Among market questions it is 7 to 22% in every month up to January 2026 and mostly 27 to 46% after. Market prices moved with it, so the mix of questions changed, not the way they are settled.
- Early training questions were asked before the base model was released, so the base model may have read about their outcomes. Test questions were all asked after its release in mid-August 2026. The first version of this file started on 2026-07-09; when the project moved to a newer base model, questions asked before that model came out were dropped, before the new model had been scored on any of them.

## Licence

CC BY-SA 4.0. Questions © Forecasting Research Institute (ForecastBench), news text © Wikipedia contributors. Changes: selected, trimmed, joined and reformatted as described above.
