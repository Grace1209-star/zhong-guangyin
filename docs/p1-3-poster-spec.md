# P1-3 果篮分享海报 -- 产品 Spec

## 一、功能概述与目标

### 1.1 背景问题

**分析原文**: "果篮的「展示欲」没有被利用 -- 果篮目前是私人收藏。用户收获了 10 颗果实，最大的爽点应该是「给谁看看」。WeChat 生态天然适合分享。如果没有一键生成果篮海报的功能，就相当于把最自然的传播路径堵死了。"

当前 `src/pages/fruits/index.tsx`（果实藏品柜）页面仅展示果实列表，没有任何分享能力。项目全局也未使用 `useShareAppMessage`（在 `README.md` 生命周期 Hooks 列表中可见，但实际代码中无调用）。

### 1.2 设计目标

1. **满足展示欲**: 用户点击按钮后生成精美海报，可保存到相册或直接分享到微信聊天/朋友圈
2. **传播拉新**: 海报底部带小程序码，好友扫码直达小程序，形成自然增长飞轮
3. **治愈感延续**: 海报设计语言与项目 DESIGN.md 定义的"暖绿色、治愈系"风格完全一致
4. **可落地**: 基于微信小程序 Canvas 2D API + Taro 4 构建，参考社区成熟方案

### 1.3 非目标

- 不做 html2canvas / snapdom 方案（小程序环境不可用）
- 不做动态视频海报（首版仅静态图片）
- 不引入第三方 Painter 库（额外包体积，Canvas 2D 原生足够）
- 不做多套海报模板（首版仅一套，后续迭代扩展）

---

## 二、当前代码分析

### 2.1 果篮页面 (fruits)

**文件**: `src/pages/fruits/index.tsx`

```
当前结构:
├── 标题区: "果实藏品柜 🏆" + 副文案
├── 统计卡片: 收获果实数 / 总坚持天数 / 首次收获日期
├── 果实列表区: 2列网格，每卡显示种子 emoji + 目标名 + 日期 + 坚持天数 + 再种一次按钮
├── 成就激励区: <5颗提示差几颗解锁，>=5颗显示"自律达人"
```

**关键状态/数据**:
```typescript
interface Fruit {
  id: number;          // 果实ID
  goalId: number;      // 关联目标ID
  goalName: string;    // 目标名称
  seedType: string;    // 种子类型 (apple/orange/grape/...)
  seedName: string;    // 种子中文名
  seedEmoji: string;   // 种子emoji
  completedDays: number; // 坚持天数
  achievedAt: string;  // 收获日期
  canReplant: boolean; // 是否可轮回种植
}
```

**已有API**:
| API | 方法 | 用途 | 返回数据结构 |
|-----|------|------|-------------|
| `GET /api/goals/seeds` | GET | 获取种子类型列表 | `{ code, data: [{ type, name, emoji, color }] }` |
| `GET /api/fruits` | GET | 获取果实列表 | `{ code, data: Fruit[] }` |

**缺失的分享能力**:
- 无 `useShareAppMessage` 配置
- 无 Canvas 组件
- 无图片生成/保存逻辑
- 无小程序码获取接口

### 2.2 种子图鉴系统

**文件**: `src/config/seed-unlock.ts`

```
种子稀有度体系 (ALL_SEEDS):
├── 基础 3种: 🍎苹果 🍊橙子 🍋柠檬 (默认解锁)
├── 进阶 3种: 🍇葡萄 🍑桃子 🍓草莓 (连续打卡解锁)
├── 稀有 3种: 🫐蓝莓 🍉西瓜 🥭芒果 (累计收获/打卡解锁)
├── 传说 2种: 🍍菠萝 🥥椰子 (成就解锁)
├── 彩蛋 4种: ⭐星星果 🌈彩虹果 金色苹果 月光葡萄 (特殊解锁)
总计: 15种 (含3个彩蛋种子)
```

**解锁状态数据结构**:
```typescript
interface UnlockState {
  unlockedSeeds: string[]      // 已解锁种子类型
  totalHarvests: number        // 累计收获数
  maxContinuousDays: number    // 历史最高连续天数
  totalCheckInDays: number     // 累计打卡天数
  completedGoals: number       // 完成目标数
  easterEggSeeds: string[]     // 彩蛋种子列表
}
```

**海报可利用的数据**:
- `unlockedSeeds.length / ALL_SEEDS.length` → 种子图鉴完成度
- `totalHarvests` → 收获果实总数
- `maxContinuousDays` → 最长连续记录
- `totalCheckInDays` → 累计浇水天数（海报作为"累计天数"展示）

### 2.3 品牌文案系统

**文件**: `src/config/copywriting.ts`

```typescript
// Slogan - 可作为海报主标题
SLOGAN = '种一棵果树，等更好的自己 🌱'

// 分享卡片文案-场景B（坚持打卡中）可作为海报引用
checkIn: (goalName, days, stage) => `今天是我坚持${goalName}的第${days}天，小树已经${stage}啦 🌸`

// 邀请文案 - 海报引导语
invite: () => '来和我一起种果树吧，每天打卡就能收获果实 🌱'

// 打卡治愈语库 - 可随机选一条作为海报金句
CHECK_IN_MESSAGES = [
  '坚持的你真好看 ✨',
  '每一份坚持都算数 💪',
  '你在发光，你知道吗 🌟',
  // ... 共10条
]
```

### 2.4 设计规范

**文件**: `DESIGN.md`, `design_guidelines.md`

**配色方案**（海报可直接复用）:
| 用途 | 色值 | Tailwind | 应用位置 |
|------|------|----------|----------|
| 成长主色 | #059669 | emerald-600 | 主标题、强调元素 |
| 成功色 | #10b981 | emerald-500 | 统计数据、完成标记 |
| 成就色 | #f59e0b | amber-500 | 里程碑标识 |
| 背景 | #f8fafc | slate-50 | 海报底色 |
| 卡片 | #ffffff | white | 内容区背景 |

**设计原则**: 暖绿色治愈系，圆角卡片，留白充足，不嘈杂不催促，慢平滑安静。

### 2.5 数据结构 -- Server 侧

**文件**: `server/src/storage/database/shared/schema.ts`

```sql
-- fruits 表
CREATE TABLE fruits (
  id SERIAL PRIMARY KEY,
  goal_id INT NOT NULL,          -- 关联目标
  goal_name VARCHAR(100) NOT NULL,
  seed_type VARCHAR(20) NOT NULL, -- 种子类型
  completed_days INT NOT NULL,    -- 目标完成时累计天数
  target_days INT NOT NULL,       -- 目标设定天数
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- goals 表（部分字段）
-- streak_days INT    连续打卡天数
-- status VARCHAR     active/completed
-- cycle_count INT    完成轮数（轮回种植）
```

**数据库与前端数据映射差异**: 数据库 fruits 表存储 `completed_days`（果实收获时的累计天数），但前端 Fruit 接口展示了 `completedDays` 和 `achievedAt`。后端 fruits.service.ts 已完成 camelCase 转换。

### 2.6 项目技术栈

**文件**: `package.json`, `project.config.json`

| 技术 | 版本 | 用途 |
|------|------|------|
| Taro | 4.1.9 | 跨端框架 |
| React | 18.0.0 | 渲染框架 |
| TypeScript | 5.4.5 | 语言 |
| Tailwind CSS | 4.1.18 | 样式（`weapp-tailwindcss` 适配） |
| NestJS | 10.x | 后端服务 |
| Supabase + Drizzle | -- | 数据库 |
| lucide-react-taro | 1.4.1 | 图标库 |

**项目约束**:
- 主包 <= 2MB (`project.config.json`)
- TabBar 图标必须本地 PNG
- 推荐使用 `@/components/ui/*` 组件库
- 推荐使用 `Network.request` 而非 `Taro.request`

---

## 三、用户故事

**US-1**: 作为一个刚刚收获了 3 颗果实的用户，我希望点击"分享我的果园"按钮后，能看到一张精美的海报，上面展示我的果实、坚持天数和一句治愈的话，然后保存到相册或发给朋友。

**US-2**: 作为一个已经收集了 10+ 颗果实的"自律达人"，我希望海报上能看到"种子图鉴完成度"（如 10/15），这让我更有动力去解锁更多稀有种子。

**US-3**: 作为一个收到海报的朋友，我希望海报上有小程序码，扫码就能直达「种光阴」，让我也体验种果树的治愈感。

**US-4**: 作为一个半夜打开果篮的用户，我希望海报的色调是温暖的暖绿/奶油色系，不刺眼，符合产品整体治愈风格。

**US-5**: 作为产品运营，我希望海报底部的分享文案足够自然，不带硬推销感，让收到海报的人产生"想去看看"的冲动。

**US-6**: 作为一个网络不好的用户，我希望海报生成失败时能看到友好的错误提示，而不是白屏或闪退。

---

## 四、海报视觉设计

### 4.1 布局尺寸

```
海报尺寸: 750 x 1334 px (宽高比 9:16，适配微信朋友圈竖版展示)
安全区域: 左右各 40px 留白，内容区 670px宽
底部留白: 80px（小程序码区域）

┌──────────────────────────────────┐  750px
│  ┌──────────────────────────┐    │
│  │     🌳 暖绿渐变背景       │    │
│  │                          │    │
│  │  ┌─ 标题区 ────────────┐  │    │  120px
│  │  │  "种一棵果树，       │  │    │
│  │  │   等更好的自己 🌱"   │  │    │
│  │  └────────────────────┘  │    │
│  │                          │    │
│  │  ┌─ 用户信息区 ────────┐  │    │  80px
│  │  │  "自律达人  果园日记" │  │    │
│  │  └────────────────────┘  │    │
│  │                          │    │
│  │  ┌─ 数据展示区 ────────┐  │    │  160px
│  │  │  12颗   365天   8/15  │  │    │
│  │  │  收获  累计坚持 图鉴  │  │    │
│  │  └────────────────────┘  │    │
│  │                          │    │
│  │  ┌─ 果实陈列区 ────────┐  │    │  480px
│  │  │  🍎  🍊  🍋  🍇    │  │    │  (自适应)
│  │  │  🍑  🍓  🍉  🥭    │  │    │
│  │  │  🍍  🥥  ⭐  🌈    │  │    │
│  │  │     ...最多4行x4列   │  │    │
│  │  └────────────────────┘  │    │
│  │                          │    │
│  │  ┌─ 金句区 ────────────┐  │    │  100px
│  │  │  "每一份坚持都算数   │  │    │
│  │  │    💪"               │  │    │
│  │  └────────────────────┘  │    │
│  │                          │    │
│  │  ┌─ 小程序码区 ────────┐  │    │  260px
│  │  │       [小程序码]      │  │    │
│  │  │   扫码来看看我的果园   │  │    │
│  │  └────────────────────┘  │    │
│  │                          │    │
│  │        种光阴 · 果园日记   │    │  40px
│  └──────────────────────────┘    │
└──────────────────────────────────┘

海报高度: ~1334px (内容自适应，果实越多高度略增)
```

### 4.2 色彩方案

```
海报配色（强化暖绿色治愈感）:

背景:
  主渐变: #E8F5E9 (top) → #FFF8E1 (middle) → #FFFFFF (bottom)
  装饰圆: emerald-50 / amber-50 半透明大圆

标题区:
  主标题: #059669 (emerald-600)，36px，font-weight: bold
  副标题: #64748b (slate-500)，24px

数据卡片:
  背景: rgba(255,255,255,0.85)
  数字: #059669 (emerald-600)，48px bold
  标签: #64748b (slate-500)，22px

果实陈列:
  emoji: 原生大小 64px
  背景: rgba(255,255,255,0.7)，圆角16px
  稀有度边框: basic=无, advanced=#10b981, rare=#8b5cf6, legendary=#f59e0b, easter=#ec4899

金句区:
  文字: #1e293b (slate-800)，28px
  引号装饰: #059669，36px

小程序码区:
  背景: #ffffff，圆角24px
  引导文字: #64748b (slate-500)，22px
  "种光阴 · 果园日记": #059669 (emerald-600)，20px
```

### 4.3 果实陈列规则

```
最多展示 16 颗果实（4行 x 4列），超出显示 "+N 颗更多果实"

每颗果实渲染顺序:
1. 按 seedType 分组，相同类型放一起（视觉效果更整齐）
2. 按 achievedAt 时间倒序（最近收获的排前面）
3. 稀有度边框颜色不同:
   - basic (基础):    无边框
   - advanced (进阶):  emerald-200 浅绿边框
   - rare (稀有):      purple-200 浅紫边框
   - legendary (传说): amber-300 浅金边框
   - easter (彩蛋):    pink-300 浅粉边框

果实格子尺寸: 120x120px
果实 emoji 字号: 64px
间距: 16px gap
```

### 4.4 治愈金句选取规则

```typescript
// 从 copywriting.ts 的 CHECK_IN_MESSAGES 中根据数据动态选择:
const getPosterQuote = (fruits: Fruit[], streakDays: number): string => {
  if (fruits.length >= 10) return '你在发光，你知道吗 🌟'
  if (streakDays >= 30) return '每一份坚持都算数 💪'
  if (fruits.length >= 5) return '坚持的你真好看 ✨'
  if (fruits.length >= 3) return '离果实又近了一步 🍎'
  // 随机选取一条作为兜底
  return getRandomMessage(CHECK_IN_MESSAGES)
}
```

---

## 五、技术方案

### 5.1 方案选型: Canvas 2D vs 其他方案

| 方案 | 优势 | 劣势 | 结论 |
|------|------|------|------|
| **Canvas 2D (推荐)** | 小程序原生支持，性能好，可控性强，成熟稳定 | 绘制代码量较大，需手动布局 | **采用** |
| html2canvas | 开发效率高，直接截图 DOM | 小程序环境不支持，微信渲染机制不同 | 不适用 |
| 第三方 Painter 库 | 声明式配置海报 | 额外依赖增加包体积，版本兼容性风险 | 不采用 |
| 后端生成图片 | 前端逻辑简单 | 需要 Puppeteer/Sharp 等重型依赖，延迟高 | 不采用 |

### 5.2 Canvas 2D 使用方式

在 Taro 4 + 微信小程序环境中，Canvas 2D API 的使用方式：

**核心步骤**:
```tsx
// 1. 在页面中放置隐藏的 Canvas 组件
<Canvas
  type="2d"
  id="posterCanvas"
  style={{
    width: '750px',
    height: '1334px',
    position: 'fixed',
    left: '-9999px',  // 隐藏在屏幕外
    top: 0
  }}
/>

// 2. 通过 SelectorQuery 获取 Canvas 实例
const query = Taro.createSelectorQuery()
query.select('#posterCanvas')
  .fields({ node: true, size: true })
  .exec((res) => {
    const canvas = res[0].node
    const ctx = canvas.getContext('2d')
    
    // 设置 canvas 实际像素尺寸（避免模糊）
    const dpr = Taro.getSystemInfoSync().pixelRatio
    canvas.width = 750 * dpr
    canvas.height = 1334 * dpr
    ctx.scale(dpr, dpr)
    
    // 开始绘制...
  })

// 3. 绘制完成后导出为临时图片
Taro.canvasToTempFilePath({
  canvas: canvas,
  success: (res) => {
    // res.tempFilePath 即为生成的海报图片
    setPosterImage(res.tempFilePath)
  }
})
```

### 5.3 绘制顺序（分层渲染）

```
绘制流程（9步）:

Step 1: 绘制背景渐变
  - 使用 ctx.createLinearGradient() 从上到下暖绿→奶油白渐变
  - 绘制半透明装饰圆（emerald-50 和 amber-50）

Step 2: 绘制标题文字
  - "种一棵果树，等更好的自己 🌱"
  - 字体: bold 36px，颜色 emerald-600，居中对齐
  - 下方留白后绘制副标题 "...的果园日记"

Step 3: 绘制用户数据区（3 个圆角卡片）
  - 卡片 1: 收获果实数（fruits.length）
  - 卡片 2: 累计坚持天数（stats.totalCheckInDays / fruits.reduce sum）
  - 卡片 3: 种子图鉴进度（unlockedSeeds.length / ALL_SEEDS.length）
  - 每个卡片: 白色半透明背景，圆角 20px，阴影

Step 4: 绘制果实陈列区（4x4 网格）
  - 循环绘制 fruits 数组
  - 每个格子: 圆角矩形背景 + emoji 文字 + 稀有度彩色边框
  - 使用 ctx.fillText() 绘制 emoji（需注意 emoji 在 Canvas 中的渲染兼容性）
  - 超出 16 颗时最后显示 "+N 颗更多果实"

Step 5: 绘制治愈金句
  - 根据用户数据动态选择金句
  - 字体: 28px，颜色 slate-800
  - 两端加引号装饰 "「」"

Step 6: 绘制小程序码区域
  - 白色圆角卡片背景
  - ctx.drawImage() 绘制从后端获取的小程序码图片
  - 下方文字 "扫码来看看我的果园"

Step 7: 绘制底部品牌标识
  - "种光阴 · 果园日记"
  - 字体: 20px，颜色 emerald-600

Step 8: 导出临时图片
  - canvasToTempFilePath({ quality: 1 })

Step 9: 展示/预览
  - setState 设置 posterImage
  - 显示全屏预览弹窗，提供"保存相册"和"分享"按钮
```

### 5.4 后端新增接口

**新增**: 小程序码生成接口

```
POST /api/poster/wxacode
描述: 生成带参数的小程序码，用于海报底部
请求参数:
  {
    scene?: string    // 可选参数，如 "invite=用户ID"（来源追踪）
    page?: string     // 扫码进入的页面路径，默认 "pages/calendar/index"
    width?: number    // 码宽度，默认 280
  }
返回:
  {
    code: 200,
    data: {
      qrcodeUrl: string  // 小程序码的可访问 URL（TOS/本地临时文件路径）
    }
  }
```

**技术实现**（后端 NestJS）:
```typescript
// server/src/modules/poster/poster.controller.ts
import axios from 'axios'

@Controller('poster')
export class PosterController {
  // 获取 access_token
  private async getAccessToken(): Promise<string> {
    const res = await axios.get(
      `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${APP_ID}&secret=${APP_SECRET}`
    )
    return res.data.access_token
  }

  // 生成无限码
  @Post('wxacode')
  async getWxacode(@Body() body: { scene?: string; page?: string; width?: number }) {
    const accessToken = await this.getAccessToken()
    const response = await axios.post(
      `https://api.weixin.qq.com/wxa/getwxacodeunlimit?access_token=${accessToken}`,
      {
        scene: body.scene || '',
        page: body.page || 'pages/calendar/index',
        width: body.width || 280,
        check_path: false,
        env_version: 'release'
      },
      { responseType: 'arraybuffer' }
    )
    
    // 返回 base64 编码的图片数据
    const base64 = Buffer.from(response.data).toString('base64')
    return {
      code: 200,
      data: {
        qrcode: `data:image/png;base64,${base64}`
      }
    }
  }
}
```

**注意**: 当前项目 appid 为 `touristappid`（测试号），小程序码生成需要在正式环境中才能正常工作。开发阶段可以用以下替代方案：
1. 本地准备一张通用小程序码占位图，放在 `src/assets/poster/wxacode-placeholder.png`
2. 后端接口返回占位图或真实码，前端统一按 URL 加载
3. Demo 数据中的小程序码可使用二维码生成库（如 `qrcode`）生成普通二维码作为开发占位

### 5.5 新增前端页面/组件结构

```
新增文件:
├── src/pages/poster/index.tsx          # 海报生成页（独立页面，通过 navigateTo 进入）
├── src/pages/poster/index.config.ts    # 页面配置
├── src/hooks/use-poster-canvas.ts      # Canvas 2D 绘制 Hook（核心逻辑）
└── src/assets/poster/wxacode-placeholder.png  # 开发阶段小程序码占位图

修改文件:
├── src/pages/fruits/index.tsx          # 新增"分享果园"按钮入口
├── src/app.config.ts                   # 注册海报页面路径
└── server/src/modules/poster/          # 后端海报模块（小程序码生成）
```

### 5.6 use-poster-canvas Hook 核心设计

```typescript
// src/hooks/use-poster-canvas.ts
import { useCallback, useRef, useState } from 'react'
import Taro from '@tarojs/taro'
import { Network } from '@/network'

interface PosterData {
  fruits: Fruit[]
  stats: {
    totalCheckIns: number
    streakDays: number
    longestStreak: number
    totalGoals: number
    completedGoals: number
  }
  unlockState: UnlockState
  wxacodeUrl: string
}

export function usePosterCanvas() {
  const [posterImage, setPosterImage] = useState<string>('')
  const [drawing, setDrawing] = useState(false)
  const canvasRef = useRef<any>(null)

  const drawPoster = useCallback(async (data: PosterData) => {
    setDrawing(true)
    try {
      // 1. 获取 Canvas 节点
      const canvas = await getCanvasNode()
      const ctx = canvas.getContext('2d')
      const dpr = Taro.getSystemInfoSync().pixelRatio
      
      canvas.width = 750 * dpr
      canvas.height = 1334 * dpr
      ctx.scale(dpr, dpr)
      
      // 2. 绘制各层（见 5.3 节详细步骤）
      await drawBackground(ctx)
      await drawTitle(ctx)
      await drawStats(ctx, data)
      await drawFruitsGrid(ctx, data.fruits)
      await drawQuote(ctx, data)
      await drawWxacode(ctx, data.wxacodeUrl)
      await drawFooter(ctx)
      
      // 3. 导出图片
      const tempFilePath = await exportCanvas(canvas)
      setPosterImage(tempFilePath)
      
    } catch (err) {
      console.error('海报绘制失败:', err)
      Taro.showToast({ title: '海报生成失败，请重试', icon: 'error' })
    } finally {
      setDrawing(false)
    }
  }, [])

  return { posterImage, drawing, drawPoster, canvasRef }
}
```

### 5.7 海报生成流程

```
用户操作流:

1. 果篮页面(fruits) → 点击"分享我的果园"按钮
              ↓
2. 调用 Taro.navigateTo({ url: '/pages/poster/index' })
              ↓
3. 海报页面加载:
   - 并行请求数据:
     * GET /api/fruits         → 果实列表
     * GET /api/stats/overview → 统计数据
     * POST /api/poster/wxacode → 小程序码
   - 显示 loading 动画（暖绿色骨架屏）
              ↓
4. Canvas 绘制:
   - usePosterCanvas hook 执行 drawPoster()
   - 绘制完成后 canvasToTempFilePath 导出
   - 进度提示: "海报生成中..."
              ↓
5. 海报预览:
   - 全屏展示生成的海报图片
   - 底部操作栏: [保存到相册] [分享给好友]
   - 点击图片可放大预览 (Taro.previewImage)
              ↓
6. 保存到相册:
   - 检查相册权限 (Taro.getSetting)
   - 未授权 → 引导授权 (Taro.authorize + openSetting)
   - 已授权 → Taro.saveImageToTempFilePath + saveImageToPhotosAlbum
              ↓
7. 分享微信聊天:
   - Taro.showShareImageMenu({ path: posterImage })
   - （微信新版API，直接拉起分享选择器）
```

### 5.8 权限处理

```typescript
// 保存到相册的权限处理
const saveToAlbum = async (imagePath: string) => {
  try {
    // 检查授权状态
    const setting = await Taro.getSetting()
    if (!setting.authSetting['scope.writePhotosAlbum']) {
      // 未授权，发起授权请求
      await Taro.authorize({ scope: 'scope.writePhotosAlbum' })
    }
    
    // 保存图片
    await Taro.saveImageToPhotosAlbum({ filePath: imagePath })
    Taro.showToast({ title: '已保存到相册', icon: 'success' })
    
  } catch (err: any) {
    if (err.errMsg?.includes('auth deny')) {
      // 用户拒绝授权，引导去设置页
      Taro.showModal({
        title: '保存图片需要相册权限',
        content: '请在设置中允许"保存到相册"权限',
        confirmText: '去设置',
        success: (res) => {
          if (res.confirm) {
            Taro.openSetting()
          }
        }
      })
    } else {
      Taro.showToast({ title: '保存失败', icon: 'error' })
    }
  }
}
```

---

## 六、数据模型

### 6.1 前端 PosterData

```typescript
interface PosterData {
  fruits: Fruit[]                          // 果实列表
  stats: PosterStats                       // 统计数据
  unlockState: PosterUnlockState           // 解锁状态（精简版）
  wxacodeUrl: string                       // 小程序码图片URL
  userQuote: string                        // 治愈金句
}

interface PosterStats {
  fruitCount: number          // 收获果实总数 = fruits.length
  totalCheckInDays: number    // 累计打卡天数 = sum of completedDays
  streakDays: number          // 当前连续打卡天数
  longestStreak: number       // 历史最长连续天数
  completedGoals: number      // 已完成目标数
  seedProgress: number        // 种子图鉴进度 (已解锁/总数)
  seedProgressTotal: number   // 种子总数 (ALL_SEEDS.length, 当前15)
}

interface PosterUnlockState {
  unlockedCount: number       // 已解锁种子数
  totalCount: number          // 种子总数 (15)
  easterEggCount: number      // 彩蛋种子数
}
```

### 6.2 后端 API 汇总

| API | 方法 | 用途 | 响应格式 |
|-----|------|------|---------|
| `GET /api/fruits` | GET | 获取果实列表 | `{ code, data: Fruit[] }` |
| `GET /api/stats/overview` | GET | 获取统计数据 | `{ code, data: StatsData }` |
| `POST /api/poster/wxacode` | POST | 生成小程序码 | `{ code, data: { qrcode } }` |

**说明**: `GET /api/fruits` 和 `GET /api/stats/overview` 是已有接口，无需后端改动。仅需新增 `POST /api/poster/wxacode`。

---

## 七、实现步骤

| 步骤 | 文件 | 工作内容 | 预估工时 |
|------|------|----------|---------|
| 1 | `server/src/modules/poster/` | 新增 Poster 模块，实现小程序码生成接口 | 2h |
| 2 | `src/hooks/use-poster-canvas.ts` | 核心 Canvas 2D 绘制 Hook（背景、标题、数据、果实、金句、小程序码、底部） | 4h |
| 3 | `src/pages/poster/index.tsx` | 海报预览页（数据加载、Canvas 绘制、保存/分享按钮） | 2h |
| 4 | `src/pages/poster/index.config.ts` | 页面配置 | 0.5h |
| 5 | `src/pages/fruits/index.tsx` | 在果篮页面新增"分享我的果园"按钮入口 | 1h |
| 6 | `src/app.config.ts` | 注册海报页面路径 | 0.5h |
| 7 | `src/assets/poster/` | 准备小程序码占位图（开发环境） | 0.5h |
| 8 | 联调&测试 | 多种果实数量、权限处理、异常降级测试 | 2h |
| **合计** | | | **12.5h** |

---

## 八、验收条件（10条）

**AC-1 入口可见**: 果篮页面（fruits）中存在"分享我的果园"按钮，样式为 emerald-500 品牌色，位置在统计卡片下方、果实列表上方。

**AC-2 海报生成成功**: 点击按钮后，能成功生成一张 750x1334 像素的海报图片，包含标题、用户数据、果实陈列、治愈金句、小程序码五个区域。

**AC-3 果实正确展示**: 海报上的果实 emoji 与果篮页面中的 `seedEmoji` 字段一致，稀有度边框颜色正确（基础无边框、进阶浅绿、稀有浅紫、传说浅金、彩蛋浅粉），排列不超过 4 行，超出 16 颗时显示 "+N 颗更多果实"。

**AC-4 数据准确性**: 海报上展示的"收获果实数"、"累计坚持天数"、"种子图鉴进度"三个指标数据与 `GET /api/fruits`、`GET /api/stats/overview` 返回数据及本地 `UnlockState` 一致。

**AC-5 保存到相册**: 点击"保存到相册"按钮后，正确的完整流程为：检查权限 → 未授权则弹窗引导 → 授权后保存成功并 Toast 提示；拒绝权限后引导到小程序设置页。

**AC-6 分享功能**: 海报预览页面底部提供"分享给好友"按钮，点击后调用 `Taro.showShareImageMenu()` 或拉起微信原生分享面板（`useShareAppMessage` 配置），分享图片为生成的海报。

**AC-7 小程序码**: 海报底部显示有效的小程序码图片（正式环境使用微信 `wxacode.getUnlimited` 生成，开发环境使用占位图），小程序码大小 280x280px，背景白色圆角卡片。

**AC-8 治愈文案**: 海报中引用一句治愈系金句，金句根据果实数量和连续天数动态选择（>=10颗 → "你在发光，你知道吗"；>=30天 → "每一份坚持都算数"；>=5颗 → "坚持的你真好看"...等）。

**AC-9 视觉风格一致**: 海报配色使用系统定义的 emerald/green/amber 暖绿色系，字体排版清晰，设计风格符合 `DESIGN.md` 的"温暖治愈、不嘈杂、有呼吸感"原则，与现有果篮/日历页面风格统一。

**AC-10 异常降级**: 海报生成过程中出现网络错误（接口超时/返回异常）时，展示错误提示"海报生成失败，请检查网络后重试"，并提供"重试"按钮；Canvas 绘制异常时展示 Toast 提示，不导致页面白屏或闪退。

---

## 九、风险与注意事项

1. **Canvas emoji 渲染兼容性**: 微信小程序的 Canvas 2D API 对 emoji 的渲染在不同系统版本上表现可能不一致（iOS 通常支持良好，部分旧版 Android 可能显示为方块）。**缓解措施**: 使用 `ctx.fillText(emoji, x, y)` 前设置合适的字体族 `ctx.font = '64px sans-serif'`，并在真机测试时覆盖 iOS 14+ / Android 10+。

2. **小程序码生成依赖正式 AppID**: 当前项目 appid 为 `touristappid`（测试号），`wxacode.getUnlimited` 接口在测试号上不可用。**缓解措施**: 开发阶段使用本地占位图 + 二维码替代方案；部署前配置正式 AppID 和 AppSecret。

3. **Canvas 节点获取时机**: Canvas 2D 需要页面 onReady 后才能通过 SelectorQuery 获取到节点。**缓解措施**: 使用 `useReady` Hook 确保 Canvas 已挂载后再执行绘制。

4. **包体积约束**: 主包 <= 2MB。**缓解措施**: 海报绘制逻辑代码量有限（约 400-500 行），不引入额外依赖库，包体积增量可控。

5. **绘图性能**: 750x1334 的 Canvas 在高 dpr 设备上内存占用较大。**缓解措施**: 绘制完成后及时清理临时数据，避免内存泄漏；海报页面卸载时清理 canvas 引用。
