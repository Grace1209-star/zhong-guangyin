import { View, Text } from '@tarojs/components'
import { useLoad, useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Network } from '@/network'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Plus, Trash2, Pencil, Check } from 'lucide-react-taro'
import { PlantGrowth, SeedSelector } from '@/components/plant-growth'
import type { FC } from 'react'

interface Goal {
  id: number
  name: string
  description: string
  category: string
  targetDays: number
  completedDays: number
  startDate: string
  endDate?: string
  status: 'active' | 'completed' | 'paused'
  seedType: string
}

const categoryOptions = [
  { value: '学习', label: '学习' },
  { value: '健身', label: '健身' },
  { value: '阅读', label: '阅读' },
  { value: '工作', label: '工作' },
  { value: '生活', label: '生活' },
  { value: '其他', label: '其他' }
]

const GoalsPage: FC = () => {
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '学习',
    targetDays: 30,
    seedType: 'apple'
  })
  const [showPlantDetail, setShowPlantDetail] = useState<number | null>(null)

  useLoad(() => {
    console.log('目标页面加载')
  })

  useDidShow(() => {
    loadGoals()
  })

  const loadGoals = async () => {
    setLoading(true)
    try {
      const res = await Network.request({
        url: '/api/goals',
        method: 'GET'
      })
      console.log('目标数据:', res.data)
      
      if (res.data?.code === 200) {
        setGoals(res.data.data || [])
      }
    } catch (error) {
      console.error('加载目标失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateGoal = async () => {
    if (!formData.name.trim()) {
      return
    }

    try {
      const res = await Network.request({
        url: '/api/goals',
        method: 'POST',
        data: {
          name: formData.name,
          description: formData.description,
          category: formData.category,
          targetDays: formData.targetDays,
          seedType: formData.seedType,
          startDate: new Date().toISOString().split('T')[0]
        }
      })
      console.log('创建结果:', res.data)
      
      if (res.data?.code === 200) {
        setDialogOpen(false)
        setFormData({ name: '', description: '', category: '学习', targetDays: 30, seedType: 'apple' })
        loadGoals()
      }
    } catch (error) {
      console.error('创建目标失败:', error)
    }
  }

  const handleUpdateGoal = async () => {
    if (!editingGoal || !formData.name.trim()) {
      return
    }

    try {
      const res = await Network.request({
        url: `/api/goals/${editingGoal.id}`,
        method: 'PUT',
        data: {
          name: formData.name,
          description: formData.description,
          category: formData.category,
          targetDays: formData.targetDays,
          seedType: formData.seedType
        }
      })
      console.log('更新结果:', res.data)
      
      if (res.data?.code === 200) {
        setDialogOpen(false)
        setEditingGoal(null)
        setFormData({ name: '', description: '', category: '学习', targetDays: 30, seedType: 'apple' })
        loadGoals()
      }
    } catch (error) {
      console.error('更新目标失败:', error)
    }
  }

  const handleDeleteGoal = async (goalId: number) => {
    try {
      const res = await Network.request({
        url: `/api/goals/${goalId}`,
        method: 'DELETE'
      })
      console.log('删除结果:', res.data)
      
      if (res.data?.code === 200) {
        loadGoals()
      }
    } catch (error) {
      console.error('删除目标失败:', error)
    }
  }

  const openEditDialog = (goal: Goal) => {
    setEditingGoal(goal)
    setFormData({
      name: goal.name,
      description: goal.description || '',
      category: goal.category,
      targetDays: goal.targetDays,
      seedType: goal.seedType || 'apple'
    })
    setDialogOpen(true)
  }

  const openCreateDialog = () => {
    setEditingGoal(null)
    setFormData({ name: '', description: '', category: '学习', targetDays: 30, seedType: 'apple' })
    setDialogOpen(true)
  }

  const getProgressPercent = (goal: Goal) => {
    return Math.min(100, Math.round((goal.completedDays / goal.targetDays) * 100))
  }

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      '学习': 'bg-blue-100 text-blue-700',
      '健身': 'bg-green-100 text-green-700',
      '阅读': 'bg-purple-100 text-purple-700',
      '工作': 'bg-orange-100 text-orange-700',
      '生活': 'bg-pink-100 text-pink-700',
      '其他': 'bg-slate-100 text-slate-700'
    }
    return colors[category] || colors['其他']
  }

  if (loading) {
    return (
      <View className="min-h-screen bg-slate-50 p-4">
        <Skeleton className="h-8 w-24 mb-6" />
        <Skeleton className="h-32 w-full mb-4" />
        <Skeleton className="h-32 w-full mb-4" />
        <Skeleton className="h-32 w-full" />
      </View>
    )
  }

  return (
    <View className="min-h-screen bg-slate-50 p-4 pb-20">
      {/* 标题区 */}
      <View className="flex items-center justify-between mb-6">
        <Text className="block text-2xl font-semibold text-slate-800">
          我的果园 🌱
        </Text>
        <Button
          size="sm"
          className="bg-emerald-600 text-white"
          onClick={openCreateDialog}
        >
          <Plus size={16} color="#ffffff" className="mr-1" />
          <Text>播种</Text>
        </Button>
      </View>

      {/* 目标列表 */}
      {goals.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <View className="flex justify-center mb-4">
              <Text className="text-5xl">🌱</Text>
            </View>
            <Text className="block text-lg font-medium text-slate-700 mb-2">
              你的果园还是空的
            </Text>
            <Text className="text-slate-500 text-sm">
              点击&ldquo;播种&rdquo;按钮，种下你的第一颗种子
            </Text>
          </CardContent>
        </Card>
      ) : (
        <View className="space-y-4">
          {goals.map((goal) => (
            <Card key={goal.id} className="overflow-hidden">
              <CardContent className="p-4">
                {/* 植物成长展示 */}
                <View 
                  className="mb-4 bg-gradient-to-b from-emerald-50 to-white rounded-xl p-4 cursor-pointer"
                  onClick={() => setShowPlantDetail(showPlantDetail === goal.id ? null : goal.id)}
                >
                  <PlantGrowth 
                    seedType={goal.seedType || 'apple'}
                    completedDays={goal.completedDays}
                    targetDays={goal.targetDays}
                  />
                </View>
                
                {/* 目标信息 */}
                <View className="flex items-center justify-between mb-2">
                  <View className="flex items-center gap-2">
                    {goal.status === 'completed' && (
                      <Check size={20} color="#10b981" />
                    )}
                    <Text className="text-lg font-medium text-slate-800">
                      {goal.name}
                    </Text>
                  </View>
                  <Badge className={getCategoryColor(goal.category)}>
                    {goal.category}
                  </Badge>
                </View>
                
                {goal.description && (
                  <Text className="text-sm text-slate-500 mb-3">
                    {goal.description}
                  </Text>
                )}
                
                {/* 进度 */}
                <View className="mb-3">
                  <View className="flex justify-between mb-1">
                    <Text className="text-sm text-slate-500">成长进度</Text>
                    <Text className="text-sm font-medium text-emerald-600">
                      {goal.completedDays} / {goal.targetDays} 天
                    </Text>
                  </View>
                  <Progress 
                    value={getProgressPercent(goal)} 
                    className="h-2"
                  />
                </View>

                {/* 操作按钮 */}
                <View className="flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEditDialog(goal)}
                  >
                    <Pencil size={14} color="#64748b" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleDeleteGoal(goal.id)}
                  >
                    <Trash2 size={14} color="#ef4444" />
                  </Button>
                </View>
              </CardContent>
            </Card>
          ))}
        </View>
      )}

      {/* 创建/编辑目标弹窗 */}
      {dialogOpen && (
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>
                {editingGoal ? '编辑目标' : '播种新目标 🌱'}
              </DialogTitle>
            </DialogHeader>
            
            <View className="space-y-4 p-4">
              {/* 选择种子 */}
              <View>
                <Text className="block text-sm text-slate-700 mb-3 font-medium">
                  选择你的种子 🌰
                </Text>
                <SeedSelector 
                  selected={formData.seedType}
                  onSelect={(seedType) => setFormData({ ...formData, seedType })}
                />
              </View>

              {/* 目标名称 */}
              <View>
                <Text className="block text-sm text-slate-700 mb-2">目标名称</Text>
                <View className="bg-slate-50 rounded-lg px-3 py-2">
                  <Input
                    className="w-full bg-transparent"
                    placeholder="例如：每天阅读30分钟"
                    value={formData.name}
                    onInput={(e) => setFormData({ ...formData, name: e.detail.value })}
                  />
                </View>
              </View>

              {/* 目标描述 */}
              <View>
                <Text className="block text-sm text-slate-700 mb-2">描述（可选）</Text>
                <View className="bg-slate-50 rounded-lg p-3">
                  <Textarea
                    style={{ width: '100%', minHeight: '80px', backgroundColor: 'transparent' }}
                    placeholder="详细说明你的目标..."
                    value={formData.description}
                    onInput={(e) => setFormData({ ...formData, description: e.detail.value })}
                  />
                </View>
              </View>

              {/* 分类 */}
              <View>
                <Text className="block text-sm text-slate-700 mb-2">分类</Text>
                <Select
                  value={formData.category}
                  onValueChange={(value) => setFormData({ ...formData, category: value })}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="选择分类" />
                  </SelectTrigger>
                  <SelectContent>
                    {categoryOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </View>

              {/* 目标天数 */}
              <View>
                <Text className="block text-sm text-slate-700 mb-2">成长周期（天）</Text>
                <View className="bg-slate-50 rounded-lg px-3 py-2">
                  <Input
                    type="number"
                    className="w-full bg-transparent"
                    placeholder="30"
                    value={String(formData.targetDays)}
                    onInput={(e) => setFormData({ ...formData, targetDays: parseInt(e.detail.value) || 30 })}
                  />
                </View>
                <Text className="text-xs text-slate-400 mt-1">
                  建议设置 21-90 天，更容易养成习惯
                </Text>
              </View>

              {/* 提交按钮 */}
              <Button
                className="w-full bg-emerald-600 text-white"
                onClick={editingGoal ? handleUpdateGoal : handleCreateGoal}
              >
                <Text>{editingGoal ? '保存修改' : '种下种子 🌱'}</Text>
              </Button>
            </View>
          </DialogContent>
        </Dialog>
      )}
    </View>
  )
}

export default GoalsPage