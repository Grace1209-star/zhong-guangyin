import { View, Text } from '@tarojs/components'
import { FC } from 'react'

const Garden: FC = () => {
  return (
    <View className="min-h-screen bg-slate-50 p-4">
      <View className="bg-emerald-50 rounded-lg p-6 mb-4">
        <Text className="text-lg font-semibold text-emerald-600">🏠 我的花园</Text>
        <Text className="text-sm text-emerald-500 mt-2">欢迎来到你的果园，这里是你种植的所有果树</Text>
      </View>
      
      <View className="bg-white rounded-lg p-4 shadow-sm">
        <Text className="text-gray-500">果园内容建设中...</Text>
      </View>
    </View>
  )
}

export default Garden