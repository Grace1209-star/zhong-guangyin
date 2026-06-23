import { View, Text } from '@tarojs/components'
import { useLoad, useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Network } from '@/network'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Calendar } from '@/components/ui/calendar'
import { Skeleton } from '@/components/ui/skeleton'
import { Check, Flame } from 'lucide-react-taro'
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
  completedDays: number
  targetDays: number
}

const CalendarPage: FC = () => {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date())
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [streakDays, setStreakDays] = useState(0)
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

      // 获取连续打卡天数
      const streakRes = await Network.request({
        url: '/api/checkins/streak',
        method: 'GET'
      })
      console.log('连续打卡:', streakRes.data)
      
      if (streakRes.data?.code === 200) {
        setStreakDays(streakRes.data.data?.streak || 0)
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

  const getCheckedDates = () => {
    return checkIns.map((r) => new Date(r.date))
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return `${date.getMonth() + 1}月${date.getDate()}日`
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

  return (
    <View className="min-h-screen bg-slate-50 p-4 pb-20">
      {/* 每日问候语和天气 */}
      <GreetingHeader />

      {/* 标题区 */}
      <Text className="block text-2xl font-semibold text-slate-800 mb-2">
        每日浇水 🌧️
      </Text>

      {/* 连续打卡 */}
      <View className="flex items-center gap-2 mb-6">
        <Flame size={20} color={streakDays > 0 ? '#f59e0b' : '#64748b'} />
        <Text className="text-sm text-slate-500">
          已坚持浇水 <Text className="font-bold text-amber-500">{streakDays}</Text> 天
        </Text>
      </View>

      {/* 浇水动画遮罩 */}
      {showWaterAnimation && (
        <View className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <View className="bg-white rounded-2xl p-8 flex flex-col items-center animate-bounce">
            <Text className="text-6xl animate-pulse">💧</Text>
            <Text className="text-2xl mt-4">浇水成功！</Text>
            <Text className="text-slate-500 mt-2">你的植物正在成长...</Text>
          </View>
        </View>
      )}

      {/* 日历卡片 */}
      <Card className="mb-4">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">本月浇水记录</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={setSelectedDate}
          />
          {/* 已打卡日期显示 */}
          <View className="mt-4">
            <Text className="text-sm text-slate-500 mb-2">已浇水日期:</Text>
            {getCheckedDates().length > 0 ? (
              <View className="flex gap-2">
                {getCheckedDates().slice(0, 7).map((_, i) => (
                  <Text key={i} className="text-lg">🌱</Text>
                ))}
                {getCheckedDates().length > 7 && (
                  <Text className="text-sm text-emerald-600">
                    +{getCheckedDates().length - 7}天
                  </Text>
                )}
              </View>
            ) : (
              <Text className="text-sm text-slate-400">暂无浇水记录</Text>
            )}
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