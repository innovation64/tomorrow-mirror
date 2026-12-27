---
license: apache-2.0
base_model: Qwen/Qwen3.5-4B
library_name: peft
tags: [forecasting, world-model, lora]
language: [en]
---

# Tomorrow Mirror world model

A LoRA adapter for [Qwen3.5-4B](https://huggingface.co/Qwen/Qwen3.5-4B) that reads a dated yes/no question, with any related news from the week before, and gives the probability that the answer is yes. The probability is read from the model's odds between "Yes" and "No"; it writes no text.

Three versions, trained with seeds 0, 1 and 2, are in the [release](https://github.com/innovation64/tomorrow-mirror/releases). `python3 -m mirror ask` uses seed 0.

## Use

```python
from mirror.weights import adapter
from mirror.world import WorldModel

model = WorldModel(adapter())            # downloads the adapter once and checks its SHA-256
p = model.probabilities([{"asked": "2026-12-27", "text": "Will ... happen by 31 March 2027?",
                          "closes": "2027-03-31", "news": []}])[0]
```

The prompt matters: use `mirror.prompts.world_model_messages` if you load the adapter yourself with PEFT.

## Training

- **Data:** 10,797 questions settled before July 2026: 2,681 from prediction markets and forecasting sites, the rest from statistics series. 259 of the market questions have related news.
- **Target:** the outcome for statistics questions. For market questions, 30% the outcome and 70% the market price on the day of the question. The price is never in the prompt.
- **Loss:** Brier score plus 0.5 times cross-entropy. Market questions count double, and their Yes and No groups carry equal total weight.
- **Settings:** LoRA rank 16, learning rate 1e-4, batch size 16, one epoch (674 steps), about 15 minutes on one RTX 5090.
- **Choice of settings:** made on training questions asked from April 2026 on, then all training questions were used for the released weights.

`train_log.json` beside the weights records every setting. The questions and news are described in the [data card](https://github.com/innovation64/tomorrow-mirror/blob/main/data/README.md).

## Results

Average Brier score on questions asked from July to December 2026, lower is better.

| Forecaster | 779 market questions | 2,626 statistics questions |
|---|---:|---:|
| Always 50% | 0.250 | 0.250 |
| How often such questions came true in the past | 0.280 | 0.231 |
| Qwen3.5-4B before tuning | 0.304 | 0.270 |
| **This model, seeds 0 / 1 / 2** | **0.239 / 0.242 / 0.238** | **0.207 / 0.205 / 0.203** |
| Market price | 0.136 | none |

The gain over the untuned model is clear. The lead over always saying 50% on market questions is not statistically clear, and withholding the news changes the score by less than 0.001.

## Limits

- It is far behind market prices.
- The test questions were asked on only 10 different days, so the intervals are rough.
- News covers major world events only. Most market questions have no related item.
- English only, yes/no only.
- Do not use it to trade, bet or make decisions that affect people.
