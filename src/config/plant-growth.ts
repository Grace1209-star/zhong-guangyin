// ==================== 植物生长阶段配置 ====================

// 生长阶段定义
export type GrowthStage = 'seed' | 'sprout' | 'sapling' | 'tree' | 'flowering' | 'fruiting' | 'mature'

// 单个植物的生长emoji配置
export interface PlantGrowthEmojis {
  seed: string       // 种子阶段 (0%)
  sprout: string     // 发芽阶段 (1-20%)
  sapling: string    // 小树苗阶段 (21-40%)
  tree: string       // 大树阶段 (41-60%)
  flowering: string  // 开花阶段 (61-80%)
  fruiting: string   // 结果阶段 (81-99%)
  mature: string     // 成熟阶段 (100%)
}

// 根据进度百分比获取生长阶段
export const getGrowthStage = (progress: number): GrowthStage => {
  if (progress === 0) return 'seed'
  if (progress <= 20) return 'sprout'
  if (progress <= 40) return 'sapling'
  if (progress <= 60) return 'tree'
  if (progress <= 80) return 'flowering'
  if (progress < 100) return 'fruiting'
  return 'mature'
}

// 各植物的生长emoji配置（根据实物特征设计）
export const PLANT_GROWTH_CONFIG: Record<string, PlantGrowthEmojis> = {
  // 苹果 - 红色果实，白色花朵
  apple: {
    seed: '🌰',
    sprout: '🌱',
    sapling: '🌿',
    tree: '🌳',
    flowering: '🌸',
    fruiting: '🍏',
    mature: '🍎'
  },
  
  // 橙子 - 橙色果实，白色花朵
  orange: {
    seed: '🌰',
    sprout: '🌱',
    sapling: '🌿',
    tree: '🌳',
    flowering: '🌼',
    fruiting: '🍊',
    mature: '🍊'
  },
  
  // 柠檬 - 黄色果实，清香花朵
  lemon: {
    seed: '🌰',
    sprout: '🌱',
    sapling: '🌿',
    tree: '🌳',
    flowering: '🌸',
    fruiting: '🍋',
    mature: '🍋'
  },
  
  // 葡萄 - 紫色串果，藤蔓生长
  grape: {
    seed: '🌰',
    sprout: '🌱',
    sapling: '🌿',
    tree: '🌳',
    flowering: '🌸',
    fruiting: '🫒',
    mature: '🍇'
  },
  
  // 桃子 - 粉色果实，粉色花朵
  peach: {
    seed: '🌰',
    sprout: '🌱',
    sapling: '🌿',
    tree: '🌳',
    flowering: '🌸',
    fruiting: '🍑',
    mature: '🍑'
  },
  
  // 草莓 - 红色小果，白色花朵
  strawberry: {
    seed: '🌰',
    sprout: '🌱',
    sapling: '🌿',
    tree: '🌳',
    flowering: '🌸',
    fruiting: '🍓',
    mature: '🍓'
  },
  
  // 蓝莓 - 蓝色小果
  blueberry: {
    seed: '🌰',
    sprout: '🌱',
    sapling: '🌿',
    tree: '🌳',
    flowering: '🌸',
    fruiting: '🫐',
    mature: '🫐'
  },
  
  // 西瓜 - 大果，条纹外皮
  watermelon: {
    seed: '🌰',
    sprout: '🌱',
    sapling: '🌿',
    tree: '🌳',
    flowering: '🌸',
    fruiting: '🍈',
    mature: '🍉'
  },
  
  // 芒果 - 热带黄橙果
  mango: {
    seed: '🌰',
    sprout: '🌱',
    sapling: '🌿',
    tree: '🌳',
    flowering: '🌸',
    fruiting: '🥭',
    mature: '🥭'
  },
  
  // 菠萝 - 热带果，尖叶
  pineapple: {
    seed: '🌰',
    sprout: '🌱',
    sapling: '🌿',
    tree: '🌳',
    flowering: '🌸',
    fruiting: '🍍',
    mature: '🍍'
  },
  
  // 椰子 - 热带棕果
  coconut: {
    seed: '🌰',
    sprout: '🌱',
    sapling: '🌿',
    tree: '🌴',
    flowering: '🌸',
    fruiting: '🥥',
    mature: '🥥'
  },
  
  // 星星果 - 闪亮金色
  star: {
    seed: '🌰',
    sprout: '🌱',
    sapling: '🌿',
    tree: '🌳',
    flowering: '✨',
    fruiting: '⭐',
    mature: '⭐'
  },
  
  // 彩虹果 - 七彩梦幻
  rainbow: {
    seed: '🌰',
    sprout: '🌱',
    sapling: '🌿',
    tree: '🌳',
    flowering: '🌈',
    fruiting: '🌈',
    mature: '🌈'
  },
  
  // 金色苹果 - 金光闪耀
  golden_apple: {
    seed: '🌰',
    sprout: '🌱',
    sapling: '🌿',
    tree: '🌳',
    flowering: '✨',
    fruiting: '🍏',
    mature: '🍎'
  },
  
  // 月光葡萄 - 月光紫色
  moon_grape: {
    seed: '🌰',
    sprout: '🌱',
    sapling: '🌿',
    tree: '🌳',
    flowering: '🌙',
    fruiting: '🫒',
    mature: '🍇'
  },
  
  // 彩虹草莓 - 七彩草莓
  rainbow_strawberry: {
    seed: '🌰',
    sprout: '🌱',
    sapling: '🌿',
    tree: '🌳',
    flowering: '🌈',
    fruiting: '🍓',
    mature: '🍓'
  },
  
  // 默认配置（用于未知类型）
  default: {
    seed: '🌰',
    sprout: '🌱',
    sapling: '🌿',
    tree: '🌳',
    flowering: '🌸',
    fruiting: '🍏',
    mature: '🍎'
  }
}

// 根据种子类型和进度获取对应的emoji
export const getPlantEmoji = (seedType: string, progress: number): string => {
  const config = PLANT_GROWTH_CONFIG[seedType] || PLANT_GROWTH_CONFIG.default
  const stage = getGrowthStage(progress)
  return config[stage]
}

// 获取生长阶段名称（中文）
export const getGrowthStageName = (stage: GrowthStage): string => {
  const names: Record<GrowthStage, string> = {
    seed: '种子',
    sprout: '发芽',
    sapling: '小树苗',
    tree: '大树',
    flowering: '开花',
    fruiting: '结果',
    mature: '成熟'
  }
  return names[stage]
}

// 获取植物类型名称
export const getPlantTypeName = (seedType: string): string => {
  const names: Record<string, string> = {
    apple: '苹果',
    orange: '橙子',
    lemon: '柠檬',
    grape: '葡萄',
    peach: '桃子',
    strawberry: '草莓',
    blueberry: '蓝莓',
    watermelon: '西瓜',
    mango: '芒果',
    pineapple: '菠萝',
    coconut: '椰子',
    star: '星星果',
    rainbow: '彩虹果',
    golden_apple: '金色苹果',
    moon_grape: '月光葡萄',
    rainbow_strawberry: '彩虹草莓'
  }
  return names[seedType] || '植物'
}