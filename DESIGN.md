# 种光阴小程序 - UI/UX 优化设计方案

## 一、设计原则

### 1.1 设计理念

**核心隐喻：不是打卡，是种树。** 每一次坚持不是冰冷的签到，而是在经营一座属于自己的果园。

### 1.2 调性关键词

| 关键词 | 含义 | 设计映射 |
|--------|------|----------|
| 暖 | 不冷冰冰、有人情味 | 暖绿+暖黄主色，避免高饱和冷色 |
| 圆润 | 柔和、不尖锐 | 全局 16rpx+ 圆角，无直角元素 |
| 呼吸感 | 留白、不拥挤 | 页面内边距 48rpx，模块间距 32rpx+ |
| 温柔不催促 | 鼓励而非施压 | 文案用"等你来""慢慢来"，不用"立即""马上" |
| 治愈 | 情绪安抚 | 柔和渐变背景，emoji 装饰，动画缓慢优雅 |

### 1.3 设计约束

- **平台**：微信小程序（rpx 为主要单位，1px = 2rpx）
- **框架**：Taro 4 + React 18 + TailwindCSS 4
- **性能**：小程序限制 10 层 DOM 嵌套，避免大面积 backdrop-filter
- **无障碍**：文字最小 22rpx，可点击区域最小 80rpx × 80rpx

---

## 二、设计令牌规范

### 2.1 颜色体系

#### 主色板

| 令牌 | 值 | 用途 | TailwindCSS 映射 |
|------|-----|------|------------------|
| `--color-primary` | `#059669` | 主色（按钮、选中态、强调） | `emerald-600` |
| `--color-primary-light` | `#10b981` | 主色亮（进度条、图标） | `emerald-500` |
| `--color-primary-lighter` | `#d1fae5` | 主色更亮（背景、标签） | `emerald-100` |
| `--color-primary-lightest` | `#f0fdf4` | 主色最亮（页面背景渐变起点） | `green-50` |
| `--color-accent` | `#f59e0b` | 辅色（果实、阳光、成就） | `amber-500` |
| `--color-accent-light` | `#fef3c7` | 辅色亮（成就背景） | `amber-100` |

#### 中性色板

| 令牌 | 值 | 用途 |
|------|-----|------|
| `--color-bg` | `#f8fafc` | 页面背景 | `slate-50` |
| `--color-bg-warm` | `#fdf8f0` | 暖色卡片背景 |
| `--color-surface` | `#ffffff` | 卡片表面 |
| `--color-text-primary` | `#1e293b` | 主文本 | `slate-800` |
| `--color-text-secondary` | `#64748b` | 次要文本 | `slate-500` |
| `--color-text-tertiary` | `#94a3b8` | 辅助文本 | `slate-400` |
| `--color-border` | `#e2e8f0` | 边框 | `slate-200` |
| `--color-border-light` | `#f1f5f9` | 浅边框 | `slate-100` |

#### 场景专用色

| 令牌 | 值 | 用途 |
|------|-----|------|
| `--color-garden-sky-top` | `#f0fdf4` | 花园天空顶部 |
| `--color-garden-sky-bottom` | `#fefce8` | 花园天空底部 |
| `--color-garden-soil-top` | `#a8c4a0` | 花园土地表层 |
| `--color-garden-soil-bottom` | `#5c8a5c` | 花园土地深层 |
| `--color-wood` | `#6d4c41` | 树干、木牌 |
| `--color-wood-light` | `#8d6e63` | 木牌副文本 |

#### 稀有度色板（种子图鉴）

| 稀有度 | 背景色 | 文字色 | 边框色 |
|--------|--------|--------|--------|
| basic（基础） | `bg-slate-100` | `text-slate-600` | `border-slate-200` |
| advanced（进阶） | `bg-emerald-50` | `text-emerald-600` | `border-emerald-200` |
| rare（稀有） | `bg-blue-50` | `text-blue-600` | `border-blue-200` |
| legendary（传说） | `bg-amber-50` | `text-amber-600` | `border-amber-200` |
| easter（彩蛋） | `bg-purple-50` | `text-purple-600` | `border-purple-200` |

**落地方式**：在 `src/styles/tokens.css` 中定义 CSS 变量，TailwindCSS 4 通过 `@theme` 引用。

```css
/* src/styles/tokens.css */
@theme {
  --color-primary: #059669;
  --color-primary-light: #10b981;
  --color-accent: #f59e0b;
  /* ... */
}
```

### 2.2 字体层级

| 层级 | 字号 | 字重 | 行高 | 用途 | 示例 |
|------|------|------|------|------|------|
| display | 48rpx | 700 | 1.3 | 引导页品牌名 | "种光阴" |
| h1 | 36rpx | 600 | 1.4 | 页面主标题 | "播种" |
| h2 | 32rpx | 600 | 1.4 | 卡片标题 | "种子图鉴" |
| h3 | 28rpx | 600 | 1.5 | 模块小标题 | "坚持多少天？" |
| body | 26rpx | 400 | 1.6 | 正文 | 描述文案 |
| body-sm | 24rpx | 400 | 1.5 | 次要正文 | 辅助说明 |
| caption | 22rpx | 400 | 1.4 | 标注 | 进度百分比 |
| micro | 18rpx | 500 | 1.3 | 角标 | "NEW" |

### 2.3 间距系统

以 8rpx 为基础单位（8px grid 的 rpx 等价）。

| 令牌 | 值 | 用途 |
|------|-----|------|
| `--space-1` | 8rpx | 微间距（图标与文字） |
| `--space-2` | 16rpx | 小间距（元素间） |
| `--space-3` | 24rpx | 中间距（卡片内） |
| `--space-4` | 32rpx | 标准间距（模块间） |
| `--space-5` | 48rpx | 大间距（页面内边距） |
| `--space-6` | 64rpx | 特大间距（区块间） |

### 2.4 圆角规范

| 令牌 | 值 | 用途 |
|------|-----|------|
| `--radius-sm` | 8rpx | 小标签、Badge |
| `--radius-md` | 16rpx | 输入框、小按钮 |
| `--radius-lg` | 24rpx | 卡片、大按钮 |
| `--radius-xl` | 32rpx | 弹窗 |
| `--radius-full` | 9999rpx | 胶囊按钮、头像 |

### 2.5 阴影规范

| 令牌 | 值 | 用途 |
|------|-----|------|
| `--shadow-sm` | `0 1px 3px rgba(0,0,0,0.06)` | 轻微浮起（Badge） |
| `--shadow-md` | `0 2px 8px rgba(5,150,105,0.12)` | 卡片标准阴影 |
| `--shadow-lg` | `0 6px 24px rgba(5,150,105,0.18)` | 弹窗、浮层 |
| `--shadow-glow` | `0 0 12px rgba(245,158,11,0.3)` | 成熟果实光晕 |

---

## 三、页面级优化方案

### 3.1 花园首页（calendar）

#### 3.1.1 场景重构

**当前问题**：
- calendar/index.tsx 超过 1100 行，场景渲染、动画逻辑、业务逻辑全部耦合
- 大量内联样式（第 666-1600 行几乎全是 inline style）
- 植物排布使用固定偏移值，缺乏空间透视感
- 波浪土地使用 7 层绝对定位 View 堆叠，DOM 冗余

**目标布局结构**：

```
┌─────────────────────────────────────┐
│         GreetingHeader 组件          │  ← 每日问候+天气
├─────────────────────────────────────┤
│  顶部身份区（头像 + 昵称 + 统计）     │  ← 精简，复用样式类
├─────────────────────────────────────┤
│                                     │
│          天空层（云朵 + 太阳）        │  ← CSS 渐变背景
│                                     │
│    🌳     🌿      🌸                │  ← 植物层（透视排布）
│      🌱       🍎                    │  ← 远小近大
│                                     │
│  ═════════════════════════════════  │  ← 波浪土地（简化）
│          🌿  🌱  🌿                 │  ← 草地装饰
├─────────────────────────────────────┤
│     [浇水] [浇水] [浇水]            │  ← 操作层（可选）
└─────────────────────────────────────┘
```

**背景/天空/土地设计方案**：

将 7 层波浪 View 简化为 1 个 CSS 类 `.garden-scene`，使用伪元素或嵌套 2 层实现：

```tsx
// JSX 结构示意
<View className="garden-scene">
  {/* 天空层 */}
  <View className="garden-sky">
    <Text className="garden-cloud garden-cloud--1">☁️</Text>
    <Text className="garden-cloud garden-cloud--2">☁️</Text>
    {maxStreak > 0 && <Text className="garden-sun">☀️</Text>}
  </View>
  
  {/* 植物层 */}
  <View className="garden-plants">
    {displayGoals.map((goal, i) => (
      <PlantSlot key={goal.id} goal={goal} index={i} total={displayGoals.length} />
    ))}
  </View>
  
  {/* 土地层 */}
  <View className="garden-soil" />
</View>
```

**提取的 CSS 类**（放入 `src/styles/garden.scss`）：

```scss
.garden-scene {
  flex: 1;
  min-height: 50vh;
  border-radius: 40rpx 40rpx 0 0;
  position: relative;
  overflow: hidden;
  background: linear-gradient(180deg, #e8f5e9 0%, #f0f9f0 30%, #fff8e1 70%, #ffecb3 100%);
  box-shadow: 0 8rpx 24rpx rgba(139, 195, 74, 0.25);
}

.garden-sky {
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 45%;
}

.garden-cloud {
  position: absolute;
  opacity: 0.6;
  &--1 { top: 40rpx; left: 12%; font-size: 56rpx; opacity: 0.7; }
  &--2 { top: 70rpx; right: 18%; font-size: 44rpx; opacity: 0.5; }
}

.garden-sun {
  position: absolute;
  top: 24rpx; right: 24rpx;
  font-size: 72rpx;
  animation: sun-glow 2s ease-in-out infinite;
}

.garden-soil {
  position: absolute;
  bottom: 0; left: 0; right: 0;
  height: 35%;
  background: linear-gradient(180deg, #a8c4a0 0%, #8cb08c 25%, #7baf7a 50%, #6b9a6b 75%, #5c8a5c 100%);
  border-radius: 50% 50% 0 0 / 20% 20% 0 0;
  box-shadow: inset 0 -60rpx 120rpx rgba(0, 0, 0, 0.15);
}
```

**植物排布方案（空间感透视）**：

当前植物使用固定 offsets，缺乏深度。改为基于 progress 和 index 的动态排布：

```tsx
// 植物排布算法：两排，后排（远）缩小，前排（近）放大
const getPlantLayout = (index: number, total: number, progress: number) => {
  const isBackRow = index < Math.ceil(total / 2)
  const rowSize = isBackRow ? Math.ceil(total / 2) : Math.floor(total / 2)
  const colIndex = isBackRow ? index : index - Math.ceil(total / 2)
  
  // 透视比例：后排 0.8，前排 1.0
  const scale = isBackRow ? 0.8 : 1.0
  // y 偏移：后排靠上，前排靠下
  const yOffset = isBackRow ? '-20rpx' : '40rpx'
  // x 均匀分布
  const xPercent = rowSize > 1 ? (colIndex / (rowSize - 1)) * 80 + 10 : 50
  
  return { left: `${xPercent}%`, top: yOffset, scale, zIndex: isBackRow ? 1 : 10 }
}
```

**JSX 结构**：

```tsx
{displayGoals.map((goal, index) => {
  const layout = getPlantLayout(index, displayGoals.length, progress)
  return (
    <View 
      key={goal.id}
      className="plant-slot"
      style={{
        left: layout.left,
        top: layout.top,
        transform: `scale(${layout.scale})`,
        zIndex: layout.zIndex
      }}
      onClick={() => handlePlantClick(goal)}
    >
      <PlantAvatar goal={goal} />
    </View>
  )
})}
```

#### 3.1.2 组件拆分方案

将 calendar/index.tsx（1100+行）拆分为以下子组件：

```
src/pages/calendar/
├── index.tsx                    # 主页面（状态管理 + 数据加载，<200行）
├── components/
│   ├── GardenScene.tsx          # 花园场景容器（天空+土地+植物排布）
│   ├── PlantSlot.tsx            # 单个植物位（emoji+树干+名称+按钮）
│   ├── WateringAnimation.tsx    # 浇水动画覆盖层（四阶段）
│   ├── HarvestAnimation.tsx     # 收获动画全屏覆盖
│   ├── WelcomeSeed.tsx          # 首次欢迎种子引导
│   ├── UnlockModal.tsx          # 种子解锁弹窗
│   ├── EasterEggModal.tsx       # 彩蛋中奖弹窗
│   ├── PlantDetailModal.tsx     # 植物详情弹窗（新增，见 3.1.4）
│   └── BreakBanner.tsx          # 断签安慰横幅
├── hooks/
│   ├── useWatering.ts           # 浇水动画状态机
│   ├── useHarvest.ts            # 收获动画状态机
│   └── useSeedUnlock.ts         # 种子解锁检测
└── garden.scss                  # 场景样式
```

**拆分优先级**：
1. `WateringAnimation.tsx` — 提取浇水四阶段动画（最大块内联样式）
2. `GardenScene.tsx` — 提取场景渲染（天空+土地+植物排布）
3. `PlantSlot.tsx` — 提取单个植物渲染
4. 其余按需拆分

#### 3.1.3 空状态设计

**当前空状态**（calendar/index.tsx:1068-1111）：
- 仅一个 🌱 emoji + "你的果园还空空的" 文案 + "去播种" 按钮
- 缺乏情感引导和视觉层次

**优化方案**：

```tsx
// 空状态 JSX 结构
<View className="garden-empty">
  {/* 动画种子 */}
  <View className="garden-empty__seed">
    <Text className="garden-empty__emoji">🌱</Text>
    <View className="garden-empty__soil" />
  </View>
  
  {/* 引导文案 */}
  <Text className="garden-empty__title">你的果园还空空的</Text>
  <Text className="garden-empty__desc">
    播下一颗种子，这里就会长出第一棵小树
  </Text>
  
  {/* 行动按钮 */}
  <Button 
    className="garden-empty__cta"
    onClick={() => Taro.switchTab({ url: '/pages/goals/index' })}
  >
    🌱 去播种
  </Button>
</View>
```

**CSS 类**（garden.scss）：

```scss
.garden-empty {
  position: absolute;
  bottom: 28%;
  left: 0; right: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  
  &__seed {
    display: flex;
    flex-direction: column;
    align-items: center;
    margin-bottom: 32rpx;
  }
  
  &__emoji {
    font-size: 96rpx;
    line-height: 1;
    animation: sprout-sway 3s ease-in-out infinite;
  }
  
  &__soil {
    width: 88rpx;
    height: 16rpx;
    background: rgba(74, 92, 66, 0.35);
    border-radius: 50%;
    margin-top: -6rpx;
  }
  
  &__title {
    font-size: 28rpx;
    font-weight: 600;
    color: #5d4037;
    margin-bottom: 12rpx;
  }
  
  &__desc {
    font-size: 24rpx;
    color: #8d6e63;
    margin-bottom: 32rpx;
  }
  
  &__cta {
    background: #8bc34a;
    color: #fff;
    border-radius: 40rpx;
    padding: 20rpx 48rpx;
    font-size: 28rpx;
    font-weight: 600;
    box-shadow: 0 4rpx 16rpx rgba(139, 195, 74, 0.4);
  }
}
```

#### 3.1.4 植物详情弹窗设计

**当前问题**：点击植物仅弹出简单进度信息，缺乏视觉层次和情感化设计。

**优化方案**：新增 `PlantDetailModal.tsx` 组件，展示植物完整信息。

```tsx
// PlantDetailModal JSX 结构
<Dialog open={showGoalModal} onOpenChange={handleCloseModal}>
  <DialogContent className="plant-detail-modal">
    {/* 顶部：植物展示区 */}
    <View className="plant-detail__hero">
      <PlantGrowth
        seedType={selectedGoal.seedType}
        completedDays={selectedGoal.completedDays}
        targetDays={selectedGoal.targetDays}
        streakDays={selectedGoal.streakDays}
      />
    </View>
    
    {/* 中部：目标信息 */}
    <View className="plant-detail__info">
      <Text className="plant-detail__name">{selectedGoal.name}</Text>
      <View className="plant-detail__stats">
        <View className="plant-detail__stat">
          <Text className="plant-detail__stat-value">{selectedGoal.completedDays}</Text>
          <Text className="plant-detail__stat-label">累计天数</Text>
        </View>
        <View className="plant-detail__stat">
          <Text className="plant-detail__stat-value">{selectedGoal.streakDays}</Text>
          <Text className="plant-detail__stat-label">连续天数</Text>
        </View>
        <View className="plant-detail__stat">
          <Text className="plant-detail__stat-value">{progressPercent}%</Text>
          <Text className="plant-detail__stat-label">成长进度</Text>
        </View>
      </View>
    </View>
    
    {/* 底部：状态文案 + 操作按钮 */}
    <View className="plant-detail__footer">
      <Text className="plant-detail__status">{statusText}</Text>
      <Button className="plant-detail__water-btn" onClick={() => handleWater(selectedGoal)}>
        {todayChecked ? '今日已浇水 ✅' : '浇水 💦'}
      </Button>
    </View>
  </DialogContent>
</Dialog>
```

---

### 3.2 播种页（goals）

#### 3.2.1 内联样式提取

**当前问题**：goals/index.tsx 全页使用内联 style（第 519-860 行），约 60+ 个 inline style 对象。

**提取方案**：

| 原内联样式位置 | 提取为 CSS 类名 | 放置文件 |
|----------------|----------------|----------|
| 第 519-526 行（页面容器） | `.goals-page` | `src/styles/pages/goals.scss` |
| 第 537-544 行（标题区） | `.goals-header`, `.goals-header__title`, `.goals-header__subtitle` | 同上 |
| 第 553-569 行（输入框容器） | `.goals-input-wrapper`, `.goals-input` | 同上 |
| 第 599-611 行（模板卡片） | `.template-card`, `.template-card--selected` | 同上 |
| 第 696-712 行（种子选择器项） | `.seed-picker__item`, `.seed-picker__item--selected`, `.seed-picker__item--locked` | 同上 |
| 第 770-797 行（周期选择按钮） | `.period-option`, `.period-option--active` | 同上 |
| 第 842-862 行（播种按钮） | `.sow-btn` | 同上 |

**示例提取**：

```scss
// src/styles/pages/goals.scss
.goals-page {
  width: 100%;
  min-height: 100vh;
  background: #f8fafc;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
}

.goals-header {
  margin-bottom: 36rpx;
  
  &__title {
    font-size: 44rpx;
    font-weight: 600;
    color: #5b7f5a;
    display: block;
  }
  
  &__subtitle {
    font-size: 26rpx;
    color: #94a3b8;
    margin-top: 12rpx;
    display: block;
  }
}

.goals-input-wrapper {
  background: #fff;
  border-radius: 32rpx;
  padding: 40rpx 48rpx;
  width: 100%;
  box-sizing: border-box;
  border: 4rpx solid #e8f0e8;
}

.template-card {
  display: flex;
  flex-direction: row;
  align-items: center;
  padding: 24rpx 32rpx;
  border-radius: 28rpx;
  background: #fff;
  border: 3rpx solid #f0f0f0;
  width: 100%;
  box-sizing: border-box;
  transition: all 0.2s ease;
  
  &--selected {
    background: #f0f9f0;
    border-color: #8cb08c;
  }
}

.seed-picker__item {
  width: calc(25% - 16rpx);
  min-width: 120rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20rpx 0;
  box-sizing: border-box;
  background: #fff;
  border: 2rpx solid #e2e8f0;
  border-radius: 28rpx;
  opacity: 1;
  
  &--selected {
    background: #f0f9f0;
    border-width: 4rpx;
    border-color: #8cb08c;
  }
  
  &--locked {
    background: #f5f5f5;
    opacity: 0.5;
  }
}

.sow-btn {
  width: 100%;
  box-sizing: border-box;
  background: #8cb08c;
  border-radius: 32rpx;
  padding: 48rpx 0;
  font-size: 32rpx;
  font-weight: 600;
  letter-spacing: 4rpx;
  border: none;
  margin-bottom: 80rpx;
  color: #fff;
}
```

#### 3.2.2 种子选择器优化

**当前问题**：
- 种子选择器用 `flex-wrap` + `calc(25% - 8px)` 布局，在小屏上挤压
- 解锁进度条仅进阶种子显示，稀有/传说种子缺少

**优化方案**：

```tsx
// 种子选择器重构 — 4列网格，统一解锁进度展示
<View className="seed-picker">
  {PLANTABLE_SEEDS.map(seed => {
    const unlocked = isSeedUnlocked(seed.type, unlockState)
    const progress = getUnlockProgress(seed, unlockState)
    
    return (
      <View
        key={seed.type}
        className={`seed-picker__item ${seedType === seed.type && unlocked ? 'seed-picker__item--selected' : ''} ${!unlocked ? 'seed-picker__item--locked' : ''}`}
        onClick={() => handleSeedClick(seed, unlocked)}
      >
        {/* 选中态角标 */}
        {seedType === seed.type && unlocked && (
          <View className="seed-picker__check">✓</View>
        )}
        
        {/* emoji */}
        <Text className="seed-picker__emoji">
          {unlocked ? seed.emoji : <View style={{ filter: getSeedShadowFilter(seed.rarity) }}>{seed.emoji}</View>}
        </Text>
        
        {/* 名称 */}
        <Text className="seed-picker__name">{seed.name}</Text>
        
        {/* 稀有度标签（非基础种子） */}
        {seed.rarity !== 'basic' && unlocked && (
          <Text className={`seed-picker__rarity seed-picker__rarity--${seed.rarity}`}>
            {RARITY_LABELS[seed.rarity]}
          </Text>
        )}
        
        {/* 解锁进度条（未解锁时统一显示） */}
        {!unlocked && progress.total > 0 && (
          <View className="seed-picker__progress">
            <View className="seed-picker__progress-bar">
              <View 
                className="seed-picker__progress-fill"
                style={{ width: `${Math.min((progress.progress / progress.total) * 100, 100)}%` }}
              />
            </View>
            <Text className="seed-picker__progress-text">{progress.displayText}</Text>
          </View>
        )}
      </View>
    )
  })}
</View>
```

#### 3.2.3 模板列表优化

**当前问题**：模板卡片使用 emoji + 文字 + 天数标签水平排列，信息密度低。

**优化方案**：保持现有结构不变，仅提取样式类名，增加选中态动画：

```scss
.template-card {
  // ... 上略
  
  &:active {
    transform: scale(0.98);
  }
  
  &__emoji {
    font-size: 48rpx;
    margin-right: 24rpx;
  }
  
  &__name {
    font-size: 28rpx;
    font-weight: 600;
    color: #475569;
  }
  
  &__tag {
    font-size: 22rpx;
    color: #94a3b8;
  }
  
  &__days {
    background: #f0f9f0;
    border-radius: 16rpx;
    padding: 4rpx 16rpx;
    flex-shrink: 0;
    
    &--selected {
      background: #8cb08c;
      color: #fff;
    }
  }
}
```

---

### 3.3 时光页（stats）

#### 3.3.1 热力图增强

**当前问题**：
- 热力图固定 12 个月视图，无时间范围切换
- 格子使用内联样式（第 449-465 行），大量重复 inline style

**优化方案**：

```tsx
// 新增时间范围切换
const [heatmapRange, setHeatmapRange] = useState<'3m' | '6m' | '12m'>('12m')

// 渲染
<View className="heatmap-toolbar">
  {(['3m', '6m', '12m'] as const).map(range => (
    <View
      key={range}
      className={`heatmap-toolbar__btn ${heatmapRange === range ? 'heatmap-toolbar__btn--active' : ''}`}
      onClick={() => { setHeatmapRange(range); loadHeatmap(range) }}
    >
      <Text>{range === '3m' ? '3个月' : range === '6m' ? '半年' : '1年'}</Text>
    </View>
  ))}
</View>
```

**热力图格子样式提取**：

```scss
// src/styles/pages/stats.scss
.heatmap-cell {
  width: 28rpx;
  height: 28rpx;
  margin-right: 4rpx;
  margin-bottom: 4rpx;
  border-radius: 6rpx;
  border: 2rpx solid transparent;
  box-sizing: border-box;
  
  &--0 { background-color: #ebf5f0; }
  &--1 { background-color: #a7f3d0; }
  &--2 { background-color: #6ee7b7; }
  &--3 { background-color: #34d399; }
  &--4 { background-color: #10b981; }
  &--future { background-color: transparent; }
  &--selected { border: 4rpx solid #059669; }
}
```

#### 3.3.2 指标卡片优化

**当前问题**：数字直接显示，无动画，无层次感。

**优化方案**：增加数字递增动画（P2）+ 统一卡片样式类。

```tsx
// 指标卡片组件
<View className="metric-card">
  <Calendar size={48} color="#059669" className="metric-card__icon" />
  <CountUp end={stats.totalCheckIns || 0} className="metric-card__value" />
  <Text className="metric-card__label">已陪伴你 🌻</Text>
</View>
```

```scss
.metric-card {
  padding: 32rpx;
  text-align: center;
  border-radius: 24rpx;
  background: #fff;
  box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.04);
  
  &__icon {
    margin: 0 auto 16rpx;
  }
  
  &__value {
    font-size: 40rpx;
    font-weight: 700;
    color: #059669;
    display: block;
  }
  
  &__label {
    font-size: 24rpx;
    color: #64748b;
  }
}
```

#### 3.3.3 种子图鉴样式统一

**当前问题**：图鉴在 goals 页和 stats 页重复实现，代码冗余，样式不一致。

**优化方案**：抽取共享组件 `SeedEncyclopedia`（见 4.3 节）。

---

### 3.4 果篮页（fruits）

#### 3.4.1 内联样式提取

**当前问题**：fruits 页 TailwindCSS 类名使用较好，但部分内联样式仍需统一。

**优化方案**：保持现有 TailwindCSS 类名风格，提取少量自定义样式：

```scss
// src/styles/pages/fruits.scss
.fruit-card {
  border-radius: 24rpx;
  overflow: hidden;
  background: #fff;
  box-shadow: 0 4rpx 16rpx rgba(0,0,0,0.04);
  
  &__emoji {
    font-size: 96rpx;
    text-align: center;
    margin-bottom: 24rpx;
  }
  
  &__name {
    font-size: 28rpx;
    font-weight: 500;
    color: #1e293b;
    text-align: center;
    margin-bottom: 8rpx;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }
  
  &__days {
    background: #f8fafc;
    border-radius: 16rpx;
    padding: 8rpx 16rpx;
    margin-bottom: 24rpx;
    text-align: center;
    font-size: 24rpx;
    color: #64748b;
  }
}

.fruit-empty {
  text-align: center;
  padding: 64rpx 32rpx;
  
  &__emoji {
    font-size: 96rpx;
    margin-bottom: 32rpx;
  }
  
  &__title {
    font-size: 30rpx;
    font-weight: 500;
    color: #475569;
    margin-bottom: 16rpx;
  }
  
  &__desc {
    font-size: 26rpx;
    color: #94a3b8;
    margin-bottom: 32rpx;
  }
}
```

#### 3.4.2 果实故事文案（P2）

在果实卡片中增加故事文案字段，展示用户坚持的故事：

```tsx
<View className="fruit-card__story">
  <Text className="fruit-card__story-text">
    {getFruitStory(fruit)}  {/* "用了21天，你把「每天读书30分钟」变成了习惯" */}
  </Text>
</View>
```

---

### 3.5 AI对话页（ai）

#### 3.5.1 输入栏固定定位修复

**当前问题**（ai/index.tsx:178-191, 285-298）：
- 输入栏使用 `position: fixed; bottom: 50px` 硬编码
- `50px` 是为了避开 tabBar，但在不同设备上 tabBar 高度不一致
- 空状态和有消息时输入栏代码重复（第 178-216 行 和 285-323 行完全重复）

**修复方案**：

1. **使用 `calc()` + `env(safe-area-inset-bottom)` 替代硬编码**：

```scss
// src/styles/pages/ai.scss
.ai-input-bar {
  position: fixed;
  bottom: calc(100rpx + env(safe-area-inset-bottom)); /* tabBar 高度约 100rpx + 安全区域 */
  left: 0;
  right: 0;
  display: flex;
  flex-direction: row;
  gap: 24rpx;
  padding: 32rpx;
  background-color: #fff;
  border-top: 2rpx solid #e2e8f0;
  z-index: 100;
}
```

> **注意**：微信小程序 tabBar 高度在不同设备上约为 98-110rpx（含安全区域），使用 `calc(100rpx + env(safe-area-inset-bottom))` 可覆盖大多数情况。若 tabBar 配置了 `custom: true`，则需改为 `bottom: 0`。

2. **提取输入栏为独立组件，消除重复**：

```tsx
// src/components/ai-input-bar/index.tsx
interface AIInputBarProps {
  value: string
  onChange: (value: string) => void
  onSend: () => void
  disabled?: boolean
}

export function AIInputBar({ value, onChange, onSend, disabled }: AIInputBarProps) {
  return (
    <View className="ai-input-bar">
      <View className="ai-input-bar__wrapper">
        <Input
          className="ai-input-bar__input"
          placeholder="输入你的问题..."
          value={value}
          onInput={(e) => onChange(e.detail.value)}
        />
      </View>
      <Button
        className="ai-input-bar__send"
        onClick={onSend}
        disabled={disabled}
      >
        <Send size={32} color="#ffffff" />
      </Button>
    </View>
  )
}
```

3. **页面中使用**：

```tsx
// 空状态和消息列表状态共用同一个 AIInputBar
return (
  <View className="ai-page">
    {/* ... 内容区域 ... */}
    <AIInputBar
      value={inputValue}
      onChange={setInputValue}
      onSend={sendMessage}
      disabled={!inputValue.trim() || loading}
    />
  </View>
)
```

#### 3.5.2 消息列表布局优化

**当前问题**：消息列表 `height: calc(100vh - 200px)` 硬编码，不适配。

**优化方案**：

```scss
.ai-page {
  min-height: 100vh;
  background: #f8fafc;
  padding: 32rpx;
  padding-bottom: calc(180rpx + env(safe-area-inset-bottom)); /* 给输入栏留空间 */
  box-sizing: border-box;
}

.ai-message-list {
  margin-bottom: 32rpx;
  /* 不再硬编码 height，使用 flex 自适应 */
}
```

---

### 3.6 引导页（intro）

#### 3.6.1 品牌名修复（P0）

**当前问题**（intro/index.tsx:34, 42）：
- 第 34 行：`果园日记 🌱` → 应为 `种光阴 🌱`
- 第 42 行：`果园日记是一款治愈系打卡小程序。` → 应为 `种光阴是一款治愈系打卡小程序。`

**修复方案**：

```tsx
// 第 34 行
<Text className="block text-3xl font-bold text-emerald-600 mb-4">种光阴 🌱</Text>

// 第 42 行
<Text className="block text-base text-slate-700 leading-relaxed text-center">
  种光阴是一款治愈系习惯养成小程序。{'\n'}
  把你的目标变成一棵果树，每天浇水打卡，{'\n'}
  看着它从种子发芽长大、开花结果。{'\n'}
  当果实成熟，收获的不仅是水果，{'\n'}
  更是坚持的自己。
</Text>
```

#### 3.6.2 视觉优化

**当前问题**：引导页使用 TailwindCSS 渐变背景，但功能卡片样式较为平淡。

**优化方案**（P2）：增加插画感和入场动画：

```tsx
// 功能卡片入场动画
<View 
  className="intro-feature-card"
  style={{ animationDelay: `${index * 0.15}s` }}
>
  <Text className="intro-feature-card__icon">{feature.icon}</Text>
  <Text className="intro-feature-card__title">{feature.title}</Text>
  <Text className="intro-feature-card__desc">{feature.desc}</Text>
</View>
```

```scss
.intro-feature-card {
  border: none;
  box-shadow: 0 4rpx 16rpx rgba(5, 150, 105, 0.08);
  background: rgba(255, 255, 255, 0.7);
  border-radius: 24rpx;
  padding: 32rpx;
  text-align: center;
  opacity: 0;
  animation: intro-card-in 0.5s ease-out forwards;
  
  &__icon {
    font-size: 60rpx;
    margin-bottom: 16rpx;
  }
  
  &__title {
    font-size: 28rpx;
    font-weight: 600;
    color: #1e293b;
    margin-bottom: 8rpx;
  }
  
  &__desc {
    font-size: 22rpx;
    color: #64748b;
  }
}

@keyframes intro-card-in {
  from { opacity: 0; transform: translateY(40rpx); }
  to { opacity: 1; transform: translateY(0); }
}
```

---

### 3.7 小程序配置修复（app.config.ts）

#### 3.7.1 导航栏标题修复

**当前问题**（app.config.ts:14）：`navigationBarTitleText: '花园日记'` → 应为 `'种光阴'`

**修复**：

```ts
// src/app.config.ts
window: {
  backgroundTextStyle: 'light',
  navigationBarBackgroundColor: '#f8fafc',
  navigationBarTitleText: '种光阴',
  navigationBarTextStyle: 'black'
}
```

#### 3.7.2 删除孤儿页面

**当前问题**：app.config.ts 的 `pages` 数组中包含 `pages/poster/index`（分享海报页），但 Spec 要求删除孤儿页面。

**注意**：fruits 页有 `Taro.navigateTo({ url: '/pages/poster/index' })` 引用（fruits/index.tsx:176），若保留 poster 页则需保留路由配置，若删除则需同时移除引用。建议保留 poster 页（它不是孤儿页面，有被引用），仅删除 index/harvest/statistics/target/share 这 5 个不在 pages 配置中但可能存在文件残留的页面。

---

## 四、全局组件设计

### 4.1 GreetingHeader 接入方案

**当前状态**：`src/components/greeting-header/index.tsx` 已实现，但未在 calendar 页面接入。

**接入方案**：

在 calendar/index.tsx 的顶部身份区上方插入 GreetingHeader：

```tsx
// calendar/index.tsx 顶部
import GreetingHeader from '@/components/greeting-header'

// render 中
<View style={{ minHeight: '100vh', background: '...', display: 'flex', flexDirection: 'column', padding: '32rpx 32rpx 0', boxSizing: 'border-box' }}>
  {/* 每日问候 + 天气 */}
  <GreetingHeader />
  
  {/* 顶部身份区 */}
  <View className="identity-bar">...</View>
  
  {/* 花园场景 */}
  <GardenScene ... />
</View>
```

**组件样式优化**：

当前 GreetingHeader 使用 TailwindCSS 类名，样式良好。建议增加：
- 问候语根据时间段变化（早上好/下午好/晚上好）
- 天气图标点击可展开详细天气信息

**API 响应结构适配**：

当前组件直接读取 `greetingRes?.data`，但后端返回格式为 `{ code: 200, data: { quote, author, greeting } }`。需修复数据提取逻辑：

```tsx
// greeting-header/index.tsx 修复
const fetchData = async () => {
  try {
    const greetingRes = await Network.request({ url: '/api/greeting/daily' })
    const weatherRes = await Network.request({ url: '/api/greeting/weather' })
    
    // 修复：提取 res.data.data 而非 res.data
    if (greetingRes.data?.code === 200) {
      setGreeting(greetingRes.data.data)
    }
    if (weatherRes.data?.code === 200) {
      setWeather(weatherRes.data.data)
    }
  } catch (err) {
    console.error('fetch greeting error:', err)
  } finally {
    setLoading(false)
  }
}
```

---

### 4.2 PlantGrowth 复用方案

**当前状态**：`src/components/plant-growth/index.tsx` 已实现，在 goals 页的目标列表中使用（goals/index.tsx:1462），但 calendar 页的植物展示未复用此组件，而是自行实现了 emoji 渲染逻辑。

**复用方案**：

1. **calendar 页植物详情弹窗中复用**（见 3.1.4）

2. **新增 `PlantAvatar` 轻量组件用于花园场景**：

calendar 花园场景需要的是精简版植物展示（仅 emoji + 树干 + 名称），不需要完整的进度条和里程碑。因此不建议直接复用 PlantGrowth，而是创建轻量版：

```tsx
// src/components/plant-avatar/index.tsx
interface PlantAvatarProps {
  seedType: string
  completedDays: number
  targetDays: number
  streakDays?: number
  size?: 'sm' | 'md' | 'lg'
  showName?: boolean
  showWaterButton?: boolean
  isWatering?: boolean
  onWater?: () => void
}

export function PlantAvatar({
  seedType, completedDays, targetDays, streakDays = 0,
  size = 'md', showName = false, showWaterButton = false,
  isWatering = false, onWater
}: PlantAvatarProps) {
  const progress = Math.min(Math.round((completedDays / targetDays) * 100), 100)
  const emoji = getPlantEmoji(seedType, progress)
  const micro = getMicroGrowthState(completedDays, targetDays)
  
  const sizeMap = {
    sm: { emoji: '48rpx', trunk: '0' },
    md: { emoji: '72rpx', trunk: `${micro.trunkHeight}px` },
    lg: { emoji: '120rpx', trunk: `${micro.trunkHeight * 1.5}px` }
  }
  
  return (
    <View className={`plant-avatar plant-avatar--${size}`}>
      {/* 连续天数角标 */}
      {streakDays > 0 && (
        <View className="plant-avatar__streak">
          <Text>☀️ {streakDays}</Text>
        </View>
      )}
      
      {/* 植物 emoji */}
      <Text className="plant-avatar__emoji" style={{ fontSize: sizeMap[size].emoji }}>
        {emoji}
      </Text>
      
      {/* 树干 */}
      {micro.trunkHeight > 0 && (
        <View 
          className="plant-avatar__trunk"
          style={{ height: sizeMap[size].trunk, width: `${micro.trunkWidth}px` }}
        />
      )}
      
      {/* 名称 */}
      {showName && (
        <Text className="plant-avatar__name">
          {goalName?.length > 4 ? goalName.slice(0, 4) + '..' : goalName}
        </Text>
      )}
      
      {/* 浇水按钮 */}
      {showWaterButton && onWater && (
        <View className="plant-avatar__water-btn" onClick={onWater}>
          <Text>浇水 💦</Text>
        </View>
      )}
    </View>
  )
}
```

3. **fruits 页果实展示复用**：fruits 页的果实 emoji 展示可复用 `PlantAvatar` 的 `size="lg"` 模式。

---

### 4.3 SeedEncyclopedia 共享组件设计

**当前问题**：种子图鉴在 goals/index.tsx（第 1104-1420 行，约 316 行）和 stats/index.tsx（第 534-797 行，约 263 行）中重复实现，样式和交互不一致。

**共享组件设计**：

```tsx
// src/components/seed-encyclopedia/index.tsx

interface SeedEncyclopediaProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  unlockState: UnlockState
  variant?: 'dialog' | 'inline'  // dialog 模式用于 goals 页弹窗，inline 模式用于 stats 页卡片
}

export function SeedEncyclopedia({
  open, onOpenChange, unlockState, variant = 'dialog'
}: SeedEncyclopediaProps) {
  // 收集进度
  const unlockedCount = unlockState.unlockedSeeds.length + unlockState.easterEggSeeds.length
  const totalCount = ALL_SEEDS.length + EASTER_EGG_SEEDS.length
  
  const content = (
    <View className="seed-encyclopedia">
      {/* 收集进度环 */}
      <View className="seed-encyclopedia__progress">
        <ProgressRing percent={(unlockedCount / totalCount) * 100} size={160}>
          <Text className="seed-encyclopedia__progress-text">
            {unlockedCount}/{totalCount}
          </Text>
        </ProgressRing>
      </View>
      
      {/* 分组渲染 */}
      {(['basic', 'advanced', 'rare', 'legendary', 'easter'] as const).map(rarity => (
        <SeedGroup
          key={rarity}
          rarity={rarity}
          seeds={ALL_SEEDS.filter(s => s.rarity === rarity)}
          unlockState={unlockState}
        />
      ))}
      
      {/* 抽奖彩蛋种子 */}
      <SeedGroup
        rarity="easter-egg"
        seeds={EASTER_EGG_SEEDS}
        unlockState={unlockState}
      />
      
      {/* 统计 */}
      <View className="seed-encyclopedia__stats">
        <View className="seed-encyclopedia__stat-row">
          <Text>已解锁种子</Text>
          <Text>{unlockState.unlockedSeeds?.length || 3} / {ALL_SEEDS.length}</Text>
        </View>
        <View className="seed-encyclopedia__stat-row">
          <Text>彩蛋种子</Text>
          <Text>{unlockState.easterEggSeeds?.length || 0} / {EASTER_EGG_SEEDS.length}</Text>
        </View>
      </View>
    </View>
  )
  
  if (variant === 'dialog') {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="seed-encyclopedia-dialog">
          <DialogHeader>
            <DialogTitle>
              <BookOpen size={40} color="#059669" />
              <Text>种子图鉴</Text>
            </DialogTitle>
          </DialogHeader>
          <ScrollView scrollY className="seed-encyclopedia-dialog__body">
            {content}
          </ScrollView>
        </DialogContent>
      </Dialog>
    )
  }
  
  return content
}
```

**子组件 SeedGroup**：

```tsx
// src/components/seed-encyclopedia/seed-group.tsx
interface SeedGroupProps {
  rarity: string
  seeds: SeedType[] | EasterEggSeed[]
  unlockState: UnlockState
}

function SeedGroup({ rarity, seeds, unlockState }: SeedGroupProps) {
  const unlockedInGroup = seeds.filter(s => 
    isSeedUnlocked(s.type, unlockState) || unlockState.easterEggSeeds?.includes(s.id)
  ).length
  const allUnlocked = unlockedInGroup === seeds.length
  
  return (
    <View className="seed-group">
      {/* 分组标题 */}
      <View className="seed-group__header">
        <Badge className={`seed-group__badge seed-group__badge--${rarity}`}>
          {RARITY_LABELS[rarity] || '彩蛋'}
        </Badge>
        <Text className="seed-group__count">{unlockedInGroup}/{seeds.length}</Text>
        {allUnlocked && <Text className="seed-group__complete">已集齐 ✨</Text>}
      </View>
      
      {/* 种子网格 */}
      <View className="seed-group__grid">
        {seeds.map(seed => (
          <SeedCard key={seed.type || seed.id} seed={seed} unlockState={unlockState} />
        ))}
      </View>
    </View>
  )
}
```

**替换计划**：

| 原位置 | 替换为 | 行数减少 |
|--------|--------|----------|
| goals/index.tsx 第 1104-1420 行 | `<SeedEncyclopedia variant="dialog" ... />` | -316 行 |
| stats/index.tsx 第 534-797 行 | `<SeedEncyclopedia variant="inline" ... />` | -263 行 |

---

## 五、交互动效规范

### 5.1 浇水动画

**当前实现**：calendar/index.tsx 中的四阶段动画（水壶出现 → 水滴下落 → 树摇晃 → 粒子绽放），效果良好。

**规范**：
- 阶段 1（0-100ms）：水壶 🪣 从顶部弹出，`cubic-bezier(0.34, 1.56, 0.64, 1)`
- 阶段 2（100-300ms）：水滴 💧 序列下落，每滴间隔 100ms
- 阶段 3（300-500ms）：树冠 wobble 摇晃 `0.4s ease-in-out`
- 阶段 4（500-1100ms）：✨ 粒子径向绽放 + 金色光晕
- 总时长：1100ms

**提取方案**：将 `startWateringSequence` 函数及动画状态提取到 `src/pages/calendar/hooks/useWatering.ts`。

### 5.2 收获动画

**当前实现**：五阶段全屏覆盖动画（蒙层 → 果实掉落 → 星星弹出 → 成功文字 → 按钮）。

**规范**：
- 阶段 1（0-300ms）：半透明蒙层淡入
- 阶段 2（300-700ms）：果实 emoji 从树上掉落，`ease-in` 加速
- 阶段 3（700-1100ms）：星星 ✨ 弹出，`cubic-bezier(0.34, 1.56, 0.64, 1)`
- 阶段 4（1100-1400ms）："收获成功"文字淡入
- 阶段 5（1400ms+）：操作按钮出现
- 总时长：约 1700ms

### 5.3 页面切换

**当前实现**：使用 Taro 默认 `switchTab` / `navigateTo` 转场。

**规范**：保持系统默认转场，不自定义。tabBar 切换无动画，页面导航使用系统默认右滑入。

### 5.4 数字递增动画（P2）

**用途**：stats 页指标卡片数字从 0 递增到目标值。

```tsx
// src/components/count-up/index.tsx
interface CountUpProps {
  end: number
  duration?: number  // ms，默认 800
  className?: string
}

export function CountUp({ end, duration = 800, className }: CountUpProps) {
  const [current, setCurrent] = useState(0)
  
  useEffect(() => {
    const startTime = Date.now()
    const timer = setInterval(() => {
      const elapsed = Date.now() - startTime
      const progress = Math.min(elapsed / duration, 1)
      // easeOutQuart
      const eased = 1 - Math.pow(1 - progress, 4)
      setCurrent(Math.round(end * eased))
      if (progress >= 1) clearInterval(timer)
    }, 16)
    return () => clearInterval(timer)
  }, [end, duration])
  
  return <Text className={className}>{current}</Text>
}
```

### 5.5 种子解锁动画

**规范**：
- 解锁弹窗：从底部滑入，`0.3s cubic-bezier(0.34, 1.56, 0.64, 1)`
- 种子 emoji：从灰度 → 彩色，`filter` 过渡 `0.5s`
- NEW 角标：脉冲动画 `new-dot-pulse 1.5s ease-in-out infinite`
- 即将解锁种子：抖动动画 `hint-wobble 1.5s ease-in-out infinite`

### 5.6 植物生长阶段切换

**规范**：
- 跨越生长阶段阈值时（如 20% → 21%）：emoji 弹跳 `grow-bounce 0.7s ease-out`
- 微变化（尺寸/旋转）：`font-size 1.2s ease-out, transform 1.2s ease-out`

---

## 六、实施优先级

### P0 — 阻塞性问题（必须立即修复）

| # | 任务 | 修改文件 | 具体修改 |
|---|------|----------|----------|
| 1 | 引导页品牌名修复 | `src/pages/intro/index.tsx` | 第 34 行 `果园日记` → `种光阴`；第 42 行 `果园日记` → `种光阴` |
| 2 | 导航栏标题修复 | `src/app.config.ts` | 第 14 行 `花园日记` → `种光阴` |
| 3 | 删除孤儿页面 | `src/pages/` | 删除 `index/`、`harvest/`、`statistics/`、`target/`、`share/` 五个目录（若存在） |
| 4 | CheckIns 表名修复 | 后端 API + 前端 Network 调用 | 确认后端表名为 `check_ins`，前端 API 路径 `/api/check-ins` 已正确（calendar/index.tsx:170, 258） |
| 5 | 种子类型对齐 | 后端 seeds 配置 + `src/config/seed-unlock.ts` | 后端对齐为 8 种基础种子（3 basic + 3 advanced + 2 legendary），前端 ALL_SEEDS 为 10 种（含 2 easter），需确认 easter 种子是否由前端管理 |
| 6 | 订阅消息模板 ID | `src/config/subscribe.ts` | 配置真实模板 ID（当前为占位值） |

### P1 — 重要优化

| # | 任务 | 修改文件 | 具体修改 |
|---|------|----------|----------|
| 1 | AI 页输入栏定位修复 | `src/pages/ai/index.tsx` | 删除 `bottom: 50px` 硬编码（第 180、287 行），提取为 `.ai-input-bar` CSS 类，使用 `calc(100rpx + env(safe-area-inset-bottom))` |
| 2 | AI 页输入栏组件提取 | 新建 `src/components/ai-input-bar/index.tsx` | 提取重复的输入栏代码（第 178-216 行 和 285-323 行），合并为单一组件 |
| 3 | AI 页消息列表高度修复 | `src/pages/ai/index.tsx` | 第 233 行 `height: calc(100vh - 200px)` → 移除固定高度，使用 flex 自适应 |
| 4 | 引导页品牌名修复（重复确认） | `src/pages/intro/index.tsx` | 同 P0-1 |
| 5 | calendar 页组件拆分 | 新建 `src/pages/calendar/components/` 目录 | 拆分为 `GardenScene`、`PlantSlot`、`WateringAnimation`、`HarvestAnimation`、`WelcomeSeed`、`UnlockModal`、`BreakBanner` |
| 6 | calendar 页内联样式提取 | 新建 `src/styles/garden.scss` + `src/styles/pages/calendar.scss` | 提取第 666-1600 行的 inline style 为 CSS 类 |
| 7 | goals 页内联样式提取 | 新建 `src/styles/pages/goals.scss` | 提取第 519-862 行的约 60 个 inline style 为 CSS 类 |
| 8 | GreetingHeader 接入 | `src/pages/calendar/index.tsx` | 在顶部身份区上方引入 `<GreetingHeader />` |
| 9 | GreetingHeader 数据修复 | `src/components/greeting-header/index.tsx` | 第 38-39 行修复响应数据提取，`res.data` → `res.data.data`（当 `code === 200` 时） |
| 10 | PlantGrowth 复用 | `src/pages/calendar/components/PlantDetailModal.tsx` | 在植物详情弹窗中复用 PlantGrowth 组件 |
| 11 | 种子图鉴组件抽取 | 新建 `src/components/seed-encyclopedia/` | 替换 goals/index.tsx 第 1104-1420 行和 stats/index.tsx 第 534-797 行 |
| 12 | AI 端点统一 | `src/pages/ai/index.tsx` + `src/pages/goals/index.tsx` | AI 对话使用统一端点 `/api/ai/chat`，goals 页园丁 AI 使用 `/api/ai/gardener-chat`，保持一致 |
| 13 | 统一样式体系 | 新建 `src/styles/tokens.css` | 定义全局 CSS 变量（颜色、字体、间距、圆角、阴影） |

### P2 — 体验提升（简要描述）

| # | 任务 | 描述 |
|---|------|------|
| 1 | 种子图鉴共享组件 | 完成 P1-11 后，进一步优化交互（筛选、搜索） |
| 2 | 花园空间感排布 | 实现 3.1.1 中的透视排布算法，后排植物缩小 0.8 倍 |
| 3 | 植物点击详情弹窗 | 实现 `PlantDetailModal` 组件（3.1.4 已设计） |
| 4 | 空状态优化 | 实现 3.1.3 中的空状态设计 |
| 5 | 热力图时间范围切换 | 实现 3.3.1 中的 3m/6m/12m 切换 |
| 6 | 年度报告 | 新增 `src/pages/report/index.tsx`，年度习惯数据可视化 |
| 7 | 指标卡片数字动画 | 实现 `CountUp` 组件（5.4 已设计） |
| 8 | 果实故事文案 | 后端新增 `story` 字段，fruits 页展示 |
| 9 | 引导页入场动画 | 实现 3.6.2 中的卡片入场动画 |
| 10 | PlantAvatar 轻量组件 | 实现 4.2 中的精简植物展示组件 |

---

## 附录：文件结构规划

```
src/
├── styles/
│   ├── tokens.css                 # 全局设计令牌（CSS 变量）
│   ├── garden.scss                # 花园场景样式
│   └── pages/
│       ├── calendar.scss          # 花园页样式
│       ├── goals.scss             # 播种页样式
│       ├── stats.scss             # 时光页样式
│       ├── fruits.scss            # 果篮页样式
│       ├── ai.scss                # AI页样式
│       └── intro.scss             # 引导页样式
├── components/
│   ├── greeting-header/           # 每日问候（已存在，修复数据提取）
│   ├── plant-growth/              # 植物生长（已存在，保持）
│   ├── plant-avatar/              # 轻量植物展示（新增）
│   ├── seed-encyclopedia/         # 种子图鉴共享组件（新增）
│   ├── ai-input-bar/              # AI输入栏（新增）
│   ├── count-up/                  # 数字递增动画（新增，P2）
│   └── progress-ring/             # 进度环（新增，P2）
├── pages/
│   ├── calendar/
│   │   ├── index.tsx              # 主页面（精简至 <200 行）
│   │   ├── components/
│   │   │   ├── GardenScene.tsx
│   │   │   ├── PlantSlot.tsx
│   │   │   ├── WateringAnimation.tsx
│   │   │   ├── HarvestAnimation.tsx
│   │   │   ├── WelcomeSeed.tsx
│   │   │   ├── UnlockModal.tsx
│   │   │   ├── EasterEggModal.tsx
│   │   │   ├── PlantDetailModal.tsx
│   │   │   └── BreakBanner.tsx
│   │   └── hooks/
│   │       ├── useWatering.ts
│   │       ├── useHarvest.ts
│   │       └── useSeedUnlock.ts
│   ├── goals/
│   │   └── index.tsx              # 精简后（移除图鉴代码，-316行）
│   ├── stats/
│   │   └── index.tsx              # 精简后（移除图鉴代码，-263行）
│   ├── fruits/
│   │   └── index.tsx
│   ├── ai/
│   │   └── index.tsx              # 修复输入栏定位
│   └── intro/
│       └── index.tsx              # 修复品牌名
└── config/
    └── seed-unlock.ts             # 种子配置（已存在，确认与后端一致）
```
