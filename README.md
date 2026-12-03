<p align="center">
  <img src="assets/cover.png" alt="时空观测员 Temporal Observer" width="820">
</p>

<h1 align="center">时空观测员 · Temporal Observer</h1>

<p align="center"><b>一部可以在浏览器里直接运行的互动悬疑 ARG</b></p>

<p align="center">
  <a href="https://github.com/xingchen-2010/temporal-observer/releases"><img src="https://img.shields.io/badge/version-V1.0.0-6ef5c4?style=flat-square" alt="Version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" alt="License"></a>
  <img src="https://img.shields.io/badge/platform-Web%20%7C%20Mobile-3fdcae?style=flat-square" alt="Platform">
  <img src="https://img.shields.io/badge/build-none-lightgrey?style=flat-square" alt="No Build">
</p>

<p align="center">
  <a href="#-开始游玩"><b>开始游玩</b></a> ·
  <a href="#-玩法"><b>玩法说明</b></a> ·
  <a href="#-常见问题"><b>常见问题</b></a> ·
  <a href="CHANGELOG.md"><b>更新日志</b></a>
</p>

---

## 📖 这是什么

你是临时接入工作站 V-07 的访客。

你的任务只有一项：**读取残留的平行时空卷宗，完成归档，退出系统。**

工作站的前任观测员林砚已经离职，行踪登记为「未归档」。
他留下了六份卷宗、三段录音，和几行被涂掉的字。

——还有一件事，档案里没有写。

> **这不是一个点点点的游戏。**
> 你需要读卷宗、找线索、在控制台里输入命令。
> 游戏不会告诉你任何答案，所有指令都藏在文档里。

---

## 🎮 开始游玩

### 在线游玩（推荐）

| 版本 | 链接 |
|---|---|
| **桌面版** | [PC/web/](https://xingchen-2010.github.io/temporal-observer/PC/web/) |
| **手机版** | [Mobile/mobile/](https://xingchen-2010.github.io/temporal-observer/Mobile/mobile/) |

> 如果链接打不开，请直接下载仓库离线运行（见下）。

### 离线运行

这个游戏是**纯静态站点**——没有后端、没有构建步骤、不依赖任何框架。

**桌面版**

```bash
git clone https://github.com/xingchen-2010/temporal-observer.git
cd temporal-observer/PC/web
# 双击 index.html，或用浏览器打开
```

**手机版**

把 `Mobile/mobile/` 整个文件夹拷到手机，用浏览器打开 `index.html`。

> ⚠️ **iPhone 注意**：iOS 的「文件」App 不支持直接打开本地网页文件。
> 请用 [Documents by Readdle](https://readdle.com/documents) 等 App 中转，
> 或直接使用上面的在线链接。

### 首次进入

1. 点「查看临时访客观测守则」
2. 读完，勾选「我已完整阅读」
3. 输入名字 + 密钥

<details>
<summary>💡 密钥卡住了？点这里</summary>

密钥可以从登录页右下角的「档案备注」推出来。
批次编号 `7-04`，工作站版本 `V-07`。
写成英文是 `observe`。

</details>

---

## 🕹 玩法

游戏分成几个阶段，每个阶段给你新的能力：

| 阶段 | 你能做什么 |
|---|---|
| 只读访客 | 读基础卷宗、搜索、听录音 |
| 溯源 | 读取被删改的内容 |
| 推演 | 在沙盘里演算「如果当时不一样」 |
| 干预 | 真实改写某条时空线 |
| 自锚 | 改写你自己 |

**关键提示：**

- 🖱 **有些字被涂掉了** —— 用鼠标点一下就能看见
- ⌨️ **左下角有控制台** —— 很多答案要输入命令才能挖出来
- 🔍 **全站检索** —— 换个叫法再搜一次，往往有新发现
- 🎧 **录音记录** —— 听过之后，推演沙盘会多出新的分支

<details>
<summary>🔐 第一把钥匙（剧透，实在卡住再看）</summary>

在卷宗 01 里找被涂掉的那一行，或者在控制台里试试：

```
elevate --draft
```

</details>

---

## ✨ 特性

- **5 条归档结论** —— 不是单选题，要填完整张归档表
- **3 条支线** —— 完成后解锁额外的检索关键词
- **录音解锁分支** —— 听过才知道那条路存在
- **多结局** —— 你的选择会留下不同的结果
- **零依赖** —— 纯原生 JavaScript，不加载任何外部库
- **中英双语界面** —— 登录页可切换语言
- **单文件可运行** —— 支持 `file://` 协议，双击就能玩

---

## 📁 项目结构

```
temporal-observer/
├── PC/web/                桌面版（三栏布局）
│   ├── index.html
│   ├── css/style.css
│   └── js/
│       ├── puzzles.js     全部游戏数据与文案
│       ├── story.js       杂项文本
│       └── game.js        游戏主逻辑
│
├── Mobile/mobile/         手机版（单栏 + 底部 Tab）
│   ├── index.html
│   ├── css/style.css
│   └── js/
│       ├── puzzles.js     ↑ 与桌面版共用
│       ├── story.js       ↑ 与桌面版共用
│       ├── game.js        ↑ 与桌面版共用
│       └── mobile.js      移动端适配层
│
├── assets/                封面等素材
├── README.md
├── CHANGELOG.md
├── CONTRIBUTING.md
└── LICENSE
```

**两个版本共用同一套游戏逻辑**，只是界面不同。
所有剧情、谜题、命令、结局都在 `puzzles.js` 和 `game.js` 里，改一处两端同时生效。

### 技术说明

- 纯静态，无构建步骤
- 原生 JavaScript（ES6），零第三方依赖
- 兼容 `file://` 协议
- 存档使用 `localStorage`

---

## ❓ 常见问题

<details>
<summary><b>游戏打不开 / 白屏</b></summary>

1. 确认用的是**现代浏览器**（Chrome / Edge / Firefox / Safari 近几年版本）
2. 如果是直接打开文件，试试换成在线链接
3. 手机端如果是 iPhone，见上面的「iPhone 注意」

</details>

<details>
<summary><b>卡住了，不知道下一步做什么</b></summary>

右侧（手机端是「状态」页）有**任务清单**，会告诉你当前该做什么。

如果还是卡住：

- 回卷宗 01 重新读一遍，注意被涂掉的字
- 把你说过的话换个词再搜一次

</details>

<details>
<summary><b>进度丢了</b></summary>

存档存在浏览器本地（`localStorage`）。
清缓存、换浏览器、用无痕模式都会导致进度丢失。

</details>

<details>
<summary><b>手机版布局有问题</b></summary>

如果遇到排版错乱，请提 [Issue](https://github.com/xingchen-2010/temporal-observer/issues)，
附上：手机型号、浏览器、问题截图。

</details>

---

## 🗺 路线图

- [x] V1.0.0 —— 首个发行版本
- [ ] 音效与背景音乐
- [ ] 更多支线案件
- [ ] 成就系统
- [x] 多语言支持（界面中/英双语，剧情保持中文）

---

## 🤝 贡献

欢迎提 Issue 报告 bug 或建议。
提交代码前请先看 [CONTRIBUTING.md](CONTRIBUTING.md)。

---

## 📄 许可证

本项目采用 [MIT License](LICENSE)。

> 剧情与文本内容版权归作者所有，代码部分遵循 MIT 协议。

---

<p align="center">
  <b>如果这个项目让你觉得有趣，欢迎点个 ⭐ Star</b>
</p>

<p align="center">
  <sub>界面上的 <code>V-07</code> 是工作站型号（剧情设定），与发行版本号 <code>V1.0.0</code> 无关。</sub>
</p>
