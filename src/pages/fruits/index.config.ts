export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '我的藏品' })
  : { navigationBarTitleText: '我的藏品' }