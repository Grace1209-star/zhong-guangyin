import { View, Text } from '@tarojs/components'
import { useLoad, useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Network } from '@/network'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { ChartBar, TrendingUp, Sun, Calendar, Award } from 'lucide-react-taro'
import type { FC } from 'react'

interface StatsData {
  totalCheckIns: number
  streakDays: number
  longestStreak: number
  totalGoals: number
  completedGoals: number
  activeGoals: number
  completionRate: number
  weeklyCheckIns: number[]
  monthlyCheckIns: number
  mostCheckedCategory: string
}

interface GoalProgress {
  goalId: number
  goalName: string
  category: string
  completedDays: number
  targetDays: number
  progress: number
}

const StatsPage: FC = () => {
  const [stats, setStats] = useState<StatsData | null>(null)
  const [goalProgress, setGoalProgress] = useState<GoalProgress[]>([])
  const [loading, setLoading] = useState(true)

  useLoad(() => {
    console.log('统计页面加载')
  })

  useDidShow(() => {
    loadStats()
  })

  const loadStats = async () => {
    setLoading(true)
    try {
      // 获取总体统计
      const statsRes = await Network.request({
        url: '/api/stats/overview',
        method: 'GET'
      })
      console.log('统计数据:', statsRes.data)
      
      if (statsRes.data?.code === 200) {
        setStats(statsRes.data.data)
      }

      // 获取目标进度
      const progressRes = await Network.request({
        url: '/api/stats/goals-progress',
        method: 'GET'
      })
      console.log('目标进度:', progressRes.data)
      
      if (progressRes.data?.code === 200) {
        setGoalProgress(progressRes.data.data || [])
      }
    } catch (error) {
      console.error('加载统计失败:', error)
    } finally {
      setLoading(false)
    }
  }

  // 删除未使用的 formatDate 函数

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      '学习': '#3b82f6',
      '健身': '#10b981',
      '阅读': '#8b5cf6',
      '工作': '#f59e0b',
      '生活': '#ec4899',
      '其他': '#64748b'
    }
    return colors[category] || colors['其他']
  }

  if (loading) {
    return (
      <View className="min-h-screen bg-slate-50 p-4">
        <Skeleton className="h-8 w-24 mb-6" />
        <View className="grid grid-cols-2 gap-4 mb-6">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </View>
        <Skeleton className="h-32 w-full mb-4" />
        <Skeleton className="h-48 w-full" />
      </View>
    )
  }

  if (!stats) {
    return (
      <View className="min-h-screen bg-slate-50 p-4">
        <Text className="block text-2xl font-semibold text-slate-800 mb-6">
          数据统计
        </Text>
        <Card>
          <CardContent className="p-8 text-center">
            <ChartBar size={48} color="#64748b" className="mx-auto mb-4" />
            <Text className="text-slate-500 text-sm">
              果园还空空的，去播一颗种子吧 🌱
            </Text>
          </CardContent>
        </Card>
      </View>
    )
  }

  return (
    <View className="min-h-screen bg-slate-50 p-4 pb-20">
      {/* 标题区 */}
      <Text className="block text-2xl font-semibold text-slate-800 mb-6">
        数据统计
      </Text>

      {/* 核心指标 */}
      <View className="grid grid-cols-2 gap-4 mb-6">
        {/* 总打卡次数 */}
        <Card>
          <CardContent className="p-4 text-center">
            <Calendar size={24} color="#059669" className="mx-auto mb-2" />
            <Text className="text-xl font-bold text-emerald-600">
              {stats.totalCheckIns || '--'}
            </Text>
            <Text className="text-sm text-slate-500">已陪伴你 🌻</Text>
          </CardContent>
        </Card>

        {/* 阳光天数 */}
        <Card>
          <CardContent className="p-4 text-center">
            <Sun size={24} color={stats.streakDays > 0 ? '#f59e0b' : '#64748b'} className="mx-auto mb-2" />
            <Text className="text-xl font-bold text-amber-500">
              {stats.streakDays || '--'}
            </Text>
            <Text className="text-sm text-slate-500">连续打卡 ☀️</Text>
          </CardContent>
        </Card>

        {/* 最长阳光 */}
        <Card>
          <CardContent className="p-4 text-center">
            <TrendingUp size={24} color="#3b82f6" className="mx-auto mb-2" />
            <Text className="text-xl font-bold text-blue-600">
              {stats.longestStreak || '--'}
            </Text>
            <Text className="text-sm text-slate-500">最长连续</Text>
          </CardContent>
        </Card>

        {/* 完成率 */}
        <Card>
          <CardContent className="p-4 text-center">
            <Award size={24} color="#8b5cf6" className="mx-auto mb-2" />
            <Text className="text-xl font-bold text-purple-600">
              {stats.completionRate ? `${stats.completionRate}%` : '--'}
            </Text>
            <Text className="text-sm text-slate-500">完成率</Text>
          </CardContent>
        </Card>
      </View>

      {/* 果树概况 */}
      <Card className="mb-4">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">目标概况</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <View className="flex justify-between mb-4">
            <View>
              <Text className="text-sm text-slate-500">总目标</Text>
              <Text className="text-lg font-bold text-slate-800">{stats.totalGoals || '--'}</Text>
            </View>
            <View>
              <Text className="text-sm text-slate-500">进行中</Text>
              <Text className="text-lg font-bold text-emerald-600">{stats.activeGoals || '--'}</Text>
            </View>
            <View>
              <Text className="text-sm text-slate-500">已结果</Text>
              <Text className="text-lg font-bold text-amber-500">{stats.completedGoals || '--'}</Text>
            </View>
          </View>
          
          {/* 完成率进度 */}
          <View>
            <View className="flex justify-between mb-2">
              <Text className="text-sm text-slate-500">目标完成进度</Text>
              <Text className="text-sm font-medium text-emerald-600">
                {Math.round((stats.completedGoals / stats.totalGoals) * 100) || 0}%
              </Text>
            </View>
            <Progress 
              value={Math.round((stats.completedGoals / stats.totalGoals) * 100) || 0}
              className="h-3"
            />
          </View>
        </CardContent>
      </Card>

      {/* 各目标进度 */}
      {goalProgress.length > 0 && (
        <Card className="mb-4">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">目标进度详情</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <View className="space-y-4">
              {goalProgress.map((goal) => (
                <View key={goal.goalId} className="pb-4 border-b border-slate-200 last:border-0 last:pb-0">
                  <View className="flex items-center justify-between mb-2">
                    <View className="flex items-center gap-2">
                      <View
                        style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          backgroundColor: getCategoryColor(goal.category)
                        }}
                      />
                      <Text className="text-slate-800 font-medium">{goal.goalName}</Text>
                    </View>
                    <Text className="text-sm text-slate-500">
                      {goal.completedDays} / {goal.targetDays} 天
                    </Text>
                  </View>
                  <Progress value={goal.progress} className="h-2" />
                </View>
              ))}
            </View>
          </CardContent>
        </Card>
      )}

      {/* 本周打卡 */}
      {stats.weeklyCheckIns && stats.weeklyCheckIns.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">本周打卡趋势</CardTitle>
          </CardHeader>
          <CardContent className="p-4">
            <View className="flex justify-between items-end">
              {stats.weeklyCheckIns.map((count, index) => {
                const maxHeight = Math.max(...stats.weeklyCheckIns, 1)
                const heightPercent = (count / maxHeight) * 100
                const weekDays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
                
                return (
                  <View key={index} className="flex flex-col items-center">
                    <View
                      style={{
                        width: '24px',
                        height: `${Math.max(heightPercent, 10)}%`,
                        minHeight: '10px',
                        backgroundColor: count > 0 ? '#10b981' : '#e2e8f0',
                        borderRadius: '4px'
                      }}
                    />
                    <Text className="text-xs text-slate-500 mt-2">{weekDays[index]}</Text>
                  </View>
                )
              })}
            </View>
          </CardContent>
        </Card>
      )}
    </View>
  )
}

export default StatsPage