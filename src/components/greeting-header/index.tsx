import { useEffect, useState } from 'react'
import { View, Text } from '@tarojs/components'
import { Network } from '@/network'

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

export default function GreetingHeader() {
  const [greeting, setGreeting] = useState<GreetingData | null>(null)
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const greetingRes = await Network.request({
        url: '/api/greeting/daily'
      })
      const weatherRes = await Network.request({
        url: '/api/greeting/weather'
      })
      
      console.log('greeting response:', greetingRes)
      console.log('weather response:', weatherRes)
      
      setGreeting(greetingRes?.data || null)
      setWeather(weatherRes?.data || null)
    } catch (err) {
      console.error('fetch greeting error:', err)
    } finally {
      setLoading(false)
    }
  }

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