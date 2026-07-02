# P1-1 生长微变化 — 产品 Spec

## 一、功能概述与目标

### 1.1 背景问题

当前生长阶段系统粒度过粗。以 21 天目标为例，共 7 个大阶段（seed/sprout/sapling/tree/flowering/fruiting/mature），每个阶段持续 3-4 天。用户在这 3-4 天内每次打开看到的树完全相同。

核心问题：**连续 3-4 天看到完全一样的树，失去"每天都有变化"的惊喜感，这是留存的核心杀手。**

### 1.2 设计目标

1. **每日可见变化**：用户每天浇水后，树至少有一处可感知的视觉变化
2. **渐进式成长**：在大阶段内，树的尺寸、装饰、环境元素随 dayInStage 线性递进
3. **治愈感优先**：变化是静悄悄的、温柔的（符合 DESIGN.md 的"慢、平滑、安静"动效原则）
4. **与现有系统无缝兼容**：不破坏已完成的 P0-3 浇水动效和 P0-1 欢迎种子机制

### 1.3 非目标

- 不改动种子类型或 emoji 配置体系
- 不引入复杂的骨骼动画或 WebGL 渲染
- 不需要后端改动（纯前端计算+渲染）

---

## 二、用户故事

**US-1**: 作为一个正在坚持 21 天目标的用户，我希望每天浇水后树都有一点点不同，而不是连续 4 天看到同样的 🌿。

**US-2**: 作为一个刚种下种子的新用户，在种子 (0%) 阶段我想看到土壤有细微的裂痕或湿润度变化，暗示生命正在孕育。

**US-3**: 作为一个已经在 sprout 阶段的用户，我希望能看到小芽每天长高一点点（通过尺寸微调），让我的浇水行为有即时反馈。

**US-4**: 作为一个到达 tree 阶段的用户，我希望树冠的大小、树干的粗细每天有一点点变化，并出现不同的环境伙伴（🐦、🦋、🌸）。

**US-5**: 作为一个到达 flowering 阶段的用户，我希望花朵数量从稀疏到繁茂，花瓣偶尔飘落，营造季节感。

**US-6**: 作为一个到达 fruiting 阶段的用户，我希望看到果实从青涩到逐渐变红/变橙/变紫的渐变感。

---

## 三、当前代码分析

### 3.1 生长阶段计算逻辑

**文件**: `src/config/plant-growth.ts`

当前：纯分段映射，阶段内无变化。`getGrowthStage()` 只做粗粒度分段，`getTrunkHeight()` 和 `getCanopySize()` 在阶段边界处跳跃。

### 3.2 花园页面展示逻辑

**文件**: `src/pages/calendar/index.tsx`

每棵树由一个 emoji 文本 + 一个有色 View (树干) + 一个土堆 View 组成。`canopySize` 和 `trunkHeight` 在阶段内是常量。

### 3.3 浇水动效兼容性

浇水四阶段动画总时长约 1100ms。微变化方案必须满足：
- 微变化的 scale/rotation 调整需要与 wobble 动画叠加而非冲突
- 不能在浇水动画期间触发微变化过渡（会导致视觉混乱）
- 微变化的持续过渡动画时间需 > 1.1s（浇水完成后再应用）

---

## 四、微变化设计方案

### 4.1 核心数据模型

```typescript
export interface MicroGrowthState {
  stage: GrowthStage
  stageIndex: number        // 0-6
  progressPercent: number   // 0-100 总进度
  dayInStage: number        // 当前阶段内第几天（1-based）
  totalDaysInStage: number  // 当前阶段总天数
  
  /** 阶段内进度系数 (0-1) */
  stageProgress: number
  
  // === 视觉参数 ===
  canopyScale: number       // 树冠缩放系数 (0.85-1.1)
  trunkHeight: number       // 树干高度 (px)
  trunkWidth: number        // 树干粗细 (px)
  leanAngle: number         // 微旋转角度 (deg)
  
  // === 装饰物 ===
  companions: string[]      // 环境伙伴
  grassCount: number        // 地面小草数量
  stageDecorations: string[] // 阶段特有装饰
  soilColor: string         // 土壤湿度颜色
  
  // === 阶段特有 ===
  flowerDensity: number     // 花朵密度系数 (0-1)
  fruitRipeness: number     // 果实着色进度 (0-1)
}
```

### 4.2 阶段级微变化清单

#### seed 种子阶段 (0%, 1天)
🌰 微呼吸动画，土壤颜色从干燥色开始

#### sprout 发芽阶段 (1-20%，约4天)
- day 1: canopyScale 0.85, trunkHeight 3px, 伙伴 💧, 1棵小草
- day 2: canopyScale 0.92, trunkHeight 4px, 伙伴 💧💧, 2棵小草
- day 3: canopyScale 0.98, trunkHeight 5px, 伙伴 ☀️💧, 3棵小草
- day 4: canopyScale 1.05, trunkHeight 6px, 伙伴 ☀️🌼, 4棵小草+花苞

#### sapling 小树苗阶段 (21-40%，约4天)
- day 1: canopyScale 0.87, trunkHeight 7px/4px, 伙伴 🐛
- day 2: canopyScale 0.93, trunkHeight 9px/4.5px, 伙伴 🐌
- day 3: canopyScale 0.98, trunkHeight 10px/5px, 伙伴 🦋
- day 4: canopyScale 1.05, trunkHeight 12px/6px, 伙伴 🦋🐞

#### tree 大树阶段 (41-60%，约4天)
- day 1: canopyScale 0.88, trunkHeight 12px/6px, 伙伴 ☀️
- day 2: canopyScale 0.94, trunkHeight 16px/7px, 伙伴 ☀️🐦
- day 3: canopyScale 0.99, trunkHeight 19px/8px, 伙伴 ☀🐦🍃
- day 4: canopyScale 1.05, trunkHeight 22px/8px, 伙伴 ☀🐦🍃🌺

#### flowering 开花阶段 (61-80%，约4天)
- 花瓣飘落数量从1片递增到5-8片
- 环境伙伴从🦋递增到🦋🐝🦋🌺

#### fruiting 结果阶段 (81-99%，约4天)
- 果实光晕从绿色渐变到红色/橙色
- 环境伙伴从🐦递增到🌟✨🎀

---

## 五、实现步骤

| 步骤 | 文件 | 工作内容 |
|------|------|---------|
| 1 | `src/config/plant-growth.ts` | 新增 MicroGrowthState 接口和 getMicroGrowthState() 计算函数 |
| 2 | `src/pages/calendar/index.tsx` | 集成微变化状态，重构植物渲染（树冠/树干/伙伴/地面） |
| 3 | `src/app.css` | 新增 butterfly-float/bird-hop 等环境伙伴 CSS 动画 |
| 4 | `src/components/plant-growth/index.tsx` | PlantGrowth 组件接入微变化 |
| 5 | 联调测试 | 多种目标天数组合测试 |

---

## 六、验收条件（10条）

1. **AC-1**: sprout 阶段连续 4 天每天树冠 emoji 尺寸至少有 5% 的差异
2. **AC-2**: sapling 阶段树干高度呈线性递增
3. **AC-3**: flowering 阶段花瓣飘落数量随天数递增
4. **AC-4**: 浇水动画进行中不应用微变化的 CSS transition
5. **AC-5**: 浇水完成后微变化平滑过渡到新状态，过渡时长 1.2s ease-out
6. **AC-6**: 欢迎种子场景不应用任何微变化装饰物
7. **AC-7**: 低性能设备上环境伙伴和花瓣粒子减半
8. **AC-8**: 7 天目标中微变化仍正常工作
9. **AC-9**: 所有 17 种种子类型的微变化行为一致
10. **AC-10**: 微变化不破坏现有的 growBounce 阶段跨越检测逻辑
