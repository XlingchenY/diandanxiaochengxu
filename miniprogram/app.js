const { TEMPLATE_ID } = require('./config.js')

/* 云开发环境 ID：开通云开发后把这里换成你的，例如 'cloud1-2gxxxxxx' */
const CLOUD_ENV = 'your-cloud-env-id'

App({
  globalData: {
    openid: '',
    role: '',
    cart: {},
    TEMPLATE_ID
  },

  onLaunch() {
    // 恢复本地购物车（storage 持久化）
    const savedCart = wx.getStorageSync('cart')
    this.globalData.cart = savedCart && typeof savedCart === 'object' ? savedCart : {}

    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
      return
    }
    // 初始化失败也不能拖垮启动：菜单、心愿单这些本地功能照样能用
    try {
      wx.cloud.init({ env: CLOUD_ENV, traceUser: true })
    } catch (e) {
      console.error('[cloud] 初始化失败，请把 app.js 顶部的 CLOUD_ENV 换成你的云环境 ID', e)
      return
    }

    this.login()
  },

  // 登录：调 login 云函数拿 openid + role 存进 globalData
  async login() {
    if (!wx.cloud) return
    try {
      const res = await wx.cloud.callFunction({ name: 'login' })
      this.globalData.openid = (res.result && res.result.openid) || ''
      this.globalData.role = (res.result && res.result.role) || ''
      console.log('[login]', this.globalData.openid, this.globalData.role)
    } catch (e) {
      console.error('login 云函数调用失败', e)
    }
  }
})
