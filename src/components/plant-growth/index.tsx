import { View, Text } from '@tarojs/components'
import { useEffect, useState } from 'react'

// 成长阶段定义
const GROWTH_STAGES = {
  seed: { name: '种子', emoji: '🌰', minProgress: 0 },
  sprout: { name: '发芽', emoji: '🌱', minProgress: 10 },
  growing: { name: '成长', emoji: '🌿', minProgress: 30 },
  flowering: { name: '开花', emoji: '🌸', minProgress: 60 },
  fruiting: { name: '结果', emoji: '', minProgress: 90 }
}

// 种子类型对应的果实 emoji
const FRUIT_EMOJIS = {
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
  completedDays: number
  targetDays: number
  isWatering?: boolean
}

export function PlantGrowth({ seedType, completedDays, targetDays, isWatering }: PlantGrowthProps) {
  const [currentStage, setCurrentStage] = useState('seed')
  const [fruitEmoji] = useState(FRUIT_EMOJIS[seedType] || '🍎')
  const [waterAnimation, setWaterAnimation] = useState(false)

  const progress = Math.min((completedDays / targetDays) * 100, 100)

  useEffect(() => {
    // 根据进度确定成长阶段
    if (progress >= 90) {
      setCurrentStage('fruiting')
    } else if (progress >= 60) {
      setCurrentStage('flowering')
    } else if (progress >= 30) {
      setCurrentStage('growing')
    } else if (progress >= 10) {
      setCurrentStage('sprout')
    } else {
      setCurrentStage('seed')
    }
  }, [progress])

  useEffect(() => {
    if (isWatering) {
      setWaterAnimation(true)
      setTimeout(() => setWaterAnimation(false), 2000)
    }
  }, [isWatering])

  // 获取当前阶段的 emoji
  const getEmoji = () => {
    if (currentStage === 'fruiting') {
      return fruitEmoji
    }
    return GROWTH_STAGES[currentStage]?.emoji || '🌰'
  }

  // 获取当前阶段的名称
  const getStageName = () => {
    return GROWTH_STAGES[currentStage]?.name || '种子'
  }

  return (
    <View className="flex flex-col items-center">
      {/* 土壤 */}
      <View className="relative w-full">
        {/* 植物主体 */}
        <View className={`flex flex-col items-center transition-transform duration-500 ${waterAnimation ? 'animate-bounce' : ''}`}>
          {/* 阳光效果 */}
          {progress >= 30 && (
            <View className="absolute -top-4 left-1/2 -translate-x-1/2">
              <Text className="text-2xl animate-pulse">☀️</Text>
            </View>
          )}
          
          {/* 植物 emoji */}
          <Text 
            className={`text-6xl transition-all duration-300 ${
              currentStage === 'sprout' ? 'scale-75' :
              currentStage === 'growing' ? 'scale-90' :
              currentStage === 'flowering' ? 'scale-100' :
              currentStage === 'fruiting' ? 'scale-110' : 'scale-50'
            }`}
          >
            {getEmoji()}
          </Text>
          
          {/* 花朵装饰 */}
          {currentStage === 'flowering' && (
            <View className="absolute -left-4 top-1/3">
              <Text className="text-xl animate-pulse">🌺</Text>
            </View>
          )}
          
          {/* 蝴蝶装饰 */}
          {progress >= 60 && (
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
        
        {/* 花盆 */}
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
        <View className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200">
          <Text className="text-sm text-emerald-700 font-medium">
            {getStageName()}阶段
          </Text>
        </View>
        
        {/* 进度条 */}
        <View className="mt-2 w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
          <View 
            className="h-full bg-gradient-to-r from-emerald-400 to-emerald-600 rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </View>
        
        {/* 进度百分比 */}
        <Text className="mt-1 text-xs text-gray-500">
          {Math.round(progress)}% 成长进度
        </Text>
      </View>
      
      {/* 成长里程碑 */}
      <View className="mt-4 flex gap-1">
        {['🌰', '🌱', '🌿', '🌸', FRUIT_EMOJIS[seedType]].map((emoji, idx) => {
          const stageProgress = idx * 25
          const isActive = progress >= stageProgress
          return (
            <View key={idx} className={`flex flex-col items-center ${isActive ? 'opacity-100' : 'opacity-30'}`}>
              <Text className={`text-lg ${isActive ? 'scale-100' : 'scale-75'}`}>
                {emoji}
              </Text>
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