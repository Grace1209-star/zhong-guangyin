export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '果实收藏' })
  : { navigationBarTitleText: '果实收藏' }