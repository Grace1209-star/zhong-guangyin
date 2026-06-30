export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '播种' })
  : { navigationBarTitleText: '播种' }