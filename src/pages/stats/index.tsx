import { View, Text, ScrollView } from '@tarojs/components'
import { useLoad, useDidShow } from '@tarojs/taro'
import Taro from '@tarojs/taro'
import { useState, useMemo, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { ChartBar, TrendingUp, Sun, Calendar, Award, BookOpen } from 'lucide-react-taro'
import {
  ALL_SEEDS,
  EASTER_EGG_SEEDS,
  BASIC_SEEDS,
  ADVANCED_SEEDS,
  RARE_SEEDS,
  LEGENDARY_SEEDS,
  EASTER_SEEDS,
  getUnlockState,
  saveUnlockState,
  isSeedUnlocked,
  getUnlockProgress,
  getSeedShadowFilter,
  getMysteryHint,
  type EasterEggSeed
} from '@/config/seed-unlock'
import type { FC } from 'react'

// 颜色映射
const HEAT_COLORS = ['#ebf5f0', '#a7f3d0', '#6ee7b7', '#34d399', '#10b981']

const CELL_SIZE = 14
const CELL_GAP = 2
const CELL_TOTAL = CELL_SIZE + CELL_GAP
const DAY_LABELS = ['一', '二', '三', '四', '五', '六', '日']
const MONTH_NAMES = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']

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
  const [unlockState, setUnlockState] = useState(getUnlockState())
  const [heatmap, setHeatmap] = useState<Record<string, number>>({})
  const [heatmapLoading, setHeatmapLoading] = useState(true)
  const [selectedDay, setSelectedDay] = useState<string | null>(null)

  useLoad(() => {
    console.log('统计页面加载')
  })

  useDidShow(() => {
    loadStats()
    const freshState = getUnlockState()
    setUnlockState(freshState)
    // 清除 NEW 角标
    if (freshState.newlyUnlocked?.length > 0) {
      const newState = { ...freshState, newlyUnlocked: [] }
      setUnlockState(newState)
      saveUnlockState(newState)
    }
  })

  // ==================== 本地统计工具 ====================
  const GOALS_KEY = 'local_goals'
  const CHECKINS_KEY = 'local_checkins'

  type LocalGoal = {
    id: number
    name: string
    category: string
    completedDays: number
    targetDays: number
    status: string
    lastCheckinDate?: string | null
  }
  type LocalCheckIn = {
    id: number
    date: string
    goalId: number
    goalName?: string
  }

  const readLocalGoals = (): LocalGoal[] => {
    try {
      const raw = Taro.getStorageSync(GOALS_KEY)
      if (!raw || !Array.isArray(raw)) return []
      return raw.map((g: any) => ({
        id: g.id,
        name: g.name || '',
        category: g.category || '其他',
        completedDays: g.completedDays ?? 0,
        targetDays: g.targetDays ?? 21,
        status: g.status || 'active',
        lastCheckinDate: g.lastCheckinDate ?? null,
      }))
    } catch {
      return []
    }
  }

  const readLocalCheckIns = (): LocalCheckIn[] => {
    try {
      const raw = Taro.getStorageSync(CHECKINS_KEY)
      if (!raw || !Array.isArray(raw)) return []
      return raw.map((r: any) => ({
        id: r.id,
        date: r.date,
        goalId: r.goalId,
        goalName: r.goalName,
      }))
    } catch {
      return []
    }
  }

  const loadStats = async () => {
    setLoading(true)
    setHeatmapLoading(true)
    try {
      // 纯本地模式：从 local_goals + local_checkins 计算
      const goals = readLocalGoals()
      const checkIns = readLocalCheckIns()

      // ========== 1. 总体统计 ==========
      const totalCheckIns = checkIns.length
      const totalGoals = goals.length
      const completedGoals = goals.filter(g => g.status === 'completed').length
      const activeGoals = totalGoals - completedGoals
      const completionRate = totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0

      // 计算连续打卡（全局）：从今天往前数
      const checkInDateSet = new Set(checkIns.map(r => r.date))
      let streakDays = 0
      {
        const cursor = new Date()
        cursor.setHours(0, 0, 0, 0)
        while (true) {
          const key = cursor.toISOString().split('T')[0]
          if (checkInDateSet.has(key)) {
            streakDays += 1
            cursor.setDate(cursor.getDate() - 1)
          } else {
            break
          }
        }
      }

      // 最长连续打卡：遍历所有不同的打卡日期集合
      const longestStreak = (() => {
        if (checkInDateSet.size === 0) return 0
        const sorted = Array.from(checkInDateSet).sort()
        let max = 1
        let cur = 1
        for (let i = 1; i < sorted.length; i++) {
          const prev = new Date(sorted[i - 1])
          const now = new Date(sorted[i])
          const diff = Math.round((now.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24))
          if (diff === 1) {
            cur += 1
            max = Math.max(max, cur)
          } else {
            cur = 1
          }
        }
        return max
      })()

      // 最近 7 天每天的打卡数（从今天往前 7 天）
      const weeklyCheckIns: number[] = (() => {
        const arr: number[] = []
        for (let i = 6; i >= 0; i--) {
          const d = new Date()
          d.setDate(d.getDate() - i)
          const key = d.toISOString().split('T')[0]
          arr.push(checkIns.filter(r => r.date === key).length)
        }
        return arr
      })()

      const monthlyCheckIns = (() => {
        const now = new Date()
        return checkIns.filter(r => {
          const d = new Date(r.date)
          return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
        }).length
      })()

      // 最高频分类
      const categoryCount: Record<string, number> = {}
      checkIns.forEach(r => {
        const g = goals.find(x => x.id === r.goalId)
        const cat = g?.category || '其他'
        categoryCount[cat] = (categoryCount[cat] || 0) + 1
      })
      const mostCheckedCategory = Object.entries(categoryCount).sort((a, b) => b[1] - a[1])[0]?.[0] || ''

      setStats({
        totalCheckIns,
        streakDays,
        longestStreak,
        totalGoals,
        completedGoals,
        activeGoals,
        completionRate,
        weeklyCheckIns,
        monthlyCheckIns,
        mostCheckedCategory,
      })

      // ========== 2. 目标进度 ==========
      const goalProgress: GoalProgress[] = goals.map(g => ({
        goalId: g.id,
        goalName: g.name,
        category: g.category,
        completedDays: g.completedDays,
        targetDays: g.targetDays,
        progress: g.targetDays > 0 ? Math.min(100, Math.round((g.completedDays / g.targetDays) * 100)) : 0,
      }))
      setGoalProgress(goalProgress)

      // ========== 3. 热力图（近 12 个月） ==========
      const heatmap: Record<string, number> = {}
      checkIns.forEach(r => {
        heatmap[r.date] = (heatmap[r.date] || 0) + 1
      })
      setHeatmap(heatmap)
    } catch (error) {
      console.error('加载统计失败:', error)
    } finally {
      setLoading(false)
      setHeatmapLoading(false)
    }
  }

  // 格式化 tooltip 日期显示
  const formatDateLabel = (dateStr: string) => {
    const d = new Date(dateStr)
    return `${d.getMonth() + 1}月${d.getDate()}日`
  }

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

  // 构建热力图网格数据
  const heatmapGrid = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    // 找到最近的周一，从那里开始画 53 周
    const endDate = new Date(today)
    const dayOfWeek = endDate.getDay() // 0=周日, 1=周一
    // 调整到周日作为周末，周一作为周一
    const daysFromMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1
    endDate.setDate(endDate.getDate() - daysFromMonday)
    
    // 开始日期：往前53周
    const startDate = new Date(endDate)
    startDate.setDate(startDate.getDate() - 53 * 7)
    
    // 计算实际需要显示的列数
    const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 7
    const totalCols = Math.ceil(totalDays / 7)
    
    // 构建网格: grid[row][col]，row=0是周一
    const grid: { date: string; count: number }[][] = Array.from({ length: 7 }, () => [])
    
    // 填充所有日期格子
    const currentDate = new Date(startDate)
    for (let col = 0; col < totalCols; col++) {
      for (let row = 0; row < 7; row++) {
        const dateStr = currentDate.toISOString().split('T')[0]
        if (currentDate > today) {
          // 未来日期显示为空
          grid[row].push({ date: dateStr, count: -1 })
        } else {
          grid[row].push({ date: dateStr, count: heatmap[dateStr] || 0 })
        }
        currentDate.setDate(currentDate.getDate() + 1)
      }
    }
    
    // 计算月份标签位置
    const monthLabels: { col: number; label: string }[] = []
    const d = new Date(startDate)
    for (let col = 0; col < totalCols; col++) {
      const firstOfMonth = d.getDate() <= 7
      if (firstOfMonth) {
        monthLabels.push({ col, label: MONTH_NAMES[d.getMonth()] })
      }
      d.setDate(d.getDate() + 7)
    }
    
    return { grid, totalCols, monthLabels }
  }, [heatmap])

  const handleDayClick = useCallback((dateStr: string) => {
    if (selectedDay === dateStr) {
      setSelectedDay(null)
    } else {
      setSelectedDay(dateStr)
    }
  }, [selectedDay])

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

      {/* 打卡热力图 */}
      <Card className="mb-4">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">打卡日历</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          {heatmapLoading ? (
            <Skeleton className="h-32 w-full" />
          ) : Object.keys(heatmap).length === 0 ? (
            <View className="flex flex-col items-center justify-center py-8">
              <Text className="text-4xl mb-3">🌱</Text>
              <Text className="text-slate-400 text-sm">
                坚持浇水，这里会开出花来 🌱
              </Text>
            </View>
          ) : (
            <ScrollView
              scrollX
              style={{ width: '100%' }}
            >
              <View style={{ display: 'flex', flexDirection: 'row' }}>
                {/* 左侧行标签 */}
                <View style={{ display: 'flex', flexDirection: 'column', marginRight: '4px', paddingTop: '20px' }}>
                  {DAY_LABELS.map((label, i) => (
                    <View
                      key={label}
                      style={{
                        height: CELL_TOTAL,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        width: '16px'
                      }}
                    >
                      {(i % 2 === 0) && (
                        <Text style={{ fontSize: '10px', color: '#94a3b8' }}>{label}</Text>
                      )}
                    </View>
                  ))}
                </View>

                <View>
                  {/* 月份标签行 */}
                  <View
                    style={{
                      display: 'flex',
                      flexDirection: 'row',
                      height: '20px',
                      marginBottom: '2px',
                      position: 'relative'
                    }}
                  >
                    {heatmapGrid.monthLabels.map(({ col, label }) => (
                      <Text
                        key={label}
                        style={{
                          position: 'absolute',
                          left: `${col * CELL_TOTAL}px`,
                          fontSize: '10px',
                          color: '#94a3b8',
                          top: 0
                        }}
                      >
                        {label}
                      </Text>
                    ))}
                  </View>

                  {/* 热力图主区域 */}
                  <View style={{ display: 'flex', flexDirection: 'column' }}>
                    {heatmapGrid.grid.map((row, rowIdx) => (
                      <View
                        key={rowIdx}
                        style={{
                          display: 'flex',
                          flexDirection: 'row',
                          height: CELL_TOTAL,
                          marginBottom: rowIdx < 6 ? 0 : 0
                        }}
                      >
                        {row.map((cell) => (
                          <View
                            key={cell.date}
                            onClick={() => cell.count >= 0 && handleDayClick(cell.date)}
                            style={{
                              width: CELL_SIZE,
                              height: CELL_SIZE,
                              marginRight: CELL_GAP,
                              marginBottom: CELL_GAP,
                              borderRadius: '3px',
                              backgroundColor: cell.count < 0
                                ? 'transparent'
                                : cell.count === 0
                                  ? '#ebf5f0'
                                  : cell.count === 1
                                    ? '#a7f3d0'
                                    : cell.count === 2
                                      ? '#6ee7b7'
                                      : cell.count === 3
                                        ? '#34d399'
                                        : '#10b981',
                              border: cell.count < 0
                                ? 'none'
                                : selectedDay === cell.date
                                  ? '2px solid #059669'
                                  : '1px solid transparent',
                              boxSizing: 'border-box'
                            }}
                          />
                        ))}
                      </View>
                    ))}
                  </View>

                  {/* 选中日期信息 */}
                  {selectedDay && heatmap[selectedDay] !== undefined && (
                    <View
                      style={{
                        display: 'flex',
                        flexDirection: 'row',
                        alignItems: 'center',
                        marginTop: '6px',
                        paddingLeft: '2px'
                      }}
                    >
                      <Text style={{ fontSize: '11px', color: '#475569' }}>
                        {formatDateLabel(selectedDay)}
                      </Text>
                      <Text style={{ fontSize: '11px', color: '#94a3b8', marginLeft: '2px', marginRight: '6px' }}>
                        ·
                      </Text>
                      <Text style={{ fontSize: '11px', color: '#059669', fontWeight: 'bold' }}>
                        {heatmap[selectedDay] || 0}次打卡
                      </Text>
                    </View>
                  )}

                  {/* 图例 */}
                  <View
                    style={{
                      display: 'flex',
                      flexDirection: 'row',
                      alignItems: 'center',
                      marginTop: '8px',
                      gap: '4px'
                    }}
                  >
                    <Text style={{ fontSize: '10px', color: '#94a3b8', marginRight: '4px' }}>少</Text>
                    {HEAT_COLORS.map((color) => (
                      <View
                        key={color}
                        style={{
                          width: CELL_SIZE,
                          height: CELL_SIZE,
                          borderRadius: '2px',
                          backgroundColor: color
                        }}
                      />
                    ))}
                    <Text style={{ fontSize: '10px', color: '#94a3b8', marginLeft: '4px' }}>多</Text>
                  </View>
                </View>
              </View>
            </ScrollView>
          )}
        </CardContent>
      </Card>

      {/* 种子图鉴 */}
      <Card className="mt-4">
        <CardHeader className="pb-2">
          <View className="flex items-center gap-2">
            <BookOpen size={20} color="#059669" />
            <CardTitle className="text-lg">种子图鉴</CardTitle>
          </View>
        </CardHeader>
        <CardContent className="p-4">
          {/* 基础种子 */}
          <View className="mb-4">
            {(() => {
              const seedsInGroup = ALL_SEEDS.filter(s => s.rarity === 'basic')
              const unlockedInGroup = seedsInGroup.filter(s => isSeedUnlocked(s.type, unlockState)).length
              const allUnlockedInGroup = unlockedInGroup === seedsInGroup.length
              return (
                <View className="flex items-center gap-2 mb-2">
                  <Badge className="bg-slate-100 text-slate-600">基础</Badge>
                  <Text className="text-xs text-slate-400">{unlockedInGroup}/{seedsInGroup.length}</Text>
                  {allUnlockedInGroup && <Text className="text-xs text-amber-400">已集齐 ✨</Text>}
                </View>
              )
            })()}
            <View className="flex flex-wrap gap-3">
              {BASIC_SEEDS.map(seed => {
                const unlocked = isSeedUnlocked(seed.type, unlockState)
                const isNew = unlockState.newlyUnlocked?.includes(seed.type)
                return (
                  <View key={seed.id} className="flex flex-col items-center p-2 bg-green-50 rounded-lg relative">
                    {isNew && (
                      <View className="absolute -top-1 -right-1 flex flex-col items-center z-10">
                        <View className="w-2 h-2 bg-red-400 rounded-full" style={{ animation: 'new-dot-pulse 1.5s ease-in-out infinite' }} />
                        <Text className="text-[8px] text-red-400">NEW</Text>
                      </View>
                    )}
                    <Text className="text-2xl">{seed.emoji}</Text>
                    <Text className="text-xs text-slate-600">{seed.name}</Text>
                    <Text className="text-xs text-green-600">✅ 已解锁</Text>
                  </View>
                )
              })}
            </View>
          </View>

          {/* 进阶种子 */}
          <View className="mb-4">
            {(() => {
              const seedsInGroup = ALL_SEEDS.filter(s => s.rarity === 'advanced')
              const unlockedInGroup = seedsInGroup.filter(s => isSeedUnlocked(s.type, unlockState)).length
              const allUnlockedInGroup = unlockedInGroup === seedsInGroup.length
              return (
                <View className="flex items-center gap-2 mb-2">
                  <Badge className="bg-emerald-50 text-emerald-600">进阶</Badge>
                  <Text className="text-xs text-slate-400">{unlockedInGroup}/{seedsInGroup.length}</Text>
                  {allUnlockedInGroup && <Text className="text-xs text-amber-400">已集齐 ✨</Text>}
                </View>
              )
            })()}
            <View className="flex flex-wrap gap-3">
              {ADVANCED_SEEDS.map(seed => {
                const unlocked = isSeedUnlocked(seed.type, unlockState)
                const up = getUnlockProgress(seed, unlockState)
                const shadowFilter = getSeedShadowFilter(seed.rarity)
                const isNew = unlockState.newlyUnlocked?.includes(seed.type)
                const isNearlyUnlocked = !unlocked && up.total > 0 && (up.progress / up.total) >= 0.8
                return (
                  <View key={seed.id}
                    className={`flex flex-col items-center p-2 rounded-lg relative ${unlocked ? 'bg-green-50' : 'bg-slate-50'}`}
                    style={isNearlyUnlocked ? { borderColor: '#6ee7b7', boxShadow: '0 0 0 1px rgba(16, 185, 129, 0.3)', animation: 'unlock-pulse 2s ease-in-out infinite' } : {}}>
                    {isNew && (
                      <View className="absolute -top-1 -right-1 flex flex-col items-center z-10">
                        <View className="w-2 h-2 bg-red-400 rounded-full" style={{ animation: 'new-dot-pulse 1.5s ease-in-out infinite' }} />
                        <Text className="text-[8px] text-red-400">NEW</Text>
                      </View>
                    )}
                    {unlocked ? (
                      <Text className="text-2xl">{seed.emoji}</Text>
                    ) : (
                      <View style={{ filter: shadowFilter, ...(isNearlyUnlocked ? { animation: 'hint-wobble 1.5s ease-in-out infinite' } : {}) }}>
                        <Text style={{ fontSize: '22px' }}>{seed.emoji}</Text>
                      </View>
                    )}
                    <Text className={`text-xs ${unlocked ? 'text-slate-600' : 'text-slate-500'}`}>{seed.name}</Text>
                    {!unlocked && up.total > 0 && (
                      <View className="flex items-center gap-1.5 mt-0.5">
                        <View className="w-16 bg-emerald-50 rounded-full" style={{ height: '3px' }}>
                          <View className="h-full rounded-full bg-emerald-400" style={{ width: `${Math.min((up.progress / up.total) * 100, 100)}%`, ...(isNearlyUnlocked ? { animation: 'bar-shimmer 1s ease-in-out infinite' } : {}) }} />
                        </View>
                        <Text className="text-xs text-emerald-500">{up.displayText}</Text>
                      </View>
                    )}
                    <Text className={`text-xs ${unlocked ? 'text-green-600' : 'text-slate-400'}`}>
                      {unlocked ? '✅ 已解锁' : seed.unlockDescription}
                    </Text>
                  </View>
                )
              })}
            </View>
          </View>

          {/* 稀有种子 */}
          <View className="mb-4">
            {(() => {
              const seedsInGroup = ALL_SEEDS.filter(s => s.rarity === 'rare')
              const unlockedInGroup = seedsInGroup.filter(s => isSeedUnlocked(s.type, unlockState)).length
              const allUnlockedInGroup = unlockedInGroup === seedsInGroup.length
              return (
                <View className="flex items-center gap-2 mb-2">
                  <Badge className="bg-blue-50 text-blue-600">稀有</Badge>
                  <Text className="text-xs text-slate-400">{unlockedInGroup}/{seedsInGroup.length}</Text>
                  {allUnlockedInGroup && <Text className="text-xs text-amber-400">已集齐 ✨</Text>}
                </View>
              )
            })()}
            <View className="flex flex-wrap gap-3">
              {RARE_SEEDS.map(seed => {
                const unlocked = isSeedUnlocked(seed.type, unlockState)
                const shadowFilter = getSeedShadowFilter(seed.rarity)
                const isNew = unlockState.newlyUnlocked?.includes(seed.type)
                return (
                  <View key={seed.id} className={`flex flex-col items-center p-2 rounded-lg relative ${unlocked ? 'bg-purple-50' : 'bg-slate-50'}`}>
                    {isNew && (
                      <View className="absolute -top-1 -right-1 flex flex-col items-center z-10">
                        <View className="w-2 h-2 bg-red-400 rounded-full" style={{ animation: 'new-dot-pulse 1.5s ease-in-out infinite' }} />
                        <Text className="text-[8px] text-red-400">NEW</Text>
                      </View>
                    )}
                    {unlocked ? (
                      <Text className="text-2xl">{seed.emoji}</Text>
                    ) : (
                      <View style={{ filter: shadowFilter }}>
                        <Text style={{ fontSize: '22px' }}>{seed.emoji}</Text>
                      </View>
                    )}
                    <Text className={`text-xs font-medium ${unlocked ? 'text-slate-600' : 'text-slate-500'}`}>{seed.name}</Text>
                    <Text className={`text-xs ${unlocked ? 'text-purple-600' : 'text-slate-400'}`}>
                      {unlocked ? '✅ 已解锁' : seed.unlockDescription}
                    </Text>
                  </View>
                )
              })}
            </View>
          </View>

          {/* 传说种子 */}
          <View className="mb-4">
            {(() => {
              const seedsInGroup = ALL_SEEDS.filter(s => s.rarity === 'legendary')
              const unlockedInGroup = seedsInGroup.filter(s => isSeedUnlocked(s.type, unlockState)).length
              const allUnlockedInGroup = unlockedInGroup === seedsInGroup.length
              return (
                <View className="flex items-center gap-2 mb-2">
                  <Badge className="bg-amber-50 text-amber-600">传说</Badge>
                  <Text className="text-xs text-slate-400">{unlockedInGroup}/{seedsInGroup.length}</Text>
                  {allUnlockedInGroup && <Text className="text-xs text-amber-400">已集齐 ✨</Text>}
                </View>
              )
            })()}
            <View className="flex flex-wrap gap-3">
              {LEGENDARY_SEEDS.map(seed => {
                const unlocked = isSeedUnlocked(seed.type, unlockState)
                const shadowFilter = getSeedShadowFilter(seed.rarity)
                const isNew = unlockState.newlyUnlocked?.includes(seed.type)
                return (
                  <View key={seed.id} className={`flex flex-col items-center p-2 rounded-lg relative ${unlocked ? 'bg-amber-50' : 'bg-slate-50'}`}>
                    {isNew && (
                      <View className="absolute -top-1 -right-1 flex flex-col items-center z-10">
                        <View className="w-2 h-2 bg-red-400 rounded-full" style={{ animation: 'new-dot-pulse 1.5s ease-in-out infinite' }} />
                        <Text className="text-[8px] text-red-400">NEW</Text>
                      </View>
                    )}
                    {unlocked ? (
                      <Text className="text-2xl">{seed.emoji}</Text>
                    ) : (
                      <View style={{ filter: shadowFilter }}>
                        <Text style={{ fontSize: '22px' }}>{seed.emoji}</Text>
                      </View>
                    )}
                    <Text className={`text-xs font-medium ${unlocked ? 'text-amber-600' : 'text-slate-300'}`}>
                      {unlocked ? seed.name : '???'}
                    </Text>
                    <Text className={`text-xs ${unlocked ? 'text-amber-600' : 'text-slate-400'}`}>
                      {unlocked ? '✅ 已解锁' : getMysteryHint(seed)}
                    </Text>
                  </View>
                )
              })}
            </View>
          </View>

          {/* 彩蛋种子 */}
          <View>
            {(() => {
              const seedsInGroup = ALL_SEEDS.filter(s => s.rarity === 'easter')
              const unlockedInGroup = seedsInGroup.filter(s => isSeedUnlocked(s.type, unlockState)).length
              const allUnlockedInGroup = unlockedInGroup === seedsInGroup.length
              return (
                <View className="flex items-center gap-2 mb-2">
                  <Badge className="bg-purple-50 text-purple-600">彩蛋</Badge>
                  <Text className="text-xs text-slate-400">{unlockedInGroup}/{seedsInGroup.length}</Text>
                  {allUnlockedInGroup && <Text className="text-xs text-amber-400">已集齐 ✨</Text>}
                </View>
              )
            })()}
            <View className="flex flex-wrap gap-3">
              {EASTER_SEEDS.map(seed => {
                const unlocked = isSeedUnlocked(seed.type, unlockState)
                const isNew = unlockState.newlyUnlocked?.includes(seed.type)
                return (
                  <View key={seed.id} className={`flex flex-col items-center p-2 rounded-lg relative ${unlocked ? 'bg-purple-50' : 'bg-slate-50'}`}>
                    {isNew && (
                      <View className="absolute -top-1 -right-1 flex flex-col items-center z-10">
                        <View className="w-2 h-2 bg-red-400 rounded-full" style={{ animation: 'new-dot-pulse 1.5s ease-in-out infinite' }} />
                        <Text className="text-[8px] text-red-400">NEW</Text>
                      </View>
                    )}
                    {unlocked ? (
                      <Text className="text-2xl">{seed.emoji}</Text>
                    ) : (
                      <View style={{ filter: 'grayscale(1) brightness(1.8)' }}>
                        <Text style={{ fontSize: '22px' }}>🥚</Text>
                      </View>
                    )}
                    <Text className={`text-xs font-medium ${unlocked ? 'text-slate-600' : 'text-slate-300'}`}>
                      {unlocked ? seed.name : '???'}
                    </Text>
                    <Text className={`text-xs ${unlocked ? 'text-purple-600' : 'text-slate-400'}`}>
                      {unlocked ? '✅ 已解锁' : '全靠运气 ✨'}
                    </Text>
                  </View>
                )
              })}
              {/* 抽奖彩蛋种子 */}
              {EASTER_EGG_SEEDS.map((egg: EasterEggSeed) => {
                const owned = unlockState.easterEggSeeds?.includes(egg.id)
                return (
                  <View key={egg.id} className={`flex flex-col items-center p-2 rounded-lg ${owned ? 'bg-yellow-50' : 'bg-slate-50'}`}>
                    <Text className="text-2xl">{owned ? egg.displayEmoji : '🥚'}</Text>
                    <Text className="text-xs text-slate-600">{egg.name}</Text>
                    <Text className={`text-xs ${owned ? 'text-yellow-600' : 'text-slate-400'}`}>
                      {owned ? '🌟 已获得' : `${egg.probability}%概率`}
                    </Text>
                  </View>
                )
              })}
            </View>
          </View>

          {/* 解锁统计 */}
          <View className="mt-4 pt-4 border-t border-slate-200">
            <View className="flex justify-between">
              <Text className="text-sm text-slate-500">已解锁种子</Text>
              <Text className="text-sm font-medium text-emerald-600">
                {unlockState.unlockedSeeds?.length || 3} / {ALL_SEEDS.length}
              </Text>
            </View>
            <View className="flex justify-between mt-2">
              <Text className="text-sm text-slate-500">彩蛋种子</Text>
              <Text className="text-sm font-medium text-yellow-600">
                {unlockState.easterEggSeeds?.length || 0} / {EASTER_EGG_SEEDS.length}
              </Text>
            </View>
          </View>
        </CardContent>
      </Card>
    </View>
  )
}

export default StatsPage