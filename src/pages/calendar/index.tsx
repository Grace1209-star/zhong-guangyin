import { View, Text } from '@tarojs/components'
import Taro, { useLoad, useDidShow } from '@tarojs/taro'
import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { Button } from '@/components/ui/button'
import SubscribeGuide from '@/components/subscribe-guide'
import { useSubscribe, useFreezeSubscribe } from '@/lib/hooks/use-subscribe'
import { SUBSCRIBE_TEMPLATES, SUBSCRIBE_SCENES } from '@/config/subscribe'
import { getWateringParticleConfig, getDevicePerformanceTier } from '@/lib/utils'
import { getBreakMessage } from '@/config/copywriting'


import type { FC } from 'react'

// 导入 GreetingHeader 组件
import GreetingHeader from '@/components/greeting-header'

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

// 导入植物生长配置
import {
  getPlantEmoji,
  getPlantTypeName,
  getMicroGrowthState
} from '@/config/plant-growth'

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
  lastCheckinDate?: string | null
  freezeStreak?: number
  streakStatus?: string  // 'active' | 'frozen_gold' | 'frozen_silver' | 'broken'
}

const CalendarPage: FC = () => {
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null)
  const [showGoalModal, setShowGoalModal] = useState(false)
  const [animatingGoalId, setAnimatingGoalId] = useState<number | null>(null)
  const [justCheckedGoalIds, setJustCheckedGoalIds] = useState<Set<number>>(new Set())
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number; delay: number }>>([])
  // ========== 浇水四阶段动画 ==========
  const [wateringPhase, setWateringPhase] = useState<0 | 1 | 2 | 3 | 4>(0)
  const [wateringGoalId, setWateringGoalId] = useState<number | null>(null)
  const [waterDrops, setWaterDrops] = useState<Array<{ id: number; index: number; delay: number }>>([])
  const [waterParticles, setWaterParticles] = useState<Array<{ id: number; type: string; dx20: number; dy20: number; dx60: number; dy60: number; dx100: number; dy100: number; delay: number; duration: number; isLarge: boolean }>>([])
  const [showSplash, setShowSplash] = useState(false)
  const [showGoldenGlow, setShowGoldenGlow] = useState(false)
  const [showHarvestAnimation, setShowHarvestAnimation] = useState(false)
  const [harvestPhase, setHarvestPhase] = useState(0)
  const [showFirstHarvestGuide, setShowFirstHarvestGuide] = useState(false)

  // 欢迎种子机制
  const [hasWelcomed, setHasWelcomed] = useState(true)
  const [showWelcomeSeed, setShowWelcomeSeed] = useState(false)
  const [sproutVisible, setSproutVisible] = useState(false)
  const [bubbleVisible, setBubbleVisible] = useState(false)

  // 种子解锁弹窗
  const [showUnlockModal, setShowUnlockModal] = useState(false)
  const [newlyUnlockedSeeds, setNewlyUnlockedSeeds] = useState<SeedType[]>([])
  
  // 彩蛋种子中奖弹窗
  const [showEasterEggModal, setShowEasterEggModal] = useState(false)
  const [wonEasterEgg, setWonEasterEgg] = useState<EasterEggSeed | null>(null)

  // 浇水动画 timer 管理
  const wateringTimersRef = useRef<ReturnType<typeof setTimeout>[]>([])

  // 生长阶段切换动画（树 emoji 跨阈值时触发 grow-bounce）
  const [growBounceGoalId, setGrowBounceGoalId] = useState<number | null>(null)
  const goalsRef = useRef(goals)
  useEffect(() => { goalsRef.current = goals }, [goals])
  const prevEmojiRef = useRef<Record<number, string>>({})

  // 订阅消息场景2&3
  const subscribe = useSubscribe()
  const freezeSubscribe = useFreezeSubscribe()
  const subTriggeredRef = useRef(false) // 全局频控：本加载周期已触发过任一场景
  const [showHarvestSubscribe, setShowHarvestSubscribe] = useState(false)
  const [showEveningSubscribe, setShowEveningSubscribe] = useState(false)
  const [showFreezeSubscribe, setShowFreezeSubscribe] = useState(false)
  const [harvestGoal, setHarvestGoal] = useState<any>(null)
  const [harvestGoalId, setHarvestGoalId] = useState<number | null>(null)
  const [returnParticleGoalId, setReturnParticleGoalId] = useState<number | null>(null)

  // 检查并解锁种子
  const checkAndUnlockSeeds = (streakDays: number, totalCheckInDays: number, totalHarvests: number) => {
    const currentState = getUnlockState()
    const newlyUnlocked = checkAllSeedUnlocks(streakDays, totalCheckInDays, totalHarvests, currentState.unlockedSeeds)
    
    if (newlyUnlocked.length > 0) {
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

  // 场景3：断签前挽留（晚间检查）
  useEffect(() => {
    if (!subTriggeredRef.current && hasWelcomed && !loading && !showWelcomeSeed) {
      const todayStr = new Date().toISOString().split('T')[0]
      const checkedToday = checkIns.some(r => r.date === todayStr)
      const hasActive = goals.some(g => g.status !== 'completed')
      if (subscribe.shouldTriggerEvening(hasActive, checkedToday)) {
        subTriggeredRef.current = true
        setShowEveningSubscribe(true)
      }
    }
  }, [goals, checkIns, hasWelcomed, loading, showWelcomeSeed])

  // 场景4：冻结提醒（早上 8-9 点触发）
  useEffect(() => {
    if (!subTriggeredRef.current && hasWelcomed && !loading && !showWelcomeSeed) {
      const hasFrozen = goals.some(g =>
        g.streakStatus === 'frozen_gold' || g.streakStatus === 'frozen_silver'
      )
      if (freezeSubscribe.shouldTrigger(hasFrozen)) {
        subTriggeredRef.current = true
        freezeSubscribe.markTriggered()
        setShowFreezeSubscribe(true)
      }
    }
  }, [goals, hasWelcomed, loading, showWelcomeSeed])

  // 浇水动画 cleanup
  useEffect(() => {
    return () => {
      wateringTimersRef.current.forEach(t => clearTimeout(t))
      wateringTimersRef.current = []
    }
  }, [])

  // ==================== 本地存储工具 ====================
  const GOALS_KEY = 'local_goals'
  const CHECKINS_KEY = 'local_checkins'

  const readLocalGoals = (): Goal[] => {
    try {
      const raw = Taro.getStorageSync(GOALS_KEY)
      if (!raw) return []
      const arr = Array.isArray(raw) ? raw : []
      return arr.map((g: any) => ({
        id: g.id,
        name: g.name || '',
        description: g.description || '',
        category: g.category || '学习',
        seedType: g.seedType || 'apple',
        difficulty: g.difficulty || 'medium',
        completedDays: g.completedDays ?? 0,
        streakDays: g.streakDays ?? 0,
        targetDays: g.targetDays ?? 21,
        status: g.status || 'active',
        createdAt: g.createdAt || new Date().toISOString(),
        lastCheckinDate: g.lastCheckinDate ?? null,
        freezeStreak: g.freezeStreak ?? 0,
        streakStatus: g.streakStatus ?? 'active',
      }))
    } catch (e) {
      console.error('读取本地目标失败:', e)
      return []
    }
  }

  const writeLocalGoals = (list: Goal[]) => {
    try {
      Taro.setStorageSync(GOALS_KEY, list)
    } catch (e) {
      console.error('保存本地目标失败:', e)
    }
  }

  const readLocalCheckIns = (): CheckInRecord[] => {
    try {
      const raw = Taro.getStorageSync(CHECKINS_KEY)
      if (!raw) return []
      const arr = Array.isArray(raw) ? raw : []
      return arr.map((r: any) => ({
        id: r.id,
        date: r.date,
        goalId: r.goalId,
        goalName: r.goalName || '',
        createdAt: r.createdAt || new Date().toISOString(),
      }))
    } catch (e) {
      console.error('读取本地打卡失败:', e)
      return []
    }
  }

  const writeLocalCheckIns = (list: CheckInRecord[]) => {
    try {
      Taro.setStorageSync(CHECKINS_KEY, list)
    } catch (e) {
      console.error('保存本地打卡失败:', e)
    }
  }

  // 浇水后即时计算本棵树的最新状态
  const recomputeGoalAfterCheckIn = (prev: Goal, todayStr: string): Goal => {
    const allCheckIns = readLocalCheckIns()
    const myRecords = allCheckIns
      .filter(r => r.goalId === prev.id)
      .map(r => r.date)
      .sort()

    // 累计打卡天数
    const completedDays = myRecords.length

    // 计算连续打卡（streak）：从今天往前数，遇到断签就停
    let streak = 0
    let cursor = new Date(todayStr)
    const mySet = new Set(myRecords)
    while (true) {
      const key = cursor.toISOString().split('T')[0]
      if (mySet.has(key)) {
        streak += 1
        cursor.setDate(cursor.getDate() - 1)
      } else {
        break
      }
    }

    const targetDays = prev.targetDays || 21
    const status = completedDays >= targetDays ? 'completed' : (prev.status || 'active')

    return {
      ...prev,
      completedDays,
      streakDays: streak,
      lastCheckinDate: todayStr,
      status,
    }
  }

  const loadData = async () => {
    setLoading(true)
    try {
      // 纯本地存储模式：从 local_goals / local_checkins 读取
      const goalsData = readLocalGoals()
      const checkInsData = readLocalCheckIns()
      console.log('本地目标列表:', goalsData)
      console.log('本地打卡记录:', checkInsData)
      setGoals(goalsData)
      setCheckIns(checkInsData)
      checkAndShowWelcome(goalsData)
    } catch (error) {
      console.error('加载失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const checkAndShowWelcome = (goalsData: any[]) => {
    try {
      const welcomed = Taro.getStorageSync('hasWelcomed')
      if (goalsData.length === 0 && welcomed !== true) {
        setHasWelcomed(false)
        setShowWelcomeSeed(true)
        setTimeout(() => setSproutVisible(true), 300)
        setTimeout(() => {
          // 使用 state 中当前值避免闭包问题
          setBubbleVisible(prev => {
            // 如果气泡已被关闭则不再显示
            return true
          })
        }, 800)
      } else {
        setHasWelcomed(true)
      }
    } catch {
      setHasWelcomed(true)
    }
  }

  const handleWelcomeSeedClick = () => {
    Taro.setStorageSync('welcome_seed_params', { seed: 'apple', days: '3' })
    Taro.switchTab({
      url: '/pages/goals/index'
    })
  }

  const handleCloseBubble = () => {
    setBubbleVisible(false)
  }

  // 打卡（浇水）
  const handleWater = async (goal: Goal) => {
    const todayStr = new Date().toISOString().split('T')[0]
    const alreadyChecked = checkIns.some(r => r.date === todayStr && r.goalId === goal.id)

    if (alreadyChecked) {
      Taro.showToast({ title: '今天已经浇水啦', icon: 'none' })
      return
    }

    try {
      // 纯本地存储模式：直接写本地存储
      const newCheckIn: CheckInRecord = {
        id: Date.now(),
        date: todayStr,
        goalId: goal.id,
        goalName: goal.name,
        createdAt: new Date().toISOString(),
      }
      const allCheckIns = readLocalCheckIns()
      writeLocalCheckIns([...allCheckIns, newCheckIn])

      // 重新计算本棵树的状态（累计天数/连续天数/完成状态）
      const refreshedGoal = recomputeGoalAfterCheckIn(goal, todayStr)
      const allGoals = readLocalGoals()
      const nextGoals = allGoals.map(g => (g.id === goal.id ? refreshedGoal : g))
      writeLocalGoals(nextGoals)

      // 精确更新：只更新被浇水的那一棵树和新增的打卡记录，不重新加载整个页面
      setCheckIns(prev => [...prev, newCheckIn])
      setGoals(prev => prev.map(g => (g.id === goal.id ? refreshedGoal : g)))

      const updatedGoal = refreshedGoal
      const responseData: any = { graceRecovery: false }

      const streakDays = updatedGoal.streakDays || 0

      startWateringSequence(goal.id)

      setTimeout(() => {
        autoHarvestMatureTrees()

        const currentState = getUnlockState()

        // 场景2：果实即将成熟
        if (!subTriggeredRef.current && updatedGoal && (updatedGoal.completedDays || 0) >= (updatedGoal.targetDays || 1) - 1 && subscribe.shouldTriggerHarvest(goal.id)) {
          subTriggeredRef.current = true
          setHarvestGoal(updatedGoal)
          setHarvestGoalId(goal.id)
          setShowHarvestSubscribe(true)
        }

        const totalCheckInDays = currentState.totalCheckInDays + 1
        const totalHarvests = currentState.totalHarvests
        checkAndUnlockSeeds(streakDays, totalCheckInDays, totalHarvests)

        const easterEgg = drawEasterEggSeed(streakDays)
        if (easterEgg) {
          if (!currentState.easterEggSeeds.includes(easterEgg.id)) {
            const newState = {
              ...currentState,
              easterEggSeeds: [...currentState.easterEggSeeds, easterEgg.id],
              totalCheckInDays
            }
            saveUnlockState(newState)
            setWonEasterEgg(easterEgg)
            setShowEasterEggModal(true)
          }
        }
      }, 400)
    } catch (error) {
      console.error('打卡失败:', error)
    }
  }

  // AI对话发送
  // 浇水四阶段动画序列
  const startWateringSequence = useCallback((goalId: number) => {
    const config = getWateringParticleConfig()

    // 记录浇水前的树 emoji（用于检测生长阶段跨越）
    const currentGoal = goalsRef.current.find(g => g.id === goalId)
    if (currentGoal) {
      prevEmojiRef.current[goalId] = getTreeEmoji(currentGoal.completedDays, currentGoal.targetDays, currentGoal.seedType)
    }

    // 清理之前的计时器
    wateringTimersRef.current.forEach(t => clearTimeout(t))
    wateringTimersRef.current = []

    setWateringGoalId(goalId)
    setWateringPhase(1) // 阶段1：水壶出现
    setAnimatingGoalId(goalId)
    setJustCheckedGoalIds(prev => new Set([...prev, goalId]))

    // 阶段2：水滴序列 (@100ms)
    const dropTimer1 = setTimeout(() => {
      setWateringPhase(2)
      const drops = Array.from({ length: config.waterDrops }, (_, i) => ({
        id: Date.now() + i,
        index: i,
        delay: i * 100
      }))
      setWaterDrops(drops)
    }, 100)
    wateringTimersRef.current.push(dropTimer1)

    // 阶段3：树摇晃 (@300ms)
    const dropTimer2 = setTimeout(() => {
      setWateringPhase(3)
    }, 300)
    wateringTimersRef.current.push(dropTimer2)

    // Splash 效果 (@350ms，第一颗水滴到达)
    if (config.showSplash) {
      const splashTimer = setTimeout(() => {
        setShowSplash(true)
        setTimeout(() => setShowSplash(false), 200)
      }, 350)
      wateringTimersRef.current.push(splashTimer)
    }

    // 阶段4：粒子绽放 (@500ms)
    const dropTimer3 = setTimeout(() => {
      setWateringPhase(4)

      // 生成粒子
      const particles: Array<{ id: number; type: string; dx20: number; dy20: number; dx60: number; dy60: number; dx100: number; dy100: number; delay: number; duration: number; isLarge: boolean }> = []
      const total = config.totalParticles
      const largeCount = 2

      for (let i = 0; i < total; i++) {
        const angle = (i / total) * Math.PI * 2 + (Math.random() - 0.5) * 0.5
        const isLarge = i >= total - largeCount
        const spread = isLarge ? 70 + Math.random() * 40 : 35 + Math.random() * 35
        const height = isLarge ? 70 + Math.random() * 30 : 40 + Math.random() * 40

        let type: string
        if (isLarge) {
          type = '🌟'
        } else if (i < 5) {
          type = '✨'
        } else {
          type = '💧'
        }

        const dx20 = Math.cos(angle) * spread * 0.2
        const dy20 = Math.sin(angle) * height * 0.2 - 5
        const dx60 = Math.cos(angle) * spread * 0.6
        const dy60 = Math.sin(angle) * height * 0.6 - 20
        const dx100 = Math.cos(angle) * spread
        const dy100 = Math.sin(angle) * height - 50

        particles.push({
          id: Date.now() + i + 100,
          type,
          dx20, dy20, dx60, dy60, dx100, dy100,
          delay: isLarge ? 80 + Math.random() * 60 : Math.random() * 40,
          duration: isLarge ? 600 : 500,
          isLarge
        })
      }

      setWaterParticles(particles)

      // 金色光晕
      if (config.showGlow) {
        setShowGoldenGlow(true)
        setTimeout(() => setShowGoldenGlow(false), 400)
      }
    }, 500)
    wateringTimersRef.current.push(dropTimer3)

    // 清理动画状态 + 检测生长阶段跨越 (@1100ms)
    const cleanupTimer = setTimeout(() => {
      setWateringPhase(0)
      setWateringGoalId(null)
      setWaterDrops([])
      setWaterParticles([])
      setAnimatingGoalId(null)

      // 检测树 emoji 是否因浇水跨越了生长阶段阈值
      const updatedGoal = goalsRef.current.find(g => g.id === goalId)
      const prevEmoji = prevEmojiRef.current[goalId]
      if (updatedGoal && prevEmoji) {
        const newEmoji = getTreeEmoji(updatedGoal.completedDays, updatedGoal.targetDays, updatedGoal.seedType)
        if (newEmoji !== prevEmoji) {
          setGrowBounceGoalId(goalId)
          // 微变化状态在 growBounce 完成后延迟 200ms 更新
          const microDelayTimer = setTimeout(() => {
            setGrowBounceGoalId(null)
          }, 900)
          wateringTimersRef.current.push(microDelayTimer)
        } else {
          setTimeout(() => setGrowBounceGoalId(null), 200)
        }
      }
      delete prevEmojiRef.current[goalId]
    }, 1100)
    wateringTimersRef.current.push(cleanupTimer)
  }, [])

  // 计算总累计天数和总连续天数
  const getTotalStats = () => {
    const totalCompleted = goals.reduce((sum, g) => sum + (g.completedDays || 0), 0)
    const maxStreak = Math.max(...goals.map(g => g.streakDays || 0), 0)
    const todayStr = new Date().toISOString().split('T')[0]
    const checkedToday = checkIns.some(r => r.date === todayStr)
    const totalHarvests = goals.filter(g => g.status === 'completed').length
    // 检查是否所有活跃目标今天都已打卡
    const activeGoals = goals.filter(g => g.status !== 'completed')
    const allCheckedToday = activeGoals.length > 0 && activeGoals.every(g => 
      checkIns.some(r => r.date === todayStr && r.goalId === g.id)
    )
    return { totalCompleted, maxStreak, checkedToday, totalHarvests, allCheckedToday }
  }

  const { totalCompleted, maxStreak, checkedToday, totalHarvests, allCheckedToday } = getTotalStats()

  // 根据种子类型获取成熟果实 emoji
  const getFruitEmoji = (seedType: string) => {
    // 使用新的植物生长配置
    return getPlantEmoji(seedType, 100)
  }

  // 根据进度计算果树 emoji（使用新的植物生长配置）
  const getTreeEmoji = (completedDays: number, targetDays: number, seedType?: string) => {
    const progress = targetDays > 0 ? (completedDays / targetDays) * 100 : 0
    return getPlantEmoji(seedType || 'apple', progress)
  }

  // 根据进度获取状态文案（使用植物名称）
  const getStatusText = (completedDays: number, targetDays: number, seedType?: string) => {
    const progress = targetDays > 0 ? (completedDays / targetDays) * 100 : 0
    const plantName = getPlantTypeName(seedType || 'apple')
    
    if (progress === 0) return `一颗${plantName}种子正在土里睡觉，等你去唤醒它 🌰`
    if (progress <= 20) return `${plantName}小芽破土而出，生命真神奇 🌱`
    if (progress <= 40) return `${plantName}正在努力长大，每天长高一点点 🌿`
    if (progress <= 60) return `${plantName}已经是一棵大树了，继续守护它 🌳`
    if (progress <= 80) return `${plantName}满树繁花，好美啊！`
    if (progress < 100) return `${plantName}青涩的果实，再等等就甜了`
    return `${plantName}果实熟了！快来收获吧 🎉`
  }

  // 根据生长阶段获取树干高度
  const getTrunkHeight = (progress: number): number => {
    if (progress === 0) return 0
    if (progress <= 20) return 5
    if (progress <= 40) return 10
    return 20
  }

  // 根据生长阶段获取树冠大小
  const getCanopySize = (progress: number): number => {
    if (progress === 0) return 20
    if (progress <= 20) return 24
    if (progress <= 40) return 28
    return 36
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

  // 自动收获成熟果树
  const autoHarvestMatureTrees = async () => {
    const matureGoals = goals.filter(g => {
      const progress = g.targetDays > 0 ? (g.completedDays / g.targetDays) * 100 : 0
      return progress >= 100 && g.status !== 'completed'
    })
    
    if (matureGoals.length > 0) {
      const currentState = getUnlockState()
      if (currentState.totalHarvests === 0) {
        setShowFirstHarvestGuide(true)
      } else {
        setSelectedGoal(matureGoals[0])
        setShowHarvestAnimation(true)
        setHarvestPhase(0)
        startHarvestAnimation()
      }
    }
  }

  // 收获动画流程
  const startHarvestAnimation = async () => {
    // 阶段1：蒙层淡入（0.3秒）
    setHarvestPhase(1)
    await new Promise(r => setTimeout(r, 300))
    
    // 阶段2：果实掉落（0.4秒）
    setHarvestPhase(2)
    await new Promise(r => setTimeout(r, 400))
    
    // 阶段3：星星弹出（0.4秒）
    setHarvestPhase(3)
    await new Promise(r => setTimeout(r, 400))
    
    // 阶段4：成功文字（0.3秒）
    setHarvestPhase(4)
    await new Promise(r => setTimeout(r, 300))
    
    // 阶段5：按钮出现（0.3秒）
    setHarvestPhase(5)
  }

  // 关闭收获动画
  const handleCloseHarvestAnimation = () => {
    setShowHarvestAnimation(false)
    setHarvestPhase(0)
    setSelectedGoal(null)
    
    // 更新解锁状态中的收获次数
    const currentState = getUnlockState()
    const newState = {
      ...currentState,
      totalHarvests: currentState.totalHarvests + 1
    }
    saveUnlockState(newState)
  }

  // 关闭首次收获引导
  const handleCloseFirstHarvestGuide = () => {
    setShowFirstHarvestGuide(false)
    
    // 更新解锁状态
    const currentState = getUnlockState()
    const newState = {
      ...currentState,
      totalHarvests: currentState.totalHarvests + 1
    }
    saveUnlockState(newState)
  }

  // 去查看果实
  const handleGoToFruits = () => {
    handleCloseHarvestAnimation()
    Taro.switchTab({ url: '/pages/stats/index' })
  }

  // 从引导去查看果实
  const handleGoToFruitsFromGuide = () => {
    handleCloseFirstHarvestGuide()
    Taro.switchTab({ url: '/pages/stats/index' })
  }

  // 断签温柔文案（基于冻结状态）
  const breakMessage = useMemo(() => {
    const frozenGoal = goals.find(g => g.streakStatus === 'frozen_gold' || g.streakStatus === 'frozen_silver')
    if (frozenGoal) {
      return getBreakMessage(frozenGoal.streakStatus!, frozenGoal.freezeStreak || 0, frozenGoal.lastCheckinDate || null)
    }
    return null
  }, [goals])

  // 加载态骨架屏
  if (loading) {
    return (
      <View className="min-h-screen bg-gradient-to-b from-emerald-50 to-amber-50 p-4">
        {/* 顶部身份区骨架 */}
        <View 
          style={{
            backgroundColor: 'rgba(253, 248, 240, 0.9)',
            borderRadius: '16px',
            padding: '12px 16px',
            marginBottom: '12px',
            borderWidth: '1px',
            borderColor: 'rgba(139, 195, 74, 0.3)'
          }}
        >
          <View style={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '12px' }}>
              <View style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#E8DCC8' }} />
              <View>
                <View style={{ width: '80px', height: '16px', backgroundColor: '#E8DCC8', borderRadius: '4px', marginBottom: '4px' }} />
                <View style={{ width: '60px', height: '12px', backgroundColor: '#E8DCC8', borderRadius: '4px' }} />
              </View>
            </View>
            <View style={{ display: 'flex', gap: '12px' }}>
              <View style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: '#E8DCC8' }} />
              <View style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: '#E8DCC8' }} />
            </View>
          </View>
        </View>
        
        {/* 果园场景骨架 */}
        <View 
          style={{
            height: '50vh',
            borderRadius: '20px',
            backgroundColor: 'linear-gradient(180deg, #E8F5E9 0%, #FFF8E1 100%)',
            marginBottom: '12px'
          }}
        />
      </View>
    )
  }

  // 活跃目标（非完成状态）
  const activeGoals = (goals || []).filter(g => g.status !== 'completed')

  // 每日日期字符串
  const todayStr = new Date().toISOString().split('T')[0]
  
  // 显示的目标（最多6棵，分两排）
  const displayGoals = activeGoals.slice(0, 6)
  const extraCount = activeGoals.length - 6

  return (
    <View style={{ minHeight: '100vh', background: 'linear-gradient(180deg, #f0fdf4 0%, #fefce8 100%)', display: 'flex', flexDirection: 'column', padding: '16px 16px 0 16px', boxSizing: 'border-box' }}>
      {/* ========== 每日问候 + 天气 ========== */}
      <GreetingHeader />
      
      {/* ========== 顶部身份区（蚂蚁森林式） ========== */}
      <View 
        style={{
          backgroundColor: 'rgba(253, 248, 240, 0.9)',
          borderRadius: '16px',
          padding: '12px 16px',
          marginBottom: '12px',
          borderWidth: '1px',
          borderColor: 'rgba(139, 195, 74, 0.3)',
          boxShadow: '0 2px 8px rgba(139, 195, 74, 0.15)',
          flexShrink: 0
        }}
      >
        {/* 第一行：头像 + 昵称 + 快捷入口 */}
        <View style={{ display: 'flex', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          {/* 左侧：头像 + 昵称 */}
          <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '12px' }}>
            {/* 圆形头像 40px */}
            <View 
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                backgroundColor: '#E8DCC8',
                borderWidth: '2px',
                borderColor: '#8BC34A',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Text className="text-xl">👩‍🌾</Text>
            </View>
            {/* 昵称 + 副标题 */}
            <View>
              <Text style={{ fontSize: '16px', fontWeight: '600', color: '#5D4037' }}>小园丁</Text>
              <Text style={{ fontSize: '12px', color: '#8D6E63' }}>
                {totalCompleted === 0 ? '新来的园丁，开始播种吧' : `累计打卡 ${totalCompleted} 天 · 收获 ${totalHarvests} 颗果实`}
              </Text>
            </View>
          </View>
          

        </View>
      </View>

      {/* ========== 回归横幅（断签回归场景） ========== */}
      {!checkedToday && activeGoals.some(g => g.streakStatus === 'broken' && g.lastCheckinDate && 
        (Date.now() - new Date(g.lastCheckinDate).getTime()) / (1000 * 60 * 60) > 48) && (
        <View className="px-4 mb-4" style={{ padding: '0' }}>
          <View style={{
            backgroundColor: 'rgba(254, 243, 199, 0.95)',
            border: '1px solid rgba(251, 191, 36, 0.5)',
            borderRadius: '16px',
            padding: '12px 16px',
          }}>
            <Text style={{ color: '#92400E', fontSize: '14px', fontWeight: '600' }}>
              好久不见！你的小树都还活着 🌿
            </Text>
            <Text style={{ color: '#B45309', fontSize: '12px', marginTop: '4px' }}>
              今天回来浇水，获得双倍成长值奖励！
            </Text>
          </View>
        </View>
      )}

      {/* ========== 断签安慰文案（冻结状态） ========== */}
      {!checkedToday && totalCompleted > 0 && activeGoals.length > 0 && breakMessage && (
        <View 
          style={{
            backgroundColor: 'rgba(255, 152, 0, 0.15)',
            borderRadius: '12px',
            padding: '10px 16px',
            marginBottom: '12px',
            borderWidth: '1px',
            borderColor: 'rgba(255, 152, 0, 0.3)'
          }}
        >
          <Text style={{ fontSize: '14px', color: '#E65100', textAlign: 'center' }}>
            {breakMessage}
          </Text>
        </View>
      )}

      {/* ========== 通用断签安慰（无冻结时） ========== */}
      {!checkedToday && totalCompleted > 0 && activeGoals.length > 0 && !breakMessage && !activeGoals.some(g => g.streakStatus === 'broken') && (
        <View 
          style={{
            backgroundColor: 'rgba(255, 152, 0, 0.15)',
            borderRadius: '12px',
            padding: '10px 16px',
            marginBottom: '12px',
            borderWidth: '1px',
            borderColor: 'rgba(255, 152, 0, 0.3)'
          }}
        >
          <Text style={{ fontSize: '14px', color: '#E65100', textAlign: 'center' }}>
            小树在等你回来浇水呢 💦
          </Text>
        </View>
      )}

      {/* ==================== 果园主场景（flex填满剩余空间） ==================== */}
      <View
        style={{
          flex: 1,
          minHeight: '50vh',
          borderRadius: '20px 20px 0 0',
          position: 'relative',
          overflow: 'hidden',
          background: 'linear-gradient(180deg, #E8F5E9 0%, #F0F9F0 30%, #FFF8E1 70%, #FFECB3 100%)',
          boxShadow: '0 4px 12px rgba(139, 195, 74, 0.25)'
        }}
      >
        {/* 天空装饰 - 云朵 */}
        <Text 
          style={{
            position: 'absolute',
            top: '20px',
            left: '12%',
            fontSize: '28px',
            opacity: 0.7
          }}
        >
          ☁️
        </Text>
        <Text 
          style={{
            position: 'absolute',
            top: '35px',
            right: '18%',
            fontSize: '22px',
            opacity: 0.5
          }}
        >
          ☁️
        </Text>
        <Text 
          style={{
            position: 'absolute',
            top: '50px',
            left: '35%',
            fontSize: '18px',
            opacity: 0.4
          }}
        >
          ☁️
        </Text>

        {/* 太阳（连续打卡时显示） */}
        {maxStreak > 0 && (
          <Text 
            style={{
              position: 'absolute',
              top: '12px',
              right: '12px',
              fontSize: '36px',
              animation: 'sun-glow 2s ease-in-out infinite'
            }}
          >
            ☀️
          </Text>
        )}

        {/* 果园小木牌 */}
        <View
          style={{
            position: 'absolute',
            top: '12px',
            left: '12px',
            backgroundColor: '#D7CCC8',
            borderRadius: '8px',
            padding: '6px 12px',
            borderWidth: '1px',
            borderColor: '#A1887F',
            boxShadow: '0 2px 4px rgba(93, 64, 55, 0.3)'
          }}
        >
          <Text style={{ fontSize: '12px', color: '#5D4037', fontWeight: '500' }}>
            我的果园 🌳
          </Text>
        </View>

        {/* ==================== 波浪土地 - 底部35% ==================== */}
        <View
          style={{
            position: 'absolute',
            bottom: '0',
            left: '0',
            right: '0',
            height: '35%',
            background: 'linear-gradient(180deg, #A8C4A0 0%, #8CB08C 25%, #7BAF7A 50%, #6B9A6B 75%, #5C8A5C 100%)',
            borderRadius: '50% 50% 0 0 / 20% 20% 0 0',
            boxShadow: 'inset 0 -30px 60px rgba(0, 0, 0, 0.15)',
            overflow: 'hidden'
          }}
        >
          {/* 波浪曲线层1 - 最宽，草色表层 */}
          <View
            style={{
              position: 'absolute',
              top: '-18px',
              left: '-5%',
              width: '110%',
              height: '36px',
              background: 'linear-gradient(180deg, #B8D4B0 0%, #A8C4A0 100%)',
              borderRadius: '80% 80% 0 0 / 100% 100% 0 0'
            }}
          />
          {/* 波浪曲线层2 - 左侧小丘 */}
          <View
            style={{
              position: 'absolute',
              top: '-28px',
              left: '3%',
              width: '38%',
              height: '40px',
              background: 'linear-gradient(180deg, #9BC48E 0%, #8AB87C 100%)',
              borderRadius: '70% 60% 0 0 / 90% 80% 0 0'
            }}
          />
          {/* 波浪曲线层3 - 右侧小丘 */}
          <View
            style={{
              position: 'absolute',
              top: '-22px',
              right: '6%',
              width: '34%',
              height: '32px',
              background: 'linear-gradient(180deg, #8AB87C 0%, #7AA86C 100%)',
              borderRadius: '60% 70% 0 0 / 80% 90% 0 0'
            }}
          />

          {/* ===== 田垄线（弧形纹理） ===== */}
          <View style={{
            position: 'absolute', top: '28%', left: '8%', width: '35%', height: '2px',
            background: 'linear-gradient(90deg, transparent, rgba(0,0,0,0.1), transparent)',
            borderRadius: '50%', transform: 'rotate(-2deg)'
          }} />
          <View style={{
            position: 'absolute', top: '45%', left: '3%', width: '45%', height: '2px',
            background: 'linear-gradient(90deg, transparent, rgba(0,0,0,0.08), transparent)',
            borderRadius: '50%', transform: 'rotate(1deg)'
          }} />
          <View style={{
            position: 'absolute', top: '62%', right: '5%', width: '40%', height: '2px',
            background: 'linear-gradient(90deg, transparent, rgba(0,0,0,0.06), transparent)',
            borderRadius: '50%', transform: 'rotate(-1deg)'
          }} />
          <View style={{
            position: 'absolute', top: '78%', left: '10%', width: '30%', height: '2px',
            background: 'linear-gradient(90deg, transparent, rgba(0,0,0,0.05), transparent)',
            borderRadius: '50%'
          }} />

          {/* ===== 高光层（顶部受光面） ===== */}
          <View style={{
            position: 'absolute', top: '0', left: '0', right: '0', height: '30%',
            background: 'linear-gradient(180deg, rgba(255,255,255,0.15) 0%, transparent 100%)',
            borderRadius: '50% 50% 0 0 / 20% 20% 0 0'
          }} />

          {/* ===== 土壤纹理点（深色颗粒） ===== */}
          <View style={{ position: 'absolute', top: '18%', left: '12%', width: '4px', height: '3px', backgroundColor: 'rgba(40,60,35,0.4)', borderRadius: '50%' }} />
          <View style={{ position: 'absolute', top: '25%', left: '42%', width: '3px', height: '3px', backgroundColor: 'rgba(40,60,35,0.3)', borderRadius: '50%' }} />
          <View style={{ position: 'absolute', top: '20%', right: '22%', width: '5px', height: '4px', backgroundColor: 'rgba(40,60,35,0.5)', borderRadius: '50%' }} />
          <View style={{ position: 'absolute', top: '38%', left: '55%', width: '3px', height: '2px', backgroundColor: 'rgba(40,60,35,0.25)', borderRadius: '50%' }} />
          <View style={{ position: 'absolute', top: '55%', left: '25%', width: '4px', height: '3px', backgroundColor: 'rgba(40,60,35,0.3)', borderRadius: '50%' }} />
          <View style={{ position: 'absolute', top: '68%', right: '40%', width: '3px', height: '2px', backgroundColor: 'rgba(40,60,35,0.2)', borderRadius: '50%' }} />
          <View style={{ position: 'absolute', top: '82%', left: '50%', width: '4px', height: '3px', backgroundColor: 'rgba(40,60,35,0.25)', borderRadius: '50%' }} />

          {/* ===== 小草点缀 🌿 ===== */}
          <Text style={{ position: 'absolute', top: '12%', left: '20%', fontSize: '14px', opacity: 0.7 }}>🌿</Text>
          <Text style={{ position: 'absolute', top: '16%', right: '12%', fontSize: '11px', opacity: 0.6 }}>🌱</Text>
          <Text style={{ position: 'absolute', top: '40%', left: '65%', fontSize: '12px', opacity: 0.5 }}>🌿</Text>
          <Text style={{ position: 'absolute', top: '58%', left: '8%', fontSize: '10px', opacity: 0.4 }}>🌱</Text>
          <Text style={{ position: 'absolute', top: '72%', right: '15%', fontSize: '13px', opacity: 0.5 }}>🌿</Text>

          {/* ===== 小石头 ===== */}
          <View style={{ position: 'absolute', top: '35%', left: '18%', width: '10px', height: '7px', backgroundColor: 'rgba(130,140,115,0.6)', borderRadius: '50%', boxShadow: '1px 1px 2px rgba(0,0,0,0.15)' }} />
          <View style={{ position: 'absolute', top: '50%', right: '28%', width: '7px', height: '5px', backgroundColor: 'rgba(130,140,115,0.5)', borderRadius: '50%' }} />
          <View style={{ position: 'absolute', top: '75%', left: '35%', width: '8px', height: '6px', backgroundColor: 'rgba(130,140,115,0.4)', borderRadius: '50%' }} />

          {/* ===== 底部暗角（增加深度感） ===== */}
          <View style={{
            position: 'absolute', bottom: '0', left: '0', right: '0', height: '40%',
            background: 'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.1) 100%)'
          }} />
        </View>

        {/* 欢迎种子机制 */}
        {showWelcomeSeed && !hasWelcomed && !loading && (
          <View
            style={{
              position: 'absolute',
              top: 0, left: 0, right: 0, bottom: 0,
              backgroundColor: 'rgba(232, 245, 233, 0.45)',
              backdropFilter: 'blur(1px)',
              zIndex: 50,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'flex-start',
              paddingTop: '12%',
              borderRadius: '20px',
              overflow: 'hidden'
            }}
          >
            {/* 幼苗区域 */}
            <View
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                opacity: sproutVisible ? 1 : 0,
                transform: sproutVisible ? 'scale(1)' : 'scale(0)',
                transition: 'opacity 0.5s ease-out, transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)'
              }}
            >
              {/* 光晕 */}
              <View style={{
                position: 'absolute',
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(139, 195, 74, 0.4) 0%, rgba(139, 195, 74, 0.1) 50%, transparent 70%)',
                animation: 'sprout-glow-pulse 2.5s ease-in-out infinite',
                zIndex: -1
              }} />

              {/* 幼苗 emoji */}
              <View
                onClick={handleWelcomeSeedClick}
                style={{
                  fontSize: '64px',
                  lineHeight: 1,
                  animation: 'sprout-sway 3s ease-in-out infinite',
                  filter: 'drop-shadow(0 4px 8px rgba(139, 195, 74, 0.3))'
                }}
              >
                🌱
              </View>

              {/* 微型进度条 */}
              <View style={{ display: 'flex', flexDirection: 'row', gap: '6px', marginTop: '16px' }}>
                <View style={{ width: '20px', height: '6px', borderRadius: '3px', backgroundColor: '#8BC34A', boxShadow: '0 0 6px rgba(139, 195, 74, 0.6)', animation: 'progress-pulse 2s ease-in-out infinite' }} />
                <View style={{ width: '20px', height: '6px', borderRadius: '3px', backgroundColor: '#C8E6C9' }} />
                <View style={{ width: '20px', height: '6px', borderRadius: '3px', backgroundColor: '#C8E6C9' }} />
              </View>

              {/* 天数标注 */}
              <Text style={{ fontSize: '11px', color: '#6D4C41', marginTop: '6px', opacity: 0.7 }}>
                还需浇水 3 天
              </Text>
            </View>

            {/* 引导气泡卡片 */}
            {bubbleVisible && (
              <View
                style={{
                  position: 'relative',
                  marginTop: '24px',
                  backgroundColor: 'rgba(255, 255, 255, 0.95)',
                  borderRadius: '18px',
                  padding: '16px 20px',
                  maxWidth: '280px',
                  boxShadow: '0 6px 24px rgba(139, 195, 74, 0.2), 0 2px 8px rgba(0, 0, 0, 0.08)',
                  border: '1px solid rgba(139, 195, 74, 0.25)',
                  animation: 'bubble-float 3s ease-in-out infinite',
                  opacity: bubbleVisible ? 1 : 0,
                  transform: bubbleVisible ? 'translateY(0)' : 'translateY(10px)',
                  transition: 'opacity 0.4s ease-out, transform 0.4s ease-out'
                }}
              >
                {/* 小三角 */}
                <View style={{ position: 'absolute', top: '-8px', left: '50%', transform: 'translateX(-50%)', width: 0, height: 0, borderLeft: '8px solid transparent', borderRight: '8px solid transparent', borderBottom: '8px solid rgba(255, 255, 255, 0.95)' }} />

                {/* 关闭按钮 */}
                <View onClick={(e) => { e.stopPropagation(); handleCloseBubble(); }} style={{ position: 'absolute', top: '8px', right: '12px', width: '22px', height: '22px', borderRadius: '50%', backgroundColor: 'rgba(139, 195, 74, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: '12px', color: '#8D6E63', lineHeight: 1 }}>✕</Text>
                </View>

                {/* 文案 */}
                <View style={{ paddingRight: '20px' }}>
                  <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', marginBottom: '6px', flexWrap: 'wrap' }}>
                    <Text style={{ fontSize: '16px', fontWeight: '600', color: '#5D4037', lineHeight: '24px' }}>
                      你好呀，这是我送你的第一颗种子
                    </Text>
                    <Text style={{ fontSize: '18px', marginLeft: '4px' }}>👋</Text>
                  </View>
                  <Text style={{ fontSize: '14px', color: '#6D4C41', lineHeight: '22px' }}>
                    给它取个名字吧？再浇 <Text style={{ color: '#8BC34A', fontWeight: '600' }}>3 天</Text> 水就可以收获了！
                  </Text>
                </View>
              </View>
            )}
          </View>
        )}

        {/* 果园场景内容 */}
        {hasWelcomed && activeGoals.length === 0 ? (
          // 空状态：引导播种 - 🌱种在土里
          <View 
            style={{
              position: 'absolute',
              bottom: '24%',
              left: '0',
              right: '0',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center'
            }}
          >
            {/* 提示文案 */}
            <Text style={{ fontSize: '14px', color: '#5D4037', marginBottom: '12px', textAlign: 'center' }}>
              你的果园还空空的
            </Text>
            {/* 去播种按钮 */}
            <Button 
              size="sm"
              style={{
                backgroundColor: '#8BC34A',
                color: '#fff',
                borderRadius: '20px',
                padding: '10px 24px',
                marginBottom: '20px'
              }}
              onClick={() => Taro.switchTab({ url: '/pages/goals/index' })}
            >
              🌱 去播种
            </Button>
            {/* 小苗 + 种植坑 */}
            <View style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <Text style={{ fontSize: '48px', lineHeight: '1' }}>🌱</Text>
              {/* 种植坑 - 深色半椭圆，模拟"种在土里" */}
              <View style={{
                width: '44px',
                height: '8px',
                backgroundColor: 'rgba(74, 92, 66, 0.35)',
                borderRadius: '50%',
                marginTop: '-3px'
              }} />
            </View>
          </View>
        ) : (
          // 植物展示区域 - 错落排列，根部接触土地
          <View 
            style={{
              position: 'absolute',
              bottom: '28%',
              left: '0',
              right: '0',
              padding: '0 16px',
              height: '55%'
            }}
          >
            {/* 植物错落排列 - 使用固定偏移值 */}
            {/* 第一排：前3棵树 */}
            {displayGoals.slice(0, 3).map((goal, index) => {
            const progress = goal.targetDays > 0 ? (goal.completedDays / goal.targetDays) * 100 : 0
            const isAnimating = animatingGoalId === goal.id
            const isJustChecked = justCheckedGoalIds.has(goal.id)
            const trunkHeight = getTrunkHeight(progress)
            const canopySize = getCanopySize(progress)
            const todayChecked = checkIns.some(r => r.date === todayStr && r.goalId === goal.id)
            const isFrozen = goal.streakStatus === 'frozen_gold' || goal.streakStatus === 'frozen_silver'
            const isGoldFrozen = goal.streakStatus === 'frozen_gold'
            const isReturn = goal.streakStatus === 'broken' && goal.lastCheckinDate
              ? ((Date.now() - new Date(goal.lastCheckinDate).getTime()) / (1000 * 60 * 60) > 48)
              : false
            
            // 冻结角标
            let freezeBadge: string | null = null
            if (isGoldFrozen && goal.lastCheckinDate) {
              const hoursLeft = Math.ceil(24 - (Date.now() - new Date(goal.lastCheckinDate).getTime()) / (1000 * 60 * 60))
              freezeBadge = `🔥 剩${hoursLeft}h`
            } else if (isFrozen) {
              freezeBadge = '⏳ 最后机会'
            }
            
            // 树冠倾斜（冻结状态）
            const freezeRotate = isGoldFrozen ? -5 : isFrozen ? -10 : undefined
            
            // 卡片样式
            const cardStyle = isGoldFrozen
              ? { backgroundColor: 'rgba(255, 152, 0, 0.06)', borderColor: '#fbbf24' }
              : isFrozen
              ? { backgroundColor: 'rgba(158, 158, 158, 0.06)', borderColor: '#9ca3af' }
              : {}
            
            const waterButtonText = isGoldFrozen ? '补救浇水 🚿'
              : isFrozen ? '最后补救 🚿'
              : isReturn ? '归来浇水 🌟'
              : todayChecked ? '今日已浇水 ✅'
              : '浇水 💦'
            
            // 微变化状态
            const micro = (() => {
              try {
                return getMicroGrowthState(goal.completedDays || 0, goal.targetDays || 21)
              } catch (e) {
                console.error('getMicroGrowthState error:', e)
                return {
                  stage: 'seed' as const,
                  stageIndex: 0,
                  progressPercent: 0,
                  dayInStage: 1,
                  totalDaysInStage: 1,
                  stageProgress: 0,
                  canopyScale: 1,
                  trunkHeight: 0,
                  trunkWidth: 0,
                  leanAngle: 0,
                  companions: [],
                  grassCount: 0,
                  stageDecorations: [],
                  soilColor: '#A0937D',
                  flowerDensity: 0,
                  fruitRipeness: 0,
                }
              }
            })()
            const perfTier = getDevicePerformanceTier()
            const isLowPerf = perfTier === 'low'
            const isWateringNow = wateringGoalId === goal.id && wateringPhase >= 1 && wateringPhase <= 4
            const microTransEnabled = !isWateringNow
            
            // 固定的偏移值，形成错落效果
              const offsets = [
                { x: '5%', y: '0', scale: '1' },
                { x: '35%', y: '-8px', scale: '1.05' },
                { x: '65%', y: '4px', scale: '0.95' }
              ]
              const offset = offsets[index] || offsets[0]
              
              return (
                <View 
                  key={goal.id}
                  style={{
                    position: 'absolute',
                    left: offset.x,
                    top: offset.y,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    transform: `scale(${offset.scale})`,
                    ...(wateringGoalId === goal.id && wateringPhase >= 3 && wateringPhase <= 4 ? {
                      animation: 'wobble 0.4s ease-in-out'
                    } : {})
                  }}
                  onClick={() => handlePlantClick(goal)}
                >
                  {/* 成熟果树光晕 */}
                  {progress >= 100 && (
                    <View
                      style={{
                        position: 'absolute',
                        top: '-12px',
                        left: '-12px',
                        right: '-12px',
                        bottom: '10px',
                        borderRadius: '50%',
                        background: 'radial-gradient(circle, rgba(255,215,0,0.5) 0%, rgba(255,165,0,0.2) 50%, transparent 70%)',
                        animation: 'glow-pulse 2s ease-in-out infinite',
                        zIndex: -1
                      }}
                    />
                  )}
                  
                  {/* 成熟果实闪烁 */}
                  {progress >= 100 && (
                    <>
                      <Text 
                        style={{
                          position: 'absolute',
                          top: '-8px',
                          left: '8px',
                          fontSize: '10px',
                          animation: 'sparkle 1.5s ease-in-out infinite',
                          opacity: 0.8
                        }}
                      >
                        ✨
                      </Text>
                      <Text 
                        style={{
                          position: 'absolute',
                          top: '-4px',
                          right: '10px',
                          fontSize: '8px',
                          animation: 'sparkle 1.5s ease-in-out 0.5s infinite',
                          opacity: 0.6
                        }}
                      >
                        ✨
                      </Text>
                    </>
                  )}
                  
                  {/* 冻结角标 */}
                  {freezeBadge && (
                    <View style={{
                      position: 'absolute',
                      top: '-14px',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      backgroundColor: isGoldFrozen ? 'rgba(251, 191, 36, 0.9)' : 'rgba(156, 163, 175, 0.9)',
                      borderRadius: '8px',
                      padding: '1px 6px',
                      zIndex: 30
                    }}>
                      <Text style={{ fontSize: '9px', color: '#fff', fontWeight: '600' }}>
                        {freezeBadge}
                      </Text>
                    </View>
                  )}
                  

                  {/* 回归金色粒子（断签归来奖励） */}
                  {returnParticleGoalId === goal.id && (
                    <>
                      {[...Array(6)].map((_, pi) => (
                        <View
                          key={`golden-particle-${pi}`}
                          className="golden-return-particle"
                          style={{
                            position: 'absolute',
                            top: `${40 + (pi % 3) * 12}%`,
                            left: `${20 + pi * 10}%`,
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            backgroundColor: `hsl(${40 + pi * 5}, 90%, ${55 + pi * 3}%)`,
                            animationDelay: `${pi * 0.15}s`,
                            zIndex: 10,
                          }}
                        />
                      ))}
                    </>
                  )}
                  
                  {/* 树冠 emoji — 微变化：尺寸 + 旋转 */}
                  <Text 
                    style={{
                      fontSize: `${(canopySize * micro.canopyScale).toFixed(1)}px`,
                      lineHeight: 1,
                      transform: isAnimating || growBounceGoalId === goal.id
                        ? 'scale(1.2)'
                        : freezeRotate !== undefined
                        ? `rotate(${freezeRotate}deg)`
                        : `rotate(${micro.leanAngle}deg)`,
                      transition: microTransEnabled ? 'font-size 1.2s ease-out, transform 1.2s ease-out' : 'none',
                      animation: growBounceGoalId === goal.id ? 'grow-bounce 0.7s ease-out' : progress >= 100 ? 'fruit-breathe 2s ease-in-out infinite' : 'none'
                    }}
                  >
                    {getTreeEmoji(goal.completedDays, goal.targetDays, goal.seedType)}
                  </Text>
                  
                  {/* 树干 — 微变化：高度 + 粗细 */}
                  {micro.trunkHeight > 0 && (
                    <View
                      style={{
                        width: `${micro.trunkWidth}px`,
                        height: `${micro.trunkHeight}px`,
                        backgroundColor: '#6D4C41',
                        borderRadius: '2px',
                        marginTop: '-2px',
                        transition: microTransEnabled ? 'width 1.2s ease-out, height 1.2s ease-out' : 'none'
                      }}
                    />
                  )}
                  
                  {/* 环境伙伴 — 树冠周围 */}
                  {(isLowPerf ? micro.companions.slice(0, Math.ceil(micro.companions.length / 2)) : micro.companions).map((emoji, ci) => {
                    const positions = [
                      { top: '-18px', left: '-14px', anim: 'butterfly-float 4s ease-in-out infinite', delay: '0s' },
                      { top: '-24px', right: '-12px', anim: 'bird-hop 2s ease-in-out infinite', delay: '0.3s' },
                      { top: '-8px', left: '-22px', anim: 'butterfly-float 3.5s ease-in-out infinite', delay: '0.6s' },
                      { top: '-20px', left: '50%', anim: 'companion-fade-in 2s ease-out', delay: '0.1s' },
                      { top: '-6px', right: '-18px', anim: 'bird-hop 2.5s ease-in-out infinite', delay: '0.8s' },
                    ]
                    const pos = positions[ci % positions.length]
                    return (
                      <Text
                        key={`comp-${ci}`}
                        style={{
                          position: 'absolute',
                          ...pos,
                          fontSize: '16px',
                          opacity: 0,
                          lineHeight: 1,
                          zIndex: 60,
                          pointerEvents: 'none',
                          transform: 'translateX(-50%)',
                          animation: `${pos.anim} ${pos.delay}`,
                          animationFillMode: 'forwards'
                        } as any}
                      >
                        {emoji}
                      </Text>
                    )
                  })}

                  {/* 地面小草 — 微变化装饰 */}
                  {micro.grassCount > 0 && (
                    <View style={{ display: 'flex', flexDirection: 'row', marginTop: '2px', gap: '2px' }}>
                      {Array.from({ length: isLowPerf ? Math.min(micro.grassCount, 3) : micro.grassCount }).map((_, gi) => (
                        <Text
                          key={`grass-${gi}`}
                          style={{
                            fontSize: '12px',
                            lineHeight: 1,
                            opacity: microTransEnabled ? 0.7 : 0.7,
                            transition: 'opacity 1.2s ease-out',
                            transform: `rotate(${(gi - 2) * 8}deg)`
                          }}
                        >
                          🌿
                        </Text>
                      ))}
                    </View>
                  )}

                  {/* 花瓣飘落 — 开花阶段 */}
                  {micro.flowerDensity > 0 && (
                    <>
                      {Array.from({ length: isLowPerf ? Math.ceil(micro.flowerDensity * 3) : Math.ceil(micro.flowerDensity * 6) }).map((_, pi) => (
                        <Text
                          key={`petal-${pi}`}
                          style={{
                            position: 'absolute',
                            top: `${-5 + (pi % 3) * 8}px`,
                            left: `${30 + (pi * 17) % 60}%`,
                            fontSize: `${10 + (pi % 3) * 2}px`,
                            opacity: 0,
                            lineHeight: 1,
                            zIndex: 55,
                            pointerEvents: 'none',
                            animation: `petal-drift ${2.5 + (pi % 3) * 0.8}s ease-in ${pi * 0.4}s infinite`
                          }}
                        >
                          {pi % 3 === 0 ? '🌸' : pi % 3 === 1 ? '💮' : '🌺'}
                        </Text>
                      ))}
                    </>
                  )}

                  {/* 果实光晕 — 结果阶段 */}
                  {micro.fruitRipeness > 0 && (
                    <View
                      style={{
                        position: 'absolute',
                        top: '-8px',
                        left: '-8px',
                        right: '-8px',
                        bottom: '10px',
                        borderRadius: '50%',
                        background: `radial-gradient(circle, rgba(${Math.round(255 * micro.fruitRipeness)}, ${Math.round(180 - 80 * micro.fruitRipeness)}, ${Math.round(80 * (1 - micro.fruitRipeness))}, ${0.2 + micro.fruitRipeness * 0.3}) 0%, transparent 70%)`,
                        zIndex: -1,
                        pointerEvents: 'none'
                      }}
                    />
                  )}
                  
                  {/* 种子阶段土堆 */}
                  {progress === 0 && (
                    <View
                      style={{
                        width: '22px',
                        height: '10px',
                        backgroundColor: '#8D6E63',
                        borderRadius: '50% 50% 0 0',
                        marginTop: '2px',
                        boxShadow: '0 2px 4px rgba(93, 64, 55, 0.3)'
                      }}
                    />
                  )}

                  {/* 闪光粒子 */}
                  {isAnimating && particles.map((p) => (
                    <Text
                      key={p.id}
                      style={{
                        position: 'absolute',
                        top: '-5px',
                        fontSize: '14px',
                        opacity: 0,
                        animation: `particle-float 0.6s ease-out ${p.delay}ms forwards`
                      }}
                    >
                      ✨
                    </Text>
                  ))}
                  
                  {/* 目标名称（最多4个字） */}
                  <Text 
                    style={{
                      fontSize: '11px',
                      color: '#5D4037',
                      fontWeight: '500',
                      marginTop: '4px',
                      textAlign: 'center',
                      maxWidth: '60px',
                      overflow: 'hidden',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {goal.name.length > 4 ? goal.name.slice(0, 4) + '..' : goal.name}
                  </Text>
                  
                  {/* 打卡按钮 */}
                  <View
                    style={{
                      marginTop: '4px',
                      padding: '3px 10px',
                      borderRadius: '10px',
                      backgroundColor: todayChecked 
                        ? 'rgba(76, 175, 80, 0.25)' 
                        : (isJustChecked ? 'rgba(255, 152, 0, 0.35)' : '#8BC34A'),
                      borderWidth: todayChecked ? '1px' : '0',
                      borderColor: todayChecked ? '#4CAF50' : 'transparent',
                      ...(wateringPhase !== 0 && wateringGoalId !== goal.id ? {
                        opacity: 0.5
                      } : {})
                    }}
                    onClick={(e) => {
                      e.stopPropagation()
                      if (wateringPhase !== 0) return
                      handleWater(goal)
                    }}
                  >
                    <Text 
                      style={{
                        fontSize: '10px',
                        color: todayChecked ? '#4CAF50' : '#fff',
                        fontWeight: '500'
                      }}
                    >
                      {waterButtonText}
                    </Text>
                  </View>

                  {/* ===== 浇水动画覆盖层 ===== */}
                  {wateringGoalId === goal.id && (
                    <>
                      {/* 金色光晕 */}
                      {showGoldenGlow && wateringPhase >= 4 && (
                        <View style={{
                          position: 'absolute',
                          top: '-30px',
                          left: '50%',
                          transform: 'translateX(-50%)',
                          width: '100px',
                          height: '100px',
                          borderRadius: '50%',
                          background: 'radial-gradient(circle, rgba(255,215,0,0.3) 0%, rgba(255,215,0,0.1) 40%, transparent 70%)',
                          animation: 'golden-glow 0.4s ease-out forwards',
                          zIndex: 25,
                          pointerEvents: 'none'
                        }} />
                      )}

                      {/* Splash 光环 */}
                      {showSplash && (
                        <View style={{
                          position: 'absolute',
                          top: '-20px',
                          left: '50%',
                          transform: 'translateX(-50%)',
                          width: '24px',
                          height: '24px',
                          borderRadius: '50%',
                          backgroundColor: 'rgba(66, 165, 245, 0.35)',
                          animation: 'splash-ring 0.2s ease-out forwards',
                          zIndex: 45,
                          pointerEvents: 'none'
                        }} />
                      )}

                      {/* 水壶 - 阶段1 */}
                      {wateringPhase >= 1 && wateringPhase <= 2 && (
                        <View style={{
                          position: 'absolute',
                          top: '-50px',
                          left: '50%',
                          transform: 'translateX(-50%)',
                          fontSize: '36px',
                          lineHeight: 1,
                          zIndex: 80,
                          animation: wateringPhase === 1 ? 'watering-can-appear 0.2s cubic-bezier(0.34, 1.56, 0.64, 1) forwards' : 'none',
                          filter: 'drop-shadow(0 2px 4px rgba(100, 180, 246, 0.4))',
                          pointerEvents: 'none'
                        }}>
                          🪣
                        </View>
                      )}

                      {/* 水壶淡出 - 阶段2后期 */}
                      {wateringPhase >= 2 && wateringPhase <= 3 && (
                        <View style={{
                          position: 'absolute',
                          top: '-50px',
                          left: '50%',
                          transform: 'translateX(-50%)',
                          fontSize: '36px',
                          lineHeight: 1,
                          zIndex: 80,
                          opacity: 1,
                          animation: wateringPhase >= 3 ? 'watering-can-fade 0.15s ease-out forwards' : 'none',
                          filter: 'drop-shadow(0 2px 4px rgba(100, 180, 246, 0.4))',
                          pointerEvents: 'none'
                        }}>
                          🪣
                        </View>
                      )}

                      {/* 水滴序列 - 阶段2 */}
                      {wateringPhase >= 2 && waterDrops.map(drop => (
                        <Text
                          key={drop.id}
                          style={{
                            position: 'absolute',
                            top: '-40px',
                            left: '50%',
                            zIndex: 70,
                            fontSize: '16px',
                            opacity: 0,
                            animation: `water-drop 0.35s ease-in ${drop.delay}ms forwards`,
                            filter: 'drop-shadow(0 0 3px rgba(66, 165, 245, 0.5))',
                            pointerEvents: 'none'
                          }}
                        >
                          💧
                        </Text>
                      ))}

                      {/* 粒子绽放 - 阶段4 */}
                      {wateringPhase >= 4 && waterParticles.map(p => (
                        <Text
                          key={p.id}
                          style={{
                            position: 'absolute',
                            top: '-20px',
                            left: '50%',
                            zIndex: 90,
                            fontSize: p.isLarge ? '22px' : p.type === '💧' ? '12px' : '14px',
                            opacity: 0,
                            '--dx-20': `${p.dx20}px`,
                            '--dy-20': `${p.dy20}px`,
                            '--dx-60': `${p.dx60}px`,
                            '--dy-60': `${p.dy60}px`,
                            '--dx-100': `${p.dx100}px`,
                            '--dy-100': `${p.dy100}px`,
                            animation: `particle-burst ${p.duration}ms cubic-bezier(0.25, 0.46, 0.45, 0.94) ${p.delay}ms forwards`,
                            filter: p.type === '✨' ? 'drop-shadow(0 0 6px rgba(255,215,0,0.8))'
                                  : p.type === '💧' ? 'drop-shadow(0 0 4px rgba(66,165,245,0.6))'
                                  : 'drop-shadow(0 0 8px rgba(255,215,0,0.7))',
                            pointerEvents: 'none'
                          } as any}
                        >
                          {p.type}
                        </Text>
                      ))}
                    </>
                  )}
                </View>
              )
            })}
            
            {/* 第二排：后3棵树（如果有） */}
            {displayGoals.length > 3 && (
              <>
                {displayGoals.slice(3, 6).map((goal, index) => {
                  const progress = goal.targetDays > 0 ? (goal.completedDays / goal.targetDays) * 100 : 0
                  const isAnimating = animatingGoalId === goal.id
                  const isJustChecked = justCheckedGoalIds.has(goal.id)
                  const trunkHeight = getTrunkHeight(progress)
                  const canopySize = getCanopySize(progress)
                  const todayChecked = checkIns.some(r => r.date === todayStr && r.goalId === goal.id)
                  const isFrozen = goal.streakStatus === 'frozen_gold' || goal.streakStatus === 'frozen_silver'
                  const isGoldFrozen = goal.streakStatus === 'frozen_gold'
                  const isReturn = goal.streakStatus === 'broken' && goal.lastCheckinDate
                    ? ((Date.now() - new Date(goal.lastCheckinDate).getTime()) / (1000 * 60 * 60) > 48)
                    : false
                  
                  // 冻结角标
                  let freezeBadge2: string | null = null
                  if (isGoldFrozen && goal.lastCheckinDate) {
                    const hoursLeft = Math.ceil(24 - (Date.now() - new Date(goal.lastCheckinDate).getTime()) / (1000 * 60 * 60))
                    freezeBadge2 = `🔥 剩${hoursLeft}h`
                  } else if (isFrozen) {
                    freezeBadge2 = '⏳ 最后机会'
                  }
                  
                  // 树冠倾斜（冻结状态）
                  const freezeRotate2 = isGoldFrozen ? -5 : isFrozen ? -10 : undefined
                  
                  const waterButtonText2 = isGoldFrozen ? '补救浇水 🚿'
                    : isFrozen ? '最后补救 🚿'
                    : isReturn ? '归来浇水 🌟'
                    : todayChecked ? '今日已浇水 ✅'
                    : '浇水 💦'
                  
                  // 微变化状态
                  const micro = (() => {
              try {
                return getMicroGrowthState(goal.completedDays || 0, goal.targetDays || 21)
              } catch (e) {
                console.error('getMicroGrowthState error:', e)
                return {
                  stage: 'seed' as const,
                  stageIndex: 0,
                  progressPercent: 0,
                  dayInStage: 1,
                  totalDaysInStage: 1,
                  stageProgress: 0,
                  canopyScale: 1,
                  trunkHeight: 0,
                  trunkWidth: 0,
                  leanAngle: 0,
                  companions: [],
                  grassCount: 0,
                  stageDecorations: [],
                  soilColor: '#A0937D',
                  flowerDensity: 0,
                  fruitRipeness: 0,
                }
              }
            })()
                  const perfTier = getDevicePerformanceTier()
                  const isLowPerf = perfTier === 'low'
                  const isWateringNow = wateringGoalId === goal.id && wateringPhase >= 1 && wateringPhase <= 4
                  const microTransEnabled = !isWateringNow
                  
                  // 第二排偏移值，与第一排错开
                  const offsets = [
                    { x: '18%', y: '45%', scale: '0.9' },
                    { x: '50%', y: '48%', scale: '1' },
                    { x: '80%', y: '43%', scale: '0.85' }
                  ]
                  const offset = offsets[index] || offsets[0]
                  
                  return (
                    <View 
                      key={goal.id}
                      style={{
                        position: 'absolute',
                        left: offset.x,
                        top: offset.y,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        transform: `scale(${offset.scale})`,
                        ...(wateringGoalId === goal.id && wateringPhase >= 3 && wateringPhase <= 4 ? {
                          animation: 'wobble 0.4s ease-in-out'
                        } : {})
                      }}
                      onClick={() => handlePlantClick(goal)}
                    >
                      {/* 成熟果树光晕 */}
                      {progress >= 100 && (
                        <View
                          style={{
                            position: 'absolute',
                            top: '-10px',
                            left: '-10px',
                            right: '-10px',
                            bottom: '8px',
                            borderRadius: '50%',
                            background: 'radial-gradient(circle, rgba(255,215,0,0.5) 0%, transparent 70%)',
                            animation: 'glow-pulse 2s ease-in-out infinite',
                            zIndex: -1
                          }}
                        />
                      )}
                      
                      {/* 成熟果实闪烁 */}
                      {progress >= 100 && (
                        <Text 
                          style={{
                            position: 'absolute',
                            top: '-6px',
                            left: '6px',
                            fontSize: '8px',
                            animation: 'sparkle 1.5s ease-in-out infinite',
                            opacity: 0.7
                          }}
                        >
                          ✨
                        </Text>
                      )}

                      {/* 冻结角标 */}
                      {freezeBadge2 && (
                        <View style={{
                          position: 'absolute',
                          top: '-12px',
                          left: '50%',
                          transform: 'translateX(-50%)',
                          backgroundColor: isGoldFrozen ? 'rgba(251, 191, 36, 0.9)' : 'rgba(156, 163, 175, 0.9)',
                          borderRadius: '7px',
                          padding: '1px 5px',
                          zIndex: 30
                        }}>
                          <Text style={{ fontSize: '8px', color: '#fff', fontWeight: '600' }}>
                            {freezeBadge2}
                          </Text>
                        </View>
                      )}
                      
                      {/* 树冠 — 微变化：尺寸 + 旋转 */}
                      <Text 
                        style={{
                          fontSize: `${(canopySize * micro.canopyScale).toFixed(1)}px`,
                          lineHeight: 1,
                          transform: isAnimating || growBounceGoalId === goal.id
                            ? 'scale(1.2)'
                            : freezeRotate2 !== undefined
                            ? `rotate(${freezeRotate2}deg)`
                            : `rotate(${micro.leanAngle}deg)`,
                          transition: microTransEnabled ? 'font-size 1.2s ease-out, transform 1.2s ease-out' : 'none',
                          animation: growBounceGoalId === goal.id ? 'grow-bounce 0.7s ease-out' : progress >= 100 ? 'fruit-breathe 2s ease-in-out infinite' : 'none'
                        }}
                      >
                        {getTreeEmoji(goal.completedDays, goal.targetDays, goal.seedType)}
                      </Text>
                      
                      {/* 树干 — 微变化：高度 + 粗细 */}
                      {micro.trunkHeight > 0 && (
                        <View
                          style={{
                            width: `${micro.trunkWidth}px`,
                            height: `${micro.trunkHeight}px`,
                            backgroundColor: '#6D4C41',
                            borderRadius: '2px',
                            marginTop: '-2px',
                            transition: microTransEnabled ? 'width 1.2s ease-out, height 1.2s ease-out' : 'none'
                          }}
                        />
                      )}
                      
                      {/* 环境伙伴 — 树冠周围 */}
                      {(isLowPerf ? micro.companions.slice(0, Math.ceil(micro.companions.length / 2)) : micro.companions).map((emoji, ci) => {
                        const positions = [
                          { top: '-16px', left: '-12px', anim: 'butterfly-float 4s ease-in-out infinite', delay: '0s' },
                          { top: '-22px', right: '-10px', anim: 'bird-hop 2s ease-in-out infinite', delay: '0.3s' },
                          { top: '-6px', left: '-18px', anim: 'butterfly-float 3.5s ease-in-out infinite', delay: '0.6s' },
                          { top: '-18px', left: '50%', anim: 'companion-fade-in 2s ease-out', delay: '0.1s' },
                          { top: '-4px', right: '-16px', anim: 'bird-hop 2.5s ease-in-out infinite', delay: '0.8s' },
                        ]
                        const pos = positions[ci % positions.length]
                        return (
                          <Text
                            key={`comp-${ci}`}
                            style={{
                              position: 'absolute',
                              ...pos,
                              fontSize: '14px',
                              opacity: 0,
                              lineHeight: 1,
                              zIndex: 60,
                              pointerEvents: 'none',
                              transform: 'translateX(-50%)',
                              animation: `${pos.anim} ${pos.delay}`,
                              animationFillMode: 'forwards'
                            } as any}
                          >
                            {emoji}
                          </Text>
                        )
                      })}

                      {/* 地面小草 — 微变化装饰 */}
                      {micro.grassCount > 0 && (
                        <View style={{ display: 'flex', flexDirection: 'row', marginTop: '2px', gap: '2px' }}>
                          {Array.from({ length: isLowPerf ? Math.min(micro.grassCount, 3) : micro.grassCount }).map((_, gi) => (
                            <Text
                              key={`grass-${gi}`}
                              style={{
                                fontSize: '10px',
                                lineHeight: 1,
                                opacity: 0.7,
                                transform: `rotate(${(gi - 2) * 8}deg)`
                              }}
                            >
                              🌿
                            </Text>
                          ))}
                        </View>
                      )}

                      {/* 花瓣飘落 — 开花阶段 */}
                      {micro.flowerDensity > 0 && (
                        <>
                          {Array.from({ length: isLowPerf ? Math.ceil(micro.flowerDensity * 3) : Math.ceil(micro.flowerDensity * 6) }).map((_, pi) => (
                            <Text
                              key={`petal-${pi}`}
                              style={{
                                position: 'absolute',
                                top: `${-3 + (pi % 3) * 6}px`,
                                left: `${30 + (pi * 17) % 60}%`,
                                fontSize: `${8 + (pi % 3) * 2}px`,
                                opacity: 0,
                                lineHeight: 1,
                                zIndex: 55,
                                pointerEvents: 'none',
                                animation: `petal-drift ${2.5 + (pi % 3) * 0.8}s ease-in ${pi * 0.4}s infinite`
                              }}
                            >
                              {pi % 3 === 0 ? '🌸' : pi % 3 === 1 ? '💮' : '🌺'}
                            </Text>
                          ))}
                        </>
                      )}

                      {/* 果实光晕 — 结果阶段 */}
                      {micro.fruitRipeness > 0 && (
                        <View
                          style={{
                            position: 'absolute',
                            top: '-6px',
                            left: '-6px',
                            right: '-6px',
                            bottom: '8px',
                            borderRadius: '50%',
                            background: `radial-gradient(circle, rgba(${Math.round(255 * micro.fruitRipeness)}, ${Math.round(180 - 80 * micro.fruitRipeness)}, ${Math.round(80 * (1 - micro.fruitRipeness))}, ${0.2 + micro.fruitRipeness * 0.3}) 0%, transparent 70%)`,
                            zIndex: -1,
                            pointerEvents: 'none'
                          }}
                        />
                      )}

                      {/* 土堆 */}
                      {progress === 0 && (
                        <View
                          style={{
                            width: '18px',
                            height: '8px',
                            backgroundColor: '#8D6E63',
                            borderRadius: '50% 50% 0 0',
                            marginTop: '2px'
                          }}
                        />
                      )}
                      
                      {/* 名称 */}
                      <Text 
                        style={{
                          fontSize: '10px',
                          color: '#5D4037',
                          fontWeight: '500',
                          marginTop: '3px',
                          textAlign: 'center',
                          maxWidth: '50px',
                          overflow: 'hidden'
                        }}
                      >
                        {goal.name.length > 4 ? goal.name.slice(0, 4) + '..' : goal.name}
                      </Text>
                      
                      {/* 打卡按钮 */}
                      <View
                        style={{
                          marginTop: '3px',
                          padding: '2px 8px',
                          borderRadius: '8px',
                          backgroundColor: todayChecked 
                            ? 'rgba(76, 175, 80, 0.25)' 
                            : (isJustChecked ? 'rgba(255, 152, 0, 0.35)' : '#8BC34A'),
                          borderWidth: todayChecked ? '1px' : '0',
                          borderColor: todayChecked ? '#4CAF50' : 'transparent',
                          ...(wateringPhase !== 0 && wateringGoalId !== goal.id ? {
                            opacity: 0.5
                          } : {})
                        }}
                        onClick={(e) => {
                          e.stopPropagation()
                          if (wateringPhase !== 0) return
                          handleWater(goal)
                        }}
                      >
                        <Text 
                          style={{
                        fontSize: '9px',
                        color: todayChecked ? '#4CAF50' : '#fff',
                        fontWeight: '500'
                      }}
                    >
                      {waterButtonText2}
                        </Text>
                      </View>

                      {/* ===== 浇水动画覆盖层 ===== */}
                      {wateringGoalId === goal.id && (
                        <>
                          {/* 金色光晕 */}
                          {showGoldenGlow && wateringPhase >= 4 && (
                            <View style={{
                              position: 'absolute',
                              top: '-25px',
                              left: '50%',
                              transform: 'translateX(-50%)',
                              width: '80px',
                              height: '80px',
                              borderRadius: '50%',
                              background: 'radial-gradient(circle, rgba(255,215,0,0.3) 0%, rgba(255,215,0,0.1) 40%, transparent 70%)',
                              animation: 'golden-glow 0.4s ease-out forwards',
                              zIndex: 25,
                              pointerEvents: 'none'
                            }} />
                          )}

                          {/* Splash 光环 */}
                          {showSplash && (
                            <View style={{
                              position: 'absolute',
                              top: '-18px',
                              left: '50%',
                              transform: 'translateX(-50%)',
                              width: '20px',
                              height: '20px',
                              borderRadius: '50%',
                              backgroundColor: 'rgba(66, 165, 245, 0.35)',
                              animation: 'splash-ring 0.2s ease-out forwards',
                              zIndex: 45,
                              pointerEvents: 'none'
                            }} />
                          )}

                          {/* 水壶 - 阶段1 */}
                          {wateringPhase >= 1 && wateringPhase <= 2 && (
                            <View style={{
                              position: 'absolute',
                              top: '-42px',
                              left: '50%',
                              transform: 'translateX(-50%)',
                              fontSize: '30px',
                              lineHeight: 1,
                              zIndex: 80,
                              animation: wateringPhase === 1 ? 'watering-can-appear 0.2s cubic-bezier(0.34, 1.56, 0.64, 1) forwards' : 'none',
                              filter: 'drop-shadow(0 2px 4px rgba(100, 180, 246, 0.4))',
                              pointerEvents: 'none'
                            }}>
                              🪣
                            </View>
                          )}

                          {/* 水壶淡出 - 阶段2后期 */}
                          {wateringPhase >= 2 && wateringPhase <= 3 && (
                            <View style={{
                              position: 'absolute',
                              top: '-42px',
                              left: '50%',
                              transform: 'translateX(-50%)',
                              fontSize: '30px',
                              lineHeight: 1,
                              zIndex: 80,
                              opacity: 1,
                              animation: wateringPhase >= 3 ? 'watering-can-fade 0.15s ease-out forwards' : 'none',
                              filter: 'drop-shadow(0 2px 4px rgba(100, 180, 246, 0.4))',
                              pointerEvents: 'none'
                            }}>
                              🪣
                            </View>
                          )}

                          {/* 水滴序列 - 阶段2 */}
                          {wateringPhase >= 2 && waterDrops.map(drop => (
                            <Text
                              key={drop.id}
                              style={{
                                position: 'absolute',
                                top: '-34px',
                                left: '50%',
                                zIndex: 70,
                                fontSize: '14px',
                                opacity: 0,
                                animation: `water-drop 0.35s ease-in ${drop.delay}ms forwards`,
                                filter: 'drop-shadow(0 0 3px rgba(66, 165, 245, 0.5))',
                                pointerEvents: 'none'
                              }}
                            >
                              💧
                            </Text>
                          ))}

                          {/* 粒子绽放 - 阶段4 */}
                          {wateringPhase >= 4 && waterParticles.map(p => (
                            <Text
                              key={p.id}
                              style={{
                                position: 'absolute',
                                top: '-16px',
                                left: '50%',
                                zIndex: 90,
                                fontSize: p.isLarge ? '18px' : p.type === '💧' ? '10px' : '12px',
                                opacity: 0,
                                '--dx-20': `${p.dx20 * 0.85}px`,
                                '--dy-20': `${p.dy20 * 0.85}px`,
                                '--dx-60': `${p.dx60 * 0.85}px`,
                                '--dy-60': `${p.dy60 * 0.85}px`,
                                '--dx-100': `${p.dx100 * 0.85}px`,
                                '--dy-100': `${p.dy100 * 0.85}px`,
                                animation: `particle-burst ${p.duration}ms cubic-bezier(0.25, 0.46, 0.45, 0.94) ${p.delay}ms forwards`,
                                filter: p.type === '✨' ? 'drop-shadow(0 0 6px rgba(255,215,0,0.8))'
                                      : p.type === '💧' ? 'drop-shadow(0 0 4px rgba(66,165,245,0.6))'
                                      : 'drop-shadow(0 0 8px rgba(255,215,0,0.7))',
                                pointerEvents: 'none'
                              } as any}
                            >
                              {p.type}
                            </Text>
                          ))}
                        </>
                      )}
                    </View>
                  )
                })}
                
                {/* +N 标签（超过6棵时） */}
                {extraCount > 0 && (
                  <View 
                    style={{
                      position: 'absolute',
                      right: '5%',
                      top: '50%',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <View 
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '50%',
                        backgroundColor: 'rgba(139, 195, 74, 0.3)',
                        borderWidth: '2px',
                        borderColor: '#8BC34A',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Text style={{ fontSize: '14px', color: '#5D4037', fontWeight: '600' }}>
                        +{extraCount}
                      </Text>
                    </View>
                    <Text style={{ fontSize: '10px', color: '#8D6E63', marginTop: '4px' }}>
                      更多
                    </Text>
                  </View>
                )}
              </>
            )}

            {/* 小脚印装饰 */}
            <Text 
              style={{
                position: 'absolute',
                bottom: '-30px',
                left: '25%',
                fontSize: '12px',
                opacity: 0.5,
                transform: 'rotate(20deg)'
              }}
            >
              👣
            </Text>
            <Text 
              style={{
                position: 'absolute',
                bottom: '-35px',
                right: '30%',
                fontSize: '10px',
                opacity: 0.4,
                transform: 'rotate(-15deg)'
              }}
            >
              👣
            </Text>
            
            {/* 小花装饰 */}
            <Text 
              style={{
                position: 'absolute',
                bottom: '-20px',
                left: '45%',
                fontSize: '12px',
                opacity: 0.6
              }}
            >
              🌼
            </Text>
            <Text 
              style={{
                position: 'absolute',
                bottom: '-25px',
                right: '55%',
                fontSize: '10px',
                opacity: 0.5
              }}
            >
              🌸
            </Text>
          </View>
        )}

        {/* 底部小栅栏 */}
        <View
          style={{
            position: 'absolute',
            bottom: '0',
            left: '0',
            right: '0',
            height: '8px',
            backgroundColor: '#A1887F',
            borderRadius: '0 0 20px 20px'
          }}
        />

        {/* 全部打卡完成提示 */}
        {activeGoals.length > 0 && allCheckedToday && (
          <View
            style={{
              position: 'absolute',
              bottom: '15px',
              left: '50%',
              transform: 'translateX(-50%)',
              backgroundColor: 'rgba(255, 215, 0, 0.9)',
              padding: '8px 16px',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
            }}
          >
            <Text style={{ fontSize: '12px', color: '#5D4037', fontWeight: '600' }}>
              今天已经长大啦 ✨
            </Text>
          </View>
        )}
      </View>

      {/* ========== 目标详情弹窗 ========== */}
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
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '20px',
              padding: '24px',
              width: '85%',
              maxWidth: '320px',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.15)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* 果树 emoji */}
            <View style={{ textAlign: 'center', marginBottom: '16px' }}>
              <Text className="text-5xl">
                {getTreeEmoji(selectedGoal.completedDays, selectedGoal.targetDays, selectedGoal.seedType)}
              </Text>
            </View>

            {/* 目标名称 */}
            <View style={{ textAlign: 'center', marginBottom: '12px' }}>
              <Text style={{ fontSize: '18px', fontWeight: '600', color: '#5D4037' }}>
                {selectedGoal.name}
              </Text>
            </View>

            {/* 进度信息 */}
            <View style={{ textAlign: 'center', marginBottom: '12px' }}>
              <Text style={{ fontSize: '14px', color: '#8D6E63' }}>
                已坚持 <Text style={{ fontWeight: '600', color: '#4CAF50' }}>{selectedGoal.completedDays}</Text> 天 / {selectedGoal.targetDays} 天
              </Text>
            </View>

            {/* 进度条 */}
            <View 
              style={{
                width: '100%',
                height: '8px',
                backgroundColor: '#E8E8E8',
                borderRadius: '4px',
                marginBottom: '12px',
                overflow: 'hidden'
              }}
            >
              <View 
                style={{
                  width: `${Math.min((selectedGoal.completedDays / selectedGoal.targetDays) * 100, 100)}%`,
                  height: '100%',
                  backgroundColor: selectedGoal.completedDays >= selectedGoal.targetDays ? '#FFD700' : '#4CAF50',
                  borderRadius: '4px'
                }}
              />
            </View>

            {/* 状态文案 */}
            <View style={{ textAlign: 'center', marginBottom: '16px' }}>
              <Text style={{ fontSize: '14px', color: '#6D4C41' }}>
                {getStatusText(selectedGoal.completedDays, selectedGoal.targetDays)}
              </Text>
            </View>

            {/* 操作按钮 */}
            <View style={{ display: 'flex', flexDirection: 'row', gap: '12px' }}>
              <View style={{ flex: 1 }}>
                <Button
                  style={{
                    backgroundColor: '#E8E8E8',
                    color: '#5D4037',
                    borderRadius: '12px',
                    padding: '12px'
                  }}
                  onClick={handleCloseModal}
                >
                  关闭
                </Button>
              </View>
              <View style={{ flex: 1 }}>
                <Button
                  style={{
                    backgroundColor: '#8BC34A',
                    color: '#fff',
                    borderRadius: '12px',
                    padding: '12px'
                  }}
                  onClick={() => {
                    handleCloseModal()
                    handleWater(selectedGoal)
                  }}
                >
                  今日已浇水 ✅
                </Button>
              </View>
            </View>
          </View>
        </View>
      )}

      {/* ========== 收获动画弹窗 ========== */}
      {showHarvestAnimation && selectedGoal && (
        <View
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: harvestPhase >= 1 ? 'rgba(0, 0, 0, 0.6)' : 'transparent',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 300
          }}
          onClick={harvestPhase >= 5 ? handleCloseHarvestAnimation : undefined}
        >
          {/* 果实掉落动画区域 */}
          <View style={{ position: 'relative', textAlign: 'center' }}>
            {/* 阶段2：果实掉落 */}
            {harvestPhase >= 2 && (
              <View>
                <Text
                  style={{
                    fontSize: '80px',
                    animation: harvestPhase === 2 ? 'fruit-drop 0.4s ease-out forwards' : 'none',
                    transform: harvestPhase >= 3 ? 'translateY(0)' : 'translateY(-100px)'
                  }}
                >
                  {getFruitEmoji(selectedGoal.seedType || 'apple')}
                </Text>
              </View>
            )}

            {/* 阶段3：星星弹出 */}
            {harvestPhase >= 3 && (
              <>
                {[0, 1, 2, 3, 4].map(i => (
                  <Text
                    key={i}
                    style={{
                      position: 'absolute',
                      fontSize: '24px',
                      left: '50%',
                      top: '100px',
                      transform: `translate(-50%, -50%) translate(${(i - 2) * 40}px, ${-30 - Math.abs(i - 2) * 20}px)`,
                      opacity: harvestPhase >= 4 ? 1 : 0,
                      animation: `star-pop 0.4s ease-out ${i * 0.08}s forwards`
                    }}
                  >
                    ✨
                  </Text>
                ))}
              </>
            )}

            {/* 阶段4：成功文字 */}
            {harvestPhase >= 4 && (
              <View style={{ marginTop: '20px' }}>
                <Text
                  style={{
                    fontSize: '28px',
                    fontWeight: '600',
                    color: '#FFD700',
                    textShadow: '0 2px 8px rgba(255, 215, 0, 0.5)'
                  }}
                >
                  🎉 收获成功！
                </Text>
              </View>
            )}

            {/* 阶段5：按钮 */}
            {harvestPhase >= 5 && (
              <View style={{ marginTop: '30px' }}>
                <Button
                  style={{
                    backgroundColor: '#FF9800',
                    color: '#fff',
                    borderRadius: '20px',
                    padding: '12px 24px'
                  }}
                  onClick={handleGoToFruits}
                >
                  去查看 🧺
                </Button>
              </View>
            )}
          </View>

          {/* 关闭提示 */}
          {harvestPhase >= 5 && (
            <Text
              style={{
                position: 'absolute',
                bottom: '60px',
                fontSize: '12px',
                color: 'rgba(255, 255, 255, 0.6)'
              }}
            >
              点击任意位置关闭
            </Text>
          )}
        </View>
      )}

      {/* ========== 首次收获引导弹窗 ========== */}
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
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 400
          }}
          onClick={handleCloseFirstHarvestGuide}
        >
          <View
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '24px',
              padding: '32px 24px',
              width: '300px',
              textAlign: 'center',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.2)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <Text style={{ fontSize: '24px', fontWeight: '600', color: '#4CAF50', marginBottom: '16px' }}>
              🌱 你的第一颗果实！
            </Text>
            <Text style={{ fontSize: '60px', marginBottom: '16px' }}>
              {selectedGoal ? getFruitEmoji(selectedGoal.seedType || 'apple') : '🍎'}
            </Text>
            <Text style={{ fontSize: '14px', color: '#5D4037', lineHeight: '22px', marginBottom: '24px' }}>
              太棒了！你完成了第一个目标，{'\n'}
              收获了第一颗果实。{'\n'}
              {'\n'}
              它已经永久保存在你的「时光」里了。
            </Text>
            <Button
              style={{
                backgroundColor: '#4CAF50',
                color: '#fff',
                borderRadius: '20px',
                padding: '12px 24px',
                width: '100%'
              }}
              onClick={handleGoToFruitsFromGuide}
            >
              去看看 🏆
            </Button>
          </View>
        </View>
      )}

      {/* ========== 种子解锁弹窗 ========== */}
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
            <Text style={{ fontSize: '18px', fontWeight: '600', color: '#5D4037', marginBottom: '12px' }}>
              恭喜解锁新种子！
            </Text>
            <View style={{ display: 'flex', flexDirection: 'row', justifyContent: 'center', gap: '12px', marginBottom: '16px' }}>
              {newlyUnlockedSeeds.map((seed) => (
                <View key={seed.id} style={{ textAlign: 'center' }}>
                  <Text style={{ fontSize: '32px' }}>{seed.emoji}</Text>
                  <Text style={{ fontSize: '12px', color: '#8D6E63', marginTop: '4px' }}>{seed.name}</Text>
                </View>
              ))}
            </View>
            <View
              style={{
                backgroundColor: '#4CAF50',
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

      {/* ========== 彩蛋种子中奖弹窗 ========== */}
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
            <Text style={{ fontSize: '16px', color: '#5D4037', marginBottom: '8px' }}>
              你获得了一颗【{wonEasterEgg.name}】种子！
            </Text>
            <Text style={{ fontSize: '14px', color: '#8D6E63', marginBottom: '16px' }}>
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

      {/* CSS 动画 */}
      <View>
        <style>{`
          @keyframes glow-pulse {
            0%, 100% { opacity: 0.4; transform: scale(1); }
            50% { opacity: 0.6; transform: scale(1.08); }
          }
          @keyframes sun-glow {
            0%, 100% { transform: scale(1); opacity: 0.8; }
            50% { transform: scale(1.15); opacity: 1; }
          }
          @keyframes particle-float {
            0% { opacity: 1; transform: translate(0, 0); }
            100% { opacity: 0; transform: translate(30px, -40px); }
          }
          @keyframes fruit-drop {
            0% { transform: translateY(-100px); opacity: 0; }
            100% { transform: translateY(0); opacity: 1; }
          }
          @keyframes star-pop {
            0% { opacity: 0; transform: scale(0); }
            100% { opacity: 1; transform: scale(1); }
          }
          @keyframes fruit-breathe {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.08); }
          }
          @keyframes sparkle {
            0%, 100% { opacity: 0.6; transform: scale(1) rotate(0deg); }
            25% { opacity: 1; transform: scale(1.2) rotate(10deg); }
            50% { opacity: 0.8; transform: scale(1) rotate(-5deg); }
            75% { opacity: 1; transform: scale(1.15) rotate(5deg); }
          }
        `}</style>
      </View>

      {/* 场景2：果实即将成熟 - 订阅消息引导 */}
      <SubscribeGuide
        open={showHarvestSubscribe}
        title={SUBSCRIBE_SCENES.HARVEST.title}
        content={harvestGoal ? SUBSCRIBE_SCENES.HARVEST.contentTemplate(
          harvestGoal.name || '',
          (harvestGoal.targetDays || 0) - (harvestGoal.completedDays || 0)
        ) : ''}
        confirmText={SUBSCRIBE_SCENES.HARVEST.confirmText}
        cancelText={SUBSCRIBE_SCENES.HARVEST.cancelText}
        onConfirm={async () => {
          const result = await subscribe.requestSubscribe(SUBSCRIBE_TEMPLATES.HARVEST_SOON)
          if (result.accepted) {
            subscribe.markHarvestAccepted()
          } else {
            subscribe.markHarvestRefused(harvestGoalId as number)
            Taro.showToast({ title: SUBSCRIBE_SCENES.HARVEST.rejectTip, icon: 'none', duration: 2000 })
          }
          setShowHarvestSubscribe(false)
          setHarvestGoal(null)
          setHarvestGoalId(null)
        }}
        onCancel={() => {
          subscribe.markHarvestRefused(harvestGoalId as number)
          Taro.showToast({ title: SUBSCRIBE_SCENES.HARVEST.rejectTip, icon: 'none', duration: 2000 })
          setShowHarvestSubscribe(false)
          setHarvestGoal(null)
          setHarvestGoalId(null)
        }}
      />

      {/* 场景3：断签前挽留 - 订阅消息引导 */}
      <SubscribeGuide
        open={showEveningSubscribe}
        title={SUBSCRIBE_SCENES.EVENING.title}
        content={activeGoals.length > 0 ? SUBSCRIBE_SCENES.EVENING.contentTemplate(activeGoals[0]?.name || '') : ''}
        confirmText={SUBSCRIBE_SCENES.EVENING.confirmText}
        cancelText={SUBSCRIBE_SCENES.EVENING.cancelText}
        onConfirm={async () => {
          const result = await subscribe.requestSubscribe(SUBSCRIBE_TEMPLATES.EVENING_BREAK_CHECK)
          if (result.accepted) {
            subscribe.markEveningAccepted()
          } else {
            subscribe.markEveningRefused()
            Taro.showToast({ title: SUBSCRIBE_SCENES.EVENING.rejectTip, icon: 'none', duration: 2000 })
          }
          setShowEveningSubscribe(false)
        }}
        onCancel={() => {
          subscribe.markEveningRefused()
          Taro.showToast({ title: SUBSCRIBE_SCENES.EVENING.rejectTip, icon: 'none', duration: 2000 })
          setShowEveningSubscribe(false)
        }}
      />

      {/* 场景4：断签补救提醒 - 订阅消息引导 */}
      <SubscribeGuide
        open={showFreezeSubscribe}
        title={SUBSCRIBE_SCENES.STREAK_FREEZE.title}
        content={(() => {
          const frozenGoal = goals.find(g => g.streakStatus === 'frozen_gold' || g.streakStatus === 'frozen_silver')
          if (frozenGoal && frozenGoal.lastCheckinDate) {
            const hoursLeft = Math.ceil(24 - (Date.now() - new Date(frozenGoal.lastCheckinDate).getTime()) / (1000 * 60 * 60))
            return SUBSCRIBE_SCENES.STREAK_FREEZE.contentTemplate(
              frozenGoal.name,
              frozenGoal.freezeStreak || 0,
              Math.max(0, hoursLeft)
            )
          }
          return ''
        })()}
        confirmText={SUBSCRIBE_SCENES.STREAK_FREEZE.confirmText}
        cancelText={SUBSCRIBE_SCENES.STREAK_FREEZE.cancelText}
        onConfirm={async () => {
          const result = await subscribe.requestSubscribe(SUBSCRIBE_TEMPLATES.STREAK_FREEZE_REMINDER)
          if (result.accepted) {
            Taro.showToast({ title: '已开启补救提醒', icon: 'success', duration: 2000 })
          } else {
            Taro.showToast({ title: SUBSCRIBE_SCENES.STREAK_FREEZE.rejectTip, icon: 'none', duration: 2000 })
          }
          setShowFreezeSubscribe(false)
        }}
        onCancel={() => {
          Taro.showToast({ title: SUBSCRIBE_SCENES.STREAK_FREEZE.rejectTip, icon: 'none', duration: 2000 })
          setShowFreezeSubscribe(false)
        }}
      />
    </View>
  )
}

export default CalendarPage