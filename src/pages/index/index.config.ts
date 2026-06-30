export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '我的花园' })
  : { navigationBarTitleText: '我的花园' }