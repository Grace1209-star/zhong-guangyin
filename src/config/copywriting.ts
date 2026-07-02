/**
 * 品牌文案配置
 * 包含 Slogan、产品介绍、分享卡片文案等
 */

// Slogan（首页顶部、分享卡片）
export const SLOGAN = '种一棵果树，等更好的自己 🌱'

// 产品介绍（小程序介绍页）
export const PRODUCT_INTRO = 
  '每一个目标都是一颗果树。每天打卡浇水，看着它从种子发芽、长成大树、开花结果。' +
  '完成目标后收获果实，存入专属藏品柜。温柔陪伴你的每一次坚持，让自律变成一场治愈的成长之旅。'

// 分享卡片文案生成器
export const getShareCopywriting = {
  // 场景A：收获果实
  harvest: (fruitName: string, days: number) => 
    `我收获了人生第一颗${fruitName}，用了${days}天 🍎`,
  
  // 场景B：坚持打卡中
  checkIn: (goalName: string, days: number, stage: string) => 
    `今天是我坚持${goalName}的第${days}天，小树已经${stage}啦 🌸`,
  
  // 场景C：邀请好友
  invite: () => 
    '来和我一起种果树吧，每天打卡就能收获果实 🌱',
}

// 打卡成功治愈语库（10条）
export const CHECK_IN_MESSAGES = [
  '今天的阳光已收到 ☀️',
  '又长大了一点点 🌱',
  '坚持的你真好看 ✨',
  '今天的你也辛苦了 🌻',
  '小树在偷偷长高呢 🌿',
  '每一份坚持都算数 💪',
  '你在发光，你知道吗 🌟',
  '今天的你很棒，明天继续 🌸',
  '小果园又多了一滴水 💧',
  '离果实又近了一步 🍎',
]

// 断签安慰语库（3条）
export const BREAK_MESSAGES = [
  '小树也有休眠期，你今天好好休息 🌙',
  '偶尔停一下，也是成长的一部分 🌿',
  '不急，慢慢来，你的树等你 ☁️',
]

// 生长阶段文案（7个阶段）
export const GROWTH_STAGE_TEXT = {
  seed: '一颗种子正在土里睡觉，等你去唤醒它 🌰',
  sprout: '小芽破土而出，生命真神奇 🌱',
  sapling: '正在努力长大，每天长高一点点 🌿',
  tree: '已经是一棵大树了，继续守护它 🌳',
  flower: '满树繁花，好美啊 🌸',
  fruit: '青涩的果实，再等等就甜了 🍏',
  mature: '果实熟了！快来收获吧 🎉',
}

// 随机获取治愈语
export const getRandomMessage = (messages: string[]) => {
  const index = Math.floor(Math.random() * messages.length)
  return messages[index]
}

// ========== 欢迎种子机制文案 ==========

export const WELCOME_SEED_BUBBLE = {
  title: '你好呀，这是我送你的第一颗种子',
  subtitle: '给它取个名字吧？再浇 3 天水就可以收获了！',
}

export const WELCOME_SEED_FORM_TIP = '这是你的第一颗苹果种子 🍎，只需要坚持 3 天就能收获哦！'

export const WELCOME_SEED_SUCCESS_TOAST = '你的第一颗种子已种下，记得每天来浇水 🌱'

// ========== 断签温柔策略文案 ==========

export const FREEZE_GOLD_MESSAGES = [
  '小树有点想你，今天回来还能保住连续天数哦 🔥',
  '还有机会！现在浇水连续天数不会断 🌟',
  '昨天忘了没关系，今天补救还来得及 💚',
  '你的小树在等你，它知道你会回来的 🌱',
]

export const FREEZE_SILVER_MESSAGES = [
  '最后的机会了~ 今天浇水还能保住连续天数 ⏳',
  '小树还在坚持，你也要加油哦 💪',
  '虽然不会增加，但至少不会归零 ✨',
  '快回来吧，小树需要你 🥺',
]

export const RETURN_SHORT_MESSAGES = [
  '好久不见！小树一直在等你回来 🌿',
  '休息好了吗？今天浇水有双倍成长哦 🌟',
  '欢迎回来！你的果园又热闹起来了 🎉',
  '重新开始也是一种勇气，加油 💚',
]

export const RETURN_LONG_MESSAGES = [
  '无论多久，你的果园永远为你留着一块地 🌱',
  '人生总有起伏，重要的是你回来了 🌈',
  '小树睡了很久，今天终于被唤醒了 ☀️',
  '每个回来的人都是勇士，欢迎归来 🏠',
]

export const FREEZE_EXPIRED_MESSAGES = [
  '虽然连续天数归零了，但你的累计天数永远不会消失 💚',
  '没关系，每一天的努力都算数。重新开始也值得骄傲 🌱',
  '人生不是直线，有起有伏才完整。你的坚持已经很棒了 ✨',
]

export const getBreakMessage = (
  streakStatus: string,
  freezeStreak: number,
  lastCheckinDate: string | null
): string => {
  const hoursSince = lastCheckinDate
    ? (Date.now() - new Date(lastCheckinDate).getTime()) / (1000 * 60 * 60)
    : 999

  if (streakStatus === 'frozen_gold') {
    const msg = getRandomMessage(FREEZE_GOLD_MESSAGES)
    return msg.replace(/连续天数/g, `${freezeStreak} 天`)
  }
  if (streakStatus === 'frozen_silver') {
    return getRandomMessage(FREEZE_SILVER_MESSAGES)
  }
  if (hoursSince > 0 && hoursSince <= 24 * 7) {
    return getRandomMessage(RETURN_SHORT_MESSAGES)
  }
  if (hoursSince > 24 * 7) {
    return getRandomMessage(RETURN_LONG_MESSAGES)
  }
  return getRandomMessage(BREAK_MESSAGES)
}

export const getReturnToast = (recoveryType: string, streakDays: number): string => {
  if (recoveryType === 'gold') return `连续天数已恢复！${streakDays} 天，太棒了 🔥`
  if (recoveryType === 'silver') return `连续天数已保住！${streakDays} 天，继续坚持 ⏳`
  return '欢迎回来！今天获得了双倍成长值 🌟'
}