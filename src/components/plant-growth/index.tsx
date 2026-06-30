import { View, Text } from '@tarojs/components'
import { useEffect, useState } from 'react'

// 导入植物生长配置
import {
  getPlantEmoji,
  getGrowthStage,
  getGrowthStageName,
  getPlantTypeName,
  PLANT_GROWTH_CONFIG,
  GrowthStage
} from '@/config/plant-growth'

interface PlantGrowthProps {
  seedType: string
  completedDays: number  // 累计打卡天数（🌱累计进度）
  targetDays: number
  streakDays?: number    // 连续打卡天数（☀️阳光）
  isWatering?: boolean
}

export function PlantGrowth({ seedType, completedDays, targetDays, streakDays = 0, isWatering }: PlantGrowthProps) {
  const [currentStage, setCurrentStage] = useState<GrowthStage>('seed')
  const [waterAnimation, setWaterAnimation] = useState(false)

  // 计算进度百分比（累计打卡天数 / 目标天数）
  const progressPercent = Math.min(Math.round((completedDays / targetDays) * 100), 100)

  // 获取植物配置
  const plantConfig = PLANT_GROWTH_CONFIG[seedType] || PLANT_GROWTH_CONFIG.default
  const plantName = getPlantTypeName(seedType)

  useEffect(() => {
    setCurrentStage(getGrowthStage(progressPercent))
  }, [progressPercent])

  useEffect(() => {
    if (isWatering) {
      setWaterAnimation(true)
      setTimeout(() => setWaterAnimation(false), 2000)
    }
  }, [isWatering])

  // 获取当前阶段的 emoji（使用新的配置）
  const getEmoji = () => {
    return getPlantEmoji(seedType, progressPercent)
  }

  // 获取当前阶段的名称
  const getStageName = () => {
    return getGrowthStageName(currentStage)
  }

  // 判断是否在土里（种子阶段）
  const isInSoil = progressPercent === 0

  // 获取生长里程碑的emoji列表（根据植物类型）
  const getMilestoneEmojis = () => {
    return [
      plantConfig.seed,      // 0%
      plantConfig.sprout,    // 25%
      plantConfig.sapling,   // 50%
      plantConfig.flowering, // 75%
      plantConfig.mature     // 100%
    ]
  }

  return (
    <View className="flex flex-col items-center">
      {/* 阳光连续打卡 */}
      {streakDays > 0 && (
        <View className="mb-2 flex items-center gap-1">
          <Text className="text-xl animate-pulse">☀️</Text>
          <Text className="text-sm text-orange-600 font-bold">{streakDays}天阳光</Text>
        </View>
      )}
      
      {/* 植物类型标签 */}
      <View className="mb-1 px-2 py-1 rounded-full bg-emerald-50 border border-emerald-200">
        <Text className="text-xs text-emerald-700 font-medium">{plantName}</Text>
      </View>
      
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
              {isInSoil ? plantConfig.seed : getEmoji()}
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
      
      {/* 成长里程碑（5个阶段，根据植物类型显示） */}
      <View className="mt-4 flex gap-2">
        {getMilestoneEmojis().map((emoji, idx) => {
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