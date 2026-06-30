import Taro from '@tarojs/taro'

// ==================== 种子图鉴系统 ====================

// 种子类型定义
export interface SeedType {
  id: string
  type: string
  name: string
  emoji: string
  rarity: 'basic' | 'advanced' | 'rare' | 'legendary' | 'easter'
  unlockCondition: string
  unlockDescription: string
  description: string
}

// 基础种子（默认解锁）
export const BASIC_SEEDS: SeedType[] = [
  { id: 'apple', type: 'apple', name: '苹果', emoji: '🍎', rarity: 'basic', unlockCondition: '默认解锁', unlockDescription: '基础种子，默认解锁', description: '最常见的水果，适合初学者' },
  { id: 'orange', type: 'orange', name: '橙子', emoji: '🍊', rarity: 'basic', unlockCondition: '默认解锁', unlockDescription: '基础种子，默认解锁', description: '阳光的味道，给你温暖力量' },
  { id: 'lemon', type: 'lemon', name: '柠檬', emoji: '🍋', rarity: 'basic', unlockCondition: '默认解锁', unlockDescription: '基础种子，默认解锁', description: '酸酸甜甜，清新每一天' }
]

// 进阶种子（连续打卡解锁）
export const ADVANCED_SEEDS: SeedType[] = [
  { id: 'grape', type: 'grape', name: '葡萄', emoji: '🍇', rarity: 'advanced', unlockCondition: '连续打卡≥7天', unlockDescription: '连续打卡7天解锁葡萄种子', description: '一颗颗晶莹剔透，串起你的坚持' },
  { id: 'peach', type: 'peach', name: '桃子', emoji: '🍑', rarity: 'advanced', unlockCondition: '连续打卡≥14天', unlockDescription: '连续打卡14天解锁桃子种子', description: '粉嫩可爱，温柔治愈' },
  { id: 'strawberry', type: 'strawberry', name: '草莓', emoji: '🍓', rarity: 'advanced', unlockCondition: '连续打卡≥21天', unlockDescription: '连续打卡21天解锁草莓种子', description: '甜蜜小巧，点缀生活' }
]

// 稀有种子（收获解锁）
export const RARE_SEEDS: SeedType[] = [
  { id: 'blueberry', type: 'blueberry', name: '蓝莓', emoji: '🫐', rarity: 'rare', unlockCondition: '累计收获≥3颗', unlockDescription: '累计收获3颗果实解锁蓝莓种子', description: '小小蓝精灵，抗氧化之王' },
  { id: 'watermelon', type: 'watermelon', name: '西瓜', emoji: '🍉', rarity: 'rare', unlockCondition: '累计打卡≥30天', unlockDescription: '累计打卡30天解锁西瓜种子', description: '夏日的清凉，大块满足' },
  { id: 'mango', type: 'mango', name: '芒果', emoji: '🥭', rarity: 'rare', unlockCondition: '连续打卡≥30天', unlockDescription: '连续打卡30天解锁芒果种子', description: '热带甜蜜，能量满满' }
]

// 传说种子（特殊成就解锁）
export const LEGENDARY_SEEDS: SeedType[] = [
  { id: 'pineapple', type: 'pineapple', name: '菠萝', emoji: '🍍', rarity: 'legendary', unlockCondition: '完成10个目标', unlockDescription: '完成10个目标解锁菠萝种子', description: '外表坚强，内心甜蜜' },
  { id: 'coconut', type: 'coconut', name: '椰子', emoji: '🥥', rarity: 'legendary', unlockCondition: '累计打卡100天', unlockDescription: '累计打卡100天解锁椰子种子', description: '热带风情，清凉解渴' }
]

// 彩蛋种子（特殊方式解锁）
export const EASTER_SEEDS: SeedType[] = [
  { id: 'star', type: 'star', name: '星星果', emoji: '⭐', rarity: 'easter', unlockCondition: '连续打卡100天', unlockDescription: '连续打卡100天解锁星星果', description: '闪亮的奇迹，象征荣耀' },
  { id: 'rainbow', type: 'rainbow', name: '彩虹果', emoji: '🌈', rarity: 'easter', unlockCondition: '完成21天目标×5', unlockDescription: '完成5个21天目标解锁彩虹果', description: '七彩梦幻，极致收藏' }
]

// ==================== 抽奖彩蛋种子 ====================

// 抽奖彩蛋种子定义（打卡后随机获得）
export interface EasterEggSeed {
  id: string
  name: string
  displayEmoji: string  // 显示的 emoji（带特效）
  baseEmoji: string     // 基础 emoji
  probability: number   // 抽奖概率（百分比）
  condition?: string    // 额外条件（如连续打卡≥7天）
  description: string
}

export const EASTER_EGG_SEEDS: EasterEggSeed[] = [
  {
    id: 'golden_apple',
    name: '金色苹果',
    displayEmoji: '✨🍎',
    baseEmoji: '🍎',
    probability: 5,  // 5% 概率
    description: '闪耀的金色光芒，象征幸运'
  },
  {
    id: 'moon_grape',
    name: '月光葡萄',
    displayEmoji: '🌙🍇',
    baseEmoji: '🍇',
    probability: 3,  // 3% 概率
    description: '月光下的紫色宝石，神秘优雅'
  },
  {
    id: 'rainbow_strawberry',
    name: '彩虹草莓',
    displayEmoji: '🌈🍓',
    baseEmoji: '🍓',
    probability: 10,  // 10% 概率
    condition: '连续打卡≥7天',  // 需要连续打卡7天才触发额外抽奖
    description: '七彩梦幻的草莓，极致珍贵'
  }
]

// 抽奖函数：返回中奖的彩蛋种子（如果中奖）
export const drawEasterEggSeed = (
  streakDays: number  // 当前连续打卡天数
): EasterEggSeed | null => {
  // 随机数（0-100）
  const random = Math.random() * 100
  
  let cumulativeProbability = 0
  
  for (const egg of EASTER_EGG_SEEDS) {
    // 检查是否有额外条件
    if (egg.condition) {
      // 彩虹草莓需要连续打卡≥7天才触发额外抽奖
      if (egg.condition === '连续打卡≥7天' && streakDays < 7) {
        continue  // 不满足条件，跳过这个彩蛋
      }
    }
    
    cumulativeProbability += egg.probability
    
    if (random < cumulativeProbability) {
      console.log(`[彩蛋抽奖] 中奖！概率=${random.toFixed(2)}%，触发=${egg.probability}%，获得=${egg.name}`)
      return egg
    }
  }
  
  console.log(`[彩蛋抽奖] 未中奖，概率=${random.toFixed(2)}%`)
  return null
}

// 所有种子列表
export const ALL_SEEDS: SeedType[] = [...BASIC_SEEDS, ...ADVANCED_SEEDS, ...RARE_SEEDS, ...LEGENDARY_SEEDS, ...EASTER_SEEDS]

// 播种时可选择的种子（基础+进阶，共6种）
export const PLANTABLE_SEEDS: SeedType[] = [...BASIC_SEEDS, ...ADVANCED_SEEDS]

// 稀有度颜色映射
export const RARITY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  basic: { bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-200' },
  advanced: { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200' },
  rare: { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200' },
  legendary: { bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-200' },
  easter: { bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-200' }
}

// 稀有度标签
export const RARITY_LABELS: Record<string, string> = {
  basic: '基础',
  advanced: '进阶',
  rare: '稀有',
  legendary: '传说',
  easter: '彩蛋'
}

// ==================== 解锁状态管理 ====================

export interface UnlockState {
  unlockedSeeds: string[]      // 已解锁的种子类型列表
  totalHarvests: number        // 累计收获果实数量
  maxContinuousDays: number    // 历史最高连续天数
  totalCheckInDays: number     // 累计打卡天数
  completedGoals: number       // 完成的目标数量
  easterEggSeeds: string[]     // 已获得的彩蛋种子列表
}

// 本地存储key
export const UNLOCK_STORAGE_KEY = 'seed_unlock_state'

// 默认解锁状态
export const DEFAULT_UNLOCK_STATE: UnlockState = {
  unlockedSeeds: ['apple', 'orange', 'lemon'], // 基础种子默认解锁
  totalHarvests: 0,
  maxContinuousDays: 0,
  totalCheckInDays: 0,
  completedGoals: 0,
  easterEggSeeds: []
}

// 获取解锁状态
export const getUnlockState = (): UnlockState => {
  try {
    const stored = Taro.getStorageSync(UNLOCK_STORAGE_KEY)
    if (stored) {
      return { ...DEFAULT_UNLOCK_STATE, ...stored }
    }
    return DEFAULT_UNLOCK_STATE
  } catch (error) {
    console.error('[解锁状态] 读取失败:', error)
    return DEFAULT_UNLOCK_STATE
  }
}

// 保存解锁状态
export const saveUnlockState = (state: UnlockState): void => {
  try {
    Taro.setStorageSync(UNLOCK_STORAGE_KEY, state)
    console.log('[解锁状态] 保存成功:', state)
  } catch (error) {
    console.error('[解锁状态] 保存失败:', error)
  }
}

// 检查种子是否解锁
export const isSeedUnlocked = (seedType: string, state: UnlockState): boolean => {
  return state.unlockedSeeds.includes(seedType) || state.easterEggSeeds.includes(seedType)
}

// 根据解锁条件字符串检查是否可以解锁
export const checkSeedUnlock = (
  seed: SeedType,
  streakDays: number,      // 当前连续打卡天数
  totalCheckInDays: number, // 累计打卡天数
  totalHarvests: number    // 累计收获次数
): { canUnlock: boolean; progress: string } => {
  const condition = seed.unlockCondition
  
  if (condition === '默认解锁') {
    return { canUnlock: true, progress: '已解锁' }
  }
  
  // 连续打卡条件
  if (condition.includes('连续打卡')) {
    const match = condition.match(/连续打卡≥(\d+)天/)
    const required = match ? parseInt(match[1]) : 0
    return {
      canUnlock: streakDays >= required,
      progress: `${streakDays}/${required} 天连续`
    }
  }
  
  // 累计打卡条件
  if (condition.includes('累计打卡')) {
    const match = condition.match(/累计打卡≥(\d+)天/)
    const required = match ? parseInt(match[1]) : 0
    return {
      canUnlock: totalCheckInDays >= required,
      progress: `${totalCheckInDays}/${required} 天累计`
    }
  }
  
  // 累计收获条件
  if (condition.includes('累计收获')) {
    const match = condition.match(/累计收获≥(\d+)颗/)
    const required = match ? parseInt(match[1]) : 0
    return {
      canUnlock: totalHarvests >= required,
      progress: `${totalHarvests}/${required} 颗收获`
    }
  }
  
  return { canUnlock: false, progress: condition }
}

// 根据 UnlockState 检查种子解锁条件（用于 goals 页面显示进度）
export const checkUnlockCondition = (
  seed: SeedType,
  state: UnlockState
): { canUnlock: boolean; progress: string } => {
  const condition = seed.unlockCondition
  
  if (condition === '默认解锁') {
    return { canUnlock: true, progress: '已解锁' }
  }
  
  // 连续打卡条件
  if (condition.includes('连续打卡')) {
    const match = condition.match(/连续打卡≥(\d+)天/)
    const required = match ? parseInt(match[1]) : 0
    return {
      canUnlock: state.maxContinuousDays >= required,
      progress: `${state.maxContinuousDays}/${required} 天连续`
    }
  }
  
  // 累计打卡条件
  if (condition.includes('累计打卡')) {
    const match = condition.match(/累计打卡≥(\d+)天/)
    const required = match ? parseInt(match[1]) : 0
    return {
      canUnlock: state.totalCheckInDays >= required,
      progress: `${state.totalCheckInDays}/${required} 天累计`
    }
  }
  
  // 累计收获条件
  if (condition.includes('累计收获')) {
    const match = condition.match(/累计收获≥(\d+)颗/)
    const required = match ? parseInt(match[1]) : 0
    return {
      canUnlock: state.totalHarvests >= required,
      progress: `${state.totalHarvests}/${required} 颗收获`
    }
  }
  
  return { canUnlock: false, progress: condition }
}

// 检查所有种子解锁状态，返回新解锁的种子列表
export const checkAllSeedUnlocks = (
  streakDays: number,
  totalCheckInDays: number,
  totalHarvests: number,
  currentUnlockedSeeds: string[]
): SeedType[] => {
  const newlyUnlocked: SeedType[] = []
  
  // 检查进阶和稀有种子（连续打卡解锁）
  const checkableSeeds = [...ADVANCED_SEEDS, ...RARE_SEEDS]
  
  for (const seed of checkableSeeds) {
    // 已经解锁的跳过
    if (currentUnlockedSeeds.includes(seed.type)) continue
    
    const { canUnlock } = checkSeedUnlock(seed, streakDays, totalCheckInDays, totalHarvests)
    if (canUnlock) {
      newlyUnlocked.push(seed)
    }
  }
  
  return newlyUnlocked
}

// 解锁种子并保存状态
export const unlockSeeds = (seeds: SeedType[], currentState: UnlockState): UnlockState => {
  const newUnlockedSeeds = [...currentState.unlockedSeeds]
  
  for (const seed of seeds) {
    if (!newUnlockedSeeds.includes(seed.type)) {
      newUnlockedSeeds.push(seed.type)
    }
  }
  
  const newState: UnlockState = {
    ...currentState,
    unlockedSeeds: newUnlockedSeeds
  }
  
  saveUnlockState(newState)
  return newState
}

// 获取种子emoji
export const getSeedEmoji = (seedType: string): string => {
  const seed = ALL_SEEDS.find(s => s.type === seedType)
  return seed?.emoji || '🍎'
}