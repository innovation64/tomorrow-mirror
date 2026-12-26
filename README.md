# 明日镜 Tomorrow Mirror

可回测的群体推演：回放历史新闻，让一群智能体预测接下来会发生什么，再用真实结果打分。

*A forecasting crowd of agents that can be backtested: replay past news, predict what happens next, score against what actually happened.*

Hackbridge × neXus AI Hackathon 2027 · Track 01 World Model AI

## 要解决的问题

智能体推演很会讲故事，但很少有人检查它讲得准不准。明日镜把每次推演都变成一道有答案的题：

1. **回放**：智能体只能看到预测时间点之前的新闻。
2. **推演**：每个智能体给出概率和理由，汇总成带置信度的群体预测。
3. **对答案**：用真实结果计算 Brier 分数，并和"永远猜 50%"比较。
4. **校准**：预测得准的智能体，之后权重更高。校准只用当时已经揭晓的结果。

## 现在能跑什么

```bash
python3 -m mirror examples/toy.json
python3 -m unittest discover tests
```

不需要安装依赖。`examples/toy.json` 是**虚构数据**，只用来检查流程，不代表预测能力。
目前的智能体是关键词规则，用来占位；接入大模型是下一步。

## 进度

- [x] 按时间回放、打分、在线校准
- [ ] 真实历史新闻与已揭晓事件的数据集
- [ ] 大模型智能体，以及智能体之间的互动
- [ ] 网页演示：时间线、群体预测、因果链

设计说明见 [docs/design.md](docs/design.md)。
