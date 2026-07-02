import { useEffect, useState } from 'react'
import { View, Text } from '@tarojs/components'

interface GreetingData {
  quote: string
  author: string
  greeting: string
}

interface WeatherData {
  icon: string
  text: string
  tip: string
}

// ==================== 治愈金句库 ====================
const QUOTES: GreetingData[] = [
  { quote: '种一棵树最好的时间是十年前，其次是现在。', author: '谚语', greeting: '种下的每一天，都在长成更好的自己。' },
  { quote: '慢慢来，比较快。', author: '种光阴', greeting: '不用急，种子会按自己的节奏发芽。' },
  { quote: '温柔地坚持，就很好。', author: '种光阴', greeting: '不催促，不焦虑，今天也辛苦了。' },
  { quote: '你种下的每一天都在悄悄长大。', author: '种光阴', greeting: '不是打卡，是种一棵树。' },
  { quote: '习惯像植物，需要每天的浇灌。', author: '种光阴', greeting: '微小进步 × 时间 = 复利。' },
  { quote: '今天的你，比昨天又多长了一点。', author: '种光阴', greeting: '看见了吗？叶子又绿了一些。' },
  { quote: '阳光和雨水都会来的。', author: '种光阴', greeting: '保持好心情，种子会感受到的。' },
  { quote: '不需要完美，只需要持续。', author: '种光阴', greeting: '断了一天也没关系，明天再种回去。' }
]

// ==================== 季节天气文案 ====================
const WEATHER_PRESETS: WeatherData[] = [
  { icon: '☀️', text: '晴', tip: '阳光正好，适合给种子晒晒太阳' },
  { icon: '⛅', text: '多云', tip: '光线温柔，记得抬头看看天' },
  { icon: '🌧️', text: '小雨', tip: '雨天也不打扰，听一首安静的歌' },
  { icon: '🌈', text: '雨后', tip: '雨过天晴，你的坚持也是' },
  { icon: '🌙', text: '夜晚', tip: '今天也辛苦了，安心入梦' },
  { icon: '🌸', text: '微风', tip: '春日和煦，最适合播种新希望' }
]

function pickByHour<T>(arr: T[]): T {
  return arr[new Date().getHours() % arr.length]
}

function pickByDate<T>(arr: T[]): T {
  // 用日期保证同一天显示稳定
  const today = new Date()
  const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate()
  return arr[seed % arr.length]
}

export default function GreetingHeader() {
  const [greeting, setGreeting] = useState<GreetingData | null>(null)
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // 纯本地模式：根据日期时间从静态库选一条
    setGreeting(pickByDate(QUOTES))
    setWeather(pickByHour(WEATHER_PRESETS))
    setLoading(false)
  }, [])

  if (loading) {
    return (
      <View className="bg-gradient-to-r from-emerald-50 to-amber-50 rounded-2xl p-4 mb-4">
        <View className="animate-pulse">
          <View className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
          <View className="h-3 bg-gray-200 rounded w-1/2" />
        </View>
      </View>
    )
  }

  return (
    <View className="bg-gradient-to-r from-emerald-50 to-amber-50 rounded-2xl p-4 mb-4">
      {/* 天气信息 */}
      {weather && (
        <View className="flex flex-row items-center gap-2 mb-3">
          <View className="flex items-center gap-1">
            <Text className="text-xl">{weather.icon}</Text>
            <Text className="text-sm text-gray-600">{weather.text}</Text>
          </View>
        </View>
      )}

      {/* 问候语 */}
      {greeting && (
        <View>
          <Text className="block text-base font-medium text-gray-800 mb-2">
            {greeting.greeting}
          </Text>
          <View className="bg-white bg-opacity-50 rounded-xl p-3">
            <Text className="block text-sm text-emerald-700 italic">
              &quot;{greeting.quote}&quot;
            </Text>
            <Text className="block text-xs text-gray-500 mt-1">
              —— {greeting.author}
            </Text>
          </View>
        </View>
      )}

      {/* 天气提示 */}
      {weather && (
        <Text className="block text-xs text-gray-500 mt-3">
          {weather.tip}
        </Text>
      )}
    </View>
  )
}
