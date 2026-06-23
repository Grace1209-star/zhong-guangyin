import { View, Text } from '@tarojs/components'
import { useLoad, useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Network } from '@/network'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Calendar } from '@/components/ui/calendar'
import { Skeleton } from '@/components/ui/skeleton'
import { Check, Flame, Clock } from 'lucide-react-taro'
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
}

const CalendarPage: FC = () => {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date())
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [todayChecked, setTodayChecked] = useState(false)
  const [streakDays, setStreakDays] = useState(0)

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
        
        // 检查今天是否已打卡
        const todayStr = new Date().toISOString().split('T')[0]
        const todayRecords = (checkInsRes.data.data || []).filter(
          (r: CheckInRecord) => r.date === todayStr
        )
        setTodayChecked(todayRecords.length > 0)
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

  const handleCheckIn = async (goalId: number) => {
    try {
      const todayStr = new Date().toISOString().split('T')[0]
      const res = await Network.request({
        url: '/api/checkins',
        method: 'POST',
        data: {
          date: todayStr,
          goalId
        }
      })
      console.log('打卡结果:', res.data)
      
      if (res.data?.code === 200) {
        setTodayChecked(true)
        loadData()
      }
    } catch (error) {
      console.error('打卡失败:', error)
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
      {/* 标题区 */}
      <Text className="block text-2xl font-semibold text-slate-800 mb-2">
        日历打卡
      </Text>

      {/* 连续打卡 */}
      <View className="flex items-center gap-2 mb-6">
        <Flame size={20} color={streakDays > 0 ? '#f59e0b' : '#64748b'} />
        <Text className="text-sm text-slate-500">
          已连续打卡 <Text className="font-bold text-amber-500">{streakDays}</Text> 天
        </Text>
      </View>

      {/* 日历卡片 */}
      <Card className="mb-4">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">本月打卡记录</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={setSelectedDate}
          />
          {/* 已打卡日期显示 */}
          <View className="mt-4">
            <Text className="text-sm text-slate-500 mb-2">已打卡日期:</Text>
            {getCheckedDates().length > 0 ? (
              <Text className="text-sm text-emerald-600">
                {getCheckedDates().map(d => `${d.getMonth() + 1}/${d.getDate()}`).join(', ')}
              </Text>
            ) : (
              <Text className="text-sm text-slate-400">暂无打卡记录</Text>
            )}
          </View>
        </CardContent>
      </Card>

      {/* 今日打卡 */}
      <Card className="mb-4">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">今日打卡</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          {todayChecked ? (
            <View className="flex items-center gap-2">
              <Check size={24} color="#10b981" />
              <Text className="text-emerald-600 font-medium">今日已打卡</Text>
            </View>
          ) : goals.length === 0 ? (
            <Text className="text-slate-500 text-sm">
              暂无目标，请先在「目标」页面创建目标
            </Text>
          ) : (
            <View className="space-y-3">
              {goals.map((goal) => (
                <View
                  key={goal.id}
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                >
                  <View className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      {goal.category}
                    </Badge>
                    <Text className="text-slate-800">{goal.name}</Text>
                  </View>
                  <Button
                    size="sm"
                    className="bg-emerald-600 text-white"
                    onClick={() => handleCheckIn(goal.id)}
                  >
                    打卡
                  </Button>
                </View>
              ))}
            </View>
          )}
        </CardContent>
      </Card>

      {/* 最近打卡记录 */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">最近记录</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          {checkIns.length === 0 ? (
            <Text className="text-slate-500 text-sm text-center">
              暂无打卡记录，开始你的自律之旅吧
            </Text>
          ) : (
            <View className="space-y-3">
              {checkIns.slice(0, 5).map((record) => (
                <View
                  key={record.id}
                  className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                >
                  <View className="flex items-center gap-2">
                    <Clock size={16} color="#64748b" />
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