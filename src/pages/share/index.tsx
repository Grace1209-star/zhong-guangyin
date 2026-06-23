import { useState, useEffect } from 'react'
import { View, Text } from '@tarojs/components'
import { Network } from '@/network'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button as UIButton } from '@/components/ui/button'
import { Input as UIInput } from '@/components/ui/input'
import { Heart, MessageCircle, Send, Sparkles } from 'lucide-react-taro'
import Taro from '@tarojs/taro'

interface ShareItem {
  id: number
  content: string
  author: string
  goalId: number | null
  goalName: string | null
  likes: number
  createdAt: string
}

export default function SharePage() {
  const [shares, setShares] = useState<ShareItem[]>([])
  const [newContent, setNewContent] = useState('')
  const [loading, setLoading] = useState(true)
  const [posting, setPosting] = useState(false)

  useEffect(() => {
    fetchShares()
  }, [])

  const fetchShares = async () => {
    try {
      setLoading(true)
      const res = await Network.request({
        url: '/api/shares'
      })
      console.log('shares response:', res)
      setShares(res?.data || [])
    } catch (err) {
      console.error('fetch shares error:', err)
    } finally {
      setLoading(false)
    }
  }

  const handlePost = async () => {
    if (!newContent.trim()) {
      Taro.showToast({ title: '请输入内容', icon: 'none' })
      return
    }

    try {
      setPosting(true)
      const res = await Network.request({
        url: '/api/shares',
        method: 'POST',
        data: { content: newContent.trim(), author: '自律达人' }
      })
      console.log('post share response:', res)
      
      if (res?.data) {
        setShares([res.data, ...shares])
        setNewContent('')
        Taro.showToast({ title: '发布成功', icon: 'success' })
      }
    } catch (err) {
      console.error('post share error:', err)
      Taro.showToast({ title: '发布失败', icon: 'none' })
    } finally {
      setPosting(false)
    }
  }

  const handleLike = async (id: number) => {
    try {
      const res = await Network.request({
        url: `/api/shares/${id}/like`,
        method: 'POST'
      })
      console.log('like response:', res)
      
      if (res?.data) {
        setShares(shares.map(item => 
          item.id === id ? { ...item, likes: res.data.likes } : item
        ))
      }
    } catch (err) {
      console.error('like share error:', err)
    }
  }

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    
    if (diff < 60000) return '刚刚'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`
    if (diff < 604800000) return `${Math.floor(diff / 86400000)}天前`
    
    return date.toLocaleDateString()
  }

  return (
    <View className="min-h-screen bg-gray-50 p-4">
      {/* 发布区域 */}
      <Card className="mb-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles size={20} color="#059669" />
            <Text className="block text-lg font-semibold">分享你的自律心得</Text>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <View className="bg-gray-50 rounded-xl p-3 mb-3">
            <UIInput
              className="w-full bg-transparent"
              placeholder="今天有什么收获？分享一下你的自律故事..."
              value={newContent}
              onInput={(e) => setNewContent(e.detail.value)}
              maxlength={500}
            />
          </View>
          <View className="flex flex-row justify-between items-center">
            <Text className="text-xs text-gray-400">{newContent.length}/500</Text>
            <UIButton
              size="sm"
              onClick={handlePost}
              disabled={posting || !newContent.trim()}
            >
              <View className="flex items-center gap-1">
                <Send size={16} color={posting || !newContent.trim() ? '#9ca3af' : '#fff'} />
                <Text className="text-white">{posting ? '发布中...' : '发布'}</Text>
              </View>
            </UIButton>
          </View>
        </CardContent>
      </Card>

      {/* 分享列表 */}
      <Card>
        <CardHeader>
          <CardTitle>
            <Text className="block text-lg font-semibold">交流分享区</Text>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <View className="py-8">
              <Text className="block text-center text-gray-400">加载中...</Text>
            </View>
          ) : shares.length === 0 ? (
            <View className="py-8">
              <Text className="block text-center text-gray-400">还没有分享内容</Text>
              <Text className="block text-center text-gray-400 text-xs mt-2">
                来分享你的第一条自律心得吧！
              </Text>
            </View>
          ) : (
            <View className="space-y-3">
              {shares.map((item) => (
                <View
                  key={item.id}
                  className="bg-white rounded-xl p-3 border border-gray-100"
                >
                  {/* 作者和时间 */}
                  <View className="flex flex-row items-center justify-between mb-2">
                    <View className="flex items-center gap-2">
                      <View className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
                        <Text className="text-emerald-600 text-xs">
                          {item.author.charAt(0)}
                        </Text>
                      </View>
                      <Text className="text-sm font-medium text-gray-700">
                        {item.author}
                      </Text>
                    </View>
                    <Text className="text-xs text-gray-400">
                      {formatTime(item.createdAt)}
                    </Text>
                  </View>

                  {/* 内容 */}
                  <Text className="block text-sm text-gray-600 mb-2 leading-relaxed">
                    {item.content}
                  </Text>

                  {/* 关联目标 */}
                  {item.goalName && (
                    <View className="bg-emerald-50 rounded-lg px-2 py-1 mb-2 inline-flex">
                      <Text className="text-xs text-emerald-600">
                        🎯 {item.goalName}
                      </Text>
                    </View>
                  )}

                  {/* 操作按钮 */}
                  <View className="flex flex-row items-center gap-4 pt-2 border-t border-gray-50">
                    <View
                      className="flex items-center gap-1"
                      onClick={() => handleLike(item.id)}
                    >
                      <Heart size={16} color="#ef4444" />
                      <Text className="text-xs text-gray-500">{item.likes || 0}</Text>
                    </View>
                    <View className="flex items-center gap-1">
                      <MessageCircle size={16} color="#64748b" />
                      <Text className="text-xs text-gray-500">0</Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}
        </CardContent>
      </Card>
    </View>
  )
}