import { View, Text } from '@tarojs/components'
import { useLoad, useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Network } from '@/network'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Calendar } from '@/components/ui/calendar'
import { Skeleton } from '@/components/ui/skeleton'
import { Check, Flame, Leaf } from 'lucide-react-taro'
import { PlantGrowth } from '@/components/plant-growth'
import GreetingHeader from '@/components/greeting-header'
import type { FC } from 'react'

interface CheckInRecord {
  id: number
  date: string
  goalId: number
  goalName: string
  createdAt: string
}

interface Goal {
  id: number
  name: string
  category: string
  seedType: string
  completedDays: number  // 累计打卡天数（花盆进度）
  streakDays: number     // 连续打卡天数（火苗）
  targetDays: number
  status: string
}

const CalendarPage: FC = () => {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date())
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [wateringGoalId, setWateringGoalId] = useState<number | null>(null)
  const [showWaterAnimation, setShowWaterAnimation] = useState(false)

  useLoad(() => {
    console.log('日历页面加载')
  })

  useDidShow(() => {
    loadData()
  })

  const loadData = async () => {
    setLoading(true)
    try {
      // 获取打卡记录
      const checkInsRes = await Network.request({
        url: '/api/checkins',
        method: 'GET'
      })
      console.log('打卡记录:', checkInsRes.data)
      
      if (checkInsRes.data?.code === 200) {
        setCheckIns(checkInsRes.data.data || [])
      }

      // 获取目标列表
      const goalsRes = await Network.request({
        url: '/api/goals',
        method: 'GET'
      })
      console.log('目标列表:', goalsRes.data)
      
      if (goalsRes.data?.code === 200) {
        setGoals(goalsRes.data.data || [])
      }
    } catch (error) {
      console.error('数据加载失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCheckIn = async (goal: Goal) => {
    try {
      // 触发浇水动画
      setWateringGoalId(goal.id)
      setShowWaterAnimation(true)
      
      const todayStr = new Date().toISOString().split('T')[0]
      const res = await Network.request({
        url: '/api/checkins',
        method: 'POST',
        data: {
          date: todayStr,
          goalId: goal.id
        }
      })
      console.log('打卡结果:', res.data)
      
      if (res.data?.code === 200) {
        // 动画持续 2 秒后刷新数据
        setTimeout(() => {
          setShowWaterAnimation(false)
          setWateringGoalId(null)
          loadData()
        }, 2000)
      }
    } catch (error) {
      console.error('打卡失败:', error)
      setShowWaterAnimation(false)
      setWateringGoalId(null)
    }
  }

  // 获取已打卡日期列表（用于日历绿叶标记）
  const getCheckedDates = () => {
    return checkIns.map((r) => r.date)
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return `${date.getMonth() + 1}月${date.getDate()}日`
  }

  // 计算总累计天数和总连续天数
  const getTotalStats = () => {
    const totalCompleted = goals.reduce((sum, g) => sum + (g.completedDays || 0), 0)
    const maxStreak = Math.max(...goals.map(g => g.streakDays || 0), 0)
    return { totalCompleted, maxStreak }
  }

  if (loading) {
    return (
      <View className="min-h-screen bg-slate-50 p-4">
        <Skeleton className="h-8 w-32 mb-6" />
        <Skeleton className="h-64 w-full mb-4" />
        <Skeleton className="h-32 w-full" />
      </View>
    )
  }

  const { totalCompleted, maxStreak } = getTotalStats()

  return (
    <View className="min-h-screen bg-slate-50 p-4 pb-20">
      {/* 每日问候语和天气 */}
      <GreetingHeader />

      {/* 标题区 */}
      <Text className="block text-2xl font-semibold text-slate-800 mb-2">
        每日浇水 🌧️
      </Text>

      {/* 火苗（连续打卡）& 花盆（累计打卡）分开展示 */}
      <View className="flex items-center gap-4 mb-6">
        {/* 火苗 - 连续打卡天数 */}
        <View className="flex items-center gap-1 px-3 py-2 bg-orange-50 rounded-lg">
          <Flame size={20} color={maxStreak > 0 ? '#f59e0b' : '#94a3b8'} />
          <Text className="text-sm text-slate-600">
            连续 <Text className="font-bold text-orange-500">{maxStreak}</Text> 天
          </Text>
        </View>
        
        {/* 花盆 - 累计打卡天数 */}
        <View className="flex items-center gap-1 px-3 py-2 bg-emerald-50 rounded-lg">
          <Leaf size={20} color="#10b981" />
          <Text className="text-sm text-slate-600">
            累计 <Text className="font-bold text-emerald-500">{totalCompleted}</Text> 天
          </Text>
        </View>
      </View>

      {/* 说明提示 */}
      <View className="mb-4 px-4 py-2 bg-slate-100 rounded-lg">
        <Text className="text-xs text-slate-500">
          🔥 火苗 = 连续不间断打卡天数（断签火苗熄灭）
        </Text>
        <Text className="text-xs text-slate-500 mt-1">
          🌿 花盆 = 累计有效打卡总天数（植物生长依据，断签不影响）
        </Text>
      </View>

      {/* 浇水动画遮罩 */}
      {showWaterAnimation && (
        <View style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100
        }}
        >
          <View className="bg-white rounded-2xl p-8 flex flex-col items-center">
            <View className="animate-bounce">
              <Text className="text-6xl animate-pulse">💧</Text>
            </View>
            <Text className="text-2xl mt-4 font-semibold text-emerald-600">浇水成功！</Text>
            <Text className="text-slate-500 mt-2">你的植物正在成长...</Text>
            <View className="mt-4 flex gap-2">
              <Text className="text-2xl animate-pulse">🌱</Text>
              <Text className="text-2xl">→</Text>
              <Text className="text-2xl animate-pulse">🌿</Text>
            </View>
          </View>
        </View>
      )}

      {/* 日历卡片 */}
      <Card className="mb-4">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">本月浇水记录 📅</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={setSelectedDate}
          />
          
          {/* 已打卡日期绿叶标记 */}
          <View className="mt-4">
            <Text className="text-sm text-slate-500 mb-2">已浇水日期（绿叶标记）:</Text>
            <View className="flex flex-wrap gap-2">
              {getCheckedDates().length > 0 ? (
                getCheckedDates().slice(0, 14).map((dateStr, i) => (
                  <View key={i} className="flex items-center gap-1 px-2 py-1 bg-emerald-50 rounded-full">
                    <Text className="text-sm">🌱</Text>
                    <Text className="text-xs text-emerald-600">{formatDate(dateStr)}</Text>
                  </View>
                ))
              ) : (
                <Text className="text-sm text-slate-400">暂无浇水记录</Text>
              )}
              {getCheckedDates().length > 14 && (
                <Text className="text-sm text-emerald-600 px-2">
                  +{getCheckedDates().length - 14}天
                </Text>
              )}
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 今日浇水 */}
      <Card className="mb-4">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">今日浇水 💧</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          {goals.length === 0 ? (
            <View className="text-center py-4">
              <Text className="text-4xl mb-2">🌱</Text>
              <Text className="text-slate-500 text-sm">
                你的果园还是空的，去「目标」页面播种吧
              </Text>
            </View>
          ) : (
            <View className="space-y-4">
              {goals.map((goal) => {
                const todayStr = new Date().toISOString().split('T')[0]
                const isCheckedToday = checkIns.some(
                  (r) => r.date === todayStr && r.goalId === goal.id
                )
                
                return (
                  <View
                    key={goal.id}
                    className="bg-gradient-to-r from-emerald-50 to-slate-50 rounded-xl p-4"
                  >
                    {/* 植物展示 */}
                    <View className="flex items-center justify-between mb-3">
                      <View className="flex-1">
                        <PlantGrowth 
                          seedType={goal.seedType || 'apple'}
                          completedDays={goal.completedDays}
                          targetDays={goal.targetDays}
                          streakDays={goal.streakDays}
                          isWatering={wateringGoalId === goal.id}
                        />
                      </View>
                    </View>
                    
                    {/* 目标信息 */}
                    <View className="flex items-center justify-between mt-2">
                      <View className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          {goal.category}
                        </Badge>
                        <Text className="text-slate-800 font-medium">{goal.name}</Text>
                      </View>
                      
                      {isCheckedToday ? (
                        <View className="flex items-center gap-1 bg-emerald-100 px-3 py-1 rounded-full">
                          <Check size={16} color="#10b981" />
                          <Text className="text-emerald-600 text-sm">已浇水</Text>
                        </View>
                      ) : (
                        <Button
                          size="sm"
                          className="bg-blue-500 text-white"
                          onClick={() => handleCheckIn(goal)}
                        >
                          <Text>💧 浇水</Text>
                        </Button>
                      )}
                    </View>
                    
                    {/* 完成提示 */}
                    {goal.status === 'completed' && (
                      <View className="mt-2 flex items-center gap-2 bg-amber-50 px-3 py-2 rounded-lg">
                        <Text className="text-xl">🎉</Text>
                        <Text className="text-amber-600 text-sm font-medium">已完成一轮！果实已存入藏品柜</Text>
                      </View>
                    )}
                  </View>
                )
              })}
            </View>
          )}
        </CardContent>
      </Card>

      {/* 最近浇水记录 */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">浇水日记 📝</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          {checkIns.length === 0 ? (
            <View className="text-center py-4">
              <Text className="text-3xl mb-2">🌱</Text>
              <Text className="text-slate-500 text-sm">
                开始你的种植之旅吧
              </Text>
            </View>
          ) : (
            <View className="space-y-3">
              {checkIns.slice(0, 5).map((record) => (
                <View
                  key={record.id}
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                >
                  <View className="flex items-center gap-2">
                    <Text className="text-xl">🌱</Text>
                    <Text className="text-slate-700">{formatDate(record.date)}</Text>
                  </View>
                  <Text className="text-slate-500 text-sm">{record.goalName}</Text>
                </View>
              ))}
            </View>
          )}
        </CardContent>
      </Card>
    </View>
  )
}

export default CalendarPage