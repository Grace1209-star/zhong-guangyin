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