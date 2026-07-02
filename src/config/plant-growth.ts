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

// ==================== 生长微变化系统 ====================

/** 生长微变化状态 — 阶段内每日视觉差异 */
export interface MicroGrowthState {
  stage: GrowthStage
  stageIndex: number        // 0-6
  progressPercent: number   // 0-100 总进度
  dayInStage: number        // 当前阶段内第几天（1-based）
  totalDaysInStage: number  // 当前阶段总天数

  /** 阶段内进度系数 (0-1) */
  stageProgress: number

  // === 视觉参数 ===
  canopyScale: number       // 树冠缩放系数 (0.85-1.1)
  trunkHeight: number       // 树干高度 (px)
  trunkWidth: number        // 树干粗细 (px)
  leanAngle: number         // 微旋转角度 (deg)

  // === 装饰物 ===
  companions: string[]      // 环境伙伴
  grassCount: number        // 地面小草数量
  stageDecorations: string[] // 阶段特有装饰
  soilColor: string         // 土壤湿度颜色

  // === 阶段特有 ===
  flowerDensity: number     // 花朵密度系数 (0-1)
  fruitRipeness: number     // 果实着色进度 (0-1)
}

/** 阶段视觉边界 */
interface StageVisualBounds {
  canopyScaleMin: number
  canopyScaleMax: number
  trunkHeightMin: number
  trunkHeightMax: number
  trunkWidthMin: number
  trunkWidthMax: number
}

/** 获取各阶段的视觉参数边界 */
function getStageVisualBounds(stage: GrowthStage): StageVisualBounds {
  switch (stage) {
    case 'seed':
      return { canopyScaleMin: 1, canopyScaleMax: 1, trunkHeightMin: 0, trunkHeightMax: 0, trunkWidthMin: 0, trunkWidthMax: 0 }
    case 'sprout':
      return { canopyScaleMin: 0.85, canopyScaleMax: 1.05, trunkHeightMin: 3, trunkHeightMax: 6, trunkWidthMin: 2, trunkWidthMax: 3 }
    case 'sapling':
      return { canopyScaleMin: 0.87, canopyScaleMax: 1.05, trunkHeightMin: 7, trunkHeightMax: 12, trunkWidthMin: 4, trunkWidthMax: 6 }
    case 'tree':
      return { canopyScaleMin: 0.88, canopyScaleMax: 1.05, trunkHeightMin: 12, trunkHeightMax: 22, trunkWidthMin: 6, trunkWidthMax: 8 }
    case 'flowering':
      return { canopyScaleMin: 0.9, canopyScaleMax: 1.08, trunkHeightMin: 20, trunkHeightMax: 24, trunkWidthMin: 7, trunkWidthMax: 9 }
    case 'fruiting':
      return { canopyScaleMin: 0.92, canopyScaleMax: 1.1, trunkHeightMin: 22, trunkHeightMax: 26, trunkWidthMin: 8, trunkWidthMax: 10 }
    case 'mature':
      return { canopyScaleMin: 1, canopyScaleMax: 1, trunkHeightMin: 24, trunkHeightMax: 24, trunkWidthMin: 9, trunkWidthMax: 9 }
  }
}

/** 环境伙伴 emoji 池（阶段→每日渐进分配） */
const COMPANION_POOL: Record<GrowthStage, string[][]> = {
  seed: [[], [], [], [], []],
  sprout: [
    ['💧'],
    ['💧', '💧'],
    ['☀️', '💧'],
    ['☀️', '🌼'],
    ['☀️', '🌼', '💧']
  ],
  sapling: [
    ['🐛'],
    ['🐌'],
    ['🦋'],
    ['🦋', '🐞'],
    ['🦋', '🐞', '🐛']
  ],
  tree: [
    ['☀️'],
    ['☀️', '🐦'],
    ['☀️', '🐦', '🍃'],
    ['☀️', '🐦', '🍃', '🌺'],
    ['☀️', '🐦', '🍃', '🌺', '🐝']
  ],
  flowering: [
    ['🦋'],
    ['🦋', '🐝'],
    ['🦋', '🐝', '🌺'],
    ['🦋', '🐝', '🌺', '🦋'],
    ['🦋', '🐝', '🌺', '🦋', '🌸']
  ],
  fruiting: [
    ['🐦'],
    ['🐦', '🌟'],
    ['🌟', '✨'],
    ['🌟', '✨', '🎀'],
    ['🌟', '✨', '🎀', '🎀']
  ],
  mature: [
    ['🌟'],
    ['🌟', '✨'],
    ['🌟', '✨', '🎀'],
    ['🌟', '✨', '🎀', '🏆'],
    ['🌟', '✨', '🎀', '🏆', '✨']
  ]
}

/** 阶段特有装饰 emoji */
const STAGE_DECORATIONS: Record<GrowthStage, string[]> = {
  seed: [],
  sprout: ['🌱'],
  sapling: [],
  tree: ['🍃'],
  flowering: ['🌸', '🌺'],
  fruiting: ['🍃'],
  mature: ['✨']
}

/** 根据阶段/天数获取环境伙伴 */
export function getCompanionsForDay(stage: GrowthStage, dayInStage: number): string[] {
  const pool = COMPANION_POOL[stage] || [[]]
  const idx = Math.min(dayInStage - 1, pool.length - 1)
  return pool[Math.max(0, idx)] || []
}

/** 根据阶段获取装饰 emoji */
export function getStageDecorations(stage: GrowthStage): string[] {
  return STAGE_DECORATIONS[stage] || []
}

/** 土壤湿度颜色（随阶段进度变深） */
export function getSoilColor(stage: GrowthStage, stageProgress: number): string {
  if (stage === 'seed') return '#A0937D'
  // 从浅棕到深棕渐变
  const r = Math.round(139 + stageProgress * 12)  // 8B → 97
  const g = Math.round(110 + stageProgress * 8)   // 6E → 76
  const b = Math.round(83 + stageProgress * 5)    // 53 → 58
  return `rgb(${r}, ${g}, ${b})`
}

/** 生成阶段内稳定的微旋转角度（基于天数，不改变） */
export function getStableAngle(dayInStage: number, totalDaysInStage: number): number {
  if (totalDaysInStage <= 0) return 0
  // 基于天数生成稳定但微小的角度（-1.5 到 1.5）
  const baseAngle = ((dayInStage * 7 + 3) % 31) / 10 - 1.5
  return Math.round(baseAngle * 10) / 10
}

/** 计算各生长阶段的起止天数 */
export function getStageBounds(targetDays: number): Array<{ stage: GrowthStage; start: number; end: number }> {
  const sproutEnd = Math.floor(targetDays * 0.2)
  const saplingEnd = Math.floor(targetDays * 0.4)
  const treeEnd = Math.floor(targetDays * 0.6)
  const floweringEnd = Math.floor(targetDays * 0.8)

  return [
    { stage: 'seed' as GrowthStage, start: 0, end: 0 },
    { stage: 'sprout' as GrowthStage, start: 1, end: sproutEnd },
    { stage: 'sapling' as GrowthStage, start: sproutEnd + 1, end: saplingEnd },
    { stage: 'tree' as GrowthStage, start: saplingEnd + 1, end: treeEnd },
    { stage: 'flowering' as GrowthStage, start: treeEnd + 1, end: floweringEnd },
    { stage: 'fruiting' as GrowthStage, start: floweringEnd + 1, end: targetDays - 1 },
    { stage: 'mature' as GrowthStage, start: targetDays, end: targetDays },
  ]
}

/**
 * 主微变化计算函数
 * @param completedDays 已完成天数
 * @param targetDays 目标天数
 * @returns 完整微变化状态
 */
export function getMicroGrowthState(
  completedDays: number,
  targetDays: number
): MicroGrowthState {
  const progressPercent = targetDays > 0
    ? Math.min((completedDays / targetDays) * 100, 100)
    : 0

  const stage = getGrowthStage(progressPercent)
  const stageIndex = ['seed', 'sprout', 'sapling', 'tree', 'flowering', 'fruiting', 'mature'].indexOf(stage)

  const bounds = getStageBounds(targetDays)
  const currentBounds = bounds[stageIndex]

  // 计算阶段内天数和总天数
  let dayInStage = 1
  let totalDaysInStage = 1
  if (completedDays === 0) {
    dayInStage = 1
    totalDaysInStage = 1
  } else if (completedDays >= targetDays) {
    dayInStage = 1
    totalDaysInStage = 1
  } else {
    dayInStage = Math.max(1, completedDays - currentBounds.start + 1)
    totalDaysInStage = Math.max(1, currentBounds.end - currentBounds.start + 1)
  }

  // 阶段内进度 (0-1)
  const stageProgress = totalDaysInStage > 1
    ? Math.min((dayInStage - 1) / (totalDaysInStage - 1), 1)
    : 1

  // 视觉边界
  const vb = getStageVisualBounds(stage)

  // 线性插值
  const lerp = (min: number, max: number, t: number) => min + (max - min) * t

  const canopyScale = Math.round(lerp(vb.canopyScaleMin, vb.canopyScaleMax, stageProgress) * 100) / 100
  const trunkHeight = Math.round(lerp(vb.trunkHeightMin, vb.trunkHeightMax, stageProgress))
  const trunkWidth = Math.round(lerp(vb.trunkWidthMin, vb.trunkWidthMax, stageProgress))
  const leanAngle = getStableAngle(dayInStage, totalDaysInStage)

  const companions = completedDays === 0 ? [] : getCompanionsForDay(stage, dayInStage)
  const grassCount = completedDays === 0 ? 0 : Math.min(Math.round(lerp(0, 5, stageProgress)), 5)
  const stageDecorations = completedDays === 0 ? [] : getStageDecorations(stage)
  const soilColor = getSoilColor(stage, stageProgress)

  const flowerDensity = stage === 'flowering' ? lerp(0.1, 1, stageProgress) : 0
  const fruitRipeness = stage === 'fruiting' ? lerp(0.1, 1, stageProgress) : (completedDays >= targetDays ? 1 : 0)

  return {
    stage,
    stageIndex,
    progressPercent,
    dayInStage,
    totalDaysInStage,
    stageProgress,
    canopyScale,
    trunkHeight,
    trunkWidth,
    leanAngle,
    companions,
    grassCount,
    stageDecorations,
    soilColor,
    flowerDensity,
    fruitRipeness,
  }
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