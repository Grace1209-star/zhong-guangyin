export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '我的果篮' })
  : { navigationBarTitleText: '我的果篮' }