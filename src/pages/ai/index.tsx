import { View, Text, ScrollView } from '@tarojs/components'
import { useLoad, useDidShow } from '@tarojs/taro'
import { useState, useRef } from 'react'
import { Network } from '@/network'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Sparkles, Send, User, Bot } from 'lucide-react-taro'
import type { FC } from 'react'

interface Message {
  id: number
  role: 'user' | 'assistant'
  content: string
  createdAt: string
}

interface CheckInStats {
  totalCheckIns: number
  streakDays: number
  mostCheckedGoal: string
}

const AIPage: FC = () => {
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [stats, setStats] = useState<CheckInStats | null>(null)
  const scrollViewRef = useRef<string>(`scroll-${Date.now()}`)

  useLoad(() => {
    console.log('AI助手页面加载')
  })

  useDidShow(() => {
    loadStats()
    loadMessages()
  })

  const loadStats = async () => {
    try {
      const res = await Network.request({
        url: '/api/checkins/stats',
        method: 'GET'
      })
      console.log('统计数据:', res.data)
      
      if (res.data?.code === 200) {
        setStats(res.data.data)
      }
    } catch (error) {
      console.error('加载统计失败:', error)
    }
  }

  const loadMessages = async () => {
    try {
      const res = await Network.request({
        url: '/api/ai/messages',
        method: 'GET'
      })
      console.log('历史消息:', res.data)
      
      if (res.data?.code === 200) {
        setMessages(res.data.data || [])
      }
    } catch (error) {
      console.error('加载消息失败:', error)
    }
  }

  const sendMessage = async () => {
    if (!inputValue.trim() || loading) {
      return
    }

    const userMessage = inputValue.trim()
    setInputValue('')
    setLoading(true)

    // 添加用户消息
    const newUserMsg: Message = {
      id: Date.now(),
      role: 'user',
      content: userMessage,
      createdAt: new Date().toISOString()
    }
    setMessages((prev) => [...prev, newUserMsg])

    try {
      const res = await Network.request({
        url: '/api/ai/chat',
        method: 'POST',
        data: {
          message: userMessage,
          stats: stats
        }
      })
      console.log('AI回复:', res.data)
      
      if (res.data?.code === 200) {
        const aiMessage: Message = {
          id: Date.now() + 1,
          role: 'assistant',
          content: res.data.data?.reply || '抱歉，我暂时无法回答这个问题。',
          createdAt: new Date().toISOString()
        }
        setMessages((prev) => [...prev, aiMessage])
      }
    } catch (error) {
      console.error('发送消息失败:', error)
      const errorMessage: Message = {
        id: Date.now() + 1,
        role: 'assistant',
        content: '抱歉，我遇到了一些问题，请稍后再试。',
        createdAt: new Date().toISOString()
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  const quickActions = [
    { label: '今日建议', prompt: '请根据我的打卡情况给出今日的建议' },
    { label: '激励话语', prompt: '请给我一些激励的话语' },
    { label: '调整计划', prompt: '我应该如何调整我的自律计划？' },
    { label: '分析进度', prompt: '请分析我目前的进度和表现' }
  ]

  const handleQuickAction = (prompt: string) => {
    setInputValue(prompt)
  }

  if (messages.length === 0 && !loading) {
    return (
      <View className="min-h-screen bg-slate-50 p-4 pb-20">
        {/* 标题区 */}
        <Text className="block text-2xl font-semibold text-slate-800 mb-2">
          AI 助手
        </Text>
        <Text className="text-sm text-slate-500 mb-6">
          我会根据你的打卡数据提供个性化建议
        </Text>

        {/* 欢迎卡片 */}
        <Card className="mb-6">
          <CardContent className="p-8 text-center">
            <Sparkles size={48} color="#059669" className="mx-auto mb-4" />
            <Text className="text-lg font-medium text-slate-800 mb-2">
              自律养成 AI 助手
            </Text>
            <Text className="text-sm text-slate-500">
              我是你的自律陪伴者，可以为你提供打卡建议、激励话语、计划调整等帮助。
            </Text>
          </CardContent>
        </Card>

        {/* 快捷操作 */}
        <Text className="text-sm font-medium text-slate-700 mb-3">
          快速开始
        </Text>
        <View className="space-y-2">
          {quickActions.map((action, index) => (
            <Button
              key={index}
              variant="outline"
              className="w-full justify-start"
              onClick={() => handleQuickAction(action.prompt)}
            >
              <Text className="text-slate-700">{action.label}</Text>
            </Button>
          ))}
        </View>

        {/* 输入区 */}
        <View
          style={{
            position: 'fixed',
            bottom: 50,
            left: 0,
            right: 0,
            display: 'flex',
            flexDirection: 'row',
            gap: '12px',
            padding: '16px',
            backgroundColor: '#fff',
            borderTop: '1px solid #e2e8f0',
            zIndex: 100
          }}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: '#f1f5f9',
              borderRadius: '12px',
              padding: '8px 12px'
            }}
          >
            <Input
              style={{ width: '100%', fontSize: '14px' }}
              placeholder="输入你的问题..."
              value={inputValue}
              onInput={(e) => setInputValue(e.detail.value)}
            />
          </View>
          <Button
            size="sm"
            className="bg-emerald-600 text-white"
            onClick={sendMessage}
            disabled={!inputValue.trim()}
          >
            <Send size={16} color="#ffffff" />
          </Button>
        </View>
      </View>
    )
  }

  return (
    <View className="min-h-screen bg-slate-50 p-4 pb-20">
      {/* 标题区 */}
      <Text className="block text-2xl font-semibold text-slate-800 mb-4">
        AI 助手
      </Text>

      {/* 消息列表 */}
      <ScrollView
        scrollY
        className="flex-1 mb-4"
        scrollIntoView={scrollViewRef.current}
        style={{ height: 'calc(100vh - 200px)' }}
      >
        <View className="space-y-4 pb-4">
          {messages.map((msg) => (
            <View
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <Card
                className={`max-w-[80%] ${
                  msg.role === 'user'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white'
                }`}
              >
                <CardContent className="p-3">
                  <View className="flex items-start gap-2">
                    {msg.role === 'assistant' && (
                      <Bot size={20} color="#059669" />
                    )}
                    <Text
                      className={`text-sm ${
                        msg.role === 'user' ? 'text-white' : 'text-slate-700'
                      }`}
                    >
                      {msg.content}
                    </Text>
                    {msg.role === 'user' && (
                      <User size={20} color="#ffffff" />
                    )}
                  </View>
                </CardContent>
              </Card>
            </View>
          ))}
          
          {loading && (
            <View className="flex justify-start">
              <Card className="max-w-[80%] bg-white">
                <CardContent className="p-3">
                  <View className="flex items-center gap-2">
                    <Bot size={20} color="#059669" />
                    <Skeleton className="h-4 w-24" />
                  </View>
                </CardContent>
              </Card>
            </View>
          )}
        </View>
      </ScrollView>

      {/* 输入区 */}
      <View
        style={{
          position: 'fixed',
          bottom: 50,
          left: 0,
          right: 0,
          display: 'flex',
          flexDirection: 'row',
          gap: '12px',
          padding: '16px',
          backgroundColor: '#fff',
          borderTop: '1px solid #e2e8f0',
          zIndex: 100
        }}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: '#f1f5f9',
            borderRadius: '12px',
            padding: '8px 12px'
          }}
        >
          <Input
            style={{ width: '100%', fontSize: '14px' }}
            placeholder="输入你的问题..."
            value={inputValue}
            onInput={(e) => setInputValue(e.detail.value)}
          />
        </View>
        <Button
          size="sm"
          className="bg-emerald-600 text-white"
          onClick={sendMessage}
          disabled={!inputValue.trim() || loading}
        >
          <Send size={16} color="#ffffff" />
        </Button>
      </View>
    </View>
  )
}

export default AIPage