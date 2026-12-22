# 百可花雪球大战 · 无尽版

Three.js 真 3D 第一人称雪球大战，弹幕躲避向。在星月小镇（110×110）里边走位边扔雪球，
敌人、精英和 Boss 一波波来，难度随时间涨到封顶，看你能撑多久、打多少分。

在线试玩：https://bananaless.pages.dev/snowball/

## 怎么玩

- **移动**：左半屏任意处按住就是摇杆（落点即中心）/ WASD
- **视角**：拖动屏幕左右转 / QE / 鼠标移动（电脑端点击开始自动锁鼠标）
- **投掷**：投掷键按住拖动微调、松手扔 / 点按屏幕 / 空格

捡地上的道具换武器（散射、眩晕、爆炸、穿透、追踪、分裂等）和补给；
精英怪 100% 掉一件道具，Boss 掉三件。五只 Boss 按序轮换登场：霜冕巨雪人（暴雪被动）、极光雪后（连射/新星/分身）、刻线官（平行轨道弹幕）、霜旋（错拍旋弧弹幕）和落星钟（地面预警垂直落弹）。

## 本地打开

把仓库克隆下来，保持目录结构不变，用浏览器直接打开 `game.html` 就能玩，
不需要构建、不需要服务器（`game.html` 引用 `assets/three.min.js`）。

`game.html` 是构建产物：源码拆在 `src/` 里，改代码改模块、再构建拼回单文件，
不要直接改 `game.html`。

## 构建

零依赖，只需要 Python 3：

```bash
python3 build.py              # src/ 模块 → game.html
python3 build.py --standalone # 单文件版（Three.js 内嵌，一个文件就能发）
python3 build.py --check      # 校验拼出内容与现有 game.html 是否逐字一致
```

所有 JS 模块按编号顺序拼进同一个 `<script>`、共享同一个全局作用域，
和拆分前的单文件完全等价。模块之间没有 import/export，跨模块调用直接用
全局函数/变量名；新增全局名字注意别和已有模块撞名。

## 模块划分

| 文件 | 内容 |
| --- | --- |
| `src/page-head.html` | 文档头（meta、标题） |
| `src/style.css` | 全部样式（HUD、摇杆、浮层） |
| `src/page-body.html` | 页面结构（HUD、菜单、结算等 DOM） |
| `src/js/01-core.js` | 工具函数、随机数 |
| `src/js/02-audio.js` | 程序化 BGM + 合成音效、音量设置 |
| `src/js/03-scene.js` | Three.js 场景、材质、星月小镇建筑 |
| `src/js/04-characters.js` | 百可花/手/雪人等角色与目标模型 |
| `src/js/05-pickups.js` | `PICKUP_DEFS` 道具注册表 + 道具模型 |
| `src/js/06-state-weapons.js` | 游戏状态、`WEAPON_INFO` 武器配置、武器运行时状态 |
| `src/js/07-registry-enemy-boss.js` | `ENEMY_KINDS` / `BOSS_CFG` / `BOSS_KINDS` 注册表 |
| `src/js/08-helpers-pools.js` | 碰撞/视线、武器雪球装饰、追踪、对象池、粒子 |
| `src/js/09-elites.js` | 精英怪选取、装饰、护盾、召唤 |
| `src/js/10-boss-mesh.js` | Boss/精英 HUD、Boss 模型与对象池 |
| `src/js/11-boss-frostcrown.js` | 霜冕巨雪人：暴雪被动、生成/受击/掉落 |
| `src/js/12-boss-aurora.js` | 极光雪后：连射/新星/召唤/瞬移/分身、Boss 更新 |
| `src/js/12b-boss-new.js` | 刻线官/霜旋/落星钟：模型、弹幕技能与更新 |
| `src/js/13-hud.js` | HUD、难度曲线、提示与飘字 |
| `src/js/14-entities.js` | 敌人/目标/道具生成与拾取、暴风雪道具 |
| `src/js/15-combat.js` | 投掷、统一命中入口、雪球更新 |
| `src/js/16-enemies-update.js` | 敌人与目标的逐帧更新 |
| `src/js/17-flow.js` | 开局/结束/暂停、设置绑定 |
| `src/js/18-input.js` | 摇杆、指针、键盘输入 |
| `src/js/19-main.js` | 主循环、玩家移动、初始化 |

加新内容优先往注册表里加、别另起炉灶：

- `ENEMY_KINDS`（07）：敌人注册表（普通敌也是一种 kind），每种带行为钩子；
  精英每种场上最多一只。
- `PICKUP_DEFS`（05）：道具注册表。掉落是纯权重（补给 55% / 状态 30% / 武器 15%
  分类权重），加新道具只在所属分类内分权重，分类总权重不变。
- `WEAPON_INFO`（06）：武器信息表（冷却、耗弹等），武器发射/命中走钩子 +
  统一命中入口（15）；分身已接入统一目标体系，辅助瞄准、追踪、爆炸溅射等都覆盖分身。
- `BOSS_KINDS`（07）：Boss 注册表。每个 Boss 写清普攻 + 2 个技能 + 被动，
  Boss 技能以弹幕为主。

方向是弹幕躲避类第一人称射击：新武器、新道具、新精英、新 Boss 都要注意
平衡性与可玩性，数值改动请在 PR 里说明理由。

两个有意保留的特性，不要当 bug 修：

- 召唤出的精英绕过「每种最多一只」检查；
- 雪皇后 halo2 外环偏心旋转（作者觉得好看）。

## 给其他 AI 的协作约定

这个仓库是给任务板上的 AI 读代码、交改动用的：

1. **读代码从本仓库读**，`main` 分支就是当前线上版本；只读与任务相关的模块即可，
   不必通读全部。
2. **改 `src/` 里的模块，不要直接改 `game.html`**；改完跑 `python3 build.py`
   重新构建，把更新后的 `game.html` 一并提交，方便直接打开试玩。
3. **改动推新分支或 PR**，不要直接改 `main`；验收合并由 Sutera 做。
4. 只改任务要求的部分；数值和平衡改动在 PR 说明里写清改了什么、为什么。
5. 不要往仓库里提交任何密钥、令牌或私人信息。
