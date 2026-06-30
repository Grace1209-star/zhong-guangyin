import { View, Text, ScrollView } from '@tarojs/components'
import Taro, { useLoad, useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Network } from '@/network'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Plus, Pencil, Trash2, Target, Sun, Sprout, Sparkles, Send, Lock, Key, BookOpen } from 'lucide-react-taro'
import { PlantGrowth } from '@/components/plant-growth'
import type { FC } from 'react'

// ==================== 种子图鉴系统 ====================

// 种子类型定义
interface SeedType {
  type: string
  name: string
  emoji: string
  rarity: 'basic' | 'advanced' | 'rare' | 'legendary' | 'easter'
  unlockCondition: string
  description: string
}

// 基础种子（默认解锁）
const BASIC_SEEDS: SeedType[] = [
  { type: 'apple', name: '苹果', emoji: '🍎', rarity: 'basic', unlockCondition: '默认解锁', description: '最常见的水果，适合初学者' },
  { type: 'orange', name: '橙子', emoji: '🍊', rarity: 'basic', unlockCondition: '默认解锁', description: '阳光的味道，给你温暖力量' },
  { type: 'lemon', name: '柠檬', emoji: '🍋', rarity: 'basic', unlockCondition: '默认解锁', description: '酸酸甜甜，清新每一天' }
]

// 进阶种子（收获后解锁）
const ADVANCED_SEEDS: SeedType[] = [
  { type: 'grape', name: '葡萄', emoji: '🍇', rarity: 'advanced', unlockCondition: '首次收获果实', description: '一颗颗晶莹剔透，串起你的坚持' },
  { type: 'peach', name: '桃子', emoji: '🍑', rarity: 'advanced', unlockCondition: '收获3颗果实', description: '粉嫩可爱，温柔治愈' },
  { type: 'strawberry', name: '草莓', emoji: '🍓', rarity: 'advanced', unlockCondition: '收获5颗果实', description: '甜蜜小巧，点缀生活' }
]

// 稀有种子（连续打卡解锁）
const RARE_SEEDS: SeedType[] = [
  { type: 'watermelon', name: '西瓜', emoji: '🍉', rarity: 'rare', unlockCondition: '连续打卡21天', description: '夏日的清凉，大块满足' },
  { type: 'cherry', name: '樱桃', emoji: '🍒', rarity: 'rare', unlockCondition: '连续打卡30天', description: '小巧玲珑，珍贵可爱' },
  { type: 'banana', name: '香蕉', emoji: '🍌', rarity: 'rare', unlockCondition: '累计打卡50天', description: '弯弯的微笑，能量满满' }
]

// 传说种子（特殊成就解锁）
const LEGENDARY_SEEDS: SeedType[] = [
  { type: 'pineapple', name: '菠萝', emoji: '🍍', rarity: 'legendary', unlockCondition: '完成10个目标', description: '外表坚强，内心甜蜜' },
  { type: 'coconut', name: '椰子', emoji: '🥥', rarity: 'legendary', unlockCondition: '累计打卡100天', description: '热带风情，清凉解渴' }
]

// 彩蛋种子（特殊方式解锁）
const EASTER_SEEDS: SeedType[] = [
  { type: 'star', name: '星星果', emoji: '⭐', rarity: 'easter', unlockCondition: '连续打卡100天', description: '闪亮的奇迹，象征荣耀' },
  { type: 'rainbow', name: '彩虹果', emoji: '🌈', rarity: 'easter', unlockCondition: '完成21天目标×5', description: '七彩梦幻，极致收藏' }
]

// 所有种子列表
const ALL_SEEDS: SeedType[] = [...BASIC_SEEDS, ...ADVANCED_SEEDS, ...RARE_SEEDS, ...LEGENDARY_SEEDS, ...EASTER_SEEDS]

// 播种时可选择的种子（基础+进阶，共6种）
const PLANTABLE_SEEDS: SeedType[] = [...BASIC_SEEDS, ...ADVANCED_SEEDS]

// 稀有度颜色映射
const RARITY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  basic: { bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-200' },
  advanced: { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-200' },
  rare: { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200' },
  legendary: { bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-200' },
  easter: { bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-200' }
}

// 稀有度标签
const RARITY_LABELS: Record<string, string> = {
  basic: '基础',
  advanced: '进阶',
  rare: '稀有',
  legendary: '传说',
  easter: '彩蛋'
}

// ==================== 解锁状态管理 ====================

interface UnlockState {
  unlockedSeeds: string[]  // 已解锁的种子类型列表
  totalHarvests: number    // 累计收获果实数量
  maxContinuousDays: number // 历史最高连续天数
  totalCheckInDays: number  // 累计打卡天数
  completedGoals: number    // 完成的目标数量
  easterEggSeeds: string[]  // 已获得的彩蛋种子列表
}

// 本地存储key
const UNLOCK_STORAGE_KEY = 'seed_unlock_state'

// 默认解锁状态
const DEFAULT_UNLOCK_STATE: UnlockState = {
  unlockedSeeds: ['apple', 'orange', 'lemon'], // 基础种子默认解锁
  totalHarvests: 0,
  maxContinuousDays: 0,
  totalCheckInDays: 0,
  completedGoals: 0,
  easterEggSeeds: []
}

// 获取解锁状态
const getUnlockState = (): UnlockState => {
  try {
    const stored = Taro.getStorageSync(UNLOCK_STORAGE_KEY)
    if (stored) {
      return { ...DEFAULT_UNLOCK_STATE, ...stored }
    }
    return DEFAULT_UNLOCK_STATE
  } catch (error) {
    console.error('[解锁状态] 读取失败:', error)
    return DEFAULT_UNLOCK_STATE
  }
}

// 保存解锁状态
const saveUnlockState = (state: UnlockState) => {
  try {
    Taro.setStorageSync(UNLOCK_STORAGE_KEY, state)
    console.log('[解锁状态] 保存成功:', state)
  } catch (error) {
    console.error('[解锁状态] 保存失败:', error)
  }
}

// 检查种子是否解锁
const isSeedUnlocked = (seedType: string, state: UnlockState): boolean => {
  return state.unlockedSeeds.includes(seedType) || state.easterEggSeeds.includes(seedType)
}

// 检查种子解锁条件
const checkUnlockCondition = (seed: SeedType, state: UnlockState): { canUnlock: boolean; progress: string } => {
  const condition = seed.unlockCondition
  
  if (condition === '默认解锁') {
    return { canUnlock: true, progress: '已解锁' }
  }
  
  if (condition.includes('首次收获')) {
    return { 
      canUnlock: state.totalHarvests >= 1, 
      progress: `${state.totalHarvests}/1 次收获` 
    }
  }
  
  if (condition.includes('收获') && condition.includes('颗果实')) {
    const match = condition.match(/收获(\d+)颗果实/)
    const required = match ? parseInt(match[1]) : 0
    return { 
      canUnlock: state.totalHarvests >= required, 
      progress: `${state.totalHarvests}/${required} 次收获` 
    }
  }
  
  if (condition.includes('连续打卡')) {
    const match = condition.match(/连续打卡(\d+)天/)
    const required = match ? parseInt(match[1]) : 0
    return { 
      canUnlock: state.maxContinuousDays >= required, 
      progress: `${state.maxContinuousDays}/${required} 天连续` 
    }
  }
  
  if (condition.includes('累计打卡')) {
    const match = condition.match(/累计打卡(\d+)天/)
    const required = match ? parseInt(match[1]) : 0
    return { 
      canUnlock: state.totalCheckInDays >= required, 
      progress: `${state.totalCheckInDays}/${required} 天累计` 
    }
  }
  
  if (condition.includes('完成') && condition.includes('个目标')) {
    const match = condition.match(/完成(\d+)个目标/)
    const required = match ? parseInt(match[1]) : 0
    return { 
      canUnlock: state.completedGoals >= required, 
      progress: `${state.completedGoals}/${required} 个目标` 
    }
  }
  
  // 彩蛋种子特殊条件
  if (condition.includes('完成21天目标×5')) {
    return { 
      canUnlock: state.completedGoals >= 5 && state.totalHarvests >= 5, 
      progress: `${state.completedGoals}/5 目标 & ${state.totalHarvests}/5 收获` 
    }
  }
  
  return { canUnlock: false, progress: condition }
}

// ==================== Goal 接口 ====================

interface Goal {
  id: number
  name: string
  description: string
  category: string
  seedType: string
  difficulty: string
  completedDays: number
  streakDays: number
  targetDays: number
  status: string
  createdAt: string
}

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

const PLACEHOLDER_EXAMPLES = [
  '比如：每天喝8杯水',
  '比如：睡前不看手机',
  '比如：每天对镜子笑一下',
  '比如：每天读书30分钟'
]

// ==================== 播种页面组件 ====================

const GoalsPage: FC = () => {
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null)
  const [randomPlaceholder, setRandomPlaceholder] = useState('')
  const [customDaysDialogOpen, setCustomDaysDialogOpen] = useState(false)
  
  // 图鉴弹窗
  const [seedBookOpen, setSeedBookOpen] = useState(false)
  const [unlockState, setUnlockState] = useState<UnlockState>(DEFAULT_UNLOCK_STATE)
  
  // 表单数据
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('学习')
  const [seedType, setSeedType] = useState('apple')
  const [targetDays, setTargetDays] = useState('21')
  const [customDays, setCustomDays] = useState('30')
  const [difficulty, setDifficulty] = useState('medium')
  const [submitting, setSubmitting] = useState(false)

  // 园丁AI对话状态
  const [gardenerDialogOpen, setGardenerDialogOpen] = useState(false)
  const [gardenerMessages, setGardenerMessages] = useState<ChatMessage[]>([])
  const [gardenerInput, setGardenerInput] = useState('')
  const [gardenerLoading, setGardenerLoading] = useState(false)
  const [sessionId] = useState(() => `session_${Date.now()}`)

  const categories = ['学习', '健身', '阅读', '工作', '生活', '其他']
  
  const periodOptions = ['7天', '14天', '21天', '自定义']
  
  const difficultyOptions = [
    { value: 'easy', label: '轻松', emoji: '😊' },
    { value: 'medium', label: '适中', emoji: '💪' },
    { value: 'hard', label: '有挑战', emoji: '🔥' }
  ]

  useLoad(() => {
    console.log('目标页面加载')
    const randomIndex = Math.floor(Math.random() * PLACEHOLDER_EXAMPLES.length)
    setRandomPlaceholder(PLACEHOLDER_EXAMPLES[randomIndex])
  })

  useDidShow(() => {
    loadGoals()
    loadUnlockState()
    const randomIndex = Math.floor(Math.random() * PLACEHOLDER_EXAMPLES.length)
    setRandomPlaceholder(PLACEHOLDER_EXAMPLES[randomIndex])
  })

  // 加载解锁状态
  const loadUnlockState = () => {
    const state = getUnlockState()
    setUnlockState(state)
  }

  const loadGoals = async () => {
    setLoading(true)
    try {
      const res = await Network.request({
        url: '/api/goals',
        method: 'GET'
      })
      console.log('目标列表:', res.data)
      
      if (res.data?.code === 200) {
        setGoals(res.data.data || [])
        
        // 根据目标数据更新解锁状态
        const goalsData = res.data.data || []
        const state = getUnlockState()
        
        // 计算统计数据
        const completedGoals = goalsData.filter(g => g.status === 'completed').length
        const totalCheckInDays = goalsData.reduce((sum, g) => sum + (g.completedDays || 0), 0)
        const maxContinuousDays = Math.max(...goalsData.map(g => g.streakDays || 0), state.maxContinuousDays)
        
        // 更新状态
        const newState = {
          ...state,
          completedGoals,
          totalCheckInDays,
          maxContinuousDays
        }
        
        // 检查是否可以解锁新种子
        const newUnlocks: string[] = []
        ALL_SEEDS.forEach(seed => {
          if (!isSeedUnlocked(seed.type, state)) {
            const { canUnlock } = checkUnlockCondition(seed, newState)
            if (canUnlock) {
              newUnlocks.push(seed.type)
            }
          }
        })
        
        if (newUnlocks.length > 0) {
          newState.unlockedSeeds = [...state.unlockedSeeds, ...newUnlocks]
          console.log('[解锁] 新解锁种子:', newUnlocks)
          
          // 显示解锁提示
          const unlockedSeedNames = newUnlocks.map(type => {
            const seed = ALL_SEEDS.find(s => s.type === type)
            return seed ? `${seed.emoji}${seed.name}` : type
          }).join('、')
          
          Taro.showToast({
            title: `解锁新种子：${unlockedSeedNames}！`,
            icon: 'none',
            duration: 2000
          })
        }
        
        saveUnlockState(newState)
        setUnlockState(newState)
      }
    } catch (error) {
      console.error('加载目标失败:', error)
    } finally {
      setLoading(false)
    }
  }

  // 园丁AI对话功能
  const startGardenerChat = async () => {
    if (!name.trim()) {
      Taro.showToast({ title: '先输入一个目标想法吧', icon: 'none' })
      return
    }
    
    setGardenerDialogOpen(true)
    setGardenerMessages([])
    setGardenerInput('')
    
    await sendGardenerMessage(name.trim(), true)
  }

  const sendGardenerMessage = async (message: string, isFirstMessage = false) => {
    if (!message.trim() || gardenerLoading) return
    
    const userMessage = message.trim()
    setGardenerMessages(prev => [...prev, { role: 'user', content: userMessage }])
    setGardenerInput('')
    setGardenerLoading(true)
    
    try {
      console.log('[园丁AI] 发送消息:', userMessage, 'sessionId:', sessionId)
      
      const res = await Network.request({
        url: '/api/ai/gardener-chat',
        method: 'POST',
        data: {
          message: userMessage,
          sessionId,
          isFirstMessage,
          history: gardenerMessages
        }
      })
      
      console.log('[园丁AI] 响应:', res.data)
      
      if (res.data?.code === 200) {
        const { reply, optimizedGoal, isComplete } = res.data.data
        
        setGardenerMessages(prev => [...prev, { 
          role: 'assistant', 
          content: reply
        }])
        
        if (isComplete && optimizedGoal) {
          setTimeout(() => {
            setGardenerMessages(prev => [...prev, {
              role: 'assistant',
              content: `✨ 优化后的目标：\n「${optimizedGoal}」\n\n点击下方按钮使用这个目标吧！`
            }])
          }, 500)
        }
      }
    } catch (error) {
      console.error('[园丁AI] 对话失败:', error)
      setGardenerMessages(prev => [...prev, {
        role: 'assistant',
        content: '抱歉，小园丁遇到了一些问题，请稍后再试 🌱'
      }])
    } finally {
      setGardenerLoading(false)
    }
  }

  const useOptimizedGoal = () => {
    const lastAIMessage = gardenerMessages.filter(m => m.role === 'assistant').pop()
    if (lastAIMessage) {
      const match = lastAIMessage.content.match(/「([^」]+)」/)
      if (match) {
        setName(match[1])
      }
    }
    setGardenerDialogOpen(false)
    setGardenerMessages([])
    Taro.showToast({ title: '目标已填入，继续选择种子吧 🌱', icon: 'none' })
  }

  const handleSubmit = async () => {
    if (!name.trim()) {
      Taro.showToast({ title: '给种子取个名字吧', icon: 'none' })
      return
    }
    
    // 检查种子是否解锁
    if (!isSeedUnlocked(seedType, unlockState)) {
      const seed = ALL_SEEDS.find(s => s.type === seedType)
      Taro.showToast({ 
        title: `${seed?.emoji}${seed?.name}尚未解锁`, 
        icon: 'none' 
      })
      return
    }
    
    if (!targetDays || parseInt(targetDays) < 1) {
      Taro.showToast({ title: '请输入有效的目标天数', icon: 'none' })
      return
    }
    
    setSubmitting(true)
    try {
      if (editingGoal) {
        const res = await Network.request({
          url: `/api/goals/${editingGoal.id}`,
          method: 'PUT',
          data: {
            name,
            description,
            category,
            seedType,
            difficulty,
            targetDays: parseInt(targetDays)
          }
        })
        if (res.data?.code === 200) {
          Taro.showToast({ title: '更新成功', icon: 'success' })
          setDialogOpen(false)
          setEditingGoal(null)
          resetForm()
          loadGoals()
        }
      } else {
        const res = await Network.request({
          url: '/api/goals',
          method: 'POST',
          data: {
            name,
            description,
            category,
            seedType,
            difficulty,
            targetDays: parseInt(targetDays)
          }
        })
        if (res.data?.code === 200) {
          setDialogOpen(false)
          resetForm()
          Taro.showToast({
            title: '种子已播下，明天开始浇水吧 🌱',
            icon: 'none',
            duration: 1500
          })
          setTimeout(() => {
            Taro.switchTab({ url: '/pages/calendar/index' })
          }, 1500)
        }
      }
    } catch (error) {
      console.error('操作失败:', error)
      Taro.showToast({ title: '操作失败', icon: 'error' })
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: number) => {
    const result = await Taro.showModal({
      title: '确认删除',
      content: '确定要放弃这个目标吗？'
    })
    if (result.confirm) {
      try {
        const res = await Network.request({
          url: `/api/goals/${id}`,
          method: 'DELETE'
        })
        if (res.data?.code === 200) {
          Taro.showToast({ title: '已删除', icon: 'success' })
          loadGoals()
        }
      } catch (error) {
        console.error('删除失败:', error)
      }
    }
  }

  const handleEdit = (goal: Goal) => {
    setEditingGoal(goal)
    setName(goal.name)
    setDescription(goal.description || '')
    setCategory(goal.category)
    setSeedType(goal.seedType || 'apple')
    setDifficulty(goal.difficulty || 'medium')
    setTargetDays(String(goal.targetDays || 21))
    setDialogOpen(true)
  }

  const resetForm = () => {
    setName('')
    setDescription('')
    setCategory('学习')
    setSeedType('apple')
    setDifficulty('medium')
    setTargetDays('21')
  }

  const getProgressPercent = (goal: Goal) => {
    if (!goal.targetDays || goal.targetDays === 0) return 0
    return Math.min(Math.round((goal.completedDays / goal.targetDays) * 100), 100)
  }

  const getGrowthStageDesc = (percent: number) => {
    if (percent === 100) return '已成熟！果实已存入藏品柜'
    if (percent >= 81) return '青涩果实，等待成熟'
    if (percent >= 61) return '满树繁花，即将结果'
    if (percent >= 41) return '枝繁叶茂，已成大树'
    if (percent >= 21) return '小树苗长高，茁壮成长'
    if (percent >= 1) return '破土而出，嫩芽初生'
    return '种子埋土，等待发芽'
  }

  const getSelectedPeriodOption = () => {
    const days = parseInt(targetDays)
    if (days === 7) return '7天'
    if (days === 14) return '14天'
    if (days === 21) return '21天'
    return '自定义'
  }

  const handlePeriodSelect = (option: string) => {
    if (option === '7天') {
      setTargetDays('7')
    } else if (option === '14天') {
      setTargetDays('14')
    } else if (option === '21天') {
      setTargetDays('21')
    } else if (option === '自定义') {
      setCustomDaysDialogOpen(true)
    }
  }

  const handleCustomDaysConfirm = () => {
    const days = parseInt(customDays)
    if (days < 3 || days > 100) {
      Taro.showToast({ title: '请输入3-100之间的天数', icon: 'none' })
      return
    }
    setTargetDays(customDays)
    setCustomDaysDialogOpen(false)
  }

  if (loading) {
    return (
      <View className="min-h-screen bg-slate-50 p-4">
        <Skeleton className="h-8 w-32 mb-6" />
        <Skeleton className="h-24 w-full mb-4" />
        <Skeleton className="h-24 w-full" />
      </View>
    )
  }

  return (
    <ScrollView scrollY className="min-h-screen bg-slate-50 p-4 pb-24">
      {/* 标题 */}
      <View className="flex items-center justify-between mb-6">
        <View>
          <Text className="block text-2xl font-semibold text-slate-800">
            播种新目标 🌱
          </Text>
          <Text className="block text-sm text-slate-500 mt-1">
            种下一颗种子，等它长大
          </Text>
        </View>
        
        {/* 创建按钮 */}
        <Dialog open={dialogOpen} onOpenChange={(open) => {
          setDialogOpen(open)
          if (!open) {
            setEditingGoal(null)
            resetForm()
          }
        }}
        >
          <DialogTrigger asChild>
            <Button size="sm" className="bg-emerald-500 text-white">
              <Plus size={16} color="#fff" />
              <Text className="ml-1">播种</Text>
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[80vh]">
            <DialogHeader>
              <DialogTitle className="text-lg">
                {editingGoal ? '修改种子盆' : '播种新种子'}
              </DialogTitle>
            </DialogHeader>
            
            {/* 播种弹窗内容 - 可滚动 */}
            <ScrollView scrollY className="mt-4 pr-1" style={{ maxHeight: '60vh' }}>
              <View className="space-y-4 pr-2">
                {/* 习惯名称 */}
                <View>
                  <Text className="text-sm text-slate-600 mb-1">习惯名称</Text>
                  <View className="bg-slate-50 rounded-xl px-4 py-3">
                    <Input
                      className="w-full bg-transparent"
                      placeholder={randomPlaceholder}
                      value={name}
                      maxlength={50}
                      onInput={(e) => setName(e.detail.value.slice(0, 50))}
                    />
                  </View>
                  <View className="flex items-center justify-between mt-2">
                    <Text className={`text-xs ${name.length >= 50 ? 'text-orange-500' : 'text-slate-400'}`}>
                      {name.length}/50 字
                    </Text>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-emerald-200 text-emerald-600"
                      onClick={startGardenerChat}
                      disabled={!name.trim()}
                    >
                      <Sparkles size={14} color="#059669" />
                      <Text className="ml-1 text-xs">让园丁AI帮我优化</Text>
                    </Button>
                  </View>
                </View>
                
                {/* 种子类型选择器 - 可横向滚动 */}
                <View>
                  <View className="flex items-center justify-between mb-2">
                    <Text className="text-sm text-slate-600">选择一颗种子</Text>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-xs"
                      onClick={() => setSeedBookOpen(true)}
                    >
                      <BookOpen size={14} color="#64748b" />
                      <Text className="ml-1">图鉴</Text>
                    </Button>
                  </View>
                  <ScrollView 
                    scrollX 
                    className="whitespace-nowrap pb-2 -mx-1 px-1"
                    style={{ width: '100%' }}
                  >
                    <View className="flex flex-row gap-3 inline-flex">
                      {PLANTABLE_SEEDS.map((seed) => {
                        const unlocked = isSeedUnlocked(seed.type, unlockState)
                        const { progress } = checkUnlockCondition(seed, unlockState)
                        const colors = RARITY_COLORS[seed.rarity]
                        
                        return (
                          <View
                            key={seed.type}
                            className={`flex-shrink-0 flex flex-col items-center justify-center px-3 py-2 rounded-xl transition-all relative ${
                              seedType === seed.type && unlocked
                                ? 'border-2 border-emerald-500 bg-emerald-50'
                                : unlocked
                                  ? `${colors.bg} ${colors.border} border`
                                  : 'bg-slate-100 border border-slate-200 opacity-60'
                            }`}
                            style={{ minWidth: '64px' }}
                            onClick={() => {
                              if (unlocked) {
                                setSeedType(seed.type)
                              } else {
                                Taro.showToast({
                                  title: `${seed.emoji}${seed.name}: ${progress}`,
                                  icon: 'none',
                                  duration: 1500
                                })
                              }
                            }}
                          >
                            {/* 彩蛋种子角标 */}
                            {seed.rarity === 'easter' && unlocked && (
                              <View className="absolute -top-1 -right-1">
                                <Text className="text-xs">🌟</Text>
                              </View>
                            )}
                            {unlocked ? (
                              <Text className="text-xl">{seed.emoji}</Text>
                            ) : (
                              <View className="flex items-center justify-center">
                                <Lock size={18} color="#94a3b8" />
                              </View>
                            )}
                            <Text 
                              className={`text-xs mt-1 ${
                                seedType === seed.type && unlocked 
                                  ? 'text-emerald-600 font-medium' 
                                  : unlocked 
                                    ? colors.text 
                                    : 'text-slate-400'
                              }`}
                            >
                              {seed.name}
                            </Text>
                            {/* 稀有度标签 */}
                            {seed.rarity !== 'basic' && unlocked && (
                              <Badge 
                                className={`text-xs mt-1 px-1 ${colors.bg} ${colors.text}`}
                              >
                                {RARITY_LABELS[seed.rarity]}
                              </Badge>
                            )}
                          </View>
                        )
                      })}
                    </View>
                  </ScrollView>
                </View>
                
                {/* 目标周期 */}
                <View>
                  <Text className="text-sm text-slate-600 mb-2">坚持多少天？</Text>
                  <View className="flex flex-row gap-2">
                    {periodOptions.map((option) => (
                      <View
                        key={option}
                        className={`flex-1 flex items-center justify-center py-2 rounded-xl ${
                          getSelectedPeriodOption() === option
                            ? 'bg-emerald-500'
                            : 'bg-slate-100'
                        }`}
                        onClick={() => handlePeriodSelect(option)}
                      >
                        <Text
                          className={`font-medium ${
                            getSelectedPeriodOption() === option
                              ? 'text-white'
                              : 'text-slate-600'
                          }`}
                        >
                          {option === '自定义' && getSelectedPeriodOption() === '自定义'
                            ? `${targetDays}天`
                            : option}
                        </Text>
                      </View>
                    ))}
                  </View>
                  <Text className="text-xs text-slate-400 mt-2">
                    建议：21天养成习惯，45天巩固，100天终身受益
                  </Text>
                </View>
                
                {/* 难度自评 */}
                <View>
                  <Text className="text-sm text-slate-600 mb-2">这次挑战难度如何？</Text>
                  <View className="flex flex-row gap-2">
                    {difficultyOptions.map((option) => (
                      <View
                        key={option.value}
                        className={`flex-1 flex flex-col items-center justify-center py-2 rounded-xl ${
                          difficulty === option.value
                            ? 'bg-emerald-500'
                            : 'bg-slate-100'
                        }`}
                        onClick={() => setDifficulty(option.value)}
                      >
                        <Text className="text-lg">{option.emoji}</Text>
                        <Text
                          className={`text-xs font-medium ${
                            difficulty === option.value
                              ? 'text-white'
                              : 'text-slate-600'
                          }`}
                        >
                          {option.label}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
                
                {/* 描述 */}
                <View>
                  <Text className="text-sm text-slate-600 mb-1">详细描述（可选）</Text>
                  <View className="bg-slate-50 rounded-xl px-4 py-3">
                    <Input
                      className="w-full bg-transparent"
                      placeholder="描述你的目标..."
                      value={description}
                      onInput={(e) => setDescription(e.detail.value)}
                    />
                  </View>
                </View>
                
                {/* 分类 */}
                <View>
                  <Text className="text-sm text-slate-600 mb-1">分类</Text>
                  <View className="flex flex-wrap gap-2">
                    {categories.map((cat) => (
                      <Button
                        key={cat}
                        size="sm"
                        variant={category === cat ? 'default' : 'outline'}
                        onClick={() => setCategory(cat)}
                      >
                        <Text>{cat}</Text>
                      </Button>
                    ))}
                  </View>
                </View>
                
                {/* 提交 */}
                <Button
                  className="w-full bg-emerald-500 text-white mt-4"
                  disabled={submitting}
                  onClick={handleSubmit}
                >
                  <Text className="font-medium">
                    {submitting ? '处理中...' : editingGoal ? '保存修改' : '🌱 播下种子'}
                  </Text>
                </Button>
              </View>
            </ScrollView>
          </DialogContent>
        </Dialog>
      </View>

      {/* 自定义天数弹窗 */}
      <Dialog open={customDaysDialogOpen} onOpenChange={setCustomDaysDialogOpen}>
        <DialogContent className="max-w-xs">
          <DialogHeader>
            <DialogTitle>自定义天数</DialogTitle>
          </DialogHeader>
          <View className="mt-4">
            <Text className="text-sm text-slate-600 mb-2">请输入目标天数（3-100天）</Text>
            <View className="bg-slate-50 rounded-xl px-4 py-3">
              <Input
                className="w-full bg-transparent text-center"
                type="number"
                value={customDays}
                onInput={(e) => setCustomDays(e.detail.value)}
              />
            </View>
            <View className="flex gap-2 mt-4">
              <Button
                className="flex-1 bg-slate-100 text-slate-600"
                onClick={() => setCustomDaysDialogOpen(false)}
              >
                <Text>取消</Text>
              </Button>
              <Button
                className="flex-1 bg-emerald-500 text-white"
                onClick={handleCustomDaysConfirm}
              >
                <Text>确认</Text>
              </Button>
            </View>
          </View>
        </DialogContent>
      </Dialog>

      {/* 园丁AI对话弹窗 */}
      <Dialog open={gardenerDialogOpen} onOpenChange={setGardenerDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Text className="text-lg">🌱 园丁AI</Text>
            </DialogTitle>
          </DialogHeader>
          
          <View className="mt-4">
            <ScrollView 
              scrollY 
              className="bg-slate-50 rounded-xl p-3 mb-4"
              style={{ height: '280px' }}
            >
              {gardenerMessages.length === 0 && !gardenerLoading ? (
                <View className="flex flex-col items-center justify-center h-full">
                  <Text className="text-3xl mb-2">🌱</Text>
                  <Text className="text-sm text-slate-500">小园丁正在思考...</Text>
                </View>
              ) : (
                <View className="space-y-3">
                  {gardenerMessages.map((msg, index) => (
                    <View 
                      key={index} 
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <View 
                        className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                          msg.role === 'user' 
                            ? 'bg-emerald-500 text-white' 
                            : 'bg-white border border-slate-200'
                        }`}
                      >
                        {msg.role === 'assistant' && (
                          <Text className="block text-xs text-emerald-600 mb-1 font-medium">
                            🌱 园丁AI：
                          </Text>
                        )}
                        <Text
                          className={`block text-sm leading-relaxed ${
                            msg.role === 'user' ? 'text-white' : 'text-slate-700'
                          }`}
                        >
                          {msg.content}
                        </Text>
                      </View>
                    </View>
                  ))}
                  
                  {gardenerLoading && (
                    <View className="flex justify-start">
                      <View className="bg-white border border-slate-200 rounded-2xl px-4 py-3">
                        <Text className="block text-xs text-emerald-600 mb-1 font-medium">
                          🌱 园丁AI：
                        </Text>
                        <Text className="block text-sm text-slate-400">
                          正在思考中...
                        </Text>
                      </View>
                    </View>
                  )}
                </View>
              )}
            </ScrollView>
            
            <View className="flex flex-row gap-2">
              <View className="flex-1 bg-slate-50 rounded-xl px-3 py-2">
                <Input
                  className="w-full bg-transparent"
                  placeholder="回复小园丁..."
                  value={gardenerInput}
                  onInput={(e) => setGardenerInput(e.detail.value)}
                  disabled={gardenerLoading}
                />
              </View>
              <Button
                size="sm"
                className="bg-emerald-500 text-white rounded-xl px-4"
                disabled={!gardenerInput.trim() || gardenerLoading}
                onClick={() => sendGardenerMessage(gardenerInput)}
              >
                <Send size={16} color="#fff" />
              </Button>
            </View>
            
            {gardenerMessages.some(m => m.role === 'assistant' && m.content.includes('优化后的目标')) && (
              <Button
                className="w-full mt-4 bg-amber-500 text-white"
                onClick={useOptimizedGoal}
              >
                <Text className="font-medium">✨ 使用这个目标</Text>
              </Button>
            )}
          </View>
        </DialogContent>
      </Dialog>

      {/* 种子图鉴弹窗 */}
      <Dialog open={seedBookOpen} onOpenChange={setSeedBookOpen}>
        <DialogContent className="max-w-md max-h-[85vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookOpen size={20} color="#059669" />
              <Text className="text-lg">种子图鉴</Text>
            </DialogTitle>
          </DialogHeader>
          
          <ScrollView scrollY className="mt-4" style={{ maxHeight: '70vh' }}>
            <View className="space-y-4 pr-2">
              {/* 解锁进度统计 */}
              <Card className="bg-gradient-to-r from-emerald-50 to-blue-50">
                <CardContent className="p-3">
                  <View className="flex items-center justify-around">
                    <View className="text-center">
                      <Key size={20} color="#059669" />
                      <Text className="block text-lg font-bold text-emerald-600 mt-1">
                        {unlockState.unlockedSeeds.length + unlockState.easterEggSeeds.length}/{ALL_SEEDS.length}
                      </Text>
                      <Text className="text-xs text-slate-500">已解锁</Text>
                    </View>
                    <View className="text-center">
                      <Sun size={20} color="#f59e0b" />
                      <Text className="block text-lg font-bold text-orange-500 mt-1">
                        {unlockState.totalHarvests}
                      </Text>
                      <Text className="text-xs text-slate-500">收获次数</Text>
                    </View>
                    <View className="text-center">
                      <Target size={20} color="#3b82f6" />
                      <Text className="block text-lg font-bold text-blue-600 mt-1">
                        {unlockState.completedGoals}
                      </Text>
                      <Text className="text-xs text-slate-500">完成目标</Text>
                    </View>
                  </View>
                </CardContent>
              </Card>
              
              {/* 基础种子 */}
              <View>
                <View className="flex items-center gap-2 mb-2">
                  <Badge className="bg-slate-100 text-slate-600">基础</Badge>
                  <Text className="text-xs text-slate-500">默认解锁</Text>
                </View>
                <View className="flex flex-row gap-2">
                  {BASIC_SEEDS.map(seed => (
                    <View key={seed.type} className="flex-1 bg-slate-50 rounded-xl p-3 text-center">
                      <Text className="text-2xl">{seed.emoji}</Text>
                      <Text className="block text-sm font-medium text-slate-700 mt-1">{seed.name}</Text>
                      <Text className="text-xs text-slate-500 mt-1">{seed.description}</Text>
                    </View>
                  ))}
                </View>
              </View>
              
              {/* 进阶种子 */}
              <View>
                <View className="flex items-center gap-2 mb-2">
                  <Badge className="bg-emerald-50 text-emerald-600">进阶</Badge>
                  <Text className="text-xs text-slate-500">收获后解锁</Text>
                </View>
                <View className="flex flex-row gap-2">
                  {ADVANCED_SEEDS.map(seed => {
                    const unlocked = isSeedUnlocked(seed.type, unlockState)
                    const { progress } = checkUnlockCondition(seed, unlockState)
                    return (
                      <View 
                        key={seed.type} 
                        className={`flex-1 rounded-xl p-3 text-center ${
                          unlocked ? 'bg-emerald-50' : 'bg-slate-100 opacity-70'
                        }`}
                      >
                        {unlocked ? (
                          <Text className="text-2xl">{seed.emoji}</Text>
                        ) : (
                          <View className="flex justify-center">
                            <Lock size={24} color="#94a3b8" />
                          </View>
                        )}
                        <Text className={`block text-sm font-medium mt-1 ${unlocked ? 'text-emerald-700' : 'text-slate-500'}`}>
                          {seed.name}
                        </Text>
                        <Text className="text-xs text-slate-500 mt-1">
                          {unlocked ? seed.description : progress}
                        </Text>
                      </View>
                    )
                  })}
                </View>
              </View>
              
              {/* 稀有种子 */}
              <View>
                <View className="flex items-center gap-2 mb-2">
                  <Badge className="bg-blue-50 text-blue-600">稀有</Badge>
                  <Text className="text-xs text-slate-500">连续打卡解锁</Text>
                </View>
                <View className="flex flex-row gap-2">
                  {RARE_SEEDS.map(seed => {
                    const unlocked = isSeedUnlocked(seed.type, unlockState)
                    const { progress } = checkUnlockCondition(seed, unlockState)
                    return (
                      <View 
                        key={seed.type} 
                        className={`flex-1 rounded-xl p-3 text-center ${
                          unlocked ? 'bg-blue-50' : 'bg-slate-100 opacity-70'
                        }`}
                      >
                        {unlocked ? (
                          <Text className="text-2xl">{seed.emoji}</Text>
                        ) : (
                          <View className="flex justify-center">
                            <Lock size={24} color="#94a3b8" />
                          </View>
                        )}
                        <Text className={`block text-sm font-medium mt-1 ${unlocked ? 'text-blue-700' : 'text-slate-500'}`}>
                          {seed.name}
                        </Text>
                        <Text className="text-xs text-slate-500 mt-1">
                          {unlocked ? seed.description : progress}
                        </Text>
                      </View>
                    )
                  })}
                </View>
              </View>
              
              {/* 传说种子 */}
              <View>
                <View className="flex items-center gap-2 mb-2">
                  <Badge className="bg-amber-50 text-amber-600">传说</Badge>
                  <Text className="text-xs text-slate-500">特殊成就解锁</Text>
                </View>
                <View className="flex flex-row gap-2">
                  {LEGENDARY_SEEDS.map(seed => {
                    const unlocked = isSeedUnlocked(seed.type, unlockState)
                    const { progress } = checkUnlockCondition(seed, unlockState)
                    return (
                      <View 
                        key={seed.type} 
                        className={`flex-1 rounded-xl p-3 text-center ${
                          unlocked ? 'bg-amber-50' : 'bg-slate-100 opacity-70'
                        }`}
                      >
                        {unlocked ? (
                          <Text className="text-2xl">{seed.emoji}</Text>
                        ) : (
                          <View className="flex justify-center">
                            <Lock size={24} color="#94a3b8" />
                          </View>
                        )}
                        <Text className={`block text-sm font-medium mt-1 ${unlocked ? 'text-amber-700' : 'text-slate-500'}`}>
                          {seed.name}
                        </Text>
                        <Text className="text-xs text-slate-500 mt-1">
                          {unlocked ? seed.description : progress}
                        </Text>
                      </View>
                    )
                  })}
                </View>
              </View>
              
              {/* 彩蛋种子 */}
              <View>
                <View className="flex items-center gap-2 mb-2">
                  <Badge className="bg-purple-50 text-purple-600">彩蛋</Badge>
                  <Text className="text-xs text-slate-500">隐藏惊喜</Text>
                </View>
                <View className="flex flex-row gap-2">
                  {EASTER_SEEDS.map(seed => {
                    const unlocked = isSeedUnlocked(seed.type, unlockState)
                    const { progress } = checkUnlockCondition(seed, unlockState)
                    return (
                      <View 
                        key={seed.type} 
                        className={`flex-1 rounded-xl p-3 text-center ${
                          unlocked ? 'bg-purple-50' : 'bg-slate-100 opacity-70'
                        }`}
                      >
                        {unlocked ? (
                          <Text className="text-2xl">{seed.emoji}</Text>
                        ) : (
                          <View className="flex justify-center">
                            <Lock size={24} color="#94a3b8" />
                          </View>
                        )}
                        <Text className={`block text-sm font-medium mt-1 ${unlocked ? 'text-purple-700' : 'text-slate-500'}`}>
                          {unlocked ? seed.name : '???'}
                        </Text>
                        <Text className="text-xs text-slate-500 mt-1">
                          {unlocked ? seed.description : progress}
                        </Text>
                      </View>
                    )
                  })}
                </View>
              </View>
            </View>
          </ScrollView>
        </DialogContent>
      </Dialog>

      {/* 统计卡片 */}
      <Card className="mb-4 bg-gradient-to-r from-emerald-50 to-blue-50">
        <CardContent className="p-4">
          <View className="flex items-center justify-around">
            <View className="text-center">
              <Target size={24} color="#10b981" />
              <Text className="block text-xl font-bold text-emerald-600 mt-1">
                {goals.length}
              </Text>
              <Text className="text-xs text-slate-500">播种数量</Text>
            </View>
            <View className="text-center">
              <Sun size={24} color="#f59e0b" />
              <Text className="block text-xl font-bold text-orange-500 mt-1">
                {Math.max(...goals.map(g => g.streakDays || 0), 0)}
              </Text>
              <Text className="text-xs text-slate-500">最长连续</Text>
            </View>
            <View className="text-center">
              <Sprout size={24} color="#059669" />
              <Text className="block text-xl font-bold text-emerald-600 mt-1">
                {goals.reduce((sum, g) => sum + (g.completedDays || 0), 0)}
              </Text>
              <Text className="text-xs text-slate-500">累计天数</Text>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 目标列表 */}
      {goals.length === 0 ? (
        <Card>
          <CardContent className="p-8">
            <View className="text-center">
              <Text className="text-5xl mb-4">🌱</Text>
              <Text className="text-slate-600 font-medium">你的果园还是空的</Text>
              <Text className="text-slate-400 text-sm mt-2">
                播下第一颗种子，开启你的养成之旅
              </Text>
            </View>
          </CardContent>
        </Card>
      ) : (
        <View className="space-y-4">
          {goals.map((goal) => {
            const progressPercent = getProgressPercent(goal)
            const stageDesc = getGrowthStageDesc(progressPercent)
            
            return (
              <Card key={goal.id} className="overflow-hidden">
                <CardContent className="p-4">
                  <View className="flex items-center gap-4 mb-4">
                    <View className="flex-1">
                      <PlantGrowth
                        seedType={goal.seedType || 'apple'}
                        completedDays={goal.completedDays}
                        targetDays={goal.targetDays}
                        streakDays={goal.streakDays}
                      />
                    </View>
                    <View className="flex gap-2">
                      <Button size="sm" variant="ghost" onClick={() => handleEdit(goal)}>
                        <Pencil size={16} color="#64748b" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handleDelete(goal.id)}>
                        <Trash2 size={16} color="#ef4444" />
                      </Button>
                    </View>
                  </View>
                  
                  <View className="flex items-center gap-2 mb-2">
                    <Badge variant="outline" className="text-xs">{goal.category}</Badge>
                    <Text className="text-slate-800 font-medium">{goal.name}</Text>
                  </View>
                  
                  <View className="mb-3">
                    <View className="flex items-center justify-between mb-1">
                      <Text className="text-xs text-slate-500">
                        {goal.completedDays}/{goal.targetDays} 天
                      </Text>
                      <Text className="text-xs text-emerald-600 font-medium">
                        {progressPercent}%
                      </Text>
                    </View>
                    <View className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <View
                        style={{ width: `${progressPercent}%`, backgroundColor: '#10b981' }}
                        className="h-full rounded-full"
                      />
                    </View>
                  </View>
                  
                  <View className="flex items-center gap-4 mb-2">
                    <View className="flex items-center gap-1">
                      <Sun size={14} color={goal.streakDays > 0 ? '#f59e0b' : '#94a3b8'} />
                      <Text className="text-xs text-slate-500">
                        ☀️ 阳光 {goal.streakDays} 天
                      </Text>
                    </View>
                    <View className="flex items-center gap-1">
                      <Sprout size={14} color="#10b981" />
                      <Text className="text-xs text-slate-500">
                        🌱 累计 {goal.completedDays} 天
                      </Text>
                    </View>
                  </View>
                  
                  <View className="bg-slate-50 rounded-lg px-3 py-2">
                    <Text className="text-xs text-slate-600">{stageDesc}</Text>
                  </View>
                  
                  {goal.status === 'completed' && (
                    <View className="mt-3 flex items-center gap-2 bg-amber-50 px-3 py-2 rounded-lg">
                      <Text className="text-xl">🎉</Text>
                      <View className="flex-1">
                        <Text className="text-amber-600 text-sm font-medium">
                          已完成一轮！果实已存入藏品柜
                        </Text>
                        <Text className="text-xs text-amber-500">
                          可开启新一轮种植
                        </Text>
                      </View>
                      <Button size="sm" variant="outline" onClick={() => {
                        Taro.showToast({ title: '即将开启新一轮', icon: 'none' })
                      }}
                      >
                        <Text className="text-xs">再种一次</Text>
                      </Button>
                    </View>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </View>
      )}
    </ScrollView>
  )
}

export default GoalsPage