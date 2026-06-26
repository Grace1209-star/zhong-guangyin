import { Injectable } from '@nestjs/common'

// 名人名言库
const QUOTES = [
  { text: '自律是自由的第一条件。', author: '黑格尔' },
  { text: '成功不是将来才有的，而是从决定去做的那一刻起，持续累积而成。', author: '佚名' },
  { text: '习惯若不是最好的仆人，便就是最差的主人。', author: '爱默生' },
  { text: '自律是对自己最大的尊重。', author: '佚名' },
  { text: '每一个优秀的人，都有一段沉默的时光。', author: '佚名' },
  { text: '坚持不是一种毅力，而是一种习惯。', author: '佚名' },
  { text: '你今天的努力，是幸运的伏笔。', author: '佚名' },
  { text: '成功的秘诀就是每天都比别人多努力一点。', author: '佚名' },
  { text: '任何值得做的事，就值得把它做好。', author: '佚名' },
  { text: '不积跬步，无以至千里；不积小流，无以成江海。', author: '荀子' },
  { text: '业精于勤，荒于嬉；行成于思，毁于随。', author: '韩愈' },
  { text: '宝剑锋从磨砺出，梅花香自苦寒来。', author: '佚名' },
  { text: '千里之行，始于足下。', author: '老子' },
  { text: '天行健，君子以自强不息。', author: '周易' },
  { text: '只有自律的人，才能获得真正的自由。', author: '康德' },
  { text: '自律是一个人最好的风水。', author: '佚名' },
  { text: '你的坚持，终将美好。', author: '佚名' },
  { text: '每天进步一点点，就是成功的开始。', author: '佚名' },
  { text: '优秀的习惯，是成功的阶梯。', author: '佚名' },
  { text: '自律给我自由。', author: 'KEEP' },
] as const

@Injectable()
export class GreetingService {
  // 获取每日问候语（基于日期随机选择名言）
  getDailyGreeting(username?: string): { quote: string; author: string; greeting: string } {
    const today = new Date()
    const startOfYear = new Date(today.getFullYear(), 0, 0)
    const dayOfYear = Math.floor((today.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24))
    const quoteIndex = dayOfYear % QUOTES.length
    const quote = QUOTES[quoteIndex]
    
    const hour = today.getHours()
    let greetingPrefix = ''
    if (hour < 6) {
      greetingPrefix = '夜深了'
    } else if (hour < 9) {
      greetingPrefix = '早上好'
    } else if (hour < 12) {
      greetingPrefix = '上午好'
    } else if (hour < 14) {
      greetingPrefix = '中午好'
    } else if (hour < 18) {
      greetingPrefix = '下午好'
    } else if (hour < 22) {
      greetingPrefix = '晚上好'
    } else {
      greetingPrefix = '夜深了'
    }
    
    const name = username ? `，${username}` : ''
    const greeting = `${greetingPrefix}${name}！今天是自律的第${dayOfYear}天，让我们继续加油！`
    
    return {
      quote: quote.text,
      author: quote.author,
      greeting
    }
  }

  // 获取天气提示（根据季节/天气给出自律建议）
  getWeatherTip(): { icon: string; text: string; tip: string } {
    const month = new Date().getMonth() + 1
    let season = ''
    let icon = ''
    let tip = ''
    
    if (month >= 3 && month <= 5) {
      season = '春'
      icon = '🌸'
      tip = '春暖花开，正是养成好习惯的好时节！让我们像春天一样充满生机和活力。'
    } else if (month >= 6 && month <= 8) {
      season = '夏'
      icon = '☀️'
      tip = '夏日炎炎，坚持就是胜利！每天完成目标，让自己更加强大。'
    } else if (month >= 9 && month <= 11) {
      season = '秋'
      icon = '🍂'
      tip = '金秋时节，收获的季节！坚持自律，收获属于你的果实。'
    } else {
      season = '冬'
      icon = '❄️'
      tip = '冬日寒冷，但自律的心永远火热！让我们一起温暖前行。'
    }
    
    const text = `${season}季`
    return { icon, text, tip }
  }

  // 使用 AI 生成个性化激励语（可选）
  async generatePersonalizedGreeting(username: string, goals: string[]): Promise<string> {
    // 简化实现：返回固定的激励语
    const greetings = [
      '每天坚持，你离成功就近了一步！',
      '自律是成功的第一步，加油！',
      '今天的努力，是明天的收获！',
      '坚持就是胜利，你做得很棒！',
      '每一个小进步，都是大成功的积累！'
    ]
    
    return greetings[Math.floor(Math.random() * greetings.length)]
  }
}