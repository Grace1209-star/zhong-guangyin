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
import { Plus, Pencil, Trash2, Target, Sun, Sprout, Sparkles, Send } from 'lucide-react-taro'
import { PlantGrowth } from '@/components/plant-growth'
import type { FC } from 'react'

// 固定的种子类型列表
const SEED_TYPES = [
  { type: 'apple', name: '苹果', emoji: '🍎' },
  { type: 'orange', name: '橙子', emoji: '🍊' },
  { type: 'lemon', name: '柠檬', emoji: '🍋' },
  { type: 'grape', name: '葡萄', emoji: '🍇' },
  { type: 'peach', name: '桃子', emoji: '🍑' },
  { type: 'strawberry', name: '草莓', emoji: '🍓' }
]

interface Goal {
  id: number
  name: string
  description: string
  category: string
  seedType: string
  difficulty: string  // 难度自评：easy/medium/hard
  completedDays: number   // 累计打卡天数
  streakDays: number      // 连续打卡天数
  targetDays: number      // 目标天数
  status: string
  createdAt: string
}

// 园丁AI对话消息类型
interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

// 随机示例文案
const PLACEHOLDER_EXAMPLES = [
  '比如：每天喝8杯水',
  '比如：睡前不看手机',
  '比如：每天对镜子笑一下',
  '比如：每天读书30分钟'
]

const GoalsPage: FC = () => {
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null)
  const [randomPlaceholder, setRandomPlaceholder] = useState('')
  const [customDaysDialogOpen, setCustomDaysDialogOpen] = useState(false)
  
  // 表单数据
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('学习')
  const [seedType, setSeedType] = useState('apple')  // 默认选中苹果
  const [targetDays, setTargetDays] = useState('21')  // 默认选中21天
  const [customDays, setCustomDays] = useState('30') // 自定义天数默认30
  const [difficulty, setDifficulty] = useState('medium') // 默认选中适中
  const [submitting, setSubmitting] = useState(false)

  // 园丁AI对话状态
  const [gardenerDialogOpen, setGardenerDialogOpen] = useState(false)
  const [gardenerMessages, setGardenerMessages] = useState<ChatMessage[]>([])
  const [gardenerInput, setGardenerInput] = useState('')
  const [gardenerLoading, setGardenerLoading] = useState(false)
  const [sessionId] = useState(() => `session_${Date.now()}`)

  const categories = ['学习', '健身', '阅读', '工作', '生活', '其他']
  
  // 周期选项
  const periodOptions = ['7天', '14天', '21天', '自定义']
  
  // 难度选项
  const difficultyOptions = [
    { value: 'easy', label: '轻松', emoji: '😊' },
    { value: 'medium', label: '适中', emoji: '💪' },
    { value: 'hard', label: '有挑战', emoji: '🔥' }
  ]

  useLoad(() => {
    console.log('目标页面加载')
    // 随机选择示例文案
    const randomIndex = Math.floor(Math.random() * PLACEHOLDER_EXAMPLES.length)
    setRandomPlaceholder(PLACEHOLDER_EXAMPLES[randomIndex])
  })

  useDidShow(() => {
    loadGoals()
    // 每次页面显示时重新随机
    const randomIndex = Math.floor(Math.random() * PLACEHOLDER_EXAMPLES.length)
    setRandomPlaceholder(PLACEHOLDER_EXAMPLES[randomIndex])
  })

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
    
    // 发送初始目标，触发园丁AI的第一轮提问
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
        
        // 如果对话完成且有优化后的目标
        if (isComplete && optimizedGoal) {
          // 添加最终优化结果的提示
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

  // 使用优化后的目标
  const useOptimizedGoal = () => {
    // 从最后一条AI消息中提取优化后的目标
    const lastAIMessage = gardenerMessages.filter(m => m.role === 'assistant').pop()
    if (lastAIMessage) {
      // 提取「」中的内容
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
    if (!targetDays || parseInt(targetDays) < 1) {
      Taro.showToast({ title: '请输入有效的目标天数', icon: 'none' })
      return
    }
    
    setSubmitting(true)
    try {
      if (editingGoal) {
        // 更新目标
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
        // 创建目标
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
          // 显示成功反馈，1.5秒后跳转到首页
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

  // 计算进度百分比
  const getProgressPercent = (goal: Goal) => {
    if (!goal.targetDays || goal.targetDays === 0) return 0
    return Math.min(Math.round((goal.completedDays / goal.targetDays) * 100), 100)
  }

  // 获取果树成长阶段描述（7个阶段）
  const getGrowthStageDesc = (percent: number) => {
    if (percent === 100) return '已成熟！果实已存入藏品柜'
    if (percent >= 81) return '青涩果实，等待成熟'
    if (percent >= 61) return '满树繁花，即将结果'
    if (percent >= 41) return '枝繁叶茂，已成大树'
    if (percent >= 21) return '小树苗长高，茁壮成长'
    if (percent >= 1) return '破土而出，嫩芽初生'
    return '种子埋土，等待发芽'
  }

  // 获取当前选中的周期选项
  const getSelectedPeriodOption = () => {
    const days = parseInt(targetDays)
    if (days === 7) return '7天'
    if (days === 14) return '14天'
    if (days === 21) return '21天'
    return '自定义'
  }

  // 处理周期选择
  const handlePeriodSelect = (option: string) => {
    if (option === '7天') {
      setTargetDays('7')
    } else if (option === '14天') {
      setTargetDays('14')
    } else if (option === '21天') {
      setTargetDays('21')
    } else if (option === '自定义') {
      // 打开自定义天数弹窗
      setCustomDaysDialogOpen(true)
    }
  }

  // 确认自定义天数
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
    <View className="min-h-screen bg-slate-50 p-4 pb-20">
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
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg">
                {editingGoal ? '修改种子盆' : '播种新种子'}
              </DialogTitle>
            </DialogHeader>
            
            <View className="space-y-4 mt-4">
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
                  {/* 园丁AI优化按钮 */}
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
              
              {/* 种子类型选择器 */}
              <View>
                <Text className="text-sm text-slate-600 mb-2">选择一颗种子</Text>
                <ScrollView scrollX className="whitespace-nowrap pb-2" style={{ width: '100%' }}>
                  <View className="flex flex-row gap-3">
                    {SEED_TYPES.map((seed) => (
                      <View
                        key={seed.type}
                        className={`flex-shrink-0 flex flex-col items-center justify-center px-4 py-3 rounded-xl transition-all ${
                          seedType === seed.type
                            ? 'border-2 border-emerald-500 bg-emerald-50'
                            : 'border border-slate-200 bg-white'
                        }`}
                        style={{ minWidth: '70px' }}
                        onClick={() => setSeedType(seed.type)}
                      >
                        <Text className="text-2xl">{seed.emoji}</Text>
                        <Text className={`text-xs mt-1 ${seedType === seed.type ? 'text-emerald-600 font-medium' : 'text-slate-500'}`}>
                          {seed.name}
                        </Text>
                      </View>
                    ))}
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
                className="w-full bg-emerald-500 text-white"
                disabled={submitting}
                onClick={handleSubmit}
              >
                <Text className="font-medium">
                  {submitting ? '处理中...' : editingGoal ? '保存修改' : '🌱 播下种子'}
                </Text>
              </Button>
            </View>
          </DialogContent>
        </Dialog>
      </View>

      {/* 园丁AI对话弹窗 */}
      <Dialog open={gardenerDialogOpen} onOpenChange={setGardenerDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Text className="text-lg">🌱 园丁AI</Text>
            </DialogTitle>
          </DialogHeader>
          
          <View className="mt-4">
            {/* 对话消息列表 */}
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
                  
                  {/* AI正在输入的提示 */}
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
            
            {/* 输入区域 */}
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
            
            {/* 使用优化目标按钮 */}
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
                  {/* 植物展示 */}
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
                  
                  {/* 进度信息 */}
                  <View className="flex items-center gap-2 mb-2">
                    <Badge variant="outline" className="text-xs">{goal.category}</Badge>
                    <Text className="text-slate-800 font-medium">{goal.name}</Text>
                  </View>
                  
                  {/* 进度条 */}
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
                  
                  {/* 阳光 & 累计 */}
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
                  
                  {/* 成长阶段 */}
                  <View className="bg-slate-50 rounded-lg px-3 py-2">
                    <Text className="text-xs text-slate-600">{stageDesc}</Text>
                  </View>
                  
                  {/* 完成状态 */}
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
                        // TODO: 开启新一轮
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
    </View>
  )
}

export default GoalsPage