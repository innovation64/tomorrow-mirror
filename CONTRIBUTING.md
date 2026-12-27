# Contributing

Ideas, bug reports and pull requests are welcome, in English or Chinese.

```bash
git clone https://github.com/innovation64/tomorrow-mirror && cd tomorrow-mirror
python3 -m unittest discover tests     # needs nothing but Python 3.10+
```

Good places to start:

- **A new role.** Add an entry to `ROLES` in `mirror/roles.py`, run `scripts/run_roles.py`, and report the score with and without it.
- **A new news source.** It must be able to prove what was public on a given day. Return items with `date`, `text`, `url` and `topic`.
- **Another language** for the demo: the strings are at the top of `docs/app.js`.

Three rules keep the scores meaningful:

1. Nothing dated on or after the day of the question reaches a forecaster. `mirror/data.py` refuses files that break this.
2. The test file is for the final score only. Choose settings with `--until`, which holds out part of the training period.
3. Report results that did not improve, too.

中文提交同样欢迎。三条规矩：预测者看不到提问当天及之后的任何内容；测试集只用来算最终分数，不用来调参；没有提升的结果也如实报告。
