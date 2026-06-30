import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { FC, useEffect } from 'react'

const IntroPage: FC = () => {
  // 检查是否已看过介绍页，已看过则直接跳转首页
  useEffect(() => {
    const hasSeenIntro = Taro.getStorageSync('hasSeenIntro')
    if (hasSeenIntro) {
      Taro.switchTab({ url: '/pages/calendar/index' })
    }
  }, [])

  const handleStart = () => {
    // 标记已看过介绍页
    Taro.setStorageSync('hasSeenIntro', true)
    // 跳转到首页
    Taro.switchTab({ url: '/pages/calendar/index' })
  }

  const features = [
    { icon: '🌱', title: '播种目标', desc: '种下一颗种子，许下一个承诺' },
    { icon: '🌳', title: '每日浇水', desc: '每天打卡，见证小树长大' },
    { icon: '🌸', title: '开花结果', desc: '坚持到开花，收获专属果实' },
    { icon: '🏆', title: '永久藏品', desc: '每一颗果实，都是你的勋章' }
  ]

  return (
    <View className="min-h-screen bg-gradient-to-b from-emerald-50 via-teal-50 to-white p-6">
      {/* 顶部：产品名称 + Slogan */}
      <View className="text-center mb-8 pt-8">
        <Text className="block text-3xl font-bold text-emerald-600 mb-4">果园日记 🌱</Text>
        <Text className="block text-lg text-slate-600">种一棵果树，等更好的自己</Text>
      </View>

      {/* 中间：产品介绍 */}
      <Card className="mb-6 border-0 shadow-lg bg-white bg-opacity-80">
        <CardContent className="p-6">
          <Text className="block text-base text-slate-700 leading-relaxed text-center">
            果园日记是一款治愈系打卡小程序。{'\n'}
            把你的目标变成一棵果树，每天浇水打卡，{'\n'}
            看着它从种子发芽长大、开花结果。{'\n'}
            当果实成熟，收获的不仅是水果，{'\n'}
            更是坚持的自己。
          </Text>
        </CardContent>
      </Card>

      {/* 功能亮点 */}
      <View className="mb-8">
        <Text className="block text-center text-slate-500 text-sm mb-4">功能亮点</Text>
        <View className="grid grid-cols-2 gap-4">
          {features.map((feature, index) => (
            <Card key={index} className="border-0 shadow-sm bg-white bg-opacity-60">
              <CardContent className="p-4 text-center">
                <Text className="block text-3xl mb-2">{feature.icon}</Text>
                <Text className="block text-sm font-medium text-slate-800 mb-1">{feature.title}</Text>
                <Text className="block text-xs text-slate-500">{feature.desc}</Text>
              </CardContent>
            </Card>
          ))}
        </View>
      </View>

      {/* 底部装饰 */}
      <View className="text-center mb-6">
        <Text className="block text-4xl">🌳 🌿 🌸 🍎</Text>
      </View>

      {/* 底部：开始按钮 */}
      <View className="px-4 pb-8">
        <Button
          className="w-full bg-emerald-500 hover:bg-emerald-600 text-white rounded-full py-4 text-lg font-medium shadow-lg"
          onClick={handleStart}
        >
          开始播种 🌱
        </Button>
      </View>

      {/* 底部提示 */}
      <View className="text-center pb-4">
        <Text className="block text-xs text-slate-400">每天浇水，收获满满果实</Text>
      </View>
    </View>
  )
}

export default IntroPage