export default typeof definePageConfig === 'function'
  ? definePageConfig({
      navigationBarTitleText: '目标管理'
    })
  : {
      navigationBarTitleText: '目标管理'
    }