export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '交流分享' })
  : { navigationBarTitleText: '交流分享' }