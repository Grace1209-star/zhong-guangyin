export default defineAppConfig({
  pages: [
    'pages/intro/index',
    'pages/calendar/index',
    'pages/goals/index',
    'pages/ai/index',
    'pages/stats/index',
    'pages/fruits/index'
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#f8fafc',
    navigationBarTitleText: '自律养成',
    navigationBarTextStyle: 'black'
  },
  tabBar: {
    color: '#64748b',
    selectedColor: '#059669',
    backgroundColor: '#ffffff',
    borderStyle: 'black',
    list: [
      {
        pagePath: 'pages/calendar/index',
        text: '日历',
        iconPath: './assets/tabbar/calendar.png',
        selectedIconPath: './assets/tabbar/calendar-active.png'
      },
      {
        pagePath: 'pages/goals/index',
        text: '播种',
        iconPath: './assets/tabbar/sprout.png',
        selectedIconPath: './assets/tabbar/sprout-active.png'
      },
      {
        pagePath: 'pages/ai/index',
        text: 'AI助手',
        iconPath: './assets/tabbar/sparkles.png',
        selectedIconPath: './assets/tabbar/sparkles-active.png'
      },
      {
        pagePath: 'pages/stats/index',
        text: '统计',
        iconPath: './assets/tabbar/chart-bar-big.png',
        selectedIconPath: './assets/tabbar/chart-bar-big-active.png'
      },
      {
        pagePath: 'pages/fruits/index',
        text: '果实',
        iconPath: './assets/tabbar/trophy.png',
        selectedIconPath: './assets/tabbar/trophy-active.png'
      }
    ]
  }
})