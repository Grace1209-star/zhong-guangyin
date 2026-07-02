export default defineAppConfig({
  pages: [
    'pages/intro/index',
    'pages/calendar/index',
    'pages/goals/index',
    'pages/stats/index',
    'pages/fruits/index',
    'pages/poster/index'
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#f8fafc',
    navigationBarTitleText: '种光阴',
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
        text: '花园',
        iconPath: './assets/tabbar/home.png',
        selectedIconPath: './assets/tabbar/home-active.png'
      },
      {
        pagePath: 'pages/goals/index',
        text: '播种',
        iconPath: './assets/tabbar/sprout.png',
        selectedIconPath: './assets/tabbar/sprout-active.png'
      },
      {
        pagePath: 'pages/stats/index',
        text: '时光',
        iconPath: './assets/tabbar/book.png',
        selectedIconPath: './assets/tabbar/book-active.png'
      },
      {
        pagePath: 'pages/fruits/index',
        text: '果篮',
        iconPath: './assets/tabbar/shopping-basket.png',
        selectedIconPath: './assets/tabbar/shopping-basket-active.png'
      }
    ]
  }
})