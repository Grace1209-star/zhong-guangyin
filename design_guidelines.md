# 自律养成计划 - 设计指南

## 品牌定位

**应用定位**：种果树打卡小程序 - 一款治愈成长型应用，让每个目标变成一颗果树，每天打卡浇水，见证从种子到果实的过程。

**设计风格**：温暖、治愈、有陪伴感。像一个阳光明媚的果园，不催促不焦虑，温柔记录每一天的成长。

**目标用户**：希望培养自律习惯、需要可视化激励的人群，渴望温柔陪伴而非严苛督促。

---

## 品牌文案

### Slogan

> **种一棵果树，等更好的自己 🌱**

（10字，温暖治愈，突出"种树"核心玩法和成长主题）

### 产品介绍

> 每一个目标都是一颗果树。每天打卡浇水，看着它从种子发芽、长成大树、开花结果。完成目标后收获果实，存入专属藏品柜。温柔陪伴你的每一次坚持，让自律变成一场治愈的成长之旅。

（约70字，说明玩法、收获感、治愈风格）

### 分享卡片文案

| 场景 | 文案 |
|------|------|
| **收获果实** | "我收获了人生第一颗【水果名】，用了X天 🍎" |
| **坚持打卡** | "今天是我坚持【目标名】的第X天，小树已经开花啦 🌸" |
| **邀请好友** | "来和我一起种果树吧，每天打卡就能收获果实 🌱" |

---

## 配色方案

### 主色板

| 用途 | 色值 | Tailwind 类名 | 使用场景 |
|------|------|---------------|----------|
| **成长主色** | `#059669` | `bg-emerald-600 / text-emerald-600` | 主按钮、打卡标记、强调元素 |
| **成功色** | `#10b981` | `bg-emerald-500 / text-emerald-500` | 打卡完成状态、成功提示 |
| **成就色** | `#f59e0b` | `bg-amber-500 / text-amber-500` | 里程碑达成、特殊成就 |
| **背景** | `#f8fafc` | `bg-slate-50` | 页面背景 |
| **卡片** | `#ffffff` | `bg-white` | 卡片背景、容器 |

### 中性色

| 用途 | 色值 | Tailwind 类名 |
|------|------|---------------|
| **文字主色** | `#1e293b` | `text-slate-800` |
| **文字辅色** | `#64748b` | `text-slate-500` |
| **边框/分割** | `#e2e8f0` | `border-slate-200` |

### 语义色

| 用途 | 色值 | Tailwind 类名 |
|------|------|---------------|
| **警示/中断** | `#ef4444` | `bg-red-500 / text-red-500` |

### 渐变（仅用于进度条）

```tsx
// 进度条渐变：成长 → 成就
<View className="bg-gradient-to-r from-emerald-500 to-amber-400" />
```

---

## 字体规范

| 层级 | Tailwind 类名 | 使用场景 |
|------|---------------|----------|
| **H1 页面标题** | `text-2xl font-semibold text-slate-800` | 页面顶部标题 |
| **H2 卡片标题** | `text-lg font-medium text-slate-800` | 卡片、模块标题 |
| **正文** | `text-base font-normal text-slate-700` | 主要内容文字 |
| **说明文字** | `text-sm text-slate-500` | 说明、提示文字 |
| **数字强调** | `text-xl font-bold text-emerald-600` | 连续天数、统计数据 |

---

## 间距系统

| 类型 | Tailwind 类名 | 说明 |
|------|---------------|------|
| **页面边距** | `p-4` 或 `px-4 py-6` | 页面四周留白 |
| **卡片内边距** | `p-4` | Card 内部空间 |
| **列表间距** | `gap-4` 或 `space-y-4` | 垂直排列的项目间距 |
| **元素间距** | `gap-2` 或 `gap-3` | 同一行内元素间距 |

---

## 容器样式原则

| 类型 | Tailwind 类名 |
|------|---------------|
| **圆角** | `rounded-xl`（卡片）、`rounded-lg`（小元素） |
| **阴影** | `shadow-sm`（卡片，轻微阴影） |
| **边框** | `border border-slate-200` |

---

## 组件使用原则

**核心原则**：通用 UI 组件优先使用 `@/components/ui/*`，不手搓。

| 组件类型 | 导入路径 | 使用场景 |
|----------|----------|----------|
| **Button** | `@/components/ui/button` | 打卡按钮、确认操作 |
| **Card** | `@/components/ui/card` | 目标卡片、统计卡片 |
| **Progress** | `@/components/ui/progress` | 目标进度条 |
| **Badge** | `@/components/ui/badge` | 目标分类标签、状态标签 |
| **Calendar** | `@/components/ui/calendar` | 日历打卡视图 |
| **Tabs** | `@/components/ui/tabs` | 页面内容切换 |
| **Dialog** | `@/components/ui/dialog` | 创建目标弹窗 |
| **Input** | `@/components/ui/input` | 目标名称输入 |
| **Textarea** | `@/components/ui/textarea` | AI 对话输入 |
| **Toast** | `@/components/ui/toast` | 操作反馈提示 |
| **Skeleton** | `@/components/ui/skeleton` | 加载态 |

**页面结构容器**：使用 `@tarojs/components` 的 `View` 和 `Text`，但按钮、输入框、卡片等通用组件必须从组件库导入。

---

## 导航结构

**TabBar 页面**：

| 页面 | 路径 | 功能 |
|------|------|------|
| **日历** | `pages/calendar/index` | 日历打卡视图、每日打卡 |
| **目标** | `pages/goals/index` | 目标列表、进度追踪 |
| **AI助手** | `pages/ai/index` | 个性化建议、激励对话 |
| **统计** | `pages/stats/index` | 数据统计、完成率分析 |

**图标**：
- 日历：`Calendar`（lucide）
- 目标：`Target`
- AI助手：`Sparkles`
- 统计：`BarChart3`

**TabBar 配置**：
- 未选中色：`#64748b`（slate-500）
- 选中色：`#059669`（emerald-600）
- 背景：`#ffffff`

---

## 状态展示原则

| 状态 | 视觉风格 |
|------|----------|
| **加载态** | `Skeleton` 组件，灰白占位 |
| **空状态** | 简洁文字 + 轻图标，如"暂无打卡记录，开始你的自律之旅吧" |
| **完成态** | 绿色勾号或圆形标记 |
| **中断态** | 红色警示，提示"连续打卡中断" |

---

## 小程序约束

- **包体积**：主包 ≤ 2MB，图片资源使用 TOS
- **图标**：TabBar 图标必须使用本地 PNG，通过 CLI 生成
- **图片**：所有非 TabBar 图片必须上传 TOS，使用 URL
- **性能**：避免复杂动画，保持简洁

---

## 页面结构示例

```tsx
// 页面基本结构
<View className="min-h-screen bg-slate-50 p-4">
  {/* 标题区 */}
  <Text className="block text-2xl font-semibold text-slate-800 mb-6">
    日历打卡
  </Text>
  
  {/* 内容区 */}
  <Card className="mb-4">
    <CardContent className="p-4">
      {/* 内容 */}
    </CardContent>
  </Card>
  
  {/* 底部操作区 -避开TabBar */}
  <View style={{ position: 'fixed', bottom: 50, left: 0, right: 0, padding: '16px' }}>
    <Button className="bg-emerald-600 text-white">今日打卡</Button>
  </View>
</View>
```