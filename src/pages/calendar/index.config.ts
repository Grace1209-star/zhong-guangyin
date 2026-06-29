export default typeof definePageConfig === 'function'
  ? definePageConfig({
      navigationBarTitleText: '我的果园',
      enablePullDownRefresh: true
    })
  : {
      navigationBarTitleText: '我的果园',
      enablePullDownRefresh: true
    }