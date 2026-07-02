import { View, Text, ScrollView } from '@tarojs/components'
import Taro, { useLoad, useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import SubscribeGuide from '@/components/subscribe-guide'
import { useSubscribe } from '@/lib/hooks/use-subscribe'
import { SUBSCRIBE_TEMPLATES, SUBSCRIBE_SCENES } from '@/config/subscribe'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { BookOpen } from 'lucide-react-taro'
import type { FC } from 'react'

// 导入共享的种子解锁配置
import {
  ALL_SEEDS,
  PLANTABLE_SEEDS,
  BASIC_SEEDS,
  ADVANCED_SEEDS,
  RARE_SEEDS,
  LEGENDARY_SEEDS,
  EASTER_SEEDS,
  RARITY_COLORS,
  RARITY_LABELS,
  UnlockState,
  DEFAULT_UNLOCK_STATE,
  getUnlockState,
  saveUnlockState,
  isSeedUnlocked,
  checkUnlockCondition,
  getUnlockProgress,
  getSeedShadowFilter,
  getMysteryHint
} from '@/config/seed-unlock'
import { GOAL_TEMPLATES, GoalTemplate } from '@/config/goal-templates'

// ==================== 工具函数 ====================

/** 将微信原始网络错误转换为用户友好的提示文案 */
function getFriendlyErrorMsg(error: any): string {
  const errMsg = error?.errMsg || error?.message || ''
  if (errMsg.includes('request:fail') || errMsg.includes('timeout') || errMsg.includes('连接超时')) {
    return '网络好像不太通畅，稍后再试吧 🌱'
  }
  if (errMsg.includes('request:abort')) {
    return '请求被取消了'
  }
  // 服务端返回的业务错误信息
  const serverMsg = error?.data?.message || error?.data?.msg
  if (serverMsg) return serverMsg
  // 兜底：有原始消息就截断显示，没有就用默认提示
  return errMsg ? (errMsg.length > 20 ? '操作失败，请重试' : errMsg) : '网络异常，请检查网络连接'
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
  streakStatus?: string
  freezeStreak?: number
  lastCheckinDate?: string | null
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
  
  // 表单数据（合并为单一对象，避免多次 setState 导致页面闪烁）
  const [form, setForm] = useState({
    name: '',
    description: '',
    category: '学习' as string,
    seedType: 'apple',
    targetDays: '21',
    difficulty: 'medium' as string,
  })
  const [customDays, setCustomDays] = useState('30')
  const [submitting, setSubmitting] = useState(false)
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null)
  const [showAllTemplates, setShowAllTemplates] = useState(false)

  // 便捷解构（只读，用于模板渲染）
  const { name, description, category, seedType, targetDays, difficulty } = form

  // 订阅消息场景1：播种成功
  const subscribe = useSubscribe()
  const [showSowSubscribe, setShowSowSubscribe] = useState(false)

  const categories = ['学习', '健身', '阅读', '工作', '生活', '其他']
  
  const periodOptions = ['7天', '14天', '21天', '自定义']
  
  const difficultyOptions = [
    { value: 'easy', label: '轻松', emoji: '😊' },
    { value: 'medium', label: '适中', emoji: '💪' },
    { value: 'hard', label: '有挑战', emoji: '🔥' }
  ]

  useLoad((options) => {
    console.log('目标页面加载')
    const randomIndex = Math.floor(Math.random() * PLACEHOLDER_EXAMPLES.length)
    setRandomPlaceholder(PLACEHOLDER_EXAMPLES[randomIndex])

    if (options?.from === 'welcome') {
      setForm(prev => ({ ...prev, seedType: options.seed || 'apple', targetDays: options.days || '3' }))
      setDialogOpen(true)
    }
  })

  useDidShow(() => {
    loadGoals()
    loadUnlockState()
    const randomIndex = Math.floor(Math.random() * PLACEHOLDER_EXAMPLES.length)
    setRandomPlaceholder(PLACEHOLDER_EXAMPLES[randomIndex])

    // 检查欢迎种子参数（switchTab 跳转时使用 storage 传递）
    try {
      const welcomeParams = Taro.getStorageSync('welcome_seed_params')
      if (welcomeParams) {
        setForm(prev => ({ ...prev, seedType: welcomeParams.seed || 'apple', targetDays: String(welcomeParams.days || '3') }))
        setDialogOpen(true)
        Taro.removeStorageSync('welcome_seed_params')
      }
    } catch (e) {
      // ignore
    }
  })

  // 加载解锁状态
  const loadUnlockState = () => {
    const state = getUnlockState()
    setUnlockState(state)
  }

  // ==================== 本地存储工具 ====================
  const STORAGE_KEY = 'local_goals'

  const readLocalGoals = (): Goal[] => {
    try {
      const raw = Taro.getStorageSync(STORAGE_KEY)
      if (!raw) return []
      const arr = Array.isArray(raw) ? raw : []
      // 兜底字段，确保前端展示所需的属性都存在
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
        streakStatus: g.streakStatus ?? 'active',
        freezeStreak: g.freezeStreak ?? 0,
        lastCheckinDate: g.lastCheckinDate ?? null,
      }))
    } catch (e) {
      console.error('读取本地目标失败:', e)
      return []
    }
  }

  const writeLocalGoals = (list: Goal[]) => {
    try {
      Taro.setStorageSync(STORAGE_KEY, list)
    } catch (e) {
      console.error('保存本地目标失败:', e)
    }
  }

  // ==================== 加载/统计 ====================

  const loadGoals = async () => {
    setLoading(true)
    try {
      // 纯本地存储模式：从本地读取目标列表
      const goalsData = readLocalGoals()
      setGoals(goalsData)
      const state = getUnlockState()

      // 计算统计数据
      const completedGoals = goalsData.filter(g => g.status === 'completed').length
      const totalCheckInDays = goalsData.reduce((sum, g) => sum + (g.completedDays || 0), 0)
      const maxContinuousDays = Math.max(...goalsData.map(g => g.streakDays || 0), state.maxContinuousDays)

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
    } catch (error) {
      console.error('加载目标失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async () => {
    if (!name.trim()) {
      Taro.showToast({ title: '给种子取个名字吧', icon: 'none' })
      return
    }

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
      // 纯本地存储模式：直接读写本地数据
      const current = readLocalGoals()

      if (editingGoal) {
        const updated: Goal = {
          ...editingGoal,
          name,
          description,
          category,
          seedType,
          difficulty,
          targetDays: parseInt(targetDays),
        }
        const next = current.map(g => (g.id === editingGoal.id ? updated : g))
        writeLocalGoals(next)
        setGoals(next)

        Taro.showToast({ title: '更新成功', icon: 'success' })
        setDialogOpen(false)
        setEditingGoal(null)
        resetForm()
        loadGoals()
      } else {
        // 新建目标：生成一个本地 id（时间戳）
        const newGoal: Goal = {
          id: Date.now(),
          name,
          description,
          category,
          seedType,
          difficulty,
          targetDays: parseInt(targetDays),
          completedDays: 0,
          streakDays: 0,
          status: 'active',
          createdAt: new Date().toISOString(),
          streakStatus: 'active',
          freezeStreak: 0,
          lastCheckinDate: null,
        }
        const next = [newGoal, ...current]
        writeLocalGoals(next)
        setGoals(next)

        setDialogOpen(false)
        setEditingGoal(null)
        resetForm()
        setSelectedTemplateId(null)
        setShowAllTemplates(false)

        // 标记已欢迎
        try {
          Taro.setStorageSync('hasWelcomed', true)
        } catch (e) {
          console.error('标记hasWelcomed失败:', e)
        }

        // 根据"是否首颗"显示不同的鼓励文案
        const isFirstSeed = current.length === 0
        const sowToast = isFirstSeed
          ? '你的第一颗种子已种下，记得每天来浇水 🌱'
          : `已播下第 ${current.length + 1} 颗种子：${name} 🌱`
        Taro.showToast({
          title: sowToast,
          icon: 'none',
          duration: 1500
        })
        // 订阅消息引导（场景1：播种成功）
        setTimeout(() => {
          if (subscribe.shouldTriggerSow()) {
            setShowSowSubscribe(true)
          } else {
            Taro.switchTab({ url: '/pages/calendar/index' })
          }
        }, 1500)
      }
    } catch (error: any) {
      console.error('操作失败:', error)
      Taro.showToast({ title: '操作失败，请重试', icon: 'none' })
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
        // 纯本地存储模式：直接从本地列表移除
        const current = readLocalGoals()
        const next = current.filter(g => g.id !== id)
        writeLocalGoals(next)
        setGoals(next)
        Taro.showToast({ title: '已删除', icon: 'success' })
        loadGoals()
      } catch (error) {
        console.error('删除失败:', error)
      }
    }
  }

  const handleEdit = (goal: Goal) => {
    setEditingGoal(goal)
    setForm({
      name: goal.name,
      description: goal.description || '',
      category: goal.category,
      seedType: goal.seedType || 'apple',
      difficulty: goal.difficulty || 'medium',
      targetDays: String(goal.targetDays || 21),
    })
    setDialogOpen(true)
  }

  const resetForm = () => {
    setForm({
      name: '',
      description: '',
      category: '学习',
      seedType: 'apple',
      difficulty: 'medium',
      targetDays: '21',
    })
  }

  const handleTemplateClick = (template: GoalTemplate) => {
    Taro.vibrateShort({ type: 'light' })
    setSelectedTemplateId(template.templateId)
    
    const resolvedSeedType = isSeedUnlocked(template.seedType, unlockState)
      ? template.seedType
      : 'apple'
    
    // 一次性更新所有表单字段，只触发 1 次渲染
    setForm({
      name: template.name,
      description: template.description,
      category: template.category,
      seedType: resolvedSeedType,
      targetDays: String(template.targetDays),
      difficulty: template.difficulty,
    })
    setEditingGoal(null)
    // 不再打开弹窗，表单已在页面上
    Taro.showToast({ title: `已填入「${template.name}」`, icon: 'none', duration: 1200 })
  }

  // 移除页面底部的"已播种种子列表"（与首页/时光页重复，播种页只承担创建/编辑）
  // 原 getProgressPercent / getGrowthStageDesc / 卡片渲染代码已删除

  const getSelectedPeriodOption = () => {
    const days = parseInt(targetDays)
    if (days === 7) return '7天'
    if (days === 14) return '14天'
    if (days === 21) return '21天'
    return '自定义'
  }

  const handlePeriodSelect = (option: string) => {
    if (option === '7天') {
      setForm(prev => ({ ...prev, targetDays: '7' }))
    } else if (option === '14天') {
      setForm(prev => ({ ...prev, targetDays: '14' }))
    } else if (option === '21天') {
      setForm(prev => ({ ...prev, targetDays: '21' }))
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
    setForm(prev => ({ ...prev, targetDays: customDays }))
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
    <View style={{ 
      width: '100%', 
      minHeight: '100vh', 
      background: '#F8FAFC', 
      display: 'flex', 
      flexDirection: 'column', 
      boxSizing: 'border-box'
    }}>
    <ScrollView 
      scrollY 
      style={{ 
        width: '100%', 
        height: '100vh', 
        boxSizing: 'border-box',
        padding: '48rpx 32rpx 120rpx'
      }}
    >
      {/* ===== 顶部标题区（呼吸感留白）===== */}
      <View style={{ marginBottom: '36rpx' }}>
        <Text style={{ fontSize: '22px', fontWeight: '600', color: '#5B7F5A', display: 'block' }}>
          🌱 播种
        </Text>
        <Text style={{ fontSize: '13px', color: '#94A3B8', marginTop: '6rpx', display: 'block' }}>
          种下一颗种子，等它长大
        </Text>
      </View>

      {/* ===== 上半部分：输入框 + 种子选择器（视觉主体）===== */}
      <View style={{ marginBottom: '32rpx' }}>
        {/* 习惯名称 */}
        <View style={{ marginBottom: '28rpx' }}>
          <Text style={{ color: '#7A9A7A', fontSize: '14px', marginBottom: '10rpx', display: 'block' }}>
            给它取个名字
          </Text>
          <View style={{
            background: '#fff',
            borderRadius: '16rpx',
            padding: '20rpx 24rpx',
            width: '100%',
            boxSizing: 'border-box' as any,
            border: '2rpx solid #E8F0E8'
          }}>
            <Input
              className="w-full bg-transparent"
              style={{ width: '100%', boxSizing: 'border-box' as any }}
              placeholder={randomPlaceholder || '比如：每天喝8杯水'}
              value={name}
              maxlength={50}
              onInput={(e) => setForm(prev => ({ ...prev, name: e.detail.value.slice(0, 50) }))}
            />
          </View>
          <View style={{ marginTop: '12rpx' }}>
            <Text style={{ fontSize: '11px', color: name.length >= 50 ? '#F59E0B' : '#B0B0B0' }}>
              {name.length}/50 字
            </Text>
          </View>
        </View>

        {/* 模板推荐 - 在名称输入下方，供用户参考 */}
        <View style={{ marginBottom: '28rpx' }}>
          <Text style={{ fontSize: '12px', color: '#94A3B8', marginBottom: '12rpx', display: 'block' }}>
            想不出种什么？试试这些～
          </Text>
          <View style={{ display: 'flex', flexDirection: 'column', gap: '12rpx' }}>
            {(showAllTemplates ? GOAL_TEMPLATES : GOAL_TEMPLATES.slice(0, 3)).map((template) => {
              const isSelected = selectedTemplateId === template.templateId
              return (
                <View
                  key={template.templateId}
                  style={{
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'center',
                    padding: '12rpx 16rpx',
                    borderRadius: '14rpx',
                    background: isSelected ? '#F0F9F0' : '#fff',
                    borderWidth: '1.5px',
                    borderStyle: 'solid',
                    borderColor: isSelected ? '#8CB08C' : '#F0F0F0',
                    width: '100%',
                    boxSizing: 'border-box' as any
                  }}
                  onClick={() => handleTemplateClick(template)}
                >
                  <Text style={{ fontSize: '24px', marginRight: '12rpx' }}>{template.emoji}</Text>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={{ fontSize: '14px', fontWeight: '600', color: '#475569', display: 'block' }}>
                      {template.name}
                    </Text>
                    <Text style={{ fontSize: '11px', color: '#94A3B8', display: 'block' }}>{template.tag}</Text>
                  </View>
                  <View style={{
                    background: isSelected ? '#8CB08C' : '#F0F9F0',
                    borderRadius: '8px',
                    padding: '2px 8px',
                    flexShrink: 0
                  }}>
                    <Text style={{
                      fontSize: '11px',
                      fontWeight: '600',
                      color: isSelected ? '#fff' : '#5B7F5A'
                    }}>
                      {template.targetDays}天
                    </Text>
                  </View>
                </View>
              )
            })}
          </View>
          {!showAllTemplates && GOAL_TEMPLATES.length > 3 && (
            <View
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '16rpx 0 0',
                marginTop: '4rpx'
              }}
              onClick={() => setShowAllTemplates(true)}
            >
              <Text style={{ fontSize: '13px', color: '#8CB08C', fontWeight: '500' }}>
                查看更多 ↓
              </Text>
            </View>
          )}
          {showAllTemplates && (
            <View
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '16rpx 0 0',
                marginTop: '4rpx'
              }}
              onClick={() => setShowAllTemplates(false)}
            >
              <Text style={{ fontSize: '13px', color: '#94A3B8' }}>
                收起 ↑
              </Text>
            </View>
          )}
        </View>

        {/* 种子选择器 */}
        <View>
          <View style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16rpx' }}>
            <Text style={{ color: '#7A9A7A', fontSize: '14px' }}>选一颗种子</Text>
            <Button
              size="sm"
              variant="ghost"
              style={{ fontSize: '11px', padding: '4rpx 8rpx' }}
              onClick={() => setSeedBookOpen(true)}
            >
              <BookOpen size={14} color="#64748b" />
              <Text style={{ marginLeft: '4rpx', fontSize: '11px' }}>图鉴</Text>
            </Button>
          </View>
          <View style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', gap: '10px', justifyContent: 'flex-start' }}>
            {PLANTABLE_SEEDS.map((seed) => {
              const unlocked = isSeedUnlocked(seed.type, unlockState)
              const up = getUnlockProgress(seed, unlockState)
              const colors = RARITY_COLORS[seed.rarity]
              const shadowFilter = getSeedShadowFilter(seed.rarity)
              
              return (
                <View
                  key={seed.type}
                  style={{
                    width: 'calc(25% - 8px)',
                    minWidth: '60px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '10px 0',
                    boxSizing: 'border-box',
                    background: seedType === seed.type && unlocked ? '#F0F9F0' : unlocked ? '#fff' : '#F5F5F5',
                    borderWidth: seedType === seed.type && unlocked ? '2px' : '1px',
                    borderStyle: 'solid',
                    borderColor: seedType === seed.type && unlocked ? '#8CB08C' : unlocked ? (colors?.border || '#E2E8F0') : '#E2E8F0',
                    borderRadius: '14px',
                    opacity: unlocked ? 1 : 0.5
                  }}
                  onClick={() => {
                    if (unlocked) {
                      setForm(prev => ({ ...prev, seedType: seed.type }))
                    } else {
                      Taro.showToast({
                        title: `${seed.emoji}${seed.name}: ${up.displayText || seed.unlockDescription}`,
                        icon: 'none',
                        duration: 1500
                      })
                    }
                  }}
                >
                  {seed.rarity === 'easter' && unlocked && (
                    <View style={{ position: 'absolute', top: '-6px', right: '-6px' }}>
                      <Text style={{ fontSize: '14px' }}>🌟</Text>
                    </View>
                  )}
                  {unlocked ? (
                    <Text style={{ fontSize: '26px' }}>{seed.emoji}</Text>
                  ) : (
                    <View style={{ filter: shadowFilter }}>
                      <Text style={{ fontSize: '24px' }}>{seed.emoji}</Text>
                    </View>
                  )}
                  <Text
                    style={{
                      fontSize: '11px',
                      marginTop: '4px',
                      color: seedType === seed.type && unlocked ? '#5B7F5A' : unlocked ? (colors?.text || '#64748B') : '#B0B0B0',
                      fontWeight: seedType === seed.type && unlocked ? '600' : '400',
                      textAlign: 'center',
                      lineHeight: '1.2'
                    }}
                  >
                    {seed.name}
                  </Text>
                  {seed.rarity !== 'basic' && unlocked && (
                    <Text style={{ fontSize: '9px', marginTop: '2px', color: colors?.text, background: colors?.bg, padding: '1px 4px', borderRadius: '4px' }}>
                      {RARITY_LABELS[seed.rarity]}
                    </Text>
                  )}
                </View>
              )
            })}
          </View>
        </View>
      </View>

      {/* ===== 中间部分：周期 + 难度（紧凑）===== */}
      <View style={{ marginBottom: '32rpx' }}>
        {/* 天数 */}
        <View style={{ marginBottom: '20rpx' }}>
          <Text style={{ color: '#7A9A7A', fontSize: '14px', marginBottom: '12rpx', display: 'block' }}>
            坚持多少天？
          </Text>
          <View style={{ display: 'flex', flexDirection: 'row', gap: '8px' }}>
            {periodOptions.map((option) => (
              <View
                key={option}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '10px 4px',
                  borderRadius: '12px',
                  background: getSelectedPeriodOption() === option ? '#8CB08C' : '#fff',
                  border: getSelectedPeriodOption() === option ? 'none' : '1.5px solid #E8F0E8',
                  boxSizing: 'border-box'
                }}
                onClick={() => handlePeriodSelect(option)}
              >
                <Text
                  style={{
                    fontSize: '13px',
                    fontWeight: '600',
                    color: getSelectedPeriodOption() === option ? '#fff' : '#64748B'
                  }}
                >
                  {option === '自定义' && getSelectedPeriodOption() === '自定义'
                    ? `${targetDays}天`
                    : option}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* 难度 */}
        <View>
          <Text style={{ color: '#7A9A7A', fontSize: '14px', marginBottom: '12rpx', display: 'block' }}>
            难度
          </Text>
          <View style={{ display: 'flex', flexDirection: 'row', gap: '8px' }}>
            {difficultyOptions.map((option) => (
              <View
                key={option.value}
                style={{
                  flex: 1,
                  display: 'flex',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '10px 0',
                  borderRadius: '12px',
                  background: difficulty === option.value ? '#8CB08C' : '#fff',
                  border: difficulty === option.value ? 'none' : '1.5px solid #E8F0E8',
                  boxSizing: 'border-box' as any,
                  minWidth: 0
                }}
                onClick={() => setForm(prev => ({ ...prev, difficulty: option.value }))}
              >
                <Text style={{ fontSize: '16px', marginRight: '4px' }}>{option.emoji}</Text>
                <Text
                  style={{
                    fontSize: '12px',
                    fontWeight: '500',
                    color: difficulty === option.value ? '#fff' : '#64748B'
                  }}
                >
                  {option.label}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      {/* ===== 播下种子按钮 ===== */}
      <Button
        className="w-full text-white"
        style={{
          width: '100%',
          boxSizing: 'border-box' as any,
          background: '#8CB08C',
          borderRadius: '16rpx',
          padding: '24rpx 0',
          fontSize: '16px',
          fontWeight: '600',
          letterSpacing: '2rpx',
          border: 'none',
          marginBottom: '40rpx'
        }}
        disabled={submitting}
        onClick={handleSubmit}
      >
        <Text style={{ fontSize: '15px', fontWeight: '600', color: '#fff' }}>
          {submitting ? '处理中...' : editingGoal ? '保存修改' : '🌱 播下种子'}
        </Text>
      </Button>

      {/* 编辑弹窗（仅编辑时使用） */}
      <Dialog open={dialogOpen && !!editingGoal} onOpenChange={(open) => {
        setDialogOpen(open)
        if (!open) {
          setEditingGoal(null)
          resetForm()
          setSelectedTemplateId(null)
        }
      }}
      >
        <DialogContent
          className="overflow-hidden w-[88%] max-w-[380px]"
          style={{
            boxSizing: 'border-box',
            padding: '20px 18px 24px',
            borderRadius: '18px',
            background: '#FDF8F0'
          }}
        >
          <DialogHeader>
            <DialogTitle className="text-lg" style={{ color: '#5B7F5A', fontSize: '36rpx' }}>
              修改种子盆
            </DialogTitle>
          </DialogHeader>
          <ScrollView scrollY style={{ maxHeight: '55vh', width: '100%', boxSizing: 'border-box' }}>
            <View style={{ width: '100%', boxSizing: 'border-box' as any }}>
              {/* 名称 */}
              <View style={{ marginBottom: '20rpx' }}>
                <Text style={{ color: '#7A9A7A', fontSize: '14px', marginBottom: '8rpx', display: 'block' }}>习惯名称</Text>
                <View style={{ background: '#fff', borderRadius: '14rpx', padding: '16rpx 20rpx', border: '2rpx solid #E8F0E8', boxSizing: 'border-box' as any }}>
                  <Input className="w-full bg-transparent" style={{ width: '100%', boxSizing: 'border-box' as any }} value={name} onInput={(e) => setForm(prev => ({ ...prev, name: e.detail.value.slice(0, 50) }))} />
                </View>
              </View>
              {/* 描述 */}
              <View style={{ marginBottom: '20rpx' }}>
                <Text style={{ color: '#7A9A7A', fontSize: '14px', marginBottom: '8rpx', display: 'block' }}>详细描述</Text>
                <View style={{ background: '#fff', borderRadius: '14rpx', padding: '16rpx 20rpx', border: '2rpx solid #E8F0E8', boxSizing: 'border-box' as any }}>
                  <Input className="w-full bg-transparent" style={{ width: '100%', boxSizing: 'border-box' as any }} placeholder="描述你的目标..." value={description} onInput={(e) => setForm(prev => ({ ...prev, description: e.detail.value }))} />
                </View>
              </View>
              {/* 分类 */}
              <View style={{ marginBottom: '20rpx' }}>
                <Text style={{ color: '#7A9A7A', fontSize: '14px', marginBottom: '8rpx', display: 'block' }}>分类</Text>
                <View style={{ display: 'flex', flexWrap: 'wrap', gap: '8rpx' }}>
                  {categories.map((cat) => (
                    <Button key={cat} size="sm" variant={category === cat ? 'default' : 'outline'}
                      style={{ fontSize: '12px', padding: '6rpx 16rpx', background: category === cat ? '#8CB08C' : '#fff', color: category === cat ? '#fff' : '#64748B', borderColor: category === cat ? '#8CB08C' : '#E8F0E8', borderRadius: '20rpx' }}
                      onClick={() => setForm(prev => ({ ...prev, category: cat }))}>
                      <Text>{cat}</Text>
                    </Button>
                  ))}
                </View>
              </View>
              <Button className="w-full text-white" style={{ width: '100%', boxSizing: 'border-box' as any, background: '#8CB08C', borderRadius: '14rpx', padding: '20rpx 0', border: 'none' }}
                disabled={submitting} onClick={handleSubmit}>
                <Text style={{ fontSize: '14px', fontWeight: '600', color: '#fff' }}>{submitting ? '处理中...' : '保存修改'}</Text>
              </Button>
            </View>
          </ScrollView>
        </DialogContent>
      </Dialog>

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

      {/* 种子图鉴弹窗 */}
      <Dialog open={seedBookOpen} onOpenChange={(open) => {
        setSeedBookOpen(open)
        if (!open && unlockState.newlyUnlocked?.length > 0) {
          const newState = { ...unlockState, newlyUnlocked: [] }
          setUnlockState(newState)
          saveUnlockState(newState)
        }
      }}>
        <DialogContent className="max-w-md max-h-[85vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookOpen size={20} color="#059669" />
              <Text className="text-lg">种子图鉴</Text>
            </DialogTitle>
          </DialogHeader>
          
          <ScrollView scrollY className="mt-4" style={{ maxHeight: '70vh' }}>
            <View className="space-y-4 pr-2">
              {/* 收集进度环 */}
              {(() => {
                const unlockedCount = unlockState.unlockedSeeds.length + unlockState.easterEggSeeds.length
                const totalCount = ALL_SEEDS.length
                const progressRingPercent = totalCount > 0 ? (unlockedCount / totalCount) * 100 : 0
                return (
                  <View className="flex items-center justify-center py-3">
                    {/* 进度环：背景 + 彩色部分（CSS 方案，替代 SVG） */}
                    <View className="relative w-20 h-20">
                      <View style={{
                        position: 'absolute',
                        top: 0, left: 0,
                        width: '80px', height: '80px',
                        borderRadius: '50%',
                        border: '6px solid #e2e8f0',
                        boxSizing: 'border-box',
                      }} />
                      <View style={{
                        position: 'absolute',
                        top: 0, left: 0,
                        width: '80px', height: '80px',
                        borderRadius: '50%',
                        border: '6px solid transparent',
                        borderTopColor: '#34d399',
                        boxSizing: 'border-box',
                        transform: `rotate(${progressRingPercent * 3.6}deg)`,
                      }} />
                      <View className="absolute inset-0 flex items-center justify-center">
                        <Text className="text-lg font-bold text-emerald-600">{unlockedCount}/{totalCount}</Text>
                      </View>
                    </View>
                  </View>
                )
              })()}
              <Text className="text-center text-xs text-slate-400 -mt-1 mb-2">种子图鉴</Text>
              
              {/* 基础种子 */}
              <View>
                {(() => {
                  const seedsInGroup = ALL_SEEDS.filter(s => s.rarity === 'basic')
                  const unlockedInGroup = seedsInGroup.filter(s => isSeedUnlocked(s.type, unlockState)).length
                  const allUnlockedInGroup = unlockedInGroup === seedsInGroup.length
                  return (
                    <View className="flex items-center gap-2 mb-3">
                      <Badge className="bg-slate-100 text-slate-600">基础</Badge>
                      <Text className="text-xs text-slate-400">{unlockedInGroup}/{seedsInGroup.length}</Text>
                      {allUnlockedInGroup && <Text className="text-xs text-amber-400">已集齐 ✨</Text>}
                    </View>
                  )
                })()}
                <View className="flex flex-row gap-2">
                  {BASIC_SEEDS.map(seed => {
                    const unlocked = isSeedUnlocked(seed.type, unlockState)
                    const isNew = unlockState.newlyUnlocked?.includes(seed.type)
                    return (
                      <View key={seed.type} className="flex-1 bg-slate-50 rounded-xl p-3 text-center relative">
                        {isNew && (
                          <View className="absolute -top-1.5 -right-1.5 flex flex-col items-center z-10">
                            <View className="w-2.5 h-2.5 bg-red-400 rounded-full" style={{ animation: 'new-dot-pulse 1.5s ease-in-out infinite' }} />
                            <Text className="text-[8px] text-red-400 mt-0.5">NEW</Text>
                          </View>
                        )}
                        <Text className="text-2xl">{seed.emoji}</Text>
                        <Text className="block text-sm font-medium text-slate-700 mt-1">{seed.name}</Text>
                        <Text className="text-xs text-slate-500 mt-1">{seed.description}</Text>
                      </View>
                    )
                  })}
                </View>
              </View>
              
              {/* 进阶种子 */}
              <View>
                {(() => {
                  const seedsInGroup = ALL_SEEDS.filter(s => s.rarity === 'advanced')
                  const unlockedInGroup = seedsInGroup.filter(s => isSeedUnlocked(s.type, unlockState)).length
                  const allUnlockedInGroup = unlockedInGroup === seedsInGroup.length
                  return (
                    <View className="flex items-center gap-2 mb-3">
                      <Badge className="bg-emerald-50 text-emerald-600">进阶</Badge>
                      <Text className="text-xs text-slate-400">{unlockedInGroup}/{seedsInGroup.length}</Text>
                      {allUnlockedInGroup && <Text className="text-xs text-amber-400">已集齐 ✨</Text>}
                    </View>
                  )
                })()}
                <View className="flex flex-row gap-2">
                  {ADVANCED_SEEDS.map(seed => {
                    const unlocked = isSeedUnlocked(seed.type, unlockState)
                    const up = getUnlockProgress(seed, unlockState)
                    const rarity = seed.rarity
                    const shadowFilter = getSeedShadowFilter(rarity)
                    const isNearlyUnlocked = !unlocked && rarity === 'advanced' && up.total > 0 && (up.progress / up.total) >= 0.8
                    const isNew = unlockState.newlyUnlocked?.includes(seed.type)
                    return (
                      <View 
                        key={seed.type} 
                        className={`relative flex flex-col items-center justify-center p-3 rounded-xl ${
                          unlocked ? 'bg-emerald-50' : 'bg-slate-50 border'
                        }`}
                        style={{
                          borderColor: isNearlyUnlocked ? '#6ee7b7' : undefined,
                          animation: isNearlyUnlocked ? 'unlock-pulse 2s ease-in-out infinite' : undefined,
                        }}
                      >
                        {isNew && (
                          <View className="absolute -top-1.5 -right-1.5 flex flex-col items-center z-10">
                            <View className="w-2.5 h-2.5 bg-red-400 rounded-full" style={{ animation: 'new-dot-pulse 1.5s ease-in-out infinite' }} />
                            <Text className="text-[8px] text-red-400 mt-0.5">NEW</Text>
                          </View>
                        )}
                        {unlocked ? (
                          <Text className="text-2xl">{seed.emoji}</Text>
                        ) : (
                          <View style={{
                            filter: shadowFilter,
                            ...(isNearlyUnlocked ? { animation: 'hint-wobble 1.5s ease-in-out infinite' } : {}),
                          }}>
                            <Text style={{ fontSize: '32px' }}>{seed.emoji}</Text>
                          </View>
                        )}
                        <Text className={`text-sm font-medium mt-1 ${unlocked ? 'text-emerald-700' : 'text-slate-600'}`}>
                          {seed.name}
                        </Text>
                        {!unlocked && up.total > 0 && (
                          <View className="w-full mt-1.5">
                            <View className="w-full bg-emerald-50 rounded-full" style={{ height: '4px' }}>
                              <View
                                className="h-full rounded-full bg-emerald-400"
                                style={{
                                  width: `${Math.min((up.progress / up.total) * 100, 100)}%`,
                                  transition: 'width 0.5s ease-out',
                                  ...(isNearlyUnlocked ? { animation: 'bar-shimmer 1s ease-in-out infinite' } : {}),
                                }}
                              />
                            </View>
                            <Text className="text-xs text-emerald-500 text-right mt-0.5">{up.displayText}</Text>
                          </View>
                        )}
                        <Text className="text-xs text-slate-400 mt-1 text-center leading-tight">
                          {unlocked ? seed.description : seed.unlockDescription}
                        </Text>
                      </View>
                    )
                  })}
                </View>
              </View>
              
              {/* 稀有种子 */}
              <View>
                {(() => {
                  const seedsInGroup = ALL_SEEDS.filter(s => s.rarity === 'rare')
                  const unlockedInGroup = seedsInGroup.filter(s => isSeedUnlocked(s.type, unlockState)).length
                  const allUnlockedInGroup = unlockedInGroup === seedsInGroup.length
                  return (
                    <View className="flex items-center gap-2 mb-3">
                      <Badge className="bg-blue-50 text-blue-600">稀有</Badge>
                      <Text className="text-xs text-slate-400">{unlockedInGroup}/{seedsInGroup.length}</Text>
                      {allUnlockedInGroup && <Text className="text-xs text-amber-400">已集齐 ✨</Text>}
                    </View>
                  )
                })()}
                <View className="flex flex-row gap-2">
                  {RARE_SEEDS.map(seed => {
                    const unlocked = isSeedUnlocked(seed.type, unlockState)
                    const rarity = seed.rarity
                    const shadowFilter = getSeedShadowFilter(rarity)
                    const isNew = unlockState.newlyUnlocked?.includes(seed.type)
                    return (
                      <View 
                        key={seed.type} 
                        className={`relative flex flex-col items-center justify-center p-3 rounded-xl ${
                          unlocked ? 'bg-blue-50' : 'bg-slate-50 border'
                        }`}
                      >
                        {isNew && (
                          <View className="absolute -top-1.5 -right-1.5 flex flex-col items-center z-10">
                            <View className="w-2.5 h-2.5 bg-red-400 rounded-full" style={{ animation: 'new-dot-pulse 1.5s ease-in-out infinite' }} />
                            <Text className="text-[8px] text-red-400 mt-0.5">NEW</Text>
                          </View>
                        )}
                        {unlocked ? (
                          <Text className="text-2xl">{seed.emoji}</Text>
                        ) : (
                          <View style={{ filter: shadowFilter }}>
                            <Text style={{ fontSize: '32px' }}>{seed.emoji}</Text>
                          </View>
                        )}
                        <Text className={`text-sm font-medium mt-1 ${unlocked ? 'text-blue-700' : 'text-slate-600'}`}>
                          {seed.name}
                        </Text>
                        <Text className="text-xs text-slate-400 mt-1 text-center leading-tight">
                          {unlocked ? seed.description : seed.unlockDescription}
                        </Text>
                      </View>
                    )
                  })}
                </View>
              </View>
              
              {/* 传说种子 */}
              <View>
                {(() => {
                  const seedsInGroup = ALL_SEEDS.filter(s => s.rarity === 'legendary')
                  const unlockedInGroup = seedsInGroup.filter(s => isSeedUnlocked(s.type, unlockState)).length
                  const allUnlockedInGroup = unlockedInGroup === seedsInGroup.length
                  return (
                    <View className="flex items-center gap-2 mb-3">
                      <Badge className="bg-amber-50 text-amber-600">传说</Badge>
                      <Text className="text-xs text-slate-400">{unlockedInGroup}/{seedsInGroup.length}</Text>
                      {allUnlockedInGroup && <Text className="text-xs text-amber-400">已集齐 ✨</Text>}
                    </View>
                  )
                })()}
                <View className="flex flex-row gap-2">
                  {LEGENDARY_SEEDS.map(seed => {
                    const unlocked = isSeedUnlocked(seed.type, unlockState)
                    const rarity = seed.rarity
                    const shadowFilter = getSeedShadowFilter(rarity)
                    const isNew = unlockState.newlyUnlocked?.includes(seed.type)
                    return (
                      <View 
                        key={seed.type} 
                        className={`relative flex flex-col items-center justify-center p-3 rounded-xl ${
                          unlocked ? 'bg-amber-50' : 'bg-slate-50 border'
                        }`}
                      >
                        {isNew && (
                          <View className="absolute -top-1.5 -right-1.5 flex flex-col items-center z-10">
                            <View className="w-2.5 h-2.5 bg-red-400 rounded-full" style={{ animation: 'new-dot-pulse 1.5s ease-in-out infinite' }} />
                            <Text className="text-[8px] text-red-400 mt-0.5">NEW</Text>
                          </View>
                        )}
                        {unlocked ? (
                          <Text className="text-2xl">{seed.emoji}</Text>
                        ) : (
                          <View style={{ filter: shadowFilter }}>
                            <Text style={{ fontSize: '32px' }}>{seed.emoji}</Text>
                          </View>
                        )}
                        <Text className={`text-sm font-medium mt-1 ${unlocked ? 'text-amber-700' : 'text-slate-300'}`}>
                          {unlocked ? seed.name : '???'}
                        </Text>
                        <Text className="text-xs text-slate-400 mt-1 text-center leading-tight">
                          {unlocked ? seed.description : getMysteryHint(seed)}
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
                    <View className="flex items-center gap-2 mb-3">
                      <Badge className="bg-purple-50 text-purple-600">彩蛋</Badge>
                      <Text className="text-xs text-slate-400">{unlockedInGroup}/{seedsInGroup.length}</Text>
                      {allUnlockedInGroup && <Text className="text-xs text-amber-400">已集齐 ✨</Text>}
                    </View>
                  )
                })()}
                <View className="flex flex-row gap-2">
                  {EASTER_SEEDS.map(seed => {
                    const unlocked = isSeedUnlocked(seed.type, unlockState)
                    const rarity = seed.rarity
                    const isNew = unlockState.newlyUnlocked?.includes(seed.type)
                    return (
                      <View 
                        key={seed.type} 
                        className={`relative flex flex-col items-center justify-center p-3 rounded-xl ${
                          unlocked ? 'bg-purple-50' : 'bg-slate-50 border'
                        }`}
                      >
                        {isNew && (
                          <View className="absolute -top-1.5 -right-1.5 flex flex-col items-center z-10">
                            <View className="w-2.5 h-2.5 bg-red-400 rounded-full" style={{ animation: 'new-dot-pulse 1.5s ease-in-out infinite' }} />
                            <Text className="text-[8px] text-red-400 mt-0.5">NEW</Text>
                          </View>
                        )}
                        {unlocked ? (
                          <Text className="text-2xl">{seed.emoji}</Text>
                        ) : (
                          <View style={{ filter: 'grayscale(1) brightness(1.8)' }}>
                            <Text style={{ fontSize: '32px' }}>🥚</Text>
                          </View>
                        )}
                        <Text className={`text-sm font-medium mt-1 ${unlocked ? 'text-purple-700' : 'text-slate-300'}`}>
                          {unlocked ? seed.name : '???'}
                        </Text>
                        <Text className="text-xs text-slate-400 mt-1 text-center leading-tight">
                          {unlocked ? seed.description : '全靠运气 ✨'}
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

      {/* 订阅消息引导（场景1：播种成功） */}
      <SubscribeGuide
        open={showSowSubscribe}
        title={SUBSCRIBE_SCENES.SOW.title}
        content={SUBSCRIBE_SCENES.SOW.content}
        confirmText={SUBSCRIBE_SCENES.SOW.confirmText}
        cancelText={SUBSCRIBE_SCENES.SOW.cancelText}
        onConfirm={async () => {
          const result = await subscribe.requestSubscribe(SUBSCRIBE_TEMPLATES.DAILY_WATER_REMINDER)
          if (result.accepted) {
            subscribe.markSowAccepted()
          } else {
            subscribe.markSowRefused()
            Taro.showToast({
              title: SUBSCRIBE_SCENES.SOW.rejectTip,
              icon: 'none',
              duration: 2000,
            })
          }
          setShowSowSubscribe(false)
          Taro.switchTab({ url: '/pages/calendar/index' })
        }}
        onCancel={() => {
          subscribe.markSowRefused()
          Taro.showToast({
            title: SUBSCRIBE_SCENES.SOW.rejectTip,
            icon: 'none',
            duration: 2000,
          })
          setShowSowSubscribe(false)
          Taro.switchTab({ url: '/pages/calendar/index' })
        }}
      />
    </ScrollView>
    </View>
  )
}

export default GoalsPage