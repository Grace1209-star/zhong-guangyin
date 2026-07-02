# P1-4 断签温柔策略 — 产品 Spec

## 一、当前代码分析

### 1.1 Streak 计算逻辑（核心）

**文件**: `server/src/modules/goals/goals.service.ts`

```typescript
// 计算连续打卡天数（当前逻辑，无任何缓冲）
const uniqueDates = [...new Set(allCheckIns?.map(c => c.date) || [])].sort().reverse()
let newStreakDays = 0

if (uniqueDates.length > 0 && uniqueDates[0] === today) {
  for (let i = 0; i < uniqueDates.length; i++) {
    const expectedDate = new Date(today)
    expectedDate.setDate(expectedDate.getDate() - i)
    const expectedDateStr = expectedDate.toISOString().split('T')[0]
    
    if (uniqueDates[i] === expectedDateStr) {
      newStreakDays++
    } else {
      break  // <-- 断签直接归零，无缓冲
    }
  }
}
```

- 按自然日（YYYY-MM-DD）计算，非 24 小时窗口
- 从今天开始逐日向回检查，遇到第一个缺口即停止
- **没有任何缓冲/冻结/补救机制**

### 1.2 数据库 Schema 现状

```typescript
export const goals = pgTable("goals", {
  // 缺失字段：last_checkin_date、freeze_streak、streak_status
  streak_days: integer("streak_days").notNull().default(0),
  completed_days: integer("completed_days").notNull().default(0),
});
```

### 1.3 断签展示现状

- 前端用内联 `getRandomBreakMessage()` 统一文案，不区分断签场景
- 树的状态无变化，没有补救入口
- copywriting.ts 中的 `BREAK_MESSAGES` 未被引用

### 1.4 订阅消息现状

- 场景 3 是断签"前"挽留（晚间 20-22 点）
- 没有断签"后"的补救引导

---

## 二、用户故事

- **US-1**: 连续打卡30天，昨天忘记打卡。今天回来，系统提示"还有24小时可以补救"，补打卡后连续天数恢复到31。
- **US-2**: 断签第2天才回来，系统告诉我"还能保住连续天数（只是不增加）"。
- **US-3**: 断签超过2天，看到温柔的回归欢迎文案而非冷冰冰的"0天"。
- **US-4**: 断签后回来第一次打卡有回归奖励（双倍成长值或露水）。
- **US-5**: 设置了订阅，断签第2天早上收到补救提醒推送。

---

## 三、核心设计：三阶段冻结

| 断签时长 | 状态 | streak 行为 | 文案基调 |
|---------|------|------------|---------|
| 0-24h | **黄金冻结** | 补打卡后 streak 恢复原值 +1 | "还有机会！" |
| 24-48h | **白银冻结** | 补打卡后 streak 恢复原值（不+1） | "还在等你" |
| 2-7天 | 温柔归零 | streak 重置为1，累计保留，双倍成长 | "欢迎回来" |
| 7天+ | 重新开始 | streak 重置为1，累计保留 | "重新出发" |

---

## 四、数据模型变更

### 4.1 goals 表新增字段

```sql
ALTER TABLE goals ADD COLUMN last_checkin_date VARCHAR(10);
ALTER TABLE goals ADD COLUMN freeze_streak INTEGER DEFAULT 0;
ALTER TABLE goals ADD COLUMN streak_status VARCHAR(20) DEFAULT 'active';
-- streak_status: 'active' | 'frozen_gold' | 'frozen_silver' | 'broken'
```

### 4.2 API 响应扩展

`POST /api/check-ins` 新增字段：
- `graceRecovery: boolean` — 是否触发补救恢复
- `recoveryType: 'gold' | 'silver' | 'welcome_back' | null` — 恢复类型
- `rewardApplied: string | null` — 回归奖励类型

---

## 五、后端核心逻辑

### 5.1 updateProgressAfterCheckIn 改造

1. 检测 today 与 last_checkin_date 的差距
2. 黄金冻结（≤24h + streak_status='frozen_gold'）→ streak = freeze_streak + 1
3. 白银冻结（≤48h + streak_status='frozen_silver'）→ streak = freeze_streak
4. 超过 48h → 温柔归零 + 回归奖励
5. 如果 streak 被打破且 ≥3 天 → 进入 gold 冻结
6. 更新 last_checkin_date、freeze_streak、streak_status

### 5.2 惰性冻结降级

在 findAll/findById 中，检查如果 streak_status='frozen_gold' 且 last_checkin_date > 24h → 自动降级为 'frozen_silver'。再 > 48h → 'broken'。

---

## 六、前端 UI 方案

### 6.1 花园页状态展示

| 状态 | 卡片样式 | 树冠 | 按钮 | 角标 |
|------|---------|------|------|------|
| 黄金冻结 | 浅琥珀色底 | rotate(-5deg) | "补救浇水 🚿" | 🔥 剩X小时 |
| 白银冻结 | 浅灰色底 | rotate(-10deg) | "最后补救 🚿" | ⏳ 最后机会 |
| 断签归零 | 顶部回归横幅 | 正常 | "归来浇水 🌟" | 无 |
| 正常 | 不变 | 正常 | "浇水 💦" | 无 |

### 6.2 文案系统扩展

在 copywriting.ts 新增：FREEZE_GOLD_MESSAGES、FREEZE_SILVER_MESSAGES、RETURN_SHORT_MESSAGES、RETURN_LONG_MESSAGES、FREEZE_EXPIRED_MESSAGES + getBreakMessage() 函数。

### 6.3 订阅消息场景4

订阅模板 STREAK_FREEZE_REMINDER，断签后第2天早上 8-9 触发，7 天冷却期。

---

## 七、验收条件（10 条）

1. **AC-1（黄金冻结）**: 连续打卡≥3天，昨日未打卡。今日目标卡片显示🔥冻结徽标，按钮"补救浇水🚿"。打卡后 streak 恢复原值+1。
2. **AC-2（白银冻结）**: 前2天未打卡。今日显示⏳"最后机会"，打卡后 streak 恢复原值（不+1）。
3. **AC-3（冻结过期）**: 超过48h。streak重置为1，首次回归双倍成长值，金色回归粒子特效。
4. **AC-4（冻结持久化）**: 关掉小程序再打开，冻结状态和倒计时保持正确。
5. **AC-5（自动降级）**: 黄金冻结超24h自动降级为白银冻结。
6. **AC-6（DB字段）**: goals表新增 last_checkin_date、freeze_streak、streak_status 三个字段。
7. **AC-7（文案区分）**: 不同streak_status显示对应文案，不再统一。
8. **AC-8（API响应）**: POST /api/check-ins 返回 graceRecovery/recoveryType/rewardApplied。
9. **AC-9（订阅场景4）**: 冻结状态时次日早上8-9点触发补救提醒，7天冷却。
10. **AC-10（兼容性）**: 正常连续打卡行为不变；累计天数逻辑不变；果实触发条件不变。
