import { View, Text } from '@tarojs/components'
import Taro, { useLoad, useDidShow } from '@tarojs/taro'
import { useState } from 'react'
import { Network } from '@/network'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Trophy, Star, CalendarDays, RefreshCw } from 'lucide-react-taro'
import type { FC } from 'react'

interface Fruit {
  id: number
  goalId: number
  goalName: string
  seedType: string
  seedName: string
  seedEmoji: string
  completedDays: number
  achievedAt: string
  canReplant: boolean
}

interface Seed {
  type: string
  name: string
  emoji: string
  color: string
}

const FruitsPage: FC = () => {
  const [fruits, setFruits] = useState<Fruit[]>([])
  const [seeds, setSeeds] = useState<Seed[]>([])
  const [loading, setLoading] = useState(true)
  const [replantDialogOpen, setReplantDialogOpen] = useState(false)
  const [selectedFruit, setSelectedFruit] = useState<Fruit | null>(null)
  const [replanting, setReplanting] = useState(false)

  useLoad(() => {
    console.log('果实收集库页面加载')
    loadSeeds()
  })

  useDidShow(() => {
    loadFruits()
  })

  const loadSeeds = async () => {
    try {
      const res = await Network.request({
        url: '/api/goals/seeds',
        method: 'GET'
      })
      if (res.data?.code === 200) {
        setSeeds(res.data.data || [])
      }
    } catch (error) {
      console.error('加载种子类型失败:', error)
    }
  }

  const loadFruits = async () => {
    setLoading(true)
    try {
      const res = await Network.request({
        url: '/api/fruits',
        method: 'GET'
      })
      console.log('果实列表:', res.data)
      
      if (res.data?.code === 200) {
        setFruits(res.data.data || [])
      }
    } catch (error) {
      console.error('加载果实失败:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleReplant = async (fruit: Fruit, newSeedType?: string) => {
    setReplanting(true)
    try {
      const res = await Network.request({
        url: `/api/fruits/${fruit.id}/replant`,
        method: 'POST',
        data: {
          newSeedType: newSeedType || fruit.seedType
        }
      })
      
      if (res.data?.code === 200) {
        Taro.showToast({ title: '新一轮播种成功！', icon: 'success' })
        setReplantDialogOpen(false)
        setSelectedFruit(null)
        loadFruits()
        // 切换到目标页面
        setTimeout(() => {
          Taro.switchTab({ url: '/pages/goals/index' })
        }, 1500)
      }
    } catch (error) {
      console.error('轮回种植失败:', error)
      Taro.showToast({ title: '操作失败', icon: 'error' })
    } finally {
      setReplanting(false)
    }
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr)
    return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`
  }

  // 获取种子 emoji
  const getSeedEmoji = (seedType: string) => {
    const seed = seeds.find(s => s.type === seedType)
    return seed?.emoji || '🍎'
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
      <Text className="block text-2xl font-semibold text-slate-800 mb-2">
        果实藏品柜 🏆
      </Text>
      <Text className="text-slate-500 text-sm mb-6">
        每完成一个目标，收获一颗专属果实，永久珍藏
      </Text>

      {/* 统计卡片 */}
      <Card className="mb-6 bg-gradient-to-r from-amber-50 to-orange-50">
        <CardContent className="p-4">
          <View className="flex items-center justify-around">
            <View className="text-center">
              <Trophy size={28} color="#f59e0b" />
              <Text className="block text-2xl font-bold text-amber-600 mt-1">
                {fruits.length}
              </Text>
              <Text className="text-xs text-slate-500">收获果实</Text>
            </View>
            <View className="text-center">
              <Star size={28} color="#10b981" />
              <Text className="block text-2xl font-bold text-emerald-600 mt-1">
                {fruits.reduce((sum, f) => sum + f.completedDays, 0)}
              </Text>
              <Text className="text-xs text-slate-500">总坚持天数</Text>
            </View>
            <View className="text-center">
              <CalendarDays size={28} color="#3b82f6" />
              <Text className="block text-2xl font-bold text-blue-600 mt-1">
                {fruits.length > 0 ? formatDate(fruits[0].achievedAt) : '--'}
              </Text>
              <Text className="text-xs text-slate-500">首次收获</Text>
            </View>
          </View>
        </CardContent>
      </Card>

      {/* 果实列表 */}
      {fruits.length === 0 ? (
        <Card>
          <CardContent className="p-8">
            <View className="text-center">
              <Text className="text-5xl mb-4">🌱</Text>
              <Text className="text-slate-600 font-medium">还没有收获果实</Text>
              <Text className="text-slate-400 text-sm mt-2">
                完成一个目标后，果实会自动存入这里
              </Text>
              <Button
                size="sm"
                className="mt-4 bg-emerald-500 text-white"
                onClick={() => Taro.switchTab({ url: '/pages/goals/index' })}
              >
                <Text>去播种</Text>
              </Button>
            </View>
          </CardContent>
        </Card>
      ) : (
        <View className="grid grid-cols-2 gap-4">
          {fruits.map((fruit) => (
            <Card key={fruit.id} className="overflow-hidden">
              <CardContent className="p-4">
                {/* 果实展示 */}
                <View className="text-center mb-3">
                  <View className="relative inline-block">
                    <Text className="text-5xl">{getSeedEmoji(fruit.seedType)}</Text>
                    <View className="absolute -top-1 -right-1">
                      <Badge className="bg-amber-500 text-white text-xs px-1 py-0">
                        ✓
                      </Badge>
                    </View>
                  </View>
                </View>
                
                {/* 目标名称 */}
                <Text className="block text-center text-sm font-medium text-slate-800 mb-1 truncate">
                  {fruit.goalName}
                </Text>
                
                {/* 完成信息 */}
                <View className="flex items-center justify-center gap-1 mb-2">
                  <CalendarDays size={12} color="#64748b" />
                  <Text className="text-xs text-slate-500">
                    {formatDate(fruit.achievedAt)}
                  </Text>
                </View>
                
                {/* 坚持天数 */}
                <View className="bg-slate-50 rounded-lg px-2 py-1 mb-3">
                  <Text className="text-xs text-center text-slate-600">
                    坚持了 <Text className="font-bold text-emerald-600">{fruit.completedDays}</Text> 天
                  </Text>
                </View>
                
                {/* 轮回种植按钮 */}
                <Dialog open={replantDialogOpen && selectedFruit?.id === fruit.id} onOpenChange={(open) => {
                  setReplantDialogOpen(open)
                  if (open) setSelectedFruit(fruit)
                  else setSelectedFruit(null)
                }}
                >
                  <DialogTrigger asChild>
                    <Button size="sm" variant="outline" className="w-full">
                      <RefreshCw size={14} color="#10b981" />
                      <Text className="ml-1 text-xs">再种一次</Text>
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-sm">
                    <DialogHeader>
                      <DialogTitle className="text-lg">轮回种植</DialogTitle>
                    </DialogHeader>
                    
                    <View className="mt-4">
                      <Text className="text-sm text-slate-600 mb-3">
                        选择种子开启新一轮养成：
                      </Text>
                      
                      <View className="flex flex-wrap gap-2 mb-4">
                        {seeds.map((seed) => (
                          <Button
                            key={seed.type}
                            size="sm"
                            variant={selectedFruit?.seedType === seed.type ? 'default' : 'outline'}
                            onClick={() => {
                              if (selectedFruit) {
                                handleReplant(selectedFruit, seed.type)
                              }
                            }}
                          >
                            <Text className="text-lg mr-1">{seed.emoji}</Text>
                            <Text className="text-xs">{seed.name}</Text>
                          </Button>
                        ))}
                      </View>
                      
                      <View className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => setReplantDialogOpen(false)}
                        >
                          <Text className="text-xs">取消</Text>
                        </Button>
                        <Button
                          size="sm"
                          className="flex-1 bg-emerald-500 text-white"
                          disabled={replanting}
                          onClick={() => selectedFruit && handleReplant(selectedFruit)}
                        >
                          <Text className="text-xs">
                            {replanting ? '播种中...' : '同款再种'}
                          </Text>
                        </Button>
                      </View>
                    </View>
                  </DialogContent>
                </Dialog>
              </CardContent>
            </Card>
          ))}
        </View>
      )}

      {/* 成就激励 */}
      {fruits.length > 0 && fruits.length < 5 && (
        <Card className="mt-4 bg-gradient-to-r from-purple-50 to-pink-50">
          <CardContent className="p-4">
            <View className="text-center">
              <Text className="text-3xl mb-2">🌟</Text>
              <Text className="text-sm text-slate-600">
                再完成 {5 - fruits.length} 个目标，解锁「自律达人」称号！
              </Text>
            </View>
          </CardContent>
        </Card>
      )}

      {fruits.length >= 5 && (
        <Card className="mt-4 bg-gradient-to-r from-yellow-50 to-amber-50">
          <CardContent className="p-4">
            <View className="text-center">
              <Text className="text-3xl mb-2">👑</Text>
              <Text className="text-sm text-amber-600 font-medium">
                你是「自律达人」！已养成 {fruits.length} 个好习惯
              </Text>
            </View>
          </CardContent>
        </Card>
      )}
    </View>
  )
}

export default FruitsPage