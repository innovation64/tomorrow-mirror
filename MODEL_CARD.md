---
license: apache-2.0
base_model: Qwen/Qwen3.8-27B
base_model_relation: adapter
library_name: peft
pipeline_tag: text-generation
tags: [forecasting, world-model, lora, calibration, prediction-markets]
language: [en]
datasets: [innovation64/Tomorrow-Mirror]
---

# Tomorrow-Mirror-27B

[Code](https://github.com/innovation64/tomorrow-mirror) | [Demo](https://innovation64.github.io/tomorrow-mirror/) | Dataset: [Hugging Face](https://huggingface.co/datasets/innovation64/Tomorrow-Mirror), [ModelScope](https://modelscope.cn/datasets/innovation64/Tomorrow-Mirror) | Paper: to follow on arXiv

A world model of real events: a LoRA adapter for [Qwen3.8-27B](https://huggingface.co/Qwen/Qwen3.8-27B) that reads a dated yes/no question, with any related news from the week before, and gives the probability that the answer is yes. The probability is read from the model's odds between "Yes" and "No"; it writes no text.

| Files | Training seed |
|---|---|
| top folder | 0, the default |
| `seed1/` | 1 |
| `seed2/` | 2 |

## Use

Needs an NVIDIA GPU with 64 GB or more, and `pip install torch transformers peft accelerate`.

```python
import torch
from peft import PeftModel
from transformers import AutoModelForCausalLM, AutoTokenizer

base, adapter = "Qwen/Qwen3.8-27B", "innovation64/Tomorrow-Mirror-27B"
tokenizer = AutoTokenizer.from_pretrained(base)
model = AutoModelForCausalLM.from_pretrained(base, dtype=torch.bfloat16, device_map="cuda")
model = PeftModel.from_pretrained(model, adapter).eval()      # subfolder="seed1" for another seed

system = ("You forecast real events. You know only what is written here and what was known on the given date. "
          "Answer with one word, Yes or No.")
user = """Today is 2026-12-27.
Question: Will ... happen by 31 March 2027?
Closes: 2027-03-31
Recent news:
[1] 2026-12-26 ...

Will the answer be Yes?"""

text = tokenizer.apply_chat_template(
    [{"role": "system", "content": system}, {"role": "user", "content": user}],
    tokenize=False, add_generation_prompt=True, enable_thinking=False)
inputs = tokenizer(text, add_special_tokens=False, return_tensors="pt").to(model.device)
yes, no = (tokenizer.encode(w, add_special_tokens=False)[0] for w in ("Yes", "No"))
with torch.no_grad():
    logits = model(**inputs).logits[0, -1].float()
print("Probability of Yes:", torch.sigmoid(logits[yes] - logits[no]).item())
```

Keep the prompt in this form; the model was trained on it. Leave out the news lines if there are none. From ModelScope, get both folders first with `modelscope.snapshot_download` and pass their paths. The [GitHub repository](https://github.com/innovation64/tomorrow-mirror) finds the news for you and adds the role agents.

## Training

- **Data:** 10,797 questions settled before July 2026: 2,681 from prediction markets and forecasting sites, the rest from statistics series. 259 of the market questions have related news.
- **Target:** the outcome for statistics questions. For market questions, 30% the outcome and 70% the market price on the day of the question. The price is never in the prompt.
- **Loss:** Brier score plus 0.5 times cross-entropy. Market questions count double, and their Yes and No groups carry equal total weight.
- **Settings:** LoRA rank 16, learning rate 1e-4, batch size 16, one epoch (674 steps), about 50 minutes on one H100.
- **Choice of settings:** made on training questions asked from April 2026 on, then all training questions were used for the released weights. They were chosen with an earlier, smaller base model and kept unchanged for this one.

`train_log.json` beside each adapter records every setting. The questions and news are described in the [data card](https://github.com/innovation64/tomorrow-mirror/blob/main/data/README.md).

## Results

Average Brier score on questions asked from 20 August to 1 December 2026, lower is better.

| Forecaster | 518 market questions | 1,884 statistics questions |
|---|---:|---:|
| Always 50% | 0.250 | 0.250 |
| How often past questions came true, one rate for all | 0.312 | 0.232 |
| The same, one rate for each kind of question | – | 0.226 |
| Qwen3.8-27B before tuning | 0.323 | 0.254 |
| **This model, seeds 0 / 1 / 2** | **0.255 / 0.258 / 0.260** | **0.215 / 0.209 / 0.214** |
| Market price | 0.145 | none |

The gain over the untuned model is clear. On statistics questions the model beats one past rate for all questions by 0.019 [0.007, 0.035], but its lead over a past rate for each kind of question, 0.013 [−0.005, 0.026], is not certain. On market questions the model does not beat always saying 50%, and withholding the news changes the score by less than 0.001.

## Limits

- It is far behind market prices.
- The test questions were asked on only 7 different days, so the intervals are rough.
- News covers major world events only. Most market questions have no related item.
- English only, yes/no only.
- Do not use it to trade, bet or make decisions that affect people.

## Citation

```bibtex
@misc{tomorrowmirror2026,
  title  = {Tomorrow Mirror: A World Model of Real Events That Can Be Checked Against History},
  author = {{Tomorrow Mirror contributors}},
  year   = {2026},
  url    = {https://github.com/innovation64/tomorrow-mirror}
}
```
