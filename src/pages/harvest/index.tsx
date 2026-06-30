import { View, Text } from '@tarojs/components'
import { FC } from 'react'

const Harvest: FC = () => {
  return (
    <View className="min-h-screen bg-slate-50 p-4">
      <View className="bg-emerald-50 rounded-lg p-6 mb-4">
        <Text className="text-lg font-semibold text-emerald-600">🧺 我的果篮</Text>
        <Text className="text-sm text-emerald-500 mt-2">收集你辛勤耕耘收获的果实</Text>
      </View>
      
      <View className="bg-white rounded-lg p-4 shadow-sm">
        <Text className="text-gray-500">果篮内容建设中...</Text>
      </View>
    </View>
  )
}

export default Harvest