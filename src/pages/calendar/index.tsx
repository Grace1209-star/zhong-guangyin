import { View, Text } from '@tarojs/components'
import { Input } from '@/components/ui/input'
import Taro, { useLoad, useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Network } from '@/network'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/components/ui/toast'
import { Check } from 'lucide-react-taro'
import { PlantGrowth } from '@/components/plant-growth'
import GreetingHeader from '@/components/greeting-header'
import type { FC } from 'react'

// 导入种子解锁配置
import {
  SeedType,
  getUnlockState,
  checkAllSeedUnlocks,
  unlockSeeds,
  saveUnlockState,
  EasterEggSeed,
  drawEasterEggSeed
} from '@/config/seed-unlock'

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
  completedDays: number  // 累计打卡天数（🌱累计）
  streakDays: number     // 连续打卡天数（☀️阳光）
  targetDays: number
  status: string
}

interface WeekDate {
  dateStr: string
  day: number
  weekday: string
}

const CalendarPage: FC = () => {
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [wateringGoalId, setWateringGoalId] = useState<number | null>(null)
  const [showWaterAnimation, setShowWaterAnimation] = useState(false)
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null)
  const [showGoalModal, setShowGoalModal] = useState(false)
  const [animatingGoalId, setAnimatingGoalId] = useState<number | null>(null)
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number; delay: number }>>([])
  const [showHarvestAnimation, setShowHarvestAnimation] = useState(false)
  const [harvestPhase, setHarvestPhase] = useState(0) // 0:初始, 1:蒙层, 2:掉落, 3:闪烁, 4:成功, 5:按钮
  const [showFirstHarvestGuide, setShowFirstHarvestGuide] = useState(false) // 首次收获引导弹窗
  const [showAIModal, setShowAIModal] = useState(false) // AI对话窗口
  const [aiInput, setAiInput] = useState('') // AI输入内容
  const [aiMessages, setAiMessages] = useState<Array<{ role: 'user' | 'ai'; content: string }>>([]) // AI对话记录

  // 种子解锁弹窗
  const [showUnlockModal, setShowUnlockModal] = useState(false)
  const [newlyUnlockedSeeds, setNewlyUnlockedSeeds] = useState<SeedType[]>([])
  
  // 彩蛋种子中奖弹窗
  const [showEasterEggModal, setShowEasterEggModal] = useState(false)
  const [wonEasterEgg, setWonEasterEgg] = useState<EasterEggSeed | null>(null)

  // 检查并解锁种子
  const checkAndUnlockSeeds = (streakDays: number, totalCheckInDays: number, totalHarvests: number) => {
    const currentState = getUnlockState()
    const newlyUnlocked = checkAllSeedUnlocks(streakDays, totalCheckInDays, totalHarvests, currentState.unlockedSeeds)
    
    if (newlyUnlocked.length > 0) {
      // 解锁种子并保存状态
      unlockSeeds(newlyUnlocked, currentState)
      setNewlyUnlockedSeeds(newlyUnlocked)
      setShowUnlockModal(true)
    }
  }

  useLoad(() => {
    console.log('果园页面加载')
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

  // 打卡成功随机治愈语库（10条）
  const checkInMessages = [
    "今天的阳光已收到 ☀️",
    "又长大了一点点 🌱",
    "坚持的你真好看 ✨",
    "今天的你也辛苦了 🌻",
    "小树在偷偷长高呢 🌿",
    "每一份坚持都算数 💪",
    "你在发光，你知道吗 🌟",
    "今天的你很棒，明天继续 🌸",
    "小果园又多了一滴水 💧",
    "离果实又近了一步 🍎"
  ]

  // 获取随机治愈语
  const getRandomMessage = () => {
    const index = Math.floor(Math.random() * checkInMessages.length)
    return checkInMessages[index]
  }

  // 断签安慰语库（3条）
  const breakMessages = [
    "小树也有休眠期，你今天好好休息 🌙",
    "偶尔停一下，也是成长的一部分 🌿",
    "不急，慢慢来，你的树等你 ☁️"
  ]

  // 获取随机断签安慰语
  const getRandomBreakMessage = () => {
    const index = Math.floor(Math.random() * breakMessages.length)
    return breakMessages[index]
  }

  // 静默自动收获（防止果园拥挤）
  const autoHarvestMatureTrees = async () => {
    // 找出所有成熟的果树（progress >= 100%）
    const matureGoals = goals.filter(g => {
      const progress = g.completedDays / g.targetDays * 100
      return progress >= 100 && g.status !== 'completed'
    })

    // 如果成熟果树超过3棵，自动收获最后那棵（最老的）
    if (matureGoals.length > 3) {
      // 按创建时间排序，取最后（最早创建的）
      const toAutoHarvest = matureGoals[matureGoals.length - 1]

      try {
        // 静默更新目标状态为已完成
        await Network.request({
          url: `/api/goals/${toAutoHarvest.id}`,
          method: 'PUT',
          data: {
            status: 'completed',
            completedAt: new Date().toISOString().split('T')[0]
          }
        })

        // 存入果实藏品柜
        await Network.request({
          url: '/api/fruits',
          method: 'POST',
          data: {
            goalId: toAutoHarvest.id,
            goalName: toAutoHarvest.name,
            seedType: toAutoHarvest.seedType || 'apple',
            targetDays: toAutoHarvest.targetDays,
            completedDays: toAutoHarvest.completedDays,
            harvestedAt: new Date().toISOString().split('T')[0]
          }
        })

        // 显示轻提示
        const fruitEmoji = getFruitEmoji(toAutoHarvest.seedType || 'apple')
        Taro.showToast({
          title: `有一棵果树已经自动收入藏品柜啦 ${fruitEmoji}`,
          icon: 'none',
          duration: 3000
        })

        // 刷新数据
        loadData()
      } catch (error) {
        console.error('自动收获失败:', error)
      }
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
        // 显示随机治愈语（1.5秒）
        toast(getRandomMessage(), { duration: 1500 })
        
        // 触发生长动画
        triggerGrowthAnimation(goal.id)
        
        // 动画持续 2 秒后刷新数据，并检查是否需要自动收获
        setTimeout(() => {
          setShowWaterAnimation(false)
          setWateringGoalId(null)
          loadData()
          // 检查是否需要自动收获成熟果树
          autoHarvestMatureTrees()
          
          // 检查种子解锁条件
          const currentState = getUnlockState()
          // 计算当前目标的连续打卡天数
          const updatedGoal = res.data?.data?.goal
          const streakDays = updatedGoal?.streakDays || goal.streakDays + 1
          const totalCheckInDays = currentState.totalCheckInDays + 1
          const totalHarvests = currentState.totalHarvests
          checkAndUnlockSeeds(streakDays, totalCheckInDays, totalHarvests)
          
          // 彩蛋种子抽奖
          const easterEgg = drawEasterEggSeed(streakDays)
          if (easterEgg) {
            // 检查是否已经获得过这个彩蛋种子
            if (!currentState.easterEggSeeds.includes(easterEgg.id)) {
              // 添加到彩蛋种子列表并保存
              const newState = {
                ...currentState,
                easterEggSeeds: [...currentState.easterEggSeeds, easterEgg.id]
              }
              // 更新累计打卡天数
              newState.totalCheckInDays = totalCheckInDays
              saveUnlockState(newState)
              
              // 显示中奖弹窗
              setWonEasterEgg(easterEgg)
              setShowEasterEggModal(true)
            }
          }
        }, 2000)
      }
    } catch (error) {
      console.error('打卡失败:', error)
      setShowWaterAnimation(false)
      setWateringGoalId(null)
    }
  }

  // AI对话发送
  const handleSendAI = async () => {
    if (!aiInput.trim()) return
    
    const userMessage = aiInput.trim()
    setAiInput('')
    
    // 添加用户消息
    setAiMessages(prev => [...prev, { role: 'user', content: userMessage }])
    
    try {
      // 调用后端AI接口
      const res = await Network.request({
        url: '/api/ai/chat',
        method: 'POST',
        data: { message: userMessage }
      })
      
      if (res.data?.code === 200 && res.data?.data?.response) {
        // 添加AI回复
        setAiMessages(prev => [...prev, { role: 'ai', content: res.data.data.response }])
      } else {
        setAiMessages(prev => [...prev, { role: 'ai', content: '抱歉，我暂时无法回答这个问题，请稍后再试 🌱' }])
      }
    } catch (error) {
      console.error('AI对话失败:', error)
      setAiMessages(prev => [...prev, { role: 'ai', content: '抱歉，网络出了点问题，请稍后再试 🌱' }])
    }
  }

  // 触发生长动画
  const triggerGrowthAnimation = (goalId: number) => {
    // 设置动画状态
    setAnimatingGoalId(goalId)
    
    // 生成闪光粒子
    const newParticles = Array.from({ length: 5 }, (_, i) => ({
      id: Date.now() + i,
      x: Math.random() * 60 - 30, // -30 到 30 的随机偏移
      y: Math.random() * 40 - 20, // -20 到 20 的随机偏移
      delay: i * 100 // 每个粒子延迟 100ms
    }))
    setParticles(newParticles)
    
    // 动画结束后清除状态
    setTimeout(() => {
      setAnimatingGoalId(null)
      setParticles([])
    }, 800)
  }

  // 获取已打卡日期列表（用于日历绿叶标记）
  const getCheckedDates = () => {
    return checkIns.map((r) => r.date)
  }

  // 计算总累计天数和总连续天数，以及今天是否有打卡
  const getTotalStats = () => {
    const totalCompleted = goals.reduce((sum, g) => sum + (g.completedDays || 0), 0)
    const maxStreak = Math.max(...goals.map(g => g.streakDays || 0), 0)
    const todayStr = new Date().toISOString().split('T')[0]
    const checkedToday = checkIns.some(r => r.date === todayStr)
    return { totalCompleted, maxStreak, checkedToday }
  }

  const { totalCompleted, maxStreak, checkedToday } = getTotalStats()

  // 根据种子类型获取成熟果实 emoji
  const getFruitEmoji = (seedType: string) => {
    const fruitMap: Record<string, string> = {
      apple: '🍎',
      orange: '🍊',
      lemon: '🍋',
      grape: '🍇',
      peach: '🍑',
      strawberry: '🍓'
    }
    return fruitMap[seedType] || '🍎'
  }

  // 根据进度计算果树 emoji（7个阶段）
  const getTreeEmoji = (completedDays: number, targetDays: number, seedType?: string) => {
    const progress = targetDays > 0 ? (completedDays / targetDays) * 100 : 0
    if (progress === 0) return '🌰' // 种子
    if (progress <= 20) return '🌱' // 发芽
    if (progress <= 40) return '🌿' // 小树苗
    if (progress <= 60) return '🌳' // 大树
    if (progress <= 80) return '🌸' // 开花
    if (progress < 100) return '🍏' // 结果（青涩果实）
    return getFruitEmoji(seedType || 'apple') // 成熟
  }

  // 根据进度获取状态文案（7个阶段）
  const getStatusText = (completedDays: number, targetDays: number) => {
    const progress = targetDays > 0 ? (completedDays / targetDays) * 100 : 0
    if (progress === 0) return '一颗种子正在土里睡觉，等你去唤醒它 🌰'
    if (progress <= 20) return '小芽破土而出，生命真神奇 🌱'
    if (progress <= 40) return '正在努力长大，每天长高一点点 🌿'
    if (progress <= 60) return '已经是一棵大树了，继续守护它 🌳'
    if (progress <= 80) return '满树繁花，好美啊 🌸'
    if (progress < 100) return '青涩的果实，再等等就甜了 🍏'
    return '果实熟了！快来收获吧 🎉'
  }

  // 根据生长阶段获取树干高度（px）
  const getTrunkHeight = (progress: number): number => {
    if (progress === 0) return 0 // 种子：无树干
    if (progress <= 20) return 5 // 发芽：5px
    if (progress <= 40) return 10 // 小树苗：10px
    return 20 // 大树/开花/结果/成熟：20px
  }

  // 根据生长阶段获取树冠大小（emoji fontSize）
  const getCanopySize = (progress: number): number => {
    if (progress === 0) return 20 // 种子：小（土堆状）
    if (progress <= 20) return 24 // 发芽：稍小
    if (progress <= 40) return 28 // 小树苗：中等
    return 36 // 大树/开花/结果/成熟：大
  }

  // 点击植物，显示进度卡片
  const handlePlantClick = (goal: Goal) => {
    setSelectedGoal(goal)
    setShowGoalModal(true)
  }

  // 关闭弹窗
  const handleCloseModal = () => {
    setShowGoalModal(false)
    setSelectedGoal(null)
  }

  // 从弹窗中去浇水
  const handleWaterFromModal = async () => {
    if (!selectedGoal) return
    
    const todayStr = new Date().toISOString().split('T')[0]
    const alreadyChecked = checkIns.some(r => r.date === todayStr && r.goalId === selectedGoal.id)
    
    if (alreadyChecked) {
      Taro.showToast({ title: '今天已经浇水啦', icon: 'none' })
      return
    }
    
    handleCloseModal()
    await handleCheckIn(selectedGoal)
  }

  // 收获成熟果实
  const handleHarvest = async () => {
    if (!selectedGoal) return

    // 开始收获动画流程
    setShowHarvestAnimation(true)
    setHarvestPhase(0)

    // 阶段1：蒙层淡入（0-0.3秒）
    setHarvestPhase(1)
    await new Promise(resolve => setTimeout(resolve, 300))

    // 阶段2：水果掉落（0.3-0.8秒）
    setHarvestPhase(2)
    await new Promise(resolve => setTimeout(resolve, 500))

    // 阶段3：果篮闪烁，弹出星星（0.8-1.2秒）
    setHarvestPhase(3)
    await new Promise(resolve => setTimeout(resolve, 400))

    // 阶段4：显示成功文字（1.2-1.8秒）
    setHarvestPhase(4)
    await new Promise(resolve => setTimeout(resolve, 600))

    // 阶段5：显示按钮（1.8秒后）
    setHarvestPhase(5)

    // 更新目标状态为已完成
    try {
      await Network.request({
        url: `/api/goals/${selectedGoal.id}`,
        method: 'PUT',
        data: {
          status: 'completed',
          completedAt: new Date().toISOString().split('T')[0]
        }
      })

      // 存入果实藏品柜（调用后端接口）
      await Network.request({
        url: '/api/fruits',
        method: 'POST',
        data: {
          goalId: selectedGoal.id,
          goalName: selectedGoal.name,
          seedType: selectedGoal.seedType || 'apple',
          targetDays: selectedGoal.targetDays,
          completedDays: selectedGoal.completedDays,
          harvestedAt: new Date().toISOString().split('T')[0]
        }
      })

      // 检查是否首次收获
      const hasFirstHarvest = Taro.getStorageSync('hasFirstHarvest')
      if (!hasFirstHarvest) {
        // 标记已首次收获
        Taro.setStorageSync('hasFirstHarvest', 'true')
        // 显示首次收获引导弹窗（在收获动画结束后）
        setShowFirstHarvestGuide(true)
      } else {
        // 关闭动画和弹窗
        setShowHarvestAnimation(false)
        setShowGoalModal(false)
        setSelectedGoal(null)
      }

      // 刷新数据
      loadData()
    } catch (error) {
      console.error('收获失败:', error)
      setShowHarvestAnimation(false)
      setHarvestPhase(0)
      Taro.showToast({ title: '收获失败，请重试', icon: 'error' })
    }
  }

  // 跳转到藏品柜
  const handleGoToFruits = () => {
    setShowHarvestAnimation(false)
    setHarvestPhase(0)
    setShowGoalModal(false)
    setSelectedGoal(null)
    Taro.switchTab({ url: '/pages/fruits/index' })
  }

  // 关闭收获动画
  const handleCloseHarvest = () => {
    setShowHarvestAnimation(false)
    setHarvestPhase(0)
    setShowGoalModal(false)
    setSelectedGoal(null)
  }

  // 从首次收获引导跳转到藏品柜
  const handleGoToFruitsFromGuide = () => {
    setShowFirstHarvestGuide(false)
    setShowHarvestAnimation(false)
    setHarvestPhase(0)
    setShowGoalModal(false)
    setSelectedGoal(null)
    Taro.switchTab({ url: '/pages/fruits/index' })
  }

  // 关闭首次收获引导弹窗
  const handleCloseFirstHarvestGuide = () => {
    setShowFirstHarvestGuide(false)
    setShowHarvestAnimation(false)
    setHarvestPhase(0)
    setShowGoalModal(false)
    setSelectedGoal(null)
  }

  // 检查该目标今天是否已打卡
  const isGoalCheckedToday = (goalId: number) => {
    const todayStr = new Date().toISOString().split('T')[0]
    return checkIns.some(r => r.date === todayStr && r.goalId === goalId)
  }

  // 获取本周日期列表（从周一到周日）
  const getWeekDates = (): WeekDate[] => {
    const today = new Date()
    const dayOfWeek = today.getDay() // 0是周日，1是周一
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek // 获取周一的偏移量
    
    const weekDates: WeekDate[] = []
    const weekdays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
    
    for (let i = 0; i < 7; i++) {
      const date = new Date(today)
      date.setDate(today.getDate() + mondayOffset + i)
      weekDates.push({
        dateStr: date.toISOString().split('T')[0],
        day: date.getDate(),
        weekday: weekdays[i]
      })
    }
    
    return weekDates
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
      {/* Slogan - 每日激励 */}
      <View className="mb-4 px-4 py-3 bg-gradient-to-r from-emerald-50 to-teal-50 rounded-xl border border-emerald-100">
        <Text className="block text-center text-emerald-600 font-medium">种一棵果树，等更好的自己 🌱</Text>
      </View>

      {/* 每日问候语和天气 */}
      <GreetingHeader />

      {/* 顶部状态栏 */}
      <View className="flex items-center justify-between mb-4">
        {/* 用户昵称 */}
        <View className="flex items-center gap-2">
          <Text className="text-xl">👋</Text>
          <Text className="text-lg font-semibold text-slate-800">小园丁</Text>
        </View>
        {/* AI助手入口 */}
        <View
          className="flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-r from-violet-100 to-purple-100 border border-violet-200"
          onClick={() => setShowAIModal(true)}
        >
          <Text className="text-lg">✨</Text>
        </View>
      </View>

      {/* 阳光（连续打卡）& 累计（总打卡天数）分开展示 */}
      <View className="flex items-center gap-4 mb-4">
        {/* 阳光 - 根据打卡状态显示不同文案 */}
        {totalCompleted === 0 ? (
          // 新用户：显示欢迎文案
          <View className="flex items-center gap-1 px-4 py-3 rounded-xl bg-emerald-50">
            <Text className="text-xl">🌱</Text>
            <Text className="text-sm text-emerald-600 font-medium">新园丁</Text>
          </View>
        ) : maxStreak === 0 ? (
          // 有过打卡但断签了：显示多云
          <View className="flex items-center gap-1 px-4 py-3 rounded-xl bg-slate-100">
            <Text className="text-xl">☁️</Text>
            <Text className="text-sm text-slate-600">
              多云 <Text className="font-bold text-slate-500">0</Text> 天
            </Text>
          </View>
        ) : (
          // 正常打卡：显示阳光
          <View className="flex items-center gap-1 px-4 py-3 rounded-xl bg-orange-50">
            <Text className="text-xl">☀️</Text>
            <Text className="text-sm text-slate-600">
              阳光 <Text className="font-bold text-orange-500">{maxStreak}</Text> 天
            </Text>
          </View>
        )}
        
        {/* 累计 - 总打卡天数（不受断签影响） */}
        <View className="flex items-center gap-1 px-4 py-3 bg-emerald-50 rounded-xl">
          <Text className="text-xl">🌱</Text>
          <Text className="text-sm text-slate-600">
            累计 <Text className="font-bold text-emerald-500">{totalCompleted}</Text> 天
          </Text>
        </View>
      </View>

      {/* 断签安慰文案（有过打卡但今天没打卡时显示，打卡后消失） */}
      {!checkedToday && totalCompleted > 0 && goals.length > 0 && (
        <View 
          className="flex items-center justify-center mb-4 px-4 py-3 rounded-xl"
          style={{
            backgroundColor: 'rgba(139, 195, 74, 0.1)',
            border: '1px solid rgba(139, 195, 74, 0.3)'
          }}
        >
          <Text className="text-sm text-slate-600 text-center">
            {getRandomBreakMessage()}
          </Text>
        </View>
      )}

      {/* 果园场景 - 主视觉（占屏幕高度45%） */}
      <View
        className="w-full mb-4 overflow-hidden rounded-2xl"
        style={{
          height: '45vh',
          position: 'relative',
          background: 'linear-gradient(180deg, #E8F5E9 0%, #FFF8E1 100%)'
        }}
      >
        {/* 小木牌 - 左上角 */}
        <View
          style={{
            position: 'absolute',
            top: '8px',
            left: '12px',
            zIndex: 10
          }}
        >
          {/* 木牌牌面 */}
          <View
            style={{
              backgroundColor: '#D4A574',
              borderRadius: '4px',
              padding: '6px 10px',
              borderWidth: '1px',
              borderColor: '#8B6914',
              transform: 'rotate(-5deg)',
              boxShadow: '1px 1px 2px rgba(0,0,0,0.2)'
            }}
          >
            <Text style={{ fontSize: '12px', color: '#5D4037', fontWeight: '500' }}>
              🌱 小园丁的果园
            </Text>
          </View>
          {/* 木牌支架 */}
          <View
            style={{
              position: 'absolute',
              bottom: '-12px',
              left: '50%',
              transform: 'translateX(-50%)',
              width: '3px',
              height: '12px',
              backgroundColor: '#6D4C41',
              borderRadius: '1px'
            }}
          />
        </View>

        {/* 天空区域 - 占2/3，显示植物 */}
        <View
          className="w-full"
          style={{ height: '66.67%', position: 'relative' }}
        >
          {/* 植物区域 */}
          {(() => {
            // 筛选进行中的目标（progress < 100，即未完成）
            const activeGoals = goals.filter(g => g.status !== 'completed')
            // 按创建时间排序，取前6个
            const displayGoals = activeGoals.slice(0, 6)
            const extraCount = activeGoals.length - 6
            
            // 截断名称
            const truncateName = (name: string) => {
              if (name.length <= 4) return name
              return name.slice(0, 4) + '…'
            }
            
            if (displayGoals.length === 0) {
              // 空状态
              return (
                <View 
                  className="flex flex-col items-center justify-center"
                  style={{ height: '100%' }}
                >
                  <Text className="text-4xl mb-3">🌱</Text>
                  <Text className="text-sm text-emerald-700 text-center px-4">
                    你的果园还空空的，去播下第一颗种子吧 🌱
                  </Text>
                  <View className="mt-4">
                    <Button 
                      size="sm"
                      className="bg-emerald-500 text-white rounded-full px-6"
                      onClick={() => {
                        Taro.switchTab({ url: '/pages/goals/index' })
                      }}
                    >
                      去播种
                    </Button>
                  </View>
                </View>
              )
            }
            
            // 有目标时显示植物
            return (
              <View 
                className="flex flex-col items-center justify-center px-4"
                style={{ height: '100%', paddingTop: '40px' }}
              >
                {/* 第一行植物 */}
                <View 
                  className="flex flex-row justify-around w-full mb-3"
                  style={{ gap: '20px' }}
                >
                  {displayGoals.slice(0, 3).map((goal) => {
                    const progress = goal.targetDays > 0 
                      ? (goal.completedDays / goal.targetDays) * 100 
                      : 0
                    const isAnimating = animatingGoalId === goal.id
                    const trunkHeight = getTrunkHeight(progress)
                    const canopySize = getCanopySize(progress)
                    
                    return (
                      <View 
                        key={goal.id}
                        className="flex flex-col items-center"
                        style={{ 
                          width: '60px',
                          minWidth: '60px',
                          cursor: 'pointer', 
                          position: 'relative',
                          paddingTop: '10px'
                        }}
                        onClick={() => handlePlantClick(goal)}
                      >
                        {/* 成熟果树特殊视觉效果 */}
                        {progress >= 100 && (
                          <View
                            style={{
                              position: 'absolute',
                              top: '-5px',
                              left: '-5px',
                              right: '-5px',
                              bottom: '-5px',
                              borderRadius: '50%',
                              background: 'radial-gradient(circle, rgba(255,215,0,0.3) 0%, rgba(255,165,0,0.15) 50%, transparent 70%)',
                              animation: 'glow-pulse 2s ease-in-out infinite',
                              zIndex: -1
                            }}
                          />
                        )}
                        {/* 成熟果树花瓣飘落效果 */}
                        {progress >= 100 && (
                          <>
                            <Text
                              style={{
                                position: 'absolute',
                                top: '-15px',
                                left: '10px',
                                fontSize: '10px',
                                animation: 'petal-fall 3s ease-in-out infinite',
                                opacity: 0.7
                              }}
                            >
                              ✨
                            </Text>
                            <Text
                              style={{
                                position: 'absolute',
                                top: '-10px',
                                right: '5px',
                                fontSize: '8px',
                                animation: 'petal-fall 3s ease-in-out 1.5s infinite',
                                opacity: 0.6
                              }}
                            >
                              🌸
                            </Text>
                          </>
                        )}
                        {/* 树冠 emoji */}
                        <Text 
                          style={{
                            fontSize: `${canopySize}px`,
                            lineHeight: 1,
                            transform: isAnimating ? 'scale(1.3)' : 'scale(1)',
                            transition: 'transform 0.3s ease-out',
                            animation: progress >= 100 
                              ? 'fruit-breathe 2s ease-in-out infinite, fruit-sparkle 3s ease-in-out infinite'
                              : (isAnimating ? 'grow-bounce 0.5s ease-out' : 'none')
                          }}
                        >
                          {getTreeEmoji(goal.completedDays, goal.targetDays, goal.seedType)}
                        </Text>
                        {/* 树干 - 棕色细长矩形 */}
                        {trunkHeight > 0 && (
                          <View
                            style={{
                              width: '6px',
                              height: `${trunkHeight}px`,
                              backgroundColor: '#6D4C41',
                              borderRadius: '2px',
                              marginTop: '-2px'
                            }}
                          />
                        )}
                        {/* 种子阶段显示土堆 */}
                        {progress === 0 && (
                          <View
                            style={{
                              width: '16px',
                              height: '6px',
                              backgroundColor: '#8D6E63',
                              borderRadius: '50% 50% 0 0',
                              marginTop: '2px'
                            }}
                          />
                        )}
                        {/* 闪光粒子 */}
                        {isAnimating && particles.map((p) => (
                          <Text
                            key={p.id}
                            style={{
                              position: 'absolute',
                              top: '5px',
                              left: '50%',
                              transform: `translate(${p.x}px, ${p.y}px)`,
                              opacity: 0,
                              animation: `particle-float 0.6s ease-out ${p.delay}ms forwards`,
                              fontSize: '12px'
                            }}
                          >
                            ✨
                          </Text>
                        ))}
                        {/* 目标名称 */}
                        <Text 
                          className="text-xs text-slate-600 font-medium"
                          style={{ textAlign: 'center', marginTop: '4px' }}
                        >
                          {truncateName(goal.name)}
                        </Text>
                        {/* 进度条 */}
                        <View 
                          style={{
                            width: '50px',
                            height: '3px',
                            backgroundColor: '#E8E8E8',
                            borderRadius: '2px',
                            marginTop: '2px',
                            overflow: 'hidden'
                          }}
                        >
                          <View 
                            style={{
                              width: `${Math.min(progress, 100)}%`,
                              height: '100%',
                              backgroundColor: progress >= 100 ? '#FFD700' : '#4CAF50',
                              borderRadius: '2px',
                              transition: 'width 0.3s ease-out'
                            }}
                          />
                        </View>
                      </View>
                    )
                  })}
                </View>
                
                {/* 第二行植物 */}
                {displayGoals.length > 3 && (
                  <View 
                    className="flex flex-row justify-around w-full"
                    style={{ gap: '20px' }}
                  >
                    {displayGoals.slice(3, 6).map((goal) => {
                      const progress = goal.targetDays > 0 
                        ? (goal.completedDays / goal.targetDays) * 100 
                        : 0
                      const isAnimating = animatingGoalId === goal.id
                      const trunkHeight = getTrunkHeight(progress)
                      const canopySize = getCanopySize(progress)
                      
                      return (
                        <View 
                          key={goal.id}
                          className="flex flex-col items-center"
                          style={{ 
                            width: '60px',
                            minWidth: '60px',
                            cursor: 'pointer', 
                            position: 'relative',
                            paddingTop: '10px'
                          }}
                          onClick={() => handlePlantClick(goal)}
                        >
                          {/* 成熟果树特殊视觉效果 */}
                          {progress >= 100 && (
                            <View
                              style={{
                                position: 'absolute',
                                top: '-5px',
                                left: '-5px',
                                right: '-5px',
                                bottom: '-5px',
                                borderRadius: '50%',
                                background: 'radial-gradient(circle, rgba(255,215,0,0.3) 0%, rgba(255,165,0,0.15) 50%, transparent 70%)',
                                animation: 'glow-pulse 2s ease-in-out infinite',
                                zIndex: -1
                              }}
                            />
                          )}
                          {/* 成熟果树花瓣飘落效果 */}
                          {progress >= 100 && (
                            <>
                              <Text
                                style={{
                                  position: 'absolute',
                                  top: '-15px',
                                  left: '10px',
                                  fontSize: '10px',
                                  animation: 'petal-fall 3s ease-in-out infinite',
                                  opacity: 0.7
                                }}
                              >
                                ✨
                              </Text>
                              <Text
                                style={{
                                  position: 'absolute',
                                  top: '-10px',
                                  right: '5px',
                                  fontSize: '8px',
                                  animation: 'petal-fall 3s ease-in-out 1.5s infinite',
                                  opacity: 0.6
                                }}
                              >
                                🌸
                              </Text>
                            </>
                          )}
                          {/* 树冠 emoji */}
                          <Text 
                            style={{
                              fontSize: `${canopySize}px`,
                              lineHeight: 1,
                              transform: isAnimating ? 'scale(1.3)' : 'scale(1)',
                              transition: 'transform 0.3s ease-out',
                              animation: progress >= 100 
                                ? 'fruit-breathe 2s ease-in-out infinite, fruit-sparkle 3s ease-in-out infinite'
                                : (isAnimating ? 'grow-bounce 0.5s ease-out' : 'none')
                            }}
                          >
                            {getTreeEmoji(goal.completedDays, goal.targetDays, goal.seedType)}
                          </Text>
                          {/* 树干 - 棕色细长矩形 */}
                          {trunkHeight > 0 && (
                            <View
                              style={{
                                width: '6px',
                                height: `${trunkHeight}px`,
                                backgroundColor: '#6D4C41',
                                borderRadius: '2px',
                                marginTop: '-2px'
                              }}
                            />
                          )}
                          {/* 种子阶段显示土堆 */}
                          {progress === 0 && (
                            <View
                              style={{
                                width: '16px',
                                height: '6px',
                                backgroundColor: '#8D6E63',
                                borderRadius: '50% 50% 0 0',
                                marginTop: '2px'
                              }}
                            />
                          )}
                          {/* 闪光粒子 */}
                          {isAnimating && particles.map((p) => (
                            <Text
                              key={p.id}
                              style={{
                                position: 'absolute',
                                top: '5px',
                                left: '50%',
                                transform: `translate(${p.x}px, ${p.y}px)`,
                                opacity: 0,
                                animation: `particle-float 0.6s ease-out ${p.delay}ms forwards`,
                                fontSize: '12px'
                            }}
                            >
                              ✨
                            </Text>
                          ))}
                          {/* 目标名称 */}
                          <Text 
                            className="text-xs text-slate-600 font-medium"
                            style={{ textAlign: 'center', marginTop: '4px' }}
                          >
                            {truncateName(goal.name)}
                          </Text>
                          {/* 进度条 */}
                          <View 
                            style={{
                              width: '50px',
                              height: '3px',
                              backgroundColor: '#E8E8E8',
                              borderRadius: '2px',
                              marginTop: '2px',
                              overflow: 'hidden'
                            }}
                          >
                            <View 
                              style={{
                                width: `${Math.min(progress, 100)}%`,
                                height: '100%',
                                backgroundColor: progress >= 100 ? '#FFD700' : '#4CAF50',
                                borderRadius: '2px',
                                transition: 'width 0.3s ease-out'
                              }}
                            />
                          </View>
                        </View>
                      )
                    })}
                    {/* +N 标签 */}
                    {extraCount > 0 && (
                      <View 
                        className="flex flex-col items-center justify-center"
                        style={{ width: '60px', minWidth: '60px' }}
                      >
                        <View 
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            backgroundColor: '#E8F5E9',
                            borderWidth: '1px',
                            borderColor: '#4CAF50',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <Text className="text-sm text-emerald-600 font-medium">
                            +{extraCount}
                          </Text>
                        </View>
                      </View>
                    )}
                  </View>
                )}
                
                {/* 只有3个或更少时，+N 显示在第一行末尾 */}
                {displayGoals.length <= 3 && extraCount > 0 && (
                  <View 
                    className="flex flex-row justify-around w-full"
                    style={{ marginTop: '12px' }}
                  >
                    <View 
                      className="flex flex-col items-center justify-center"
                      style={{ width: '30%' }}
                    >
                      <View 
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '50%',
                          backgroundColor: '#E8F5E9',
                          borderWidth: '1px',
                          borderColor: '#4CAF50',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <Text className="text-sm text-emerald-600 font-medium">
                          +{extraCount}
                        </Text>
                      </View>
                    </View>
                  </View>
                )}
              </View>
            )
          })()}
        </View>

        {/* 洒水壶 - 右下角天空区域 */}
        <View
          style={{
            position: 'absolute',
            bottom: '34%',
            right: '16px',
            zIndex: 5
          }}
        >
          {/* 洒水壶主体 */}
          <View
            style={{
              width: '28px',
              height: '20px',
              backgroundColor: '#4CAF50',
              borderRadius: '4px 4px 8px 8px',
              position: 'relative'
            }}
          >
            {/* 喷嘴 */}
            <View
              style={{
                position: 'absolute',
                top: '2px',
                left: '-8px',
                width: '10px',
                height: '4px',
                backgroundColor: '#388E3C',
                borderRadius: '2px 0 0 2px',
                transform: 'rotate(-15deg)'
              }}
            />
            {/* 把手 */}
            <View
              style={{
                position: 'absolute',
                top: '-6px',
                right: '4px',
                width: '12px',
                height: '8px',
                borderWidth: '2px',
                borderColor: '#388E3C',
                borderRadius: '50%',
                borderTopColor: 'transparent',
                borderLeftColor: 'transparent'
              }}
            />
          </View>
          {/* 水滴 */}
          <View style={{ position: 'absolute', top: '12px', left: '-6px' }}>
            <Text style={{ fontSize: '8px' }}>💧</Text>
          </View>
        </View>

        {/* 土地区域 - 占1/3，波浪形顶部边缘 */}
        <View
          className="w-full absolute bottom-0 left-0 right-0"
          style={{
            height: '33.33%',
            backgroundColor: '#8D6E63',
            borderTopLeftRadius: '50% 30px',
            borderTopRightRadius: '50% 30px',
            position: 'relative'
          }}
        >
          {/* 田垄线 - 弧形 */}
          <View
            style={{
              position: 'absolute',
              top: '20%',
              left: '10%',
              right: '10%',
              height: '2px',
              backgroundColor: '#6D4C41',
              borderRadius: '50%'
            }}
          />
          <View
            style={{
              position: 'absolute',
              top: '45%',
              left: '5%',
              right: '5%',
              height: '2px',
              backgroundColor: '#6D4C41',
              borderRadius: '50%'
            }}
          />

          {/* 小脚印 - 生活气息 */}
          <View
            style={{
              position: 'absolute',
              top: '55%',
              left: '25%',
              transform: 'rotate(15deg)'
            }}
          >
            <View
              style={{
                width: '8px',
                height: '5px',
                backgroundColor: '#5D4037',
                borderRadius: '40% 40% 50% 50%'
              }}
            />
          </View>
          <View
            style={{
              position: 'absolute',
              top: '50%',
              left: '35%',
              transform: 'rotate(-10deg)'
            }}
          >
            <View
              style={{
                width: '7px',
                height: '4px',
                backgroundColor: '#5D4037',
                borderRadius: '40% 40% 50% 50%'
              }}
            />
          </View>
          <View
            style={{
              position: 'absolute',
              top: '60%',
              right: '30%',
              transform: 'rotate(25deg)'
            }}
          >
            <View
              style={{
                width: '6px',
                height: '4px',
                backgroundColor: '#5D4037',
                borderRadius: '40% 40% 50% 50%'
              }}
            />
          </View>

          {/* 土地纹理 - 小圆点装饰 */}
          <View className="flex flex-row justify-around" style={{ marginTop: '70%' }}>
            <View style={{ width: '4px', height: '4px', backgroundColor: '#6D4C41', borderRadius: '50%' }} />
            <View style={{ width: '3px', height: '3px', backgroundColor: '#6D4C41', borderRadius: '50%' }} />
            <View style={{ width: '4px', height: '4px', backgroundColor: '#6D4C41', borderRadius: '50%' }} />
            <View style={{ width: '3px', height: '3px', backgroundColor: '#6D4C41', borderRadius: '50%' }} />
            <View style={{ width: '4px', height: '4px', backgroundColor: '#6D4C41', borderRadius: '50%' }} />
          </View>
        </View>
      </View>

      {/* 今天照顾小树 */}
      <Card className="mb-4">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">今天照顾小树 🌳</CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          {goals.length === 0 ? (
            <View className="text-center py-4">
              <Text className="text-4xl mb-2">🌱</Text>
              <Text className="text-slate-500 text-sm">
                果园还空空的，去播一颗种子吧 🌱
              </Text>
            </View>
          ) : (
            <View>
              {/* 今日完成进度 */}
              {(() => {
                const todayStr = new Date().toISOString().split('T')[0]
                const activeGoals = goals.filter(g => g.status !== 'completed')
                const checkedGoalsToday = activeGoals.filter(g => 
                  checkIns.some(r => r.date === todayStr && r.goalId === g.id)
                )
                
                return (
                  <View className="mb-4 px-3 py-2 bg-slate-50 rounded-xl">
                    <Text className="text-sm text-slate-600">
                      今天照顾了 <Text className="font-bold text-emerald-500">{checkedGoalsToday.length}</Text> 棵小树 🌳，共 <Text className="font-bold">{activeGoals.length}</Text> 棵
                    </Text>
                  </View>
                )
              })()}
              
              {/* 目标列表 */}
              <View className="space-y-4">
                {goals.filter(g => g.status !== 'completed').map((goal) => {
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
                            <Text className="text-emerald-600 text-sm">今天已长大 ✨</Text>
                          </View>
                        ) : (
                          <Button
                            size="sm"
                            className="bg-orange-400 text-white rounded-full px-4"
                            onClick={() => handleCheckIn(goal)}
                          >
                            <Text>今天也要长大哦 🌱</Text>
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
              
              {/* 全部完成提示 */}
              {(() => {
                const todayStr = new Date().toISOString().split('T')[0]
                const activeGoals = goals.filter(g => g.status !== 'completed')
                const allDone = activeGoals.length > 0 && activeGoals.every(g => 
                  checkIns.some(r => r.date === todayStr && r.goalId === g.id)
                )
                
                if (allDone) {
                  return (
                    <View className="mt-4 flex flex-col items-center py-4 bg-gradient-to-r from-emerald-100 to-teal-50 rounded-xl">
                      <Text className="text-2xl mb-2">✨</Text>
                      <Text className="text-emerald-600 font-medium">
                        今天已经长大啦 ✨
                      </Text>
                      <Text className="text-sm text-emerald-500 mt-1">
                        明天继续加油哦！
                      </Text>
                    </View>
                  )
                }
                return null
              })()}
            </View>
          )}
        </CardContent>
      </Card>

      {/* 本周浇水记录 - 次要组件 */}
      <Card className="mb-4">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-slate-600">本周记录 📅</CardTitle>
        </CardHeader>
        <CardContent className="p-3">
          {/* 一周日期横向展示 */}
          <View className="flex flex-row justify-between">
            {getWeekDates().map((dateInfo, i) => {
              const isChecked = getCheckedDates().includes(dateInfo.dateStr)
              const isToday = dateInfo.dateStr === new Date().toISOString().split('T')[0]
              
              return (
                <View
                  key={i}
                  className={`flex flex-col items-center py-2 px-2 rounded-lg ${
                    isChecked ? 'bg-emerald-100' : 'bg-slate-50'
                  } ${isToday ? 'border border-emerald-400' : ''}`}
                >
                  <Text className="text-xs text-slate-500">{dateInfo.weekday}</Text>
                  <Text className={`text-sm font-medium ${isChecked ? 'text-emerald-600' : 'text-slate-400'}`}>
                    {dateInfo.day}
                  </Text>
                  {isChecked && (
                    <Text className="text-xs">🌱</Text>
                  )}
                </View>
              )
            })}
          </View>
        </CardContent>
      </Card>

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

      {/* 果树进度卡片弹窗 */}
      {showGoalModal && selectedGoal && (
        <View
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 200
          }}
          onClick={handleCloseModal}
        >
          <View
            className="bg-white rounded-3xl p-6 mx-4"
            style={{
              width: '85%',
              maxWidth: '320px',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.15)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* 果树 emoji */}
            <View className="flex justify-center mb-4">
              <Text className="text-5xl">
                {getTreeEmoji(selectedGoal.completedDays, selectedGoal.targetDays, selectedGoal.seedType)}
              </Text>
            </View>

            {/* 目标名称 */}
            <View className="text-center mb-4">
              <Text className="text-lg font-semibold text-slate-800">
                {selectedGoal.name}
              </Text>
            </View>

            {/* 进度环 */}
            <View className="flex justify-center mb-4">
              <View
                style={{
                  width: '100px',
                  height: '100px',
                  borderRadius: '50%',
                  backgroundColor: '#E8E8E8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative'
                }}
              >
                {/* 进度填充 */}
                <View
                  style={{
                    position: 'absolute',
                    top: '10%',
                    bottom: '10%',
                    left: '10%',
                    right: '10%',
                    borderRadius: '50%',
                    backgroundColor: '#4CAF50',
                    opacity: (() => {
                      const progress = selectedGoal.targetDays > 0
                        ? (selectedGoal.completedDays / selectedGoal.targetDays)
                        : 0
                      return progress
                    })()
                  }}
                />
                {/* 进度文字 */}
                <View
                  className="bg-white rounded-full flex items-center justify-center"
                  style={{
                    width: '60px',
                    height: '60px',
                    zIndex: 2
                  }}
                >
                  <Text className="text-lg font-bold text-emerald-600">
                    {Math.round(
                      selectedGoal.targetDays > 0
                        ? (selectedGoal.completedDays / selectedGoal.targetDays) * 100
                        : 0
                    )}%
                  </Text>
                </View>
              </View>
            </View>

            {/* 天数信息 */}
            <View className="text-center mb-3">
              <Text className="text-sm text-slate-600">
                已坚持 <Text className="font-bold text-emerald-500">{selectedGoal.completedDays}</Text> 天 / {selectedGoal.targetDays} 天
              </Text>
            </View>

            {/* 状态文案 */}
            <View className="text-center mb-6 px-4">
              <Text className="text-sm text-slate-500 leading-relaxed">
                {getStatusText(selectedGoal.completedDays, selectedGoal.targetDays)}
              </Text>
            </View>

            {/* 按钮 */}
            <View className="flex flex-col items-center gap-3">
              {(() => {
                const progress = selectedGoal.targetDays > 0
                  ? (selectedGoal.completedDays / selectedGoal.targetDays) * 100
                  : 0
                
                // 成熟果实 - 显示收获按钮
                if (progress >= 100) {
                  const fruitEmoji = getFruitEmoji(selectedGoal.seedType || 'apple')
                  return (
                    <>
                      {/* 成长历程 */}
                      <View className="flex flex-row items-center justify-center gap-1 mb-2 px-2">
                        <Text className="text-xs text-slate-400">成长历程:</Text>
                        <Text className="text-lg">🌰</Text>
                        <Text className="text-xs text-slate-300">→</Text>
                        <Text className="text-lg">🌱</Text>
                        <Text className="text-xs text-slate-300">→</Text>
                        <Text className="text-lg">🌿</Text>
                        <Text className="text-xs text-slate-300">→</Text>
                        <Text className="text-lg">🌳</Text>
                        <Text className="text-xs text-slate-300">→</Text>
                        <Text className="text-lg">🌸</Text>
                        <Text className="text-xs text-slate-300">→</Text>
                        <Text className="text-lg">🍏</Text>
                        <Text className="text-xs text-slate-300">→</Text>
                        <Text className="text-lg">{fruitEmoji}</Text>
                      </View>
                      
                      {/* 收获文案 */}
                      <View className="text-center mb-3 px-2">
                        <Text className="text-sm text-slate-600">
                          你的「{selectedGoal.name}」已经成熟了！{'\n'}
                          这是你坚持了 {selectedGoal.completedDays} 天的成果 🎉
                        </Text>
                      </View>
                      
                      {/* 主按钮 - 收获 */}
                      <Button
                        className="bg-orange-400 text-white rounded-full px-8 py-3 w-full"
                        onClick={handleHarvest}
                      >
                        立即收获 {fruitEmoji}
                      </Button>
                      
                      {/* 次按钮 */}
                      <Text
                        className="text-xs text-slate-400 underline"
                        onClick={handleCloseModal}
                      >
                        再让它长两天
                      </Text>
                    </>
                  )
                }
                
                // 未成熟 - 显示浇水按钮
                return isGoalCheckedToday(selectedGoal.id) ? (
                  <View
                    className="flex items-center gap-2 bg-emerald-100 px-6 py-3 rounded-full"
                  >
                    <Check size={20} color="#10b981" />
                    <Text className="text-emerald-600 font-medium">今天已浇水 ✅</Text>
                  </View>
                ) : (
                  <Button
                    className="bg-emerald-500 text-white rounded-full px-6 py-3"
                    onClick={handleWaterFromModal}
                  >
                    去浇水 💧
                  </Button>
                )
              })()}
            </View>

            {/* 关闭提示 */}
            <View className="text-center mt-4">
              <Text className="text-xs text-slate-400">点击外部关闭</Text>
            </View>
          </View>
        </View>
      )}

      {/* 全屏收获庆祝动画 */}
      {showHarvestAnimation && selectedGoal && (
        <View
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: harvestPhase >= 1 ? 'rgba(0, 0, 0, 0.6)' : 'rgba(0, 0, 0, 0)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 300,
            transition: 'background-color 0.3s ease'
          }}
          onClick={harvestPhase >= 5 ? handleCloseHarvest : undefined}
        >
          {/* 中心动画区域 */}
          <View
            style={{
              position: 'relative',
              width: '280px',
              height: '350px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {/* 阶段2-3：掉落的果实 */}
            {harvestPhase >= 2 && (
              <Text
                style={{
                  position: 'absolute',
                  fontSize: '50px',
                  top: harvestPhase >= 3 ? '180px' : '0px',
                  transition: 'top 0.5s ease-in',
                  animation: harvestPhase >= 3 ? 'fruit-bounce 0.3s ease-out' : 'none'
                }}
              >
                {getFruitEmoji(selectedGoal.seedType || 'apple')}
              </Text>
            )}

            {/* 阶段3+：果篮 */}
            {harvestPhase >= 3 && (
              <View
                style={{
                  position: 'absolute',
                  top: '200px',
                  animation: harvestPhase >= 3 ? 'basket-pop 0.3s ease-out' : 'none'
                }}
              >
                <Text style={{ fontSize: '70px', opacity: harvestPhase >= 4 ? 1 : 0.8 }}>🧺</Text>
                {/* 果篮里的果实 */}
                {harvestPhase >= 4 && (
                  <Text
                    style={{
                      position: 'absolute',
                      top: '20px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      fontSize: '35px'
                    }}
                  >
                    {getFruitEmoji(selectedGoal.seedType || 'apple')}
                  </Text>
                )}
              </View>
            )}

            {/* 阶段3：弹出星星 */}
            {harvestPhase >= 3 && (
              <>
                {[0, 1, 2, 3, 4].map(i => (
                  <Text
                    key={i}
                    style={{
                      position: 'absolute',
                      fontSize: '24px',
                      left: '50%',
                      top: '180px',
                      transform: `translate(-50%, -50%) translate(${(i - 2) * 40}px, ${-30 - Math.abs(i - 2) * 20}px)`,
                      animation: `star-pop 0.4s ease-out forwards`,
                      animationDelay: `${i * 0.08}s`,
                      opacity: harvestPhase >= 4 ? 1 : 0
                    }}
                  >
                    ✨
                  </Text>
                ))}
              </>
            )}

            {/* 阶段4：成功文字 */}
            {harvestPhase >= 4 && (
              <View
                style={{
                  position: 'absolute',
                  top: '290px',
                  textAlign: 'center',
                  animation: 'success-pop 0.4s ease-out'
                }}
              >
                <Text
                  style={{
                    fontSize: '32px',
                    fontWeight: 'bold',
                    color: '#FFD700',
                    textShadow: '0 2px 8px rgba(255, 215, 0, 0.5)'
                  }}
                >
                  🎉 收获成功！
                </Text>
              </View>
            )}

            {/* 阶段5：提示和按钮 */}
            {harvestPhase >= 5 && (
              <View
                style={{
                  position: 'absolute',
                  bottom: '-60px',
                  textAlign: 'center',
                  animation: 'fade-in 0.3s ease-out'
                }}
              >
                <Text
                  style={{
                    fontSize: '14px',
                    color: 'rgba(255, 255, 255, 0.8)',
                    marginBottom: '15px'
                  }}
                >
                  已存入藏品柜
                </Text>
                <Button
                  className="bg-gradient-to-r from-amber-400 to-orange-500 text-white rounded-full px-6 py-2"
                  style={{
                    background: 'linear-gradient(90deg, #FFB347, #FF8C00)',
                    color: 'white',
                    borderRadius: '20px',
                    padding: '10px 25px'
                  }}
                  onClick={handleGoToFruits}
                >
                  去查看 🧺
                </Button>
              </View>
            )}
          </View>

          {/* 阶段5：点击其他区域关闭提示 */}
          {harvestPhase >= 5 && (
            <Text
              style={{
                position: 'absolute',
                bottom: '50px',
                fontSize: '12px',
                color: 'rgba(255, 255, 255, 0.5)'
              }}
            >
              点击任意位置关闭
            </Text>
          )}
        </View>
      )}

      {/* 首次收获引导弹窗 */}
      {showFirstHarvestGuide && (
        <View
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.7)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 400
          }}
          onClick={handleCloseFirstHarvestGuide}
        >
          <View
            style={{
              backgroundColor: '#fff',
              borderRadius: '24px',
              padding: '32px 24px',
              width: '300px',
              textAlign: 'center',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.2)',
              animation: 'success-pop 0.4s ease-out'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* 标题 */}
            <Text
              style={{
                fontSize: '24px',
                fontWeight: 'bold',
                color: '#10b981',
                marginBottom: '16px'
              }}
            >
              🌱 你的第一颗果实！
            </Text>

            {/* 大果实图标 */}
            <Text style={{ fontSize: '60px', marginBottom: '16px' }}>
              {selectedGoal ? getFruitEmoji(selectedGoal.seedType || 'apple') : '🍎'}
            </Text>

            {/* 内容 */}
            <Text
              style={{
                fontSize: '14px',
                color: '#4b5563',
                lineHeight: '22px',
                marginBottom: '24px'
              }}
            >
              太棒了！你完成了第一个目标，{'\n'}
              收获了第一颗果实。{'\n'}
              {'\n'}
              它已经永久保存在你的{'\n'}
              「藏品柜」里了，随时可以去看看。
            </Text>

            {/* 按钮 */}
            <Button
              style={{
                background: 'linear-gradient(90deg, #10b981, #059669)',
                color: 'white',
                borderRadius: '20px',
                padding: '12px 24px',
                width: '100%'
              }}
              onClick={handleGoToFruitsFromGuide}
            >
              去藏品柜看看 🏆
            </Button>

            {/* 关闭提示 */}
            <Text
              style={{
                fontSize: '12px',
                color: '#9ca3af',
                marginTop: '16px'
              }}
            >
              点击外部关闭
            </Text>
          </View>
        </View>
      )}

      {/* AI助手底部弹窗 */}
      {showAIModal && (
        <View
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            zIndex: 200,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end'
          }}
          onClick={() => setShowAIModal(false)}
        >
          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '20px 20px 0 0',
              padding: '20px',
              maxHeight: '70vh',
              minHeight: '50vh'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* AI助手头部 */}
            <View style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
              <View style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Text className="text-2xl">✨</Text>
                <Text style={{ fontSize: '18px', fontWeight: '600', color: '#374151' }}>你的AI园丁助手</Text>
              </View>
              <View
                style={{ padding: '4px 8px' }}
                onClick={() => setShowAIModal(false)}
              >
                <Text style={{ fontSize: '20px', color: '#9ca3af' }}>✕</Text>
              </View>
            </View>

            {/* 提示信息 */}
            <View style={{ backgroundColor: '#f3e8ff', borderRadius: '12px', padding: '12px', marginBottom: '16px' }}>
              <Text style={{ fontSize: '14px', color: '#7c3aed' }}>
                🌱 我是你的果园小助手，可以为你提供今日建议、激励话语，或帮你分析进度和调整计划~
              </Text>
            </View>

            {/* 快捷功能 */}
            <View style={{ marginBottom: '16px' }}>
              <Text style={{ fontSize: '14px', color: '#6b7280', marginBottom: '8px' }}>快速开始：</Text>
              <View style={{ display: 'flex', flexDirection: 'row', gap: '8px', flexWrap: 'wrap' }}>
                <View 
                  style={{ backgroundColor: '#10b981', borderRadius: '20px', padding: '8px 12px' }}
                  onClick={() => { setAiInput('请根据我的打卡情况给出今日的建议'); }}
                >
                  <Text style={{ fontSize: '13px', color: '#fff' }}>💡 今日建议</Text>
                </View>
                <View 
                  style={{ backgroundColor: '#f59e0b', borderRadius: '20px', padding: '8px 12px' }}
                  onClick={() => { setAiInput('请给我一些激励的话语'); }}
                >
                  <Text style={{ fontSize: '13px', color: '#fff' }}>💪 激励话语</Text>
                </View>
                <View 
                  style={{ backgroundColor: '#6366f1', borderRadius: '20px', padding: '8px 12px' }}
                  onClick={() => { setAiInput('我应该如何调整我的计划？'); }}
                >
                  <Text style={{ fontSize: '13px', color: '#fff' }}>📋 调整计划</Text>
                </View>
                <View 
                  style={{ backgroundColor: '#ec4899', borderRadius: '20px', padding: '8px 12px' }}
                  onClick={() => { setAiInput('请分析我目前的进度和表现'); }}
                >
                  <Text style={{ fontSize: '13px', color: '#fff' }}>📊 分析进度</Text>
                </View>
              </View>
            </View>

            {/* 对话历史 */}
            <View style={{ flex: 1, maxHeight: '200px', overflowY: 'auto' }}>
              {aiMessages.map((msg, index) => (
                <View
                  key={index}
                  style={{
                    display: 'flex',
                    flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
                    marginBottom: '12px',
                    gap: '8px'
                  }}
                >
                  <View
                    style={{
                      backgroundColor: msg.role === 'user' ? '#10b981' : '#f5f5f5',
                      borderRadius: '16px',
                      padding: '12px 16px',
                      maxWidth: '80%'
                    }}
                  >
                    <Text
                      style={{
                        fontSize: '14px',
                        color: msg.role === 'user' ? '#ffffff' : '#374151'
                      }}
                    >
                      {msg.content}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            {/* 输入框 */}
            <View style={{ display: 'flex', flexDirection: 'row', gap: '12px', alignItems: 'center' }}>
              <View style={{ flex: 1, backgroundColor: '#f5f5f5', borderRadius: '24px', padding: '12px 16px' }}>
                <Input
                  style={{ width: '100%', fontSize: '14px' }}
                  placeholder="输入你想问的问题..."
                  value={aiInput}
                  onInput={(e) => setAiInput(e.detail.value)}
                />
              </View>
              <View
                style={{
                  backgroundColor: '#10b981',
                  borderRadius: '24px',
                  padding: '12px 16px',
                  display: 'flex',
                  alignItems: 'center'
                }}
                onClick={handleSendAI}
              >
                <Text style={{ color: '#ffffff', fontSize: '14px', fontWeight: '500' }}>发送</Text>
              </View>
            </View>

            {/* 底部提示 */}
            <Text style={{ fontSize: '12px', color: '#9ca3af', marginTop: '16px', textAlign: 'center' }}>
              点击外部区域关闭对话窗口
            </Text>
          </View>
        </View>
      )}

      {/* 种子解锁弹窗 */}
      {showUnlockModal && newlyUnlockedSeeds.length > 0 && (
        <View
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}
          onClick={() => setShowUnlockModal(false)}
        >
          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '24px',
              padding: '32px',
              width: '80%',
              maxWidth: '320px',
              textAlign: 'center'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <Text style={{ fontSize: '24px', marginBottom: '16px' }}>🎉</Text>
            <Text style={{ fontSize: '18px', fontWeight: '600', color: '#374151', marginBottom: '12px' }}>
              恭喜解锁新种子！
            </Text>
            <View style={{ display: 'flex', flexDirection: 'row', justifyContent: 'center', gap: '12px', marginBottom: '16px' }}>
              {newlyUnlockedSeeds.map((seed) => (
                <View key={seed.id} style={{ textAlign: 'center' }}>
                  <Text style={{ fontSize: '32px' }}>{seed.emoji}</Text>
                  <Text style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>{seed.name}</Text>
                </View>
              ))}
            </View>
            {newlyUnlockedSeeds.map((seed) => (
              <Text key={seed.id} style={{ fontSize: '14px', color: '#6b7280', marginBottom: '8px' }}>
                {seed.unlockDescription}
              </Text>
            ))}
            <View
              style={{
                backgroundColor: '#10b981',
                borderRadius: '24px',
                padding: '12px 24px',
                marginTop: '16px',
                display: 'inline-flex'
              }}
              onClick={() => setShowUnlockModal(false)}
            >
              <Text style={{ color: '#ffffff', fontSize: '16px', fontWeight: '500' }}>太棒了！</Text>
            </View>
          </View>
        </View>
      )}

      {/* 彩蛋种子中奖弹窗 */}
      {showEasterEggModal && wonEasterEgg && (
        <View
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1001
          }}
          onClick={() => setShowEasterEggModal(false)}
        >
          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '24px',
              padding: '32px',
              width: '80%',
              maxWidth: '320px',
              textAlign: 'center'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <Text style={{ fontSize: '48px', marginBottom: '16px' }}>{wonEasterEgg.displayEmoji}</Text>
            <Text style={{ fontSize: '18px', fontWeight: '600', color: '#7c3aed', marginBottom: '12px' }}>
              ✨ 恭喜！
            </Text>
            <Text style={{ fontSize: '16px', color: '#374151', marginBottom: '8px' }}>
              你获得了一颗【{wonEasterEgg.name}】种子！
            </Text>
            <Text style={{ fontSize: '14px', color: '#6b7280', marginBottom: '16px' }}>
              {wonEasterEgg.description}
            </Text>
            <View
              style={{
                backgroundColor: '#7c3aed',
                borderRadius: '24px',
                padding: '12px 24px',
                marginTop: '16px',
                display: 'inline-flex'
              }}
              onClick={() => setShowEasterEggModal(false)}
            >
              <Text style={{ color: '#ffffff', fontSize: '16px', fontWeight: '500' }}>收下这份惊喜！</Text>
            </View>
          </View>
        </View>
      )}
    </View>
  )
}

export default CalendarPage