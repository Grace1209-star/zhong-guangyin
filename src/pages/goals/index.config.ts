export default typeof definePageConfig === 'function'
  ? definePageConfig({
      navigationBarTitleText: '播种新目标'
    })
  : {
      navigationBarTitleText: '播种新目标'
    }