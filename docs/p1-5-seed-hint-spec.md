# P1-5 种子图鉴模糊提示 — 产品 Spec

## 一、需求背景

当前图鉴中未解锁的种子全部显示灰色锁图标，用户不知道是什么种子也不知道怎么解锁，完全没有"我想要"的驱动力。核心目标：把图鉴从未解锁时的"冷冰冰的锁"变成"诱人的谜题"，激活收集欲。

## 二、当前状态分析

- 种子数据：`src/config/seed-unlock.ts`，15种常规种子+3种彩蛋抽奖
- 解锁条件：三种正则匹配——连续打卡≥N天、累计打卡≥N天、累计收获≥N颗
- 解判断函数：`checkUnlockCondition()` 返回 `{ canUnlock, progress: string }`（progress 是拼接字符串如"5/7 天连续"）
- 图鉴入口1：播种页 Dialog 弹窗 (goals/index.tsx)，入口2：统计页 Card (stats/index.tsx)
- 存储：纯前端 localStorage (`seed_unlock_state`)

## 三、模糊化策略矩阵

| 稀有度 | 影子效果 | 名称展示 | 条件展示 | 进度条 |
|--------|----------|----------|----------|--------|
| basic | 已解锁 | 正常 | 正常 | 无 |
| advanced | grayscale(1) brightness(1.8) | 显示名称 | 条件+进度 | 显示 |
| rare | grayscale(1) brightness(1.5) blur(2px) | 显示名称 | 条件(无具体数值) | 隐藏 |
| legendary | grayscale(1) brightness(1.2) blur(4px) | "???" | 神秘提示 | 隐藏 |
| easter | 🥚+? emoji | "???" | "全靠运气 ✨" | 隐藏 |

## 四、核心功能

### 4.1 影子渲染
- 仅对 emoji 元素应用 CSS filter，文字/进度条不受影响
- 使用独立 View 包裹 emoji 与卡片内容

### 4.2 进度条
- 仅 advanced 稀有度显示（有明确数值条件）
- 4px 高，emerald-400 色，圆角
- 右侧显示 "5/7 天" 格式进度文本

### 4.3 接近解锁动效 (progress >= 80%)
- 卡片边框 emerald-300 脉动 (unlock-pulse 2s)
- 影子 emoji 微震动 (hint-wobble 1.5s)
- 进度条闪光 (bar-shimmer 1s)

### 4.4 收集进度环
- 图鉴顶部的 SVG 圆环指示器
- 中心显示 "X/18" (已解锁/总数)
- 圆环进度对应百分比

### 4.5 分组计数
- 每组标题旁："2/3" 计数
- 全收集显示 "已集齐 ✨"

### 4.6 NEW 角标
- UnlockState 新增 newlyUnlocked: string[]
- 关闭 Dialog 或 stats 页面 onShow 时清除

## 五、数据层变更

- 新增 UnlockProgress 接口（结构化进度）
- 新增 getUnlockProgress() 函数
- UnlockState 新增 newlyUnlocked 字段
- MYSTERY_HINTS 神秘提示映射

## 六、改动文件

1. `src/config/seed-unlock.ts` — 数据层 +80行
2. `src/app.css` — 4个关键帧动画 +40行
3. `src/pages/goals/index.tsx` — 图鉴 Dialog 重构 +150行
4. `src/pages/stats/index.tsx` — 图鉴 Card 重构 +80行

## 七、验收条件 (10条)

- **AC-1** 影子效果：解锁种子按稀有度显示不同模糊程度的灰色影子
- **AC-2** 名称差异化：adv/rare 显示名，legend/easter 显示"???"
- **AC-3** 进度条：adv 种子显示 emerald-400 进度条+进度文本
- **AC-4** 接近解锁特效：>=80% 时边框脉动+影子震动+进度条闪光
- **AC-5** 收集进度环：顶部 SVG 圆环显示 X/Y
- **AC-6** 分组计数：每组旁显示已解锁/总数，全收集显示✨
- **AC-7** NEW 角标：新解锁种子红色脉冲+NEW，关闭后消失
- **AC-8** 模糊不溢出：filter 仅应用于 emoji 元素
- **AC-9** 低保真兼容：iPhone SE 正常渲染
- **AC-10** 向后兼容：旧接口不受影响
