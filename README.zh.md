<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/logo-white.svg"><img src="docs/images/logo.svg" alt="明日镜的标志：椭圆镜里升起半轮太阳" width="130"></picture></p>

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

<p align="center"><a href="https://innovation64.github.io/tomorrow-mirror/?lang=zh"><img src="docs/images/demo.zh.gif" alt="网页演示：说出要做的事，走进模型造的世界，往后照一照，再改写它" width="100%"></a></p>

## 在它发生之前，先走一遍

你手上有件有日子、又只能做一次的事：店要开张，要去面试，要搬家。用一句话说出来，模型当场造出那个世界，地方、人和东西都在，你走进去。

- **用自己的话做一件事。** 世界会回应：日子往前走，人有反应，钱在变少。你忙的时候，别人也在忙他们的。
- **照一照后面。** 模型把每种做法各走八遍到底，数出成了几遍。
- **回到某一步，换个走法。** 每一刻都留着，从哪一刻都能分出另一条路来比。
- **改写世界。** 说一句「门口长出一棵发光的大树」，它从此就在那里。
- **告诉它现实里发生了什么，** 它从那里接着往下走。
- **走完带走一步今天就能做的事。**

走过的世界存在你的浏览器里。开一个镜号就能换设备接着走，不用手机号和邮箱，内容离开你的设备之前已经加密。

### 这个世界怎么运转

模型负责提出，程序负责裁定。一个世界就是一份状态：几个数量、几个各有所求的人、几件还说不准的事（各有可能性和日子），还有日期。你每做一件事，模型写出接下来会怎样；程序在限度内改数量、抽签决定说不准的事、推进日历、数走了多少遍。

| 设计 | 为什么 |
|---|---|
| 一段一段现算 | 你下一步可以做任何事，提前备好的分支装不下。 |
| 说不准的事先写下来，由程序抽签 | 模型没法悄悄让事情都顺着你。 |
| 你行动时，别人也在做自己的事 | 世界不会等你，现实也一样。 |
| 查到的资料，原话和数字都在网页上才算数 | 一条编出来的事实会带偏后面每一步。 |
| 状态带着签名存在你的浏览器里，不留在服务器 | 可以回到任何一刻，中途也没人能改。 |

代码在 [`scripts/sim.py`](scripts/sim.py)、[`scripts/lookup.py`](scripts/lookup.py) 和 [`scripts/serve_live.py`](scripts/serve_live.py)。

这些次数是模型自己走出来的，不是真实概率；个人的事也还没有用真实结果检验过。实时世界只跑在一台服务器上，有时会不在线。[之前的演示](https://innovation64.github.io/tomorrow-mirror/classic.html?lang=zh)收着结局已知的公共日子，不靠它也能看。

## 为什么要检验

谁都可以问语言模型未来会怎样，难的是知道该不该信。明日镜把真实的题目放回提问的那一天，只给当周公开的新闻，然后逐题记分。

仓库里还有做预测的模型、数据和成绩：

- **开放权重的世界模型。** [Tomorrow-Mirror-27B](MODEL_CARD.md) 是在 10,797 道已揭晓的题上训练的 Qwen3.8-27B，直接给出事件发生的概率。
- **四个会争论的智能体。** 历史学者、局内人、新闻记者、怀疑者各写一条因果链，每一步注明依据哪条新闻，读过彼此的理由后再修改判断。
- **会看成绩的群体。** 按每个成员在当时已揭晓题目上的表现分配权重。
- **一份数据集。** [说明在这里](data/README.md)：13,199 道真实题目，带日期的新闻、市场价格和真实结果。
- **一场能玩的测试。** 先猜一个真实日子的结局，走一遍，再看看你和镜子、我们的模型、市场谁更准。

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

**自己跑实时世界。** 需要一个兼容 OpenAI 接口、能按 JSON 格式输出的模型服务。线上演示用的是 vLLM 上的 Qwen4-35B-A3B。

```bash
python3 scripts/serve_live.py --url http://127.0.0.1:8000/v1 --model MODEL    # 然后打开 http://127.0.0.1:8378
```

演示里，模型和说话共用一张 80 GB 的卡。启动时加 `--engram-config '{"cpu_offload":true}' --gpu-memory-utilization 0.89 --max-num-seqs 32 --max-num-batched-tokens 4096 --max-model-len 24576`，把 41 GB 的查找表放在内存里。六个人同时玩时，走一步约 14 秒，两张卡约 9 秒；一个人玩时差别不大。

搜索不用 key，查的是 OpenAlex 和维基百科；设置 `TAVILY_API_KEY` 可以改查整个网页。模型服务要 key 时设置 `MIRROR_KEY`。要语音，就先启动 [`scripts/serve_voice.py`](scripts/serve_voice.py) 和 [`scripts/serve_ear.py`](scripts/serve_ear.py)，再用 `--voice`、`--ear` 传入地址。说话要显卡，听写加 `--device cpu` 就能只用处理器。之前那版演示里「自己写一件事」暂时跑不了，因为它用的故事表还没公开。

## 镜子里的世界

| 世界模型的组成 | 在镜子里是什么 |
|---|---|
| 状态 | 当天已知的情况，加上描述局势的三件事 |
| 动作 | 你改动的一件小事，六个里选一个 |
| 转移 | 下一段的三种走法，各有原因和可能性 |
| 推演 | 走三段，从今天到那一天共 27 条路 |
| 因果 | 每个改动沿同样的路追下去，只能通过它已经改变的东西起作用 |
| 检验 | 每条路的结局与真实结果对照 |

这个世界由原版的 [Qwen4-35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B) 推演，我们还没有为此训练过它。

**能信几分。** 在 36 个过去的日子上（演示里能选到其中 33 个），它的 Brier 分数是 0.255，永远猜 50% 是 0.250，也就是说这些可能性目前还不比抛硬币准。个人事情上的可能性完全没有检验过。请用它找出哪里会出岔子、该去问什么，不要当成胜算。上面的成绩表属于另一个专做预测的模型 Tomorrow-Mirror-27B。

### 一个数字是怎么来的

页面把六个环节依次摆出来，并标明每一环是什么性质：今天的事实，公开统计里同类事情成了多少，模型的一步步推演，你的改动，关于怎样把它做成的研究，以及哪天检验。找不到可靠统计的地方，页面会直说。

在这条链的旁边，而不是里面，有 27 种人们用来面对未来的仪式和测验：龟卜、蓍草、掷筊、塔罗、卢恩、罗马观鸟、手相、人格测验等等，都要你亲手做一遍。它们指出世界里值得看一眼的地方，不改变任何可能性，也不替你算命。

## 预测是怎么做的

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
- 演示里分岔的世界没有训练过，在过去的日子上还没有胜过抛硬币。能检验的只有结局，中间的路是想象出来的。
- 智能体的理由是模型写出来的文字。我们能检查它引用的新闻确实存在，不能证明它的概率真是这样算出来的。
- 这是研究原型，请不要用它交易、下注，或做影响他人的决定。

## 论文

相关论文之后会在 arXiv 公开，届时在这里附上链接。

## 参与

欢迎新增角色、新闻来源和语言，见 [CONTRIBUTING.md](CONTRIBUTING.md)。本项目为 Hackbridge × neXus AI Hackathon 2027 世界模型赛道而做。

## 许可与致谢

代码和模型权重采用 [Apache 2.0](LICENSE)，数据采用 [CC BY-SA 4.0](data/README.md#licence)。题目来自 [ForecastBench](https://www.forecastbench.org)，新闻来自[维基百科](https://en.wikipedia.org/wiki/Portal:Current_events)，基座模型是 [Qwen3.8](https://huggingface.co/Qwen/Qwen3.8-27B)，演示里的世界由 [Qwen4](https://huggingface.co/Qwen/Qwen4-35B-A3B) 推演，插图由 ChatGPT 绘制。
