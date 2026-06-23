export default typeof definePageConfig === 'function'
  ? definePageConfig({
      navigationBarTitleText: '日历打卡',
      enablePullDownRefresh: true
    })
  : {
      navigationBarTitleText: '日历打卡',
      enablePullDownRefresh: true
    }