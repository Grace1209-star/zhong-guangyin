export default typeof definePageConfig === 'function'
  ? definePageConfig({
      navigationBarTitleText: 'AI助手'
    })
  : {
      navigationBarTitleText: 'AI助手'
    }