export default typeof definePageConfig === 'function'
  ? definePageConfig({
      navigationBarTitleText: '成长记录',
      enablePullDownRefresh: true
    })
  : {
      navigationBarTitleText: '成长记录',
      enablePullDownRefresh: true
    }