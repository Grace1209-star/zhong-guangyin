// 订阅消息模板 ID（需要到微信公众平台替换为真实值）
export const SUBSCRIBE_TEMPLATES = {
  DAILY_WATER_REMINDER: 'your_template_id_a',  // 每日浇水提醒
  HARVEST_SOON: 'your_template_id_b',          // 果实即将成熟
  EVENING_BREAK_CHECK: 'your_template_id_c',   // 晚间断签挽留
  STREAK_FREEZE_REMINDER: 'your_tmpl_id_here', // 断签补救提醒
} as const;

// 频控配置
export const SUBSCRIBE_COOLDOWN = {
  SOW: Infinity,           // 场景1：全生命周期只触发一次
  HARVEST_PER_GOAL: 1,     // 场景2：同一目标只触发一次
  HARVEST_GLOBAL_DAYS: 7,  // 场景2：7天内最多触发2次
  EVENING_DAYS: 3,         // 场景3：3天冷却期
  FREEZE_DAYS: 7,          // 场景4：7天冷却期
} as const;

// 场景文案
export const SUBSCRIBE_SCENES = {
  SOW: {
    title: '设置浇水提醒',
    content: '你的小🌱在等你每天浇水呢！\n开启提醒，不错过每一次成长～',
    confirmText: '开启提醒',
    cancelText: '不用了',
    rejectTip: '好的，你可以在设置中随时开启提醒',
  },
  HARVEST: {
    title: '你的果实即将成熟！',
    contentTemplate: (name: string, daysLeft: number) =>
      `太棒了！你的目标「${name}」还有 ${daysLeft} 天就可以收获了！\n需要设置收获提醒吗？`,
    confirmText: '设置提醒',
    cancelText: '不用了',
    rejectTip: '好的，你可以在设置中随时开启提醒',
  },
  EVENING: {
    title: '今天的浇水还没完成哦',
    contentTemplate: (name: string) =>
      `你的「${name}」还在等你浇水呢～\n设置一个晚间提醒，不错过今天的成长！`,
    confirmText: '设置晚间提醒',
    cancelText: '不用了',
    rejectTip: '好的，你可以在设置中随时开启提醒',
  },
  STREAK_FREEZE: {
    title: '你的小树在等你 🌱',
    contentTemplate: (goalName: string, streakDays: number, hoursLeft: number) =>
      `「${goalName}」已经连续 ${streakDays} 天了！\n还有约 ${hoursLeft} 小时可以补救，现在回来浇水连续天数不会归零~`,
    confirmText: '去看看',
    cancelText: '不用了',
    rejectTip: '好的，记得回来看看哦',
  },
} as const;

// 晚间提醒时间范围
export const EVENING_WINDOW = {
  START_HOUR: 20,
  END_HOUR: 22,
} as const;

// 冻结提醒时间范围（早上 8-9 点）
export const FREEZE_WINDOW = {
  START_HOUR: 8,
  END_HOUR: 9,
} as const;
