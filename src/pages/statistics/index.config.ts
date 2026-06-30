export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '我的时光' })
  : { navigationBarTitleText: '我的时光' }