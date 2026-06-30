export default typeof definePageConfig === 'function'
  ? definePageConfig({
      navigationBarTitleText: '数据统计',
      enablePullDownRefresh: true
    })
  : {
      navigationBarTitleText: '数据统计',
      enablePullDownRefresh: true
    }