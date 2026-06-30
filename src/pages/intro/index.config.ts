export default typeof definePageConfig === 'function'
  ? definePageConfig({
      navigationBarTitleText: '果园日记',
      navigationBarBackgroundColor: '#ecfdf5',
      navigationBarTextStyle: 'black'
    })
  : {
      navigationBarTitleText: '果园日记',
      navigationBarBackgroundColor: '#ecfdf5',
      navigationBarTextStyle: 'black'
    }