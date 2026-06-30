import { View, Text } from '@tarojs/components'
import { useEffect, useState } from 'react'

// 果树成长阶段定义（7个阶段）
const GROWTH_STAGES = {
  seed: { name: '种子', emoji: '🌰', range: [0, 0] },
  sprout: { name: '发芽', emoji: '🌱', range: [1, 20] },
  sapling: { name: '小树苗', emoji: '🌿', range: [21, 40] },
  tree: { name: '大树', emoji: '🌳', range: [41, 60] },
  flowering: { name: '开花', emoji: '🌸', range: [61, 80] },
  fruiting: { name: '结果', emoji: '🍏', range: [81, 99] },
  mature: { name: '成熟', emoji: '', range: [100, 100] }
}

// 种子类型对应的果实 emoji
const FRUIT_EMOJIS: Record<string, string> = {
  apple: '🍎',
  banana: '🍌',
  grape: '🍇',
  orange: '🍊',
  strawberry: '🍓',
  watermelon: '🍉',
  cherry: '🍒',
  peach: '🍑'
}

interface PlantGrowthProps {
  seedType: string
  completedDays: number  // 累计打卡天数（🌱累计进度）
  targetDays: number
  streakDays?: number    // 连续打卡天数（☀️阳光）
  isWatering?: boolean
}

export function PlantGrowth({ seedType, completedDays, targetDays, streakDays = 0, isWatering }: PlantGrowthProps) {
  const [currentStage, setCurrentStage] = useState('seed')
  const [fruitEmoji] = useState(FRUIT_EMOJIS[seedType] || '🍎')
  const [waterAnimation, setWaterAnimation] = useState(false)

  // 计算进度百分比（累计打卡天数 / 目标天数）
  const progressPercent = Math.min(Math.round((completedDays / targetDays) * 100), 100)

  useEffect(() => {
    // 按百分比划分果树成长阶段（7个阶段）
    if (progressPercent >= 100) {
      setCurrentStage('mature')
    } else if (progressPercent >= 81) {
      setCurrentStage('fruiting')
    } else if (progressPercent >= 61) {
      setCurrentStage('flowering')
    } else if (progressPercent >= 41) {
      setCurrentStage('tree')
    } else if (progressPercent >= 21) {
      setCurrentStage('sapling')
    } else if (progressPercent >= 1) {
      setCurrentStage('sprout')
    } else {
      setCurrentStage('seed')
    }
  }, [progressPercent])

  useEffect(() => {
    if (isWatering) {
      setWaterAnimation(true)
      setTimeout(() => setWaterAnimation(false), 2000)
    }
  }, [isWatering])

  // 获取当前阶段的 emoji
  const getEmoji = () => {
    if (currentStage === 'mature') {
      return fruitEmoji
    }
    return GROWTH_STAGES[currentStage]?.emoji || '🌰'
  }

  // 获取当前阶段的名称
  const getStageName = () => {
    return GROWTH_STAGES[currentStage]?.name || '种子'
  }

  // 判断是否在土里（种子阶段）
  const isInSoil = progressPercent === 0

  return (
    <View className="flex flex-col items-center">
      {/* 阳光连续打卡 */}
      {streakDays > 0 && (
        <View className="mb-2 flex items-center gap-1">
          <Text className="text-xl animate-pulse">☀️</Text>
          <Text className="text-sm text-orange-600 font-bold">{streakDays}天阳光</Text>
        </View>
      )}
      
      {/* 土壤和植物 */}
      <View className="relative w-full">
        {/* 植物主体 */}
        <View className={`flex flex-col items-center transition-transform duration-500 ${waterAnimation ? 'animate-bounce' : ''}`}>
          {/* 阳光效果（大树阶段及以上） */}
          {progressPercent >= 41 && (
            <View className="absolute -top-6 left-1/2 -translate-x-1/2">
              <Text className="text-2xl animate-pulse">☀️</Text>
            </View>
          )}
          
          {/* 果树 emoji */}
          <View className={`relative ${isInSoil ? 'opacity-50 translate-y-2' : 'opacity-100'}`}>
            <Text 
              className={`text-6xl transition-all duration-300 ${
                currentStage === 'sprout' ? 'scale-75' :
                currentStage === 'sapling' ? 'scale-90' :
                currentStage === 'tree' ? 'scale-100' :
                currentStage === 'flowering' ? 'scale-100' :
                currentStage === 'fruiting' ? 'scale-110 animate-pulse' :
                currentStage === 'mature' ? 'scale-120 animate-pulse' : 'scale-50'
              }`}
            >
              {isInSoil ? '🌰' : getEmoji()}
            </Text>
          </View>
          
          {/* 花朵装饰（开花阶段） */}
          {currentStage === 'flowering' && (
            <View className="absolute -left-4 top-1/3">
              <Text className="text-xl animate-pulse">🌺</Text>
            </View>
          )}
          
          {/* 蝴蝶装饰（开花阶段及以上） */}
          {progressPercent >= 61 && (
            <View className="absolute -right-6 top-1/4 animate-pulse">
              <Text className="text-lg">🦋</Text>
            </View>
          )}
        </View>
        
        {/* 浇水动画 */}
        {waterAnimation && (
          <View className="absolute top-0 left-1/2 -translate-x-1/2">
            <View className="animate-bounce">
              <Text className="text-3xl">💧</Text>
            </View>
          </View>
        )}
        
        {/* 土壤 */}
        <View className="flex justify-center mt-2">
          <Text className="text-3xl">🪴</Text>
        </View>
        
        {/* 花盆进度 */}
        <View className="flex justify-center">
          <View className="w-24 h-8 bg-amber-700 rounded-b-lg rounded-t flex items-center justify-center">
            <Text className="text-xs text-amber-100 font-medium">
              {completedDays}/{targetDays} 天
            </Text>
          </View>
        </View>
      </View>
      
      {/* 成长阶段标签 */}
      <View className="mt-4 flex flex-col items-center">
        <View className={`px-3 py-1 rounded-full ${
          currentStage === 'mature' 
            ? 'bg-amber-50 border border-amber-200' 
            : currentStage === 'fruiting'
            ? 'bg-lime-50 border border-lime-200'
            : 'bg-emerald-50 border border-emerald-200'
        }`}
        >
          <Text className={`text-sm font-medium ${
            currentStage === 'mature' ? 'text-amber-700' :
            currentStage === 'fruiting' ? 'text-lime-700' : 'text-emerald-700'
          }`}
          >
            {getStageName()}阶段
          </Text>
        </View>
        
        {/* 进度条 */}
        <View className="mt-2 w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
          <View 
            className={`h-full rounded-full transition-all duration-500 ${
              currentStage === 'mature' 
                ? 'bg-gradient-to-r from-amber-400 to-amber-600' 
                : currentStage === 'fruiting'
                ? 'bg-gradient-to-r from-lime-400 to-lime-600'
                : 'bg-gradient-to-r from-emerald-400 to-emerald-600'
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </View>
        
        {/* 进度百分比 */}
        <Text className="mt-1 text-xs text-gray-500">
          {progressPercent}% 成长进度
        </Text>
      </View>
      
      {/* 成长里程碑（5个阶段） */}
      <View className="mt-4 flex gap-2">
        {['🌰', '🌱', '🌿', '🌸', FRUIT_EMOJIS[seedType] || '🍎'].map((emoji, idx) => {
          const stageThreshold = idx * 25
          const isActive = progressPercent >= stageThreshold
          return (
            <View key={idx} className={`flex flex-col items-center transition-all ${isActive ? 'opacity-100 scale-100' : 'opacity-30 scale-75'}`}>
              <Text className="text-xl">{emoji}</Text>
              <Text className="text-xs text-gray-400">{stageThreshold}%</Text>
            </View>
          )
        })}
      </View>
    </View>
  )
}

// 种子选择组件
interface SeedSelectorProps {
  onSelect: (seedType: string) => void
  selected?: string
}

export function SeedSelector({ onSelect, selected }: SeedSelectorProps) {
  const seeds = [
    { id: 'apple', name: '苹果', emoji: '🍎', color: '#ef4444' },
    { id: 'banana', name: '香蕉', emoji: '🍌', color: '#fbbf24' },
    { id: 'grape', name: '葡萄', emoji: '🍇', color: '#8b5cf6' },
    { id: 'orange', name: '橙子', emoji: '🍊', color: '#f97316' },
    { id: 'strawberry', name: '草莓', emoji: '🍓', color: '#ec4899' },
    { id: 'watermelon', name: '西瓜', emoji: '🍉', color: '#22c55e' },
    { id: 'cherry', name: '樱桃', emoji: '🍒', color: '#dc2626' },
    { id: 'peach', name: '桃子', emoji: '🍑', color: '#fb923c' },
  ]

  return (
    <View className="grid grid-cols-4 gap-3">
      {seeds.map((seed) => (
        <View
          key={seed.id}
          className={`flex flex-col items-center p-3 rounded-xl border-2 transition-all ${
            selected === seed.id 
              ? 'border-emerald-500 bg-emerald-50 scale-105' 
              : 'border-gray-200 bg-white'
          }`}
          onClick={() => onSelect(seed.id)}
        >
          <Text className="text-3xl">{seed.emoji}</Text>
          <Text className={`mt-1 text-xs ${selected === seed.id ? 'text-emerald-700 font-medium' : 'text-gray-500'}`}>
            {seed.name}
          </Text>
        </View>
      ))}
    </View>
  )
}