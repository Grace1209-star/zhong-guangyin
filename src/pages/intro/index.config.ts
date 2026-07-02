export default typeof definePageConfig === 'function'
  ? definePageConfig({
      navigationBarTitleText: '种光阴',
      navigationBarBackgroundColor: '#ecfdf5',
      navigationBarTextStyle: 'black'
    })
  : {
      navigationBarTitleText: '种光阴',
      navigationBarBackgroundColor: '#ecfdf5',
      navigationBarTextStyle: 'black'
    }