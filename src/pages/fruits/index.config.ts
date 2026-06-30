export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '我的果实藏品柜' })
  : { navigationBarTitleText: '我的果实藏品柜' }