# Contributing

Ideas, bug reports and pull requests are welcome, in English or Chinese.

```bash
git clone https://github.com/innovation64/tomorrow-mirror && cd tomorrow-mirror
python3 -m unittest discover tests     # needs nothing but Python 3.10+
```

Good places to start:

- **A new role.** Add an entry to `ROLES` in `mirror/roles.py`, run `scripts/run_roles.py`, and report the score with and without it.
- **A new news source.** It must be able to prove what was public on a given day. Return items with `date`, `text`, `url` and `topic`.
- **Another language** for the demo: the strings are at the top of `docs/play.js`.

## Modules

Everyone on the team owns one module and lands code in it. Start with the small first pull request; owners can swap. Open an issue before you change files of another module.

| Module | Files | Small first pull request | How it is checked |
|---|---|---|---|
| Demo | `docs/play.js`, `docs/space.js`, `docs/voice.js`; the earlier page is `docs/classic.html` with `docs/app.js`, `docs/team.js`, `docs/world.js` | Let a visitor combine two steps and see both gains side by side, each marked as computed on its own. | Walk through it at 390 px and 1280 px wide, in both languages. |
| Live world | `scripts/sim.py`, `scripts/lookup.py`, `scripts/serve_live.py`, `tests/test_sim.py` | Shorten the names of unknown things and correct quantities whose direction is the wrong way round, with a test for each. | The tests pass without a model. Three real openings in each language still make sense. |
| Evaluation | `scripts/evaluate.py`, `mirror/backtest.py`, `results/`, `tests/` | The error is already split by source. Split it by how far off the closing day is and by how sure the market was, to find where the 0.258 comes from. | The rows of each split, weighted by their number of questions, add up to the published total. |
| Data | `scripts/build_dataset.py`, `scripts/fetch_news.py`, `mirror/data.py`, `mirror/news.py` | A script that cuts one dated sequence of events in the middle: what was known before, what happened next. | A test fails if anything dated on or after the cut is on the "before" side. |
| Model | `mirror/world.py`, `mirror/agents.py`, `mirror/roles.py`, `scripts/train_world_model.py` | Pull the model's chances toward the past yes rate, with a strength chosen with `--until`, and report the score with and without it. | The strength is fixed before the test file is opened. Three seeds, reported even if nothing improves. |

Once a week, each owner writes three lines: what is done, what is stuck, what comes next.

Three rules keep the scores meaningful:

1. Nothing dated on or after the day of the question reaches a forecaster. `mirror/data.py` refuses files that break this.
2. The test file is for the final score only. Choose settings with `--until`, which holds out part of the training period.
3. Report results that did not improve, too.

中文提交同样欢迎。三条规矩：预测者看不到提问当天及之后的任何内容；测试集只用来算最终分数，不用来调参；没有提升的结果也如实报告。

### 模块分工

每个人负责一个模块，每个人都有代码提交，可以互换。先交一个小的合并请求；要改别人模块的文件，先开一个 issue 说一声。

| 模块 | 第一个小提交 | 怎么算做完 |
|---|---|---|
| 演示页面 `docs/` | 两步一起选，并排看到各自的增量，注明是分开算的 | 手机和电脑宽度、中英文各走一遍 |
| 实时世界 `scripts/sim.py`、`scripts/lookup.py`、`scripts/serve_live.py` | 把「说不准的事」的名字写短，纠正方向反了的数量，各配一个测试 | 不接模型测试也能过；中英文各真开三局，读起来合理 |
| 评测 `scripts/evaluate.py`、`mirror/backtest.py` | 误差已经按来源拆过，再按离截止日多远、市场有多笃定拆开，找出 0.258 错在哪 | 每种拆法各行按题数加权，等于公布的总分 |
| 数据 `scripts/build_dataset.py`、`mirror/data.py` | 把一串带日期的真实事件从中间切开：之前知道什么，之后发生什么 | 「之前」里混进切点当天或之后的内容，测试就报错 |
| 模型 `mirror/world.py`、`mirror/agents.py` | 把模型给的可能性往历史比例上拉一点，力度用 `--until` 选，报告拉和不拉的分数 | 先定力度再打开测试集；三个种子，没提升也照报 |

每周各写三行：做完了什么，卡在哪，下一步。
