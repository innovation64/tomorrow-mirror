<p align="center"><img src="docs/images/logo.svg" alt="明日镜的标志：椭圆金镜里一条路分成两支，其中一支通向升起的太阳" width="130"></p>

<h1 align="center">明日镜 Tomorrow Mirror</h1>

<p align="center"><b>一个能用历史检验的真实事件世界模型。</b><br>
选一个过去的日子，只给它看当时知道的事，问它接下来会怎样，再拿真实结果打分。</p>

<p align="center">
<a href="https://innovation64.github.io/tomorrow-mirror/?lang=zh">玩一下演示</a> &nbsp;|&nbsp;
模型：<a href="https://huggingface.co/innovation64/Tomorrow-Mirror-27B">Hugging Face</a>、<a href="https://modelscope.cn/models/innovation64/Tomorrow-Mirror-27B">ModelScope</a> &nbsp;|&nbsp;
数据集：<a href="https://huggingface.co/datasets/innovation64/Tomorrow-Mirror">Hugging Face</a>、<a href="https://modelscope.cn/datasets/innovation64/Tomorrow-Mirror">ModelScope</a> &nbsp;|&nbsp;
<a href="README.md">English</a>
</p>

<p align="center"><img src="docs/images/hero.jpg" alt="黄昏的图书馆里，四个人望向一面金色的镜子，镜中有许多分岔的路" width="100%"></p>

<p align="center"><a href="https://innovation64.github.io/tomorrow-mirror/?lang=zh"><img src="docs/images/demo.gif" alt="网页演示：读 2026 年 10 月 29 日的新闻，给出预测，看智能体的理由，再看结果和各方得分" width="100%"></a></p>

谁都可以问语言模型未来会怎样，难的是知道该不该信。明日镜把真实的题目放回提问的那一天，只给当周公开的新闻，然后逐题记分。

这个仓库里有：

- **开放权重的世界模型。** [Tomorrow-Mirror-27B](MODEL_CARD.md) 是在 10,797 道已揭晓的题上训练的 Qwen3.8-27B，直接给出事件发生的概率。
- **四个会争论的智能体。** 历史学者、局内人、新闻记者、怀疑者各写一条因果链，每一步注明依据哪条新闻，读过彼此的理由后再修改判断。
- **会看成绩的群体。** 按每个成员在当时已揭晓题目上的表现分配权重。
- **一份数据集。** [说明在这里](data/README.md)：13,199 道真实题目，带日期的新闻、市场价格和真实结果。
- **一个小游戏。** 在浏览器里先写下你的预测，再看看你和智能体、市场谁更准。

## 结果

模型从未见过的题上的平均 Brier 分数，提问时间为 2026 年 8 月 20 日至 12 月 1 日。越低越好。

| 预测者 | 518 道市场题 | 1,884 道统计题 |
|---|---:|---:|
| 永远猜 50% | 0.250 | 0.250 |
| 过去题目的发生率，所有题用同一个数 | 0.312 | 0.232 |
| 过去题目的发生率，每类题各用一个数 | – | 0.226 |
| 训练前的 Qwen3.8-27B | 0.323 | 0.254 |
| 四个角色智能体平均 | 0.303 | 未运行 |
| 整个群体（智能体加世界模型） | 0.264 | 未运行 |
| **世界模型（我们的）** | **0.258** | **0.213** |
| 市场价格 | **0.145** | 无 |

世界模型和群体的数字是三次训练的平均，三次之间相差不到 0.01。下面方括号里是 95% 区间。

**已经做到的。** 训练很有用：市场题的分数降低了 0.065 [0.043, 0.080]。在统计题上（例如某只股票或某地气温到某天会不会更高），比所有题共用一个过去发生率好 0.019 [0.007, 0.035]；和每类题各自的过去发生率比，领先 0.013，但还不能确定真的更好 [−0.005, 0.026]。

**还没做到的。**
- 在市场题上，还没有超过永远猜 50%：差 0.008 [从差 0.034 到好 0.028]。市场价格遥遥领先。
- 每个角色智能体单独都不如猜 50%；互相讨论之后，四个里有三个反而更差。把它们加进群体，也没有超过世界模型自己。
- 新闻没有带来可测出的提升。518 道市场题里只有 36 道找得到相关新闻。
- 光换更大的基座还不够。我们的第一版用的是 4B 模型，在同样这些题上得 0.256 和 0.219：27B 模型在统计题上更好，在市场题上没有更好。

缩小与市场价格的差距，就是这个仓库留给大家的挑战。所有预测都在 `results/` 里，一条命令就能拿你的想法和这些数字比。

## 怎么用

**浏览器里玩。** [打开演示](https://innovation64.github.io/tomorrow-mirror/?lang=zh)，GitHub 打不开时用[国内地址](https://mirror.davenger.top/?lang=zh)，什么都不用装。

**回放一个小例子。** 只需要 Python 3.10 以上。

```bash
git clone https://github.com/innovation64/tomorrow-mirror && cd tomorrow-mirror
python3 -m mirror replay examples/toy.json
```

**问你自己的问题。** 第一次运行会下载基座模型和检索模型（共约 57 GB），以及我们的权重（139 MB）。题目请用英文。

```bash
pip install -r requirements.txt
python3 -m mirror ask "Will ... happen by 31 March 2027?" --closes 2027-03-31
```

它会抓取最近一周的新闻，挑出相关的几条，给出概率。模型有 270 亿参数，请准备 64 GB 以上显存的 NVIDIA 显卡。网页演示和上面的小例子不需要显卡。

**加上智能体。** 任何兼容 OpenAI 聊天接口的服务都可以：

```bash
python3 -m sglang.launch_server --model-path Qwen/Qwen3.8-27B --port 8000 --reasoning-parser qwen3
export MIRROR_API=http://127.0.0.1:8000/v1
python3 -m mirror ask "Will ... happen by 31 March 2027?" --closes 2027-03-31 --agents
```

用云端服务时设置 `MIRROR_API`、`MIRROR_KEY`、`MIRROR_MODEL`；如果对方不支持结构化输出，再加 `MIRROR_PLAIN=1`。

## 它是怎么做的

<p align="center"><img src="docs/images/story.jpg" alt="四幅画面：清晨书桌上的报纸，四个人围桌争论，镜中分岔的路，日出窗前的天平和日历" width="100%"></p>

1. **回到那一天。** 新闻来自维基百科“新闻动态”页面在提问之前保存的历史版本。
2. **各自预测。** 世界模型读日期、题目和新闻，概率取自它在 Yes 与 No 之间的倾向。智能体写出理由，互相读过之后再修改。
3. **汇总。** 群体取加权平均，过去更准的成员说话更有分量。
4. **揭晓打分。** 用 Brier 分数，也就是预测与结果之差的平方。0 分最好，永远猜 50% 得 0.25。

四条规矩让分数可信：

- 新闻必须早于题目，数据文件违反这一条会直接报错。
- 测试题从 2026 年 8 月 20 日开始提问，晚于基座模型的发布，也晚于所有训练题的揭晓日。没有用更新的千问 4 也是这个原因：它发布时测试题都已经提出，可能已经知道其中一些答案。
- 预测者从来看不到市场价格。训练时，世界模型在市场题上的学习目标由三成真实结果和七成提问当天的市场价格组成，因为单次结果的偶然性很大。在测试题上，价格只用来对照。
- 参数在训练时段内的一部分题上选定。项目的早期版本用的是更小、更旧的模型，它的测试题里包含现在这些题。后来换成千问 3.8 是因为它更新、更强；训练设置全部沿用，测试题的起始日期也在给新模型打分之前就定好了。

更多细节见[设计说明](docs/design.md)。

## 复现

```bash
python3 scripts/train_world_model.py --out weights/seed0 --seed 0 --balance --teacher 0.7 --epochs 1    # 一张 H100 约 50 分钟
python3 scripts/predict.py data/test.jsonl.gz results/world_seed0.json --adapter weights/seed0
MIRROR_API=http://127.0.0.1:8000/v1 python3 scripts/run_roles.py data/test.jsonl.gz results/roles.jsonl
python3 scripts/evaluate.py
```

训练需要 80 GB 显存的显卡。请先装上 `requirements.txt` 里注明的两个可选包，否则会慢好几倍；装好后第一次运行要花几分钟编译。

只运行 `evaluate.py`，就能用 `results/` 里保存的预测重新算出成绩表。

## 局限

- 和市场价格还有很大差距，见上面的结果。
- 测试题只来自 7 个提问日，所以区间是粗略的。
- 新闻只覆盖世界大事，多数市场题找不到相关新闻。
- 只能回答“是或否”的题。
- 智能体的理由是模型写出来的文字。我们能检查它引用的新闻确实存在，不能证明它的概率真是这样算出来的。
- 这是研究原型，请不要用它交易、下注，或做影响他人的决定。

## 论文

相关论文之后会在 arXiv 公开，届时在这里附上链接。

## 参与

欢迎新增角色、新闻来源和语言，见 [CONTRIBUTING.md](CONTRIBUTING.md)。本项目为 Hackbridge × neXus AI Hackathon 2027 世界模型赛道而做。

## 许可与致谢

代码和模型权重采用 [Apache 2.0](LICENSE)，数据采用 [CC BY-SA 4.0](data/README.md#licence)。题目来自 [ForecastBench](https://www.forecastbench.org)，新闻来自[维基百科](https://en.wikipedia.org/wiki/Portal:Current_events)，基座模型是 [Qwen3.8](https://huggingface.co/Qwen/Qwen3.8-27B)，插图由 ChatGPT 绘制。
