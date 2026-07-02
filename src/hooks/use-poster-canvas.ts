import { useCallback, useState } from 'react'
import Taro from '@tarojs/taro'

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

interface PosterData {
  fruits: Fruit[]
  stats: PosterStats
  wxacodeUrl: string
  userQuote: string
}

// 稀有度 → 边框颜色
const RARITY_COLORS: Record<string, string> = {
  basic: 'transparent',
  common: 'transparent',
  advanced: '#a7f3d0',
  rare: '#c4b5fd',
  legendary: '#fcd34d',
  easter: '#f9a8d4'
}

// 种子类型 → 稀有度
function getSeedRarity(seedType: string): string {
  const advanced = ['grape', 'peach', 'strawberry']
  const rare = ['blueberry', 'watermelon', 'mango']
  const legendary = ['pineapple', 'coconut']
  const easter = ['star', 'rainbow', 'golden_apple', 'moon_grape', 'rainbow_strawberry']

  if (easter.includes(seedType)) return 'easter'
  if (legendary.includes(seedType)) return 'legendary'
  if (rare.includes(seedType)) return 'rare'
  if (advanced.includes(seedType)) return 'advanced'
  return 'basic'
}

export function usePosterCanvas() {
  const [posterImage, setPosterImage] = useState<string>('')
  const [drawing, setDrawing] = useState(false)

  // 获取 Canvas 2D 上下文
  const getCanvasContext = useCallback(async (): Promise<any> => {
    return new Promise((resolve, reject) => {
      const query = Taro.createSelectorQuery()
      query
        .select('#posterCanvas')
        .fields({ node: true, size: true })
        .exec((res: any) => {
          if (!res || !res[0] || !res[0].node) {
            reject(new Error('Canvas 节点未找到'))
            return
          }
          const canvas = res[0].node
          const ctx = canvas.getContext('2d')
          const dpr = Taro.getSystemInfoSync().pixelRatio || 2
          canvas.width = 750 * dpr
          canvas.height = 1334 * dpr
          ctx.scale(dpr, dpr)
          resolve(ctx)
        })
    })
  }, [])

  // 绘制背景渐变
  const drawBackground = useCallback((ctx: any) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 1334)
    gradient.addColorStop(0, '#E8F5E9')
    gradient.addColorStop(0.4, '#FFF8E1')
    gradient.addColorStop(1, '#FFFFFF')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 750, 1334)

    // 装饰圆
    ctx.globalAlpha = 0.15
    ctx.fillStyle = '#059669'
    ctx.beginPath()
    ctx.arc(600, 150, 180, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#f59e0b'
    ctx.beginPath()
    ctx.arc(100, 1150, 200, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1
  }, [])

  // 绘制标题
  const drawTitle = useCallback((ctx: any) => {
    ctx.fillStyle = '#059669'
    ctx.font = 'bold 36px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('种一棵果树', 375, 90)
    ctx.fillText('等更好的自己 🌱', 375, 140)
  }, [])

  // 绘制数据卡片
  const drawStats = useCallback((ctx: any, stats: PosterStats) => {
    const cardY = 190
    const cardH = 130
    const cards = [
      { label: '收获', value: `${stats.fruitCount}颗`, x: 60 },
      { label: '累计坚持', value: `${stats.totalCheckIns}天`, x: 275 },
      { label: '种子图鉴', value: `${stats.seedProgress}/${stats.seedProgressTotal}`, x: 490 }
    ]

    cards.forEach((card) => {
      // 白色半透明卡片背景
      ctx.fillStyle = 'rgba(255,255,255,0.85)'
      ctx.beginPath()
      const w = 170
      const cardX = card.x
      const radius = 16
      ctx.moveTo(cardX + radius, cardY)
      ctx.lineTo(cardX + w - radius, cardY)
      ctx.quadraticCurveTo(cardX + w, cardY, cardX + w, cardY + radius)
      ctx.lineTo(cardX + w, cardY + cardH - radius)
      ctx.quadraticCurveTo(cardX + w, cardY + cardH, cardX + w - radius, cardY + cardH)
      ctx.lineTo(cardX + radius, cardY + cardH)
      ctx.quadraticCurveTo(cardX, cardY + cardH, cardX, cardY + cardH - radius)
      ctx.lineTo(cardX, cardY + radius)
      ctx.quadraticCurveTo(cardX, cardY, cardX + radius, cardY)
      ctx.closePath()
      ctx.fill()

      // 阴影
      ctx.shadowColor = 'rgba(0,0,0,0.06)'
      ctx.shadowBlur = 8
      ctx.shadowOffsetY = 2
      ctx.fill()
      ctx.shadowColor = 'transparent'
      ctx.shadowBlur = 0
      ctx.shadowOffsetY = 0

      // 数值
      ctx.fillStyle = '#059669'
      ctx.font = 'bold 40px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(card.value, cardX + w / 2, cardY + 55)

      // 标签
      ctx.fillStyle = '#64748b'
      ctx.font = '20px sans-serif'
      ctx.fillText(card.label, cardX + w / 2, cardY + 100)
    })
  }, [])

  // 绘制果实陈列区
  const drawFruitsGrid = useCallback((ctx: any, fruits: Fruit[]) => {
    const startY = 360
    const cols = 4
    const cellSize = 120
    const gap = 20
    const marginLeft = 75

    const displayFruits = fruits.slice(0, 16)

    displayFruits.forEach((fruit, index) => {
      const col = index % cols
      const row = Math.floor(index / cols)
      const x = marginLeft + col * (cellSize + gap)
      const y = startY + row * (cellSize + gap)

      const rarity = getSeedRarity(fruit.seedType)
      const borderColor = RARITY_COLORS[rarity] || 'transparent'

      // 背景
      ctx.fillStyle = 'rgba(255,255,255,0.7)'
      ctx.beginPath()
      const radius = 16
      ctx.moveTo(x + radius, y)
      ctx.lineTo(x + cellSize - radius, y)
      ctx.quadraticCurveTo(x + cellSize, y, x + cellSize, y + radius)
      ctx.lineTo(x + cellSize, y + cellSize - radius)
      ctx.quadraticCurveTo(x + cellSize, y + cellSize, x + cellSize - radius, y + cellSize)
      ctx.lineTo(x + radius, y + cellSize)
      ctx.quadraticCurveTo(x, y + cellSize, x, y + cellSize - radius)
      ctx.lineTo(x, y + radius)
      ctx.quadraticCurveTo(x, y, x + radius, y)
      ctx.closePath()
      ctx.fill()

      // 稀有度边框
      if (borderColor !== 'transparent') {
        ctx.strokeStyle = borderColor
        ctx.lineWidth = 2
        ctx.stroke()
      }

      // Emoji
      ctx.font = '56px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(fruit.seedEmoji || '🍎', x + cellSize / 2, y + cellSize / 2)
    })

    // 超出 16 颗提示
    if (fruits.length > 16) {
      ctx.fillStyle = '#64748b'
      ctx.font = '22px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(`+${fruits.length - 16} 颗更多果实`, 375, startY + 4 * (cellSize + gap) + 30)
    }

    // 空位虚线
    if (fruits.length < 16) {
      for (let i = fruits.length; i < 16; i++) {
        const col = i % cols
        const row = Math.floor(i / cols)
        const x = marginLeft + col * (cellSize + gap)
        const y = startY + row * (cellSize + gap)

        ctx.strokeStyle = '#d1d5db'
        ctx.lineWidth = 1
        ctx.setLineDash([4, 4])
        ctx.beginPath()
        const radius = 16
        ctx.moveTo(x + radius, y)
        ctx.lineTo(x + cellSize - radius, y)
        ctx.quadraticCurveTo(x + cellSize, y, x + cellSize, y + radius)
        ctx.lineTo(x + cellSize, y + cellSize - radius)
        ctx.quadraticCurveTo(x + cellSize, y + cellSize, x + cellSize - radius, y + cellSize)
        ctx.lineTo(x + radius, y + cellSize)
        ctx.quadraticCurveTo(x, y + cellSize, x, y + cellSize - radius)
        ctx.lineTo(x, y + radius)
        ctx.quadraticCurveTo(x, y, x + radius, y)
        ctx.closePath()
        ctx.stroke()
        ctx.setLineDash([])

        ctx.fillStyle = '#9ca3af'
        ctx.font = '20px sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText('等待收获', x + cellSize / 2, y + cellSize / 2)
      }
    }
  }, [])

  // 绘制治愈金句
  const drawQuote = useCallback((ctx: any, quote: string) => {
    const gridHeight = Math.ceil(Math.min(16, 20) / 4) * 140
    const quoteY = 360 + gridHeight + 40

    ctx.fillStyle = '#1e293b'
    ctx.font = '24px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(`「 ${quote} 」`, 375, quoteY)
  }, [])

  // 绘制小程序码区域
  const drawWxacode = useCallback((ctx: any) => {
    const cardY = 1100
    const cardH = 180

    // 白色卡片背景
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    const r = 24
    const x = 135
    const w = 480
    ctx.moveTo(x + r, cardY)
    ctx.lineTo(x + w - r, cardY)
    ctx.quadraticCurveTo(x + w, cardY, x + w, cardY + r)
    ctx.lineTo(x + w, cardY + cardH - r)
    ctx.quadraticCurveTo(x + w, cardY + cardH, x + w - r, cardY + cardH)
    ctx.lineTo(x + r, cardY + cardH)
    ctx.quadraticCurveTo(x, cardY + cardH, x, cardY + cardH - r)
    ctx.lineTo(x, cardY + r)
    ctx.quadraticCurveTo(x, cardY, x + r, cardY)
    ctx.closePath()
    ctx.fill()

    // 小程序码占位（280x280 设计尺寸，开发环境使用占位图形，生产环境 ctx.drawImage 加载真实 wxacode）
    ctx.fillStyle = '#e2e8f0'
    ctx.beginPath()
    const qrSize = 120
    const qrX = x + 30
    const qrY = cardY + 30
    ctx.moveTo(qrX + 12, qrY)
    ctx.lineTo(qrX + qrSize - 12, qrY)
    ctx.quadraticCurveTo(qrX + qrSize, qrY, qrX + qrSize, qrY + 12)
    ctx.lineTo(qrX + qrSize, qrY + qrSize - 12)
    ctx.quadraticCurveTo(qrX + qrSize, qrY + qrSize, qrX + qrSize - 12, qrY + qrSize)
    ctx.lineTo(qrX + 12, qrY + qrSize)
    ctx.quadraticCurveTo(qrX, qrY + qrSize, qrX, qrY + qrSize - 12)
    ctx.lineTo(qrX, qrY + 12)
    ctx.quadraticCurveTo(qrX, qrY, qrX + 12, qrY)
    ctx.closePath()
    ctx.fill()

    ctx.fillStyle = '#94a3b8'
    ctx.font = '28px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('📱', qrX + qrSize / 2, qrY + qrSize / 2 + 5)

    // 引导文案
    ctx.fillStyle = '#64748b'
    ctx.font = '18px sans-serif'
    ctx.fillText('扫码来看看我的果园', qrX + qrSize + 120, cardY + 85)

    ctx.fillStyle = '#059669'
    ctx.font = 'bold 20px sans-serif'
    ctx.fillText('种光阴', qrX + qrSize + 120, cardY + 115)
  }, [])

  // 主绘制函数
  const drawPoster = useCallback(async (data: PosterData) => {
    setDrawing(true)
    try {
      const ctx = await getCanvasContext()

      drawBackground(ctx)
      drawTitle(ctx)
      drawStats(ctx, data.stats)
      drawFruitsGrid(ctx, data.fruits)
      drawQuote(ctx, data.userQuote)
      drawWxacode(ctx)

      // 导出图片
      const tempFilePath = await new Promise<string>((resolve, reject) => {
        Taro.canvasToTempFilePath({
          canvas: (Taro as any).getCurrentInstance
            ? undefined
            : undefined,
          canvasId: 'posterCanvas',
          quality: 1,
          success: (res: any) => resolve(res.tempFilePath),
          fail: (err: any) => reject(err)
        })
      }).catch(() => {
        // 备用方案：使用 createSelectorQuery 获取 canvas 节点
        return new Promise<string>((resolve, reject) => {
          const query = Taro.createSelectorQuery()
          query
            .select('#posterCanvas')
            .fields({ node: true, size: true })
            .exec((res: any) => {
              if (res && res[0] && res[0].node) {
                Taro.canvasToTempFilePath({
                  canvas: res[0].node,
                  quality: 1,
                  success: (r: any) => resolve(r.tempFilePath),
                  fail: (e: any) => reject(e)
                })
              } else {
                reject(new Error('Canvas node not found'))
              }
            })
        })
      })

      setPosterImage(tempFilePath)
    } catch (err) {
      console.error('海报绘制失败:', err)
      Taro.showToast({ title: '海报生成失败，请重试', icon: 'error', duration: 2000 })
    } finally {
      setDrawing(false)
    }
  }, [getCanvasContext, drawBackground, drawTitle, drawStats, drawFruitsGrid, drawQuote, drawWxacode])

  return { posterImage, drawing, drawPoster }
}
