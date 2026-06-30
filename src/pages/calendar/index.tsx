import { View, Text } from '@tarojs/components'
import { Input } from '@/components/ui/input'
import Taro, { useLoad, useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Network } from '@/network'
import { Button } from '@/components/ui/button'


import type { FC } from 'react'

// 导入种子解锁配置
import {
  SeedType,
  getUnlockState,
  checkAllSeedUnlocks,
  unlockSeeds,
  saveUnlockState,
  EasterEggSeed,
  drawEasterEggSeed,
  ALL_SEEDS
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

const CalendarPage: FC = () => {
  const [checkIns, setCheckIns] = useState<CheckInRecord[]>([])
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedGoal, setSelectedGoal] = useState<Goal | null>(null)
  const [showGoalModal, setShowGoalModal] = useState(false)
  const [animatingGoalId, setAnimatingGoalId] = useState<number | null>(null)
  const [justCheckedGoalIds, setJustCheckedGoalIds] = useState<Set<number>>(new Set())
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number; delay: number }>>([])
  const [showHarvestAnimation, setShowHarvestAnimation] = useState(false)
  const [harvestPhase, setHarvestPhase] = useState(0)
  const [showFirstHarvestGuide, setShowFirstHarvestGuide] = useState(false)
  const [showAIModal, setShowAIModal] = useState(false)
  const [aiInput, setAiInput] = useState('')
  const [aiMessages, setAiMessages] = useState<Array<{ role: 'user' | 'ai'; content: string }>>([])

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
        url: '/api/check-ins'
      })
      console.log('打卡记录:', checkInsRes.data)
      if (checkInsRes.data?.code === 200) {
        setCheckIns(checkInsRes.data?.data?.checkIns || [])
      }

      // 获取目标列表
      const goalsRes = await Network.request({
        url: '/api/goals'
      })
      console.log('目标列表:', goalsRes.data)
      if (goalsRes.data?.code === 200) {
        setGoals(goalsRes.data?.data?.goals || [])
      }
    } catch (error) {
      console.error('加载失败:', error)
    } finally {
      setLoading(false)
    }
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
      const res = await Network.request({
        url: '/api/check-ins',
        method: 'POST',
        data: {
          date: todayStr,
          goalId: goal.id
        }
      })
      console.log('打卡结果:', res.data)
      
      if (res.data?.code === 200) {
        setJustCheckedGoalIds(prev => new Set([...prev, goal.id]))
        triggerGrowthAnimation(goal.id)
        
        setTimeout(() => {
          loadData()
          autoHarvestMatureTrees()
          
          const currentState = getUnlockState()
          const updatedGoal = res.data?.data?.goal
          const streakDays = updatedGoal?.streakDays || goal.streakDays + 1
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
      }
    } catch (error) {
      console.error('打卡失败:', error)
    }
  }

  // AI对话发送
  const handleSendAI = async () => {
    if (!aiInput.trim()) return
    
    const userMessage = aiInput.trim()
    setAiInput('')
    setAiMessages(prev => [...prev, { role: 'user', content: userMessage }])
    
    try {
      const res = await Network.request({
        url: '/api/ai/chat',
        method: 'POST',
        data: { message: userMessage }
      })
      
      if (res.data?.code === 200 && res.data?.data?.response) {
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
    setAnimatingGoalId(goalId)
    const newParticles = Array.from({ length: 5 }, (_, i) => ({
      id: Date.now() + i,
      x: Math.random() * 60 - 30,
      y: Math.random() * 40 - 20,
      delay: i * 100
    }))
    setParticles(newParticles)
    setTimeout(() => {
      setAnimatingGoalId(null)
      setParticles([])
    }, 400)
  }

  // 计算总累计天数和总连续天数
  const getTotalStats = () => {
    const totalCompleted = goals.reduce((sum, g) => sum + (g.completedDays || 0), 0)
    const maxStreak = Math.max(...goals.map(g => g.streakDays || 0), 0)
    const todayStr = new Date().toISOString().split('T')[0]
    const checkedToday = checkIns.some(r => r.date === todayStr)
    const totalHarvests = goals.filter(g => g.status === 'completed').length
    return { totalCompleted, maxStreak, checkedToday, totalHarvests }
  }

  const { totalCompleted, maxStreak, checkedToday, totalHarvests } = getTotalStats()

  // 根据种子类型获取成熟果实 emoji
  const getFruitEmoji = (seedType: string) => {
    const fruitMap: Record<string, string> = {
      apple: '🍎',
      orange: '🍊',
      lemon: '🍋',
      grape: '🍇',
      peach: '🍑',
      strawberry: '🍓',
      goldenApple: '🍎',
      moonlightGrape: '🍇',
      rainbowStrawberry: '🍓'
    }
    return fruitMap[seedType] || '🍎'
  }

  // 根据进度计算果树 emoji（7个阶段）
  const getTreeEmoji = (completedDays: number, targetDays: number, seedType?: string) => {
    const progress = targetDays > 0 ? (completedDays / targetDays) * 100 : 0
    if (progress === 0) return '🌰'
    if (progress <= 20) return '🌱'
    if (progress <= 40) return '🌿'
    if (progress <= 60) return '🌳'
    if (progress <= 80) return '🌸'
    if (progress < 100) return '🍏'
    return getFruitEmoji(seedType || 'apple')
  }

  // 根据进度获取状态文案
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

  // 获取随机断签安慰文案
  const getRandomBreakMessage = () => {
    const messages = [
      '小树在等你回来浇水呢 💦',
      '休息一下也没关系，明天继续 🌱',
      '偶尔断签不要紧，重要的是坚持的心 💪',
      '小树还活着，快去浇水吧 🌿'
    ]
    return messages[Math.floor(Math.random() * messages.length)]
  }

  // 获取已解锁种子数量
  const getUnlockedSeedCount = () => {
    const state = getUnlockState()
    return state.unlockedSeeds.length + state.easterEggSeeds.length
  }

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
  const activeGoals = goals.filter(g => g.status !== 'completed')
  
  // 今日已打卡的目标
  const todayStr = new Date().toISOString().split('T')[0]
  const checkedGoalsToday = activeGoals.filter(g => 
    checkIns.some(r => r.date === todayStr && r.goalId === g.id)
  )
  
  // 显示的目标（最多6棵，分两排）
  const displayGoals = activeGoals.slice(0, 6)
  const extraCount = activeGoals.length - 6

  return (
    <View className="min-h-screen bg-gradient-to-b from-emerald-50 to-amber-50 p-4 pb-24">
      {/* ========== 顶部身份区（蚂蚁森林式） ========== */}
      <View 
        style={{
          backgroundColor: 'rgba(253, 248, 240, 0.9)',
          borderRadius: '16px',
          padding: '12px 16px',
          marginBottom: '12px',
          borderWidth: '1px',
          borderColor: 'rgba(139, 195, 74, 0.3)',
          boxShadow: '0 2px 8px rgba(139, 195, 74, 0.15)'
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
                {totalCompleted === 0 ? '新来的园丁，开始播种吧' : `已坚持 ${totalCompleted} 天`}
              </Text>
            </View>
          </View>
          
          {/* 右侧：快捷入口（园丁AI + 播种） */}
          <View style={{ display: 'flex', flexDirection: 'row', gap: '12px' }}>
            {/* 园丁AI */}
            <View 
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                backgroundColor: 'rgba(139, 195, 74, 0.2)',
                borderWidth: '1px',
                borderColor: '#8BC34A',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              onClick={() => setShowAIModal(true)}
            >
              <Text className="text-lg">✨</Text>
            </View>
            {/* 播种 */}
            <View 
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                backgroundColor: 'rgba(139, 195, 74, 0.2)',
                borderWidth: '1px',
                borderColor: '#8BC34A',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
              onClick={() => Taro.switchTab({ url: '/pages/goals/index' })}
            >
              <Text className="text-lg">🌱</Text>
            </View>
          </View>
        </View>
        
        {/* 第二行：数据展示（阳光 + 累计 + 收获） */}
        <View 
          style={{
            display: 'flex',
            flexDirection: 'row',
            justifyContent: 'space-around',
            marginTop: '12px',
            padding: '8px 0',
            borderTop: '1px solid rgba(139, 195, 74, 0.2)'
          }}
        >
          {/* 阳光（连续打卡） */}
          <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '4px' }}>
            <Text className="text-base">☀️</Text>
            <Text style={{ fontSize: '14px', color: '#5D4037' }}>阳光</Text>
            <Text style={{ fontSize: '16px', fontWeight: '600', color: '#FF9800' }}>{maxStreak}</Text>
            <Text style={{ fontSize: '12px', color: '#8D6E63' }}>天</Text>
          </View>
          
          {/* 累计（总打卡） */}
          <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '4px' }}>
            <Text className="text-base">🌱</Text>
            <Text style={{ fontSize: '14px', color: '#5D4037' }}>累计</Text>
            <Text style={{ fontSize: '16px', fontWeight: '600', color: '#4CAF50' }}>{totalCompleted}</Text>
            <Text style={{ fontSize: '12px', color: '#8D6E63' }}>天</Text>
          </View>
          
          {/* 收获（完成目标） */}
          <View style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '4px' }}>
            <Text className="text-base">🧺</Text>
            <Text style={{ fontSize: '14px', color: '#5D4037' }}>收获</Text>
            <Text style={{ fontSize: '16px', fontWeight: '600', color: '#795548' }}>{totalHarvests}</Text>
            <Text style={{ fontSize: '12px', color: '#8D6E63' }}>颗</Text>
          </View>
        </View>
      </View>

      {/* ========== 断签安慰文案 ========== */}
      {!checkedToday && totalCompleted > 0 && activeGoals.length > 0 && (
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
            {getRandomBreakMessage()}
          </Text>
        </View>
      )}

      {/* ========== 果园主场景（50%高度） ========== */}
      <View
        style={{
          height: '50vh',
          borderRadius: '20px',
          position: 'relative',
          overflow: 'hidden',
          background: 'linear-gradient(180deg, #E8F5E9 0%, #C8E6C9 30%, #FFF8E1 60%, #FFECB3 100%)',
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

        {/* 波浪土地 - 底部1/3 */}
        <View
          style={{
            position: 'absolute',
            bottom: '0',
            left: '0',
            right: '0',
            height: '35%',
            backgroundColor: '#8D6E63'
          }}
        >
          {/* 波浪曲线层1 - 最上层 */}
          <View
            style={{
              position: 'absolute',
              top: '-15px',
              left: '-5%',
              width: '110%',
              height: '30px',
              backgroundColor: '#8D6E63',
              borderRadius: '80% 80% 0 0 / 100% 100% 0 0'
            }}
          />
          {/* 波浪曲线层2 - 中间 */}
          <View
            style={{
              position: 'absolute',
              top: '-25px',
              left: '5%',
              width: '40%',
              height: '35px',
              backgroundColor: '#A1887F',
              borderRadius: '70% 60% 0 0 / 90% 80% 0 0'
            }}
          />
          {/* 波浪曲线层3 - 右侧 */}
          <View
            style={{
              position: 'absolute',
              top: '-20px',
              right: '8%',
              width: '35%',
              height: '28px',
              backgroundColor: '#6D4C41',
              borderRadius: '60% 70% 0 0 / 80% 90% 0 0'
            }}
          />
          
          {/* 土地纹理点 */}
          <View style={{ position: 'absolute', top: '20%', left: '15%' }}>
            <View style={{ width: '4px', height: '4px', backgroundColor: '#5D4037', borderRadius: '50%', opacity: 0.5 }} />
          </View>
          <View style={{ position: 'absolute', top: '30%', left: '45%' }}>
            <View style={{ width: '3px', height: '3px', backgroundColor: '#5D4037', borderRadius: '50%', opacity: 0.4 }} />
          </View>
          <View style={{ position: 'absolute', top: '25%', right: '25%' }}>
            <View style={{ width: '5px', height: '5px', backgroundColor: '#5D4037', borderRadius: '50%', opacity: 0.6 }} />
          </View>
          <View style={{ position: 'absolute', top: '40%', right: '60%' }}>
            <View style={{ width: '3px', height: '3px', backgroundColor: '#5D4037', borderRadius: '50%', opacity: 0.3 }} />
          </View>
        </View>

        {/* 果园场景内容 */}
        {activeGoals.length === 0 ? (
          // 空状态：引导播种
          <View 
            style={{
              position: 'absolute',
              top: '35%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              textAlign: 'center'
            }}
          >
            <Text className="text-5xl mb-4">🌱</Text>
            <Text style={{ fontSize: '14px', color: '#5D4037', marginBottom: '16px', textAlign: 'center' }}>
              你的果园还空空的{'\n'}去播下第一颗种子吧 🌱
            </Text>
            <Button 
              size="sm"
              style={{
                backgroundColor: '#8BC34A',
                color: '#fff',
                borderRadius: '20px',
                padding: '10px 24px'
              }}
              onClick={() => Taro.switchTab({ url: '/pages/goals/index' })}
            >
              去播种 🌱
            </Button>
          </View>
        ) : (
          // 植物展示区域 - 错落排列
          <View 
            style={{
              position: 'absolute',
              bottom: '38%',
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
                    transform: `scale(${offset.scale})`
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
                  
                  {/* 树冠 emoji */}
                  <Text 
                    style={{
                      fontSize: `${canopySize}px`,
                      lineHeight: 1,
                      transform: isAnimating ? 'scale(1.2)' : 'scale(1)',
                      transition: 'transform 0.4s ease-out',
                      animation: progress >= 100 ? 'fruit-breathe 2s ease-in-out infinite' : 'none'
                    }}
                  >
                    {getTreeEmoji(goal.completedDays, goal.targetDays, goal.seedType)}
                  </Text>
                  
                  {/* 树干 */}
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
                      borderColor: todayChecked ? '#4CAF50' : 'transparent'
                    }}
                    onClick={(e) => {
                      e.stopPropagation()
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
                      {todayChecked ? '已浇水' : (isJustChecked ? '已浇水' : '浇水')}
                    </Text>
                  </View>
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
                        transform: `scale(${offset.scale})`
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
                      
                      {/* 树冠 */}
                      <Text 
                        style={{
                          fontSize: `${canopySize}px`,
                          lineHeight: 1,
                          transform: isAnimating ? 'scale(1.2)' : 'scale(1)',
                          transition: 'transform 0.4s ease-out',
                          animation: progress >= 100 ? 'fruit-breathe 2s ease-in-out infinite' : 'none'
                        }}
                      >
                        {getTreeEmoji(goal.completedDays, goal.targetDays, goal.seedType)}
                      </Text>
                      
                      {/* 树干 */}
                      {trunkHeight > 0 && (
                        <View
                          style={{
                            width: '5px',
                            height: `${trunkHeight}px`,
                            backgroundColor: '#6D4C41',
                            borderRadius: '2px',
                            marginTop: '-2px'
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
                          borderColor: todayChecked ? '#4CAF50' : 'transparent'
                        }}
                        onClick={(e) => {
                          e.stopPropagation()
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
                          {todayChecked ? '已浇水' : '浇水'}
                        </Text>
                      </View>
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
      </View>

      {/* ========== 底部快捷入口 ========== */}
      <View 
        style={{
          display: 'flex',
          flexDirection: 'row',
          justifyContent: 'space-around',
          marginTop: '12px',
          padding: '12px 16px',
          backgroundColor: 'rgba(253, 248, 240, 0.9)',
          borderRadius: '16px',
          borderWidth: '1px',
          borderColor: 'rgba(139, 195, 74, 0.3)'
        }}
      >
        {/* 种子图鉴 */}
        <View 
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '4px'
          }}
          onClick={() => Taro.switchTab({ url: '/pages/stats/index' })}
        >
          <View 
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              backgroundColor: 'rgba(139, 195, 74, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Text className="text-2xl">📚</Text>
          </View>
          <Text style={{ fontSize: '12px', color: '#5D4037' }}>种子图鉴</Text>
          <Text style={{ fontSize: '10px', color: '#8BC34A' }}>{getUnlockedSeedCount()}/{ALL_SEEDS.length}解锁</Text>
        </View>
        
        {/* 我的时光 */}
        <View 
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '4px'
          }}
          onClick={() => Taro.switchTab({ url: '/pages/stats/index' })}
        >
          <View 
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              backgroundColor: 'rgba(255, 152, 0, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Text className="text-2xl">📊</Text>
          </View>
          <Text style={{ fontSize: '12px', color: '#5D4037' }}>我的时光</Text>
          <Text style={{ fontSize: '10px', color: '#FF9800' }}>{checkedGoalsToday.length}/{activeGoals.length}今日</Text>
        </View>
        
        {/* 领果实 */}
        <View 
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '4px'
          }}
          onClick={() => {
            const matureGoals = goals.filter(g => {
              const progress = g.targetDays > 0 ? (g.completedDays / g.targetDays) * 100 : 0
              return progress >= 100 && g.status !== 'completed'
            })
            if (matureGoals.length > 0) {
              setSelectedGoal(matureGoals[0])
              setShowHarvestAnimation(true)
              setHarvestPhase(0)
              startHarvestAnimation()
            } else {
              Taro.showToast({ title: '还没有成熟的果实哦', icon: 'none' })
            }
          }}
        >
          <View 
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              backgroundColor: 'rgba(255, 215, 0, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Text className="text-2xl">🧺</Text>
          </View>
          <Text style={{ fontSize: '12px', color: '#5D4037' }}>领果实</Text>
          <Text style={{ fontSize: '10px', color: '#FFD700' }}>
            {goals.filter(g => {
              const progress = g.targetDays > 0 ? (g.completedDays / g.targetDays) * 100 : 0
              return progress >= 100 && g.status !== 'completed'
            }).length}颗待收
          </Text>
        </View>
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
                  浇水 💦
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

      {/* ========== AI助手底部弹窗 ========== */}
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
            {/* 头部 */}
            <View style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <View style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Text className="text-2xl">✨</Text>
                <Text style={{ fontSize: '18px', fontWeight: '600', color: '#5D4037' }}>AI园丁助手</Text>
              </View>
              <View onClick={() => setShowAIModal(false)}>
                <Text style={{ fontSize: '20px', color: '#9ca3af' }}>✕</Text>
              </View>
            </View>

            {/* 提示 */}
            <View style={{ backgroundColor: '#f3e8ff', borderRadius: '12px', padding: '12px', marginBottom: '16px' }}>
              <Text style={{ fontSize: '14px', color: '#7c3aed' }}>
                🌱 我是你的果园小助手，可以为你提供今日建议、激励话语，或帮你分析进度~
              </Text>
            </View>

            {/* 快捷功能 */}
            <View style={{ marginBottom: '16px' }}>
              <Text style={{ fontSize: '14px', color: '#6b7280', marginBottom: '8px' }}>快速开始：</Text>
              <View style={{ display: 'flex', flexDirection: 'row', gap: '8px', flexWrap: 'wrap' }}>
                <View 
                  style={{ backgroundColor: '#10b981', borderRadius: '20px', padding: '8px 12px' }}
                  onClick={() => setAiInput('请根据我的打卡情况给出今日的建议')}
                >
                  <Text style={{ fontSize: '13px', color: '#fff' }}>💡 今日建议</Text>
                </View>
                <View 
                  style={{ backgroundColor: '#f59e0b', borderRadius: '20px', padding: '8px 12px' }}
                  onClick={() => setAiInput('请给我一些激励的话语')}
                >
                  <Text style={{ fontSize: '13px', color: '#fff' }}>💪 激励话语</Text>
                </View>
              </View>
            </View>

            {/* 对话历史 */}
            <View style={{ maxHeight: '200px', overflowY: 'auto' }}>
              {aiMessages.map((msg, index) => (
                <View
                  key={index}
                  style={{
                    display: 'flex',
                    flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
                    marginBottom: '12px'
                  }}
                >
                  <View
                    style={{
                      backgroundColor: msg.role === 'user' ? '#4CAF50' : '#f5f5f5',
                      borderRadius: '16px',
                      padding: '12px 16px',
                      maxWidth: '80%'
                    }}
                  >
                    <Text style={{ fontSize: '14px', color: msg.role === 'user' ? '#ffffff' : '#5D4037' }}>
                      {msg.content}
                    </Text>
                  </View>
                </View>
              ))}
            </View>

            {/* 输入框 */}
            <View style={{ display: 'flex', flexDirection: 'row', gap: '12px', alignItems: 'center', marginTop: '16px' }}>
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
                  backgroundColor: '#4CAF50',
                  borderRadius: '24px',
                  padding: '12px 16px'
                }}
                onClick={handleSendAI}
              >
                <Text style={{ color: '#ffffff', fontSize: '14px', fontWeight: '500' }}>发送</Text>
              </View>
            </View>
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
    </View>
  )
}

export default CalendarPage