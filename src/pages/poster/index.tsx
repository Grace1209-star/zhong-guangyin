import { View, Text, Canvas, Image } from '@tarojs/components'
import Taro, { useReady, useShareAppMessage } from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { usePosterCanvas } from '@/hooks/use-poster-canvas'
import { Share2, Download, RefreshCw, ArrowLeft } from 'lucide-react-taro'
import type { FC } from 'react'
import { ALL_SEEDS } from '@/config/seed-unlock'

interface Fruit {
  id: number
  goalName: string
  seedType: string
  seedEmoji: string
  completedDays: number
  achievedAt: string
}

interface PosterStats {
  fruitCount: number
  totalCheckIns: number
  streakDays: number
  seedProgress: number
  seedProgressTotal: number
}

// 根据数据选择治愈金句
function getUserQuote(fruitCount: number, streakDays: number): string {
  if (fruitCount >= 10) return '你在发光，你知道吗 🌟'
  if (streakDays >= 30) return '每一份坚持都算数 💪'
  if (fruitCount >= 5) return '坚持的你真好看 ✨'
  if (fruitCount >= 3) return '离果实又近了一步 🍎'
  const quotes = [
    '种子正在悄悄长大',
    '慢慢来，才比较快',
    '温柔地坚持，就很好',
    '你种下的每一天都在成长'
  ]
  return quotes[Math.floor(Math.random() * quotes.length)]
}

// ==================== 本地存储工具 ====================
const GOALS_KEY = 'local_goals'
const CHECKINS_KEY = 'local_checkins'

const PosterPage: FC = () => {
  const [loading, setLoading] = useState(true)
  const [fruits, setFruits] = useState<Fruit[]>([])
  const [stats, setStats] = useState<PosterStats>({
    fruitCount: 0,
    totalCheckIns: 0,
    streakDays: 0,
    seedProgress: 0,
    seedProgressTotal: 15
  })
  const [wxacodeUrl, setWxacodeUrl] = useState('')
  const [userQuote, setUserQuote] = useState('')
  const [generated, setGenerated] = useState(false)

  const { posterImage, drawing, drawPoster } = usePosterCanvas()

  // 加载数据
  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      // 纯本地模式：从 local_goals + local_checkins 计算
      const goals: any[] = (() => {
        try {
          const raw = Taro.getStorageSync(GOALS_KEY)
          return Array.isArray(raw) ? raw : []
        } catch {
          return []
        }
      })()
      const checkIns: any[] = (() => {
        try {
          const raw = Taro.getStorageSync(CHECKINS_KEY)
          return Array.isArray(raw) ? raw : []
        } catch {
          return []
        }
      })()

      // 果实：status === 'completed' 的目标
      const fruitList: Fruit[] = goals
        .filter((g: any) => g.status === 'completed')
        .sort((a: any, b: any) => {
          const aTime = a.lastCheckinDate ? new Date(a.lastCheckinDate).getTime() : 0
          const bTime = b.lastCheckinDate ? new Date(b.lastCheckinDate).getTime() : 0
          return bTime - aTime
        })
        .map((g: any, idx: number) => {
          const seed = ALL_SEEDS.find(s => s.type === (g.seedType || 'apple'))
          return {
            id: idx + 1,
            goalName: g.name || '未命名',
            seedType: g.seedType || 'apple',
            seedEmoji: seed?.emoji || '🍎',
            completedDays: g.completedDays || 0,
            achievedAt: g.lastCheckinDate || g.createdAt || new Date().toISOString(),
          }
        })

      // 总体统计
      const totalCheckIns = checkIns.length
      const checkInDateSet = new Set(checkIns.map((r: any) => r.date))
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

      // 解锁种子数
      const unlockedSeedCount = (() => {
        try {
          const raw = Taro.getStorageSync('seedUnlockState')
          if (!raw) return 0
          return raw.unlockedSeeds?.length || 0
        } catch {
          return 0
        }
      })()

      setFruits(fruitList)
      setUserQuote(getUserQuote(fruitList.length, streakDays))
      setStats({
        fruitCount: fruitList.length,
        totalCheckIns,
        streakDays,
        seedProgress: unlockedSeedCount,
        seedProgressTotal: 15,
      })
      // 本地模式没有小程序码后端接口，留空即可，海报 hook 应能容错
      setWxacodeUrl('')
    } catch (error) {
      console.error('加载海报数据失败:', error)
      Taro.showToast({ title: '数据加载失败', icon: 'error' })
    } finally {
      setLoading(false)
    }
  }

  // Canvas 就绪后绘制海报
  useReady(() => {
    if (!loading && fruits.length > 0) {
      setTimeout(() => {
        drawPoster({
          fruits,
          stats,
          wxacodeUrl,
          userQuote
        }).then(() => setGenerated(true))
      }, 300)
    }
  })

  // 数据变化时重新绘制
  useEffect(() => {
    if (!loading && fruits.length > 0 && !generated) {
      // useReady 已处理
    }
  }, [loading, fruits])

  // 重试绘制
  const handleRetry = () => {
    setGenerated(false)
    drawPoster({
      fruits,
      stats,
      wxacodeUrl,
      userQuote
    }).then(() => setGenerated(true))
  }

  // 保存到相册
  const handleSaveToAlbum = async () => {
    if (!posterImage) {
      Taro.showToast({ title: '海报尚未生成', icon: 'none' })
      return
    }

    try {
      const setting = await Taro.getSetting()
      if (!setting.authSetting['scope.writePhotosAlbum']) {
        try {
          await Taro.authorize({ scope: 'scope.writePhotosAlbum' })
        } catch {
          Taro.showModal({
            title: '保存图片需要相册权限',
            content: '请在设置中允许「保存到相册」权限',
            confirmText: '去设置',
            success: (res) => {
              if (res.confirm) Taro.openSetting()
            }
          })
          return
        }
      }

      await Taro.saveImageToPhotosAlbum({ filePath: posterImage })
      Taro.showToast({ title: '已保存到相册', icon: 'success' })
    } catch (err: any) {
      if (err.errMsg?.includes('auth deny')) {
        Taro.showModal({
          title: '保存图片需要相册权限',
          content: '请在设置中允许「保存到相册」权限',
          confirmText: '去设置',
          success: (res) => {
            if (res.confirm) Taro.openSetting()
          }
        })
      } else {
        Taro.showToast({ title: '保存失败，请重试', icon: 'error' })
      }
    }
  }

  // 分享给好友
  const handleShare = () => {
    if (!posterImage) {
      Taro.showToast({ title: '海报尚未生成', icon: 'none' })
      return
    }
    Taro.showShareImageMenu({ path: posterImage }).catch(() => {
      Taro.showToast({ title: '分享失败，请保存后手动分享', icon: 'none' })
    })
  }

  // 配置分享
  useShareAppMessage(() => {
    return {
      title: '来看看我的光阴果园吧 🌳',
      path: '/pages/calendar/index',
      imageUrl: posterImage || undefined
    }
  })

  return (
    <View className="min-h-screen bg-slate-50">
      {/* 顶部导航 */}
      <View className="bg-white px-4 py-3 flex items-center border-b border-slate-100">
        <View onClick={() => Taro.navigateBack()} className="p-1">
          <ArrowLeft size={22} color="#334155" />
        </View>
        <Text className="flex-1 text-center text-base font-medium text-slate-800">
          我的果园海报
        </Text>
        <View className="w-6" />
      </View>

      {/* Loading 状态 */}
      {loading && (
        <View className="flex flex-col items-center justify-center py-20">
          <Text className="text-4xl mb-4">🌱</Text>
          <Text className="text-slate-500 text-sm">正在准备海报素材...</Text>
        </View>
      )}

      {/* 空状态 */}
      {!loading && fruits.length === 0 && (
        <View className="flex flex-col items-center justify-center py-20">
          <Text className="text-5xl mb-4">🍂</Text>
          <Text className="text-slate-600 text-base font-medium mb-2">
            还没有收获果实呢
          </Text>
          <Text className="text-slate-400 text-sm mb-6">
            完成一个目标，来生成你的第一张果园海报吧
          </Text>
          <Button
            className="bg-emerald-500 text-white"
            onClick={() => Taro.switchTab({ url: '/pages/calendar/index' })}
          >
            <Text className="text-sm">去花园看看</Text>
          </Button>
        </View>
      )}

      {/* 海报内容 */}
      {!loading && fruits.length > 0 && (
        <View className="p-4">
          {/* Canvas 隐藏 */}
          <Canvas
            type="2d"
            id="posterCanvas"
            canvasId="posterCanvas"
            className="poster-canvas-hidden"
            style={{
              width: '750px',
              height: '1334px',
              position: 'fixed',
              left: '-9999px',
              top: '0'
            }}
          />

          {/* 绘制中 */}
          {drawing && (
            <Card className="mb-4">
              <CardContent className="p-8 flex flex-col items-center">
                <Text className="text-3xl mb-3">🎨</Text>
                <Text className="text-slate-600 text-sm mb-1">海报生成中...</Text>
                <Text className="text-slate-400 text-xs">正在绘制你的果园</Text>
              </CardContent>
            </Card>
          )}

          {/* 海报预览 */}
          {posterImage && !drawing && (
            <Card className="mb-4 overflow-hidden">
              <CardContent className="p-0">
                <View onClick={() => Taro.previewImage({ urls: [posterImage], current: posterImage })}>
                  <Image
                    src={posterImage}
                    mode="widthFix"
                    className="w-full"
                    style={{ width: '100%' }}
                  />
                </View>
              </CardContent>
            </Card>
          )}

          {/* 失败重试 */}
          {!posterImage && !drawing && generated === false && (
            <Card className="mb-4">
              <CardContent className="p-8 flex flex-col items-center">
                <Text className="text-3xl mb-3">😢</Text>
                <Text className="text-slate-600 text-sm mb-4">
                  海报生成失败，请检查网络后重试
                </Text>
                <Button variant="outline" className="flex items-center gap-2" onClick={handleRetry}>
                  <RefreshCw size={14} color="#059669" />
                  <Text className="text-xs">重试</Text>
                </Button>
              </CardContent>
            </Card>
          )}

          {/* 操作按钮 */}
          {posterImage && !drawing && (
            <View className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1 flex items-center justify-center gap-2"
                onClick={handleSaveToAlbum}
              >
                <Download size={16} color="#059669" />
                <Text className="text-sm">保存到相册</Text>
              </Button>
              <Button
                className="flex-1 bg-emerald-500 text-white flex items-center justify-center gap-2"
                onClick={handleShare}
              >
                <Share2 size={16} color="#ffffff" />
                <Text className="text-sm">分享给好友</Text>
              </Button>
            </View>
          )}

          {/* 提示 */}
          {posterImage && !drawing && (
            <View className="mt-4 text-center">
              <Text className="text-xs text-slate-400">
                点击海报可放大预览 / 长按可直接保存
              </Text>
            </View>
          )}
        </View>
      )}
    </View>
  )
}

export default PosterPage
