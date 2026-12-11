<div align="center">

# ⚔️ 《蚀界斩影 // ECLIPSE BLADE》

**WebGL2 2.5D 暗黑二次元动作地下城 RPG · 全屏交互式 ASCII 艺术首页**

[![Live Demo](https://img.shields.io/badge/🎮_在线试玩-GitHub_Pages-00e5ff?style=for-the-badge)](https://yasuosa.github.io/eclipse-blade-rpg/)
[![PixiJS v8](https://img.shields.io/badge/PixiJS_v8-WebGL2_60~144_FPS-ff2442?style=for-the-badge)](https://pixijs.com/)
[![React 19](https://img.shields.io/badge/React_19-TypeScript_5-61dafb?style=for-the-badge)](https://react.dev/)
[![Vite 6](https://img.shields.io/badge/Vite_6-PWA_Ready-a855f7?style=for-the-badge)](https://vite.dev/)
[![Mobile & Gamepad](https://img.shields.io/badge/📱_手机触控_%2B_🎮_手柄直连-ffd43b?style=for-the-badge)](#-多端操作指南键鼠--触控--手柄)

> **在线体验地址**：👉 **https://yasuosa.github.io/eclipse-blade-rpg/**  
> **项目源码仓库**：👉 **https://github.com/yasuosa/eclipse-blade-rpg**

<br />

<img src="./docs/screenshots/05-boss-combat.png" alt="蚀界斩影 WebGL2 2.5D 深渊领主战" width="100%" />

</div>

---

## ✨ 项目简介

**《蚀界斩影 // ECLIPSE BLADE》** 是一款基于 **Vite 6 + React 19 + TypeScript + PixiJS v8 (WebGL2)** 打造的纯前端商业级 2.5D DNF 风格横板动作地下城 RPG。项目将「**全屏动态二次元 ASCII 艺术互动首页**」与「**高帧率 WebGL2 动作地牢客户端**」无缝融合：

- **默认进入即享全屏视觉盛宴**：霓虹赛博 / 绯红血月 / 极寒冰魄 / 翠焰百鬼四大主题世界，滚轮虚拟化无缝切换，5 秒模糊→清晰四阶显影 + 电流卡断转场，支持长按「领域展开」、拖入自定义图片与 `[H]` 纯净壁纸模式。
- **真正产品级 2.5D 动作战斗手感**：80 帧全英雄高清精灵图集（每名英雄 20 帧独立待机/8帧奔跑/起手/三段斩/上挑/残影冲刺状态机）、自定义 WebGL2 GLSL 冲击波/RGB 色差/魔女时间滤镜、极限闪避时停、弹反飞弹、多房间分支小地图、一图一领主 12–16 管血条破韧斩杀。
- **完整 DNF 深度养成闭环**：4 阶稀有度掉落（稀有/神器/传说/史诗金光柱）、三大史诗套装 2/4 件套实战触发羁绊、凯丽式 `+1 ~ +15` 强化锻造炉（高阶解锁 WebGL2 实战流光与挥砍粒子）、深渊词条重铸洗练、SP 技能成长树、永久成就称号、图鉴与跨设备存档码。
- **全平台零门槛直玩**：桌面键鼠、手机横/竖屏多点触控虚拟摇杆（支持缩放/透明度/打击震动自定义）、原生 Xbox / PlayStation 手柄直连，并支持 PWA 添加到主屏幕全屏沉浸游玩。

---

## 📸 实机画面预览

### 1. 多层立体地下城机关战场 & 全屏动态 ASCII 互动首页

| 立体机关长廊实战（122 FPS · 爆裂魔晶桶/地刺/符文柱/雨丝） | 全屏动态暗黑二次元 ASCII 首页 |
| :---: | :---: |
| <img src="./docs/screenshots/08-tactical-corridor.png" alt="多层立体地下城机关长廊实战" width="100%" /> | <img src="./docs/screenshots/01-ascii-home.png" alt="全屏动态暗黑二次元 ASCII 互动首页" width="100%" /> |
| 吊灯、符文石柱、斜射圣光、地刺陷阱、魔晶桶与 8 格走廊小地图 | 4 阶清晰度轮播 + 电流卡断 + 滚轮切世界 + 景深时钟 |

### 2. 商业化城镇大厅 & 凯丽式 `+15` 锻造炉 / 图鉴存档

| 商业化三栏城镇大厅 · WebGL2 实时角色舞台 | `+1 ~ +15` 强化锻造炉 · 史诗套装羁绊 · 词条重铸 |
| :---: | :---: |
| <img src="./docs/screenshots/02-town-hub.png" alt="商业化三栏城镇大厅与五大地下城选图" width="100%" /> | <img src="./docs/screenshots/03-gear-forge.png" alt="装备纸娃娃与凯丽式强化锻造炉" width="100%" /> |
| 实时 WebGL2 角色待机光效 + 5 大副本 / 3 阶难度选图 | 实时激活 2/4 件套羁绊，支持保留强化等级洗练词条 |

<p align="center">
  <img src="./docs/screenshots/04-codex-save.png" alt="深渊图鉴成就与跨设备存档码" width="92%" /><br />
  <sub><b>深渊图鉴 · 永久成就称号 · 跨设备存档码</b>：6 大永久属性称号、3 大领主弱点攻略、一键导入导出 Base64 存档</sub>
</p>

### 3. 移动端深度适配（横屏 `844×390` & 竖屏 `390×844`）

<table>
  <tr>
    <td width="67%" align="center">
      <img src="./docs/screenshots/06-mobile-landscape.png" alt="手机横屏 DNF 多点触控实战" width="100%" /><br />
      <sub><b>手机横屏模式（844×390）</b>：DNF 手游式左摇杆 + 右弧形技能盘 + 长按连斩</sub>
    </td>
    <td width="33%" align="center">
      <img src="./docs/screenshots/07-mobile-portrait.png" alt="手机竖屏零重叠适配" width="100%" /><br />
      <sub><b>手机竖屏模式（390×844）</b>：自适应镜头锚点 + 折叠式触控调节浮窗</sub>
    </td>
  </tr>
</table>

---

## 🗡️ 四大可玩英雄名录

每名英雄均配备 **20 帧独立动作图集**、**4 张手绘专属技能图标**、**全屏一次觉醒原画 Cut-In** 与 **专属演武馆实时演示**：

| 肖像 | 英雄称号 | 武器与战斗定位 | 专属技能连招 `[Q / E / R]` | 一次觉醒奥义 `[F]` |
| :---: | :--- | :--- | :--- | :--- |
| <img src="./public/assets/portraits/portrait_cyber.jpg" width="64" /> | **零号 · 脉冲**<br />`NEO: CYBER BLADE` | 等离子高频光刀<br />极速连斩 · 基础暴击 `+25%` | `[Q]` 脉冲闪斩（穿刺背击）<br />`[E]` 磁暴引力涡（全房聚怪）<br />`[R]` 天基轨道雷柱（破霸体） | **👑 觉醒 · 时停雷狱**<br />冻结全房间时间 3.5 秒 + 全屏高压天雷 |
| <img src="./public/assets/portraits/portrait_crimson.jpg" width="64" /> | **猩红 · 蚀影**<br />`NEO: CRIMSON IAIDO` | 绯红妖刀 · 蚀月<br />嗜血居合 · 击杀回血 | `[Q]` 血月居合斩（穿透剑气吸血）<br />`[E]` 猩红锁链拉扯（强制聚怪浮空）<br />`[R]` 血狱大崩山（霸体巨幅破韧） | **👑 觉醒 · 血月断罪**<br />全屏猩红斩击 + 巨额生命汲取 |
| <img src="./public/assets/portraits/portrait_frost.jpg" width="64" /> | **霜华 · 雪姬**<br />`NEO: FROST VALKYRIE` | 寒霜女武神细剑<br />冰冻控场 · 开局自带护盾 | `[Q]` 冰华瞬刺（冻结目标）<br />`[E]` 绝对零度冰环（群冻 + 护盾）<br />`[R]` 暴雪陨星阵（持续冰暴轰炸） | **👑 觉醒 · 永冬裁决**<br />全域深层冰封 4.5 秒 + 坚冰护盾 |
| <img src="./public/assets/portraits/portrait_jade.jpg" width="64" /> | **幽篁 · 翠焰**<br />`NEO: JADE EXORCIST` | 翠焰鬼火打刀<br />召唤鬼火 · 灼烧持续毒伤 | `[Q]` 鬼步残影斩（召唤追踪鬼火）<br />`[E]` 幽冥鸟居阵（吸附 + 四鬼火）<br />`[R]` 翠炎旋风斩（推进浮空龙卷） | **👑 觉醒 · 百鬼夜行**<br />全场冥炎灼烧 + 八道追踪鬼火齐射 |

---

## 🔥 核心商业化系统详解

### 1. WebGL2 自定义 GLSL 着色器 & 极限闪避「魔女时间」
- **自研 GLSL 300 es 后期滤镜**（`src/engine/EclipseShaderFilter.ts`）：释放一次觉醒、击破领主韧性条或触发极限闪避时，GPU 实时渲染**径向冲击波折射环**、**RGB 动态色差分离**、**魔女时间紫蓝光晕**与**领主二阶段狂暴暗角**；平时自动卸载滤镜，保持零性能开销。
- **极限闪避 · 魔女时间**：在敌方弹幕、红圈天陨、激光扫射或近战攻击命中前瞬间按下冲刺（`Shift` / 触控「闪」），立刻触发 `0.16×` 全场时停、3.2 秒必暴击与大量觉醒能量回复。
- **动态合成 WebAudio BGM**（`src/engine/bgm.ts`）：零 MP3 体积，纯 WebAudio 实时合成哥特城镇琶音、132 BPM 战斗电子脉冲与 148 BPM 领主狂暴交响，随房间状态自动无缝切换。

### 2. 六大生态地图、立体机关互动 & 一图一领主

- **6 大差异化生态与氛围天气**：霓虹蚀界圣堂（赛博青雨）、幽冥咒印墓穴（紫魂飘火）、血月断罪教堂（红毯红烬）、深渊绯红王座（烈焰火星）、霜月废墟圣堂（寒月飘雪）、百鬼翠炎鸟居（翠绿鬼火）——叠加**体积斜射圣光柱**、**符文石柱 / 堕天使雕像 / 哥特吊灯**与 **`1.24×` 前景视差柱影**！
- **5 种战场可交互机关与隐藏房间**：
  - **💥 爆裂魔晶桶**：斩击或技能引爆大范围链式爆破，造成 `3.2×` 攻击力高额破韧与「🎯 爆桶击杀」加分！
  - **⚔️ 周期性地刺陷阱**：预警后铁刺弹出，对敌我双向生效——把怪聚进陷阱可触发「🎯 机关地形杀」！
  - **🚩 狂暴战旗**：斩击点燃获得 12 秒 `+35% ATK` 与 `+55 移速` 狂暴加持！
  - **💧 圣堂灵泉殿 & 💎 隐藏晶脉密室**：8–10 格带走廊连线小地图新增灵泉回满房间与蕴藏海量强化晶石 + 史诗宝箱的晶脉密室！

| 副本名称 | 结构规格 | 镇守领主 | 核心机制与掉落亮点 |
| :--- | :---: | :--- | :--- |
| **洛兰暗廊 · 蚀界圣堂** | 8 格分支图 | **深渊绯红之瞳**（12 管血） | 霓虹圣堂 + 霜月废墟 + 灵泉/密室 · Z 轴死光与血球弹反 |
| **咒印墓穴 · 幽冥回廊** | 9 格多精英 | **幽冥千刃剑魔**（14 管血） | 幽冥地窟 + 百鬼鸟居 + 地刺机关 · 三段高速瞬斩与月牙刀阵 |
| **血月大教堂 · 终焉王座** | 10 格终极团本 | **血月圣堂大主教**（16 管血） | 猩红地毯圣殿 + 堕天使雕像阵 · 双轨裁决光束与六连血月天陨 |
| **领主试炼 · 深渊绯红王座** | 1 格直面王座 | **深渊绯红之瞳** | 开局满 100% 觉醒能量 + 狂暴战旗与爆裂魔晶桶，速刷毕业史诗 |
| **绝望之塔 · 无尽蚀界** | ∞ 无限爬塔 | **三大领主每 3 层轮换** | 6 大生态舞台随机轮换，每层吸收暗黑祭坛赐福冲击极限层数 |

### 3. 三大深渊史诗套装羁绊 & 凯丽式 `+15` 锻造

| 套装名称 | 2 件套激活效果 | 4 件套终极实战特效 |
| :--- | :--- | :--- |
| **⚡ 天御雷霆套** | 攻击力 `+12%`，普攻命中 `35%` 召唤天雷轰击（额外 80% 攻击电伤 + 破韧） | 全技能伤害 `+25%`，天雷触发率升至 `65%` 并**连锁弹射邻近敌人** |
| **🌑 大幽魂暗影套** | 技能冷却 `-15%`，暴击率 `+12%` | 觉醒充能 `+45%`，释放 `Q/E/R` 触发 **2.6s 暗影疾速 + 24% 技伤光环** |
| **🩸 血月修罗套** | 最大生命 `+18%`，普攻命中吸血 `+4 HP` | 生命低于 `55%` 时攻击力飙升 `+35%`、持续回复血盾，重击触发 **🩸 修罗血爆 AoE** |

- **`+1 ~ +15` 强化锻造炉**：安全区间失败不掉级，高阶冲击失败仅 `-1` 级永不碎毁；武器强化至 `+7 / +10 / +12 / +15` 在城镇舞台与副本战斗中解锁分级 WebGL2 护体流光与挥砍粒子拖尾！
- **深渊词条重铸洗练**：消耗 `160G + 12💎` 保留强化等级随机重铸词条，并有机会刷出史诗套装印记。

---

## 🎮 多端操作指南（键鼠 / 触控 / 手柄）

| 战斗动作 | 键盘 + 鼠标 | 手机多点触控 | Xbox / PlayStation 手柄 |
| :--- | :--- | :--- | :--- |
| **2.5D 八向移动** | `W / A / S / D` 或方向键 | 左下角 360° 模拟虚拟摇杆 | 左摇杆 / 十字键 |
| **三段普攻 / 弹反** | `J` 或 鼠标左键（空中 `S+J` 坠星劈） | 右下角「⚔️ 连斩」（支持按住连打） | `X` / `□` |
| **上挑浮空** | `K` 或 鼠标右键 | 「挑 · 浮空」 | `Y` / `△` |
| **瞬步闪避 / 魔女时间** | `Shift` 或 `L` | 「闪 · 瞬步」 | `B` / `○` / `RB` |
| **二段跳跃** | `Space` | 「跳 · 二段」 | `A` / `✕` |
| **专属技能 `[Q/E/R]`** | `Q / E / R`（或 `U / I / O`） | 技能弧盘 `Q / E / R` | `LB` / `LT` / `RT` |
| **一次觉醒奥义 `[F]`** | `F`（或 `P`，满 100% 能量释放） | 技能弧盘金色 `F` 觉醒键 | `View / Select` / `R3` |
| **快捷药水** | `1`（生命圣药）/ `2`（魔力灵药） | 摇杆上方 `❤️` / `💧` 快捷钮 | 点击 HUD 图标 |

---

## 🛠️ 技术栈与架构概览

```text
eclipse-blade-rpg/
├── .github/workflows/deploy.yml   # GitHub Actions 自动构建与 GitHub Pages 部署
├── public/
│   ├── ascii-home.html            # 全屏交互式暗黑二次元 ASCII 首页引擎
│   ├── manifest.webmanifest       # PWA 全屏应用配置与桌面图标
│   └── assets/                    # 80 帧全英雄高清精灵图集、5 类怪物、4 大场景、16 技能图标、17 道具贴图
├── docs/screenshots/              # 实机运行高清截图集
└── src/
    ├── engine/
    │   ├── DungeonEngine.ts       # PixiJS v8 WebGL2 2.5D 动作引擎、3 大 Boss AI、套装战斗逻辑、手柄轮询
    │   ├── EclipseShaderFilter.ts # 自研 WebGL2 GLSL 300 es 径向冲击波/色差/魔女时间/狂暴暗角着色器
    │   ├── PixiAssetLoader.ts     # WebGL2 纹理集加载器 + 0%→100% 实时进度分发
    │   ├── DojoPreviewCanvas.tsx  # 城镇大厅与演武馆实时 WebGL2 角色渲染舞台
    │   ├── bgm.ts                 # 零依赖 WebAudio 动态程序化 BGM 合成器
    │   └── sfx.ts                 # 打击/弹反/天雷/魔女时间合成音效 + 移动端震动反馈
    ├── state/useGameStore.ts      # 持久化 RPG 存档、战力/套装/称号数值引擎、Base64 跨设备存档导入导出
    ├── data/
    │   ├── gameData.ts            # 4 英雄技能树、5 副本、3 史诗套装、6 称号、7 图鉴词条与掉落算法
    │   └── assetsManifest.ts      # 相对路径资源清单（适配 GitHub Pages 子路径部署）
    └── components/                # 城镇大厅、装备锻造炉、技能演武馆、图鉴存档、战斗 HUD、多点触控盘
```

---

## 🚀 本地运行与部署

### 环境要求
- Node.js `>= 18`（推荐 `20 / 22`）

### 本地开发
```bash
git clone https://github.com/yasuosa/eclipse-blade-rpg.git
cd eclipse-blade-rpg
npm install
npm run dev
```
打开浏览器访问 `http://localhost:5173/` 即可体验。

### 生产构建与预览
```bash
npm run build
npm run preview
```

### GitHub Pages 自动部署
本仓库已内置 `.github/workflows/deploy.yml`：
1. 确保仓库为 **Public**，进入仓库 **Settings → Pages**；
2. 将 **Build and deployment → Source** 设为 **`GitHub Actions`**；
3. 推送至 `main` 分支后约 30 秒即可通过 `https://<你的用户名>.github.io/eclipse-blade-rpg/` 全球在线访问。

---

<div align="center">
  <sub>Built with ❤️ using Vite + React 19 + TypeScript + PixiJS v8 WebGL2 · 《蚀界斩影 // ECLIPSE BLADE》</sub>
</div>
