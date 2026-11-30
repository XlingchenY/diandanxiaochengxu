const app = getApp()

/* 按时段问候 */
function greeting() {
  const h = new Date().getHours()
  if (h < 5) return '夜深了'
  if (h < 9) return '早上好'
  if (h < 12) return '上午好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
}

/* ===== 菜单：本地就是完整的一份，云端只用来追加 =====
   这样即使云环境没配好、getMenu 超时或报错，菜单也一定看得见 */
const MENU = [
  /* 主食 */
  { _id: 'd1', name: '火鸡面', price: 3, category: '主食', desc: '双倍辣，敢不敢试' },
  { _id: 'd2', name: '泡面', price: 3, category: '主食', desc: '加个蛋，等三分钟' },

  /* 甜品 */
  { _id: 'd3', name: '蛋挞', price: 3, category: '甜品', desc: '两个起，酥皮掉一桌' },

  /* 饮品 */
  { _id: 'd4', name: '奶茶', price: 3, category: '饮品', desc: '波霸多多，快乐加倍' },

  /* 夜宵 */
  { _id: 'd5', name: '干脆面', price: 1, category: '夜宵', desc: '捏碎再吃，童年口味' },
  { _id: 'd6', name: '鸡翅小零食', price: 1, category: '夜宵', desc: '追剧标配，一包不够' },
  { _id: 'd7', name: '碳牛烧烤', price: 3, category: '夜宵', desc: '炭火烧烤，现烤现吃' },

  /* 服务：不是菜，接了单就去做。价格就是个意思，不图赚钱 */
  { _id: 's1', name: '按摩', price: 3, unit: '次', category: '服务', desc: '肩颈二十分钟，按完再睡' },
  { _id: 's2', name: '整理房间', price: 2, unit: '次', category: '服务', desc: '顺手把桌面也擦了' },
  { _id: 's3', name: '代打', price: 2, unit: '局', category: '服务', desc: '一局，输了不收钱' },
  { _id: 's4', name: '代购', price: 1, unit: '次', category: '服务', desc: '跑一趟，要带什么说一声' },
  { _id: 's5', name: '看电影', price: 3, unit: '次', category: '服务', desc: '一场电影，爆米花另算' },
  { _id: 's6', name: '出去玩', price: 5, unit: '次', category: '服务', desc: '半天时间，去哪儿你定' }
]

/* 已经下架的旧菜：云端 dishes 集合里还留着也不许回来 */
const RETIRED = [
  '番茄炒蛋面', '可乐鸡翅饭', '红烧肉配饭', '虾仁滑蛋饭', '草莓小蛋糕',
  '红豆双皮奶', '蜂蜜柚子茶', '热巧克力', '黄金炸鸡', '蒜蓉小龙虾', '香辣烤串',
  '珍珠奶茶'
]

/* 分类顺序固定，不跟着数据顺序乱跳 */
const CAT_ORDER = ['主食', '甜品', '饮品', '夜宵', '服务']

function buildCats(list) {
  const used = CAT_ORDER.filter(c => list.some(d => d.category === c))
  /* 云端如果有别的分类，也接在后面 */
  const extra = []
  list.forEach(d => {
    if (d.category && used.indexOf(d.category) < 0 && extra.indexOf(d.category) < 0) {
      extra.push(d.category)
    }
  })
  return ['全部'].concat(used, extra)
}

function filterBy(list, cat) {
  return cat === '全部' ? list : list.filter(d => d.category === cat)
}

/* —— 本地购物车：app.globalData.cart + wx.storage 持久化 —— */
function cartAdd(dish, count = 1) {
  const cart = app.globalData.cart
  if (cart[dish._id]) {
    cart[dish._id].count += count
  } else {
    cart[dish._id] = { dish, count }
  }
  wx.setStorageSync('cart', cart)
}

function cartClear() {
  app.globalData.cart = {}
  wx.removeStorageSync('cart')
}

function cartCount() {
  return Object.values(app.globalData.cart).reduce((s, i) => s + i.count, 0)
}

function cartTotal() {
  return Object.values(app.globalData.cart).reduce((s, i) => s + i.count * i.dish.price, 0)
}

/* 结算明细（sum = 单项小计，供抽屉展示） */
function cartList() {
  return Object.values(app.globalData.cart).map(i => ({
    dishId: i.dish._id,
    name: i.dish.name,
    price: i.dish.price,
    unit: i.dish.unit || '',
    count: i.count,
    sum: i.dish.price * i.count
  }))
}

/* 云函数超时保护：不给它无限挂起的机会 */
function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout')), ms)
    promise.then(
      v => { clearTimeout(t); resolve(v) },
      e => { clearTimeout(t); reject(e) }
    )
  })
}

/* 顶部栏右侧留白：避开微信右上角胶囊（不做这个，心愿单/订单会被压住） */
const HDR_RIGHT = (() => {
  try {
    const win = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
    const width = win.windowWidth || 375
    const rect = wx.getMenuButtonBoundingClientRect ? wx.getMenuButtonBoundingClientRect() : null
    if (rect && rect.left) return Math.round(width - rect.left + 8)
  } catch (e) {}
  return 16
})()

/* 状态栏高度 */
const SBH = (() => {
  try {
    const i = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
    return i.statusBarHeight || 20
  } catch (e) {
    return 20
  }
})()

Page({
  data: {
    statusBarHeight: SBH,
    hdrRight: HDR_RIGHT,
    showBack: true,
    greeting: greeting(),
    dishTotal: MENU.length,
    /* 顶层字段直接绑 {{}} 在这个工具里渲染为空，动态文本统一走单元素数组 + wx:for */
    uiGreet: [''],
    uiSub: [''],
    uiBadge: [''],
    uiCartLine: [''],
    uiTotalLine: [''],
    uiSheetTotal: [''],
    dishes: MENU,
    categories: buildCats(MENU),
    activeCat: '全部',
    activeIndex: 0,
    listAnim: '',
    /* 首屏就有数据，不等任何异步 */
    filtered: MENU,
    loading: false,
    errorMsg: '',
    cartCount: 0,
    cartTotal: 0,
    isAdmin: false,
    /* 支付抽屉 */
    payShow: false,
    payList: [],
    remark: '',
    submitting: false
  },

  onLoad() {
    this.setData({
      uiGreet: [`${this.data.greeting}，灵辰`],
      uiSub: [`${this.data.greeting} · ${MENU.length} 道菜`]
    })
    this.syncCloudMenu()
  },

  onShow() {
    this.pruneCart()
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 })
    }
    this.setData({ isAdmin: app.globalData.role === 'admin' })
    this.refreshCart()
  },

  /* 菜单改过之后，购物车里已下架的本地菜要清掉（id 或名字对不上都清） */
  pruneCart() {
    const ids = MENU.map(d => d._id)
    const names = MENU.map(d => d.name)
    const cart = app.globalData.cart || {}
    let changed = false
    Object.keys(cart).forEach(k => {
      const dish = cart[k] && cart[k].dish
      if (!dish || !dish._id) return
      /* 只处理本地 id（d 开头 / s 开头），云端追加的菜不动 */
      if (!/^[ds]\d+$/.test(dish._id)) return
      if (ids.indexOf(dish._id) < 0 || names.indexOf(dish.name) < 0) {
        delete cart[k]
        changed = true
      }
    })
    if (changed) {
      app.globalData.cart = cart
      wx.setStorageSync('cart', cart)
    }
  },

  onPullDownRefresh() {
    this.syncCloudMenu(() => wx.stopPullDownRefresh())
  },

  /* 云端菜单只做补充：本地没有的菜才追加，绝不覆盖本地整份菜单 */
  async syncCloudMenu(done) {
    const finish = () => { if (done) { done(); done = null } }
    if (!wx.cloud || typeof wx.cloud.callFunction !== 'function') {
      finish()
      return
    }
    try {
      const res = await withTimeout(wx.cloud.callFunction({ name: 'getMenu' }), 2500)
      const cloudList = (res && res.result && res.result.list) || []
      if (cloudList.length) {
        const localNames = MENU.map(d => d.name)
        const extra = cloudList.filter(d => d &&
          d.name &&
          localNames.indexOf(d.name) < 0 &&
          RETIRED.indexOf(d.name) < 0)
        if (extra.length) this.applyList(MENU.concat(extra))
      }
    } catch (e) {
      console.warn('[menu] 云端菜单不可用，继续用本地菜单', e)
    } finally {
      finish()
    }
  },

  applyList(list) {
    this.setData({
      dishes: list,
      dishTotal: list.length,
      categories: buildCats(list),
      filtered: filterBy(list, this.data.activeCat),
      uiSub: [`${greeting()} · ${list.length} 道菜`]
    })
  },

  onCat(e) {
    const cat = e.currentTarget.dataset.cat
    if (cat === this.data.activeCat) return
    const idx = this.data.categories.indexOf(cat)
    this.setData({
      activeCat: cat,
      activeIndex: idx,
      filtered: filterBy(this.data.dishes, cat),
      listAnim: ''
    })
    setTimeout(() => this.setData({ listAnim: 'enter' }), 20)
  },

  /* 图片路径写错/文件丢了：退回空位，不留破图 */
  onThumbError(e) {
    const idx = e.currentTarget.dataset.idx
    if (idx === undefined) return
    this.setData({ [`filtered[${idx}].image`]: '' })
  },

  /* 点整张卡片或加号 → 加入本地购物车 */
  addToCart(e) {
    const dish = e.currentTarget.dataset.dish
    if (!dish || !dish._id) return
    cartAdd(dish)
    this.refreshCart()
  },

  refreshCart() {
    const n = cartCount(), t = cartTotal()
    this.setData({
      cartCount: n,
      cartTotal: t,
      uiBadge: [`${n}`],
      uiCartLine: [`共 ${n} 件`],
      uiTotalLine: [`¥${t}`]
    })
  },

  /* —— 一键下单抽屉 —— */
  openPay() {
    if (!cartCount()) {
      wx.showToast({ title: '订单是空的', icon: 'none' })
      return
    }
    this.setData({ payShow: true, payList: cartList(), uiSheetTotal: [`¥${cartTotal()}`] })
    this.setTabBarHidden(true)
  },

  closePay() {
    if (this.data.submitting) return
    this.setData({ payShow: false })
    this.setTabBarHidden(false)
  },

  setTabBarHidden(hidden) {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ hidden })
    }
  },

  noop() {},

  onRemark(e) {
    this.setData({ remark: e.detail.value })
  },

  async confirmPay() {
    if (this.data.submitting) return
    const items = cartList().map(({ dishId, name, price, unit, count }) => ({ dishId, name, price, unit, count }))
    if (!items.length) {
      wx.showToast({ title: '订单是空的', icon: 'none' })
      return
    }

    this.setData({ submitting: true })
    wx.showLoading({ title: '正在下单…', mask: true })
    try {
      const res = await wx.cloud.callFunction({
        name: 'createOrder',
        data: { items, remark: this.data.remark }
      })
      wx.hideLoading()

      cartClear()
      this.setData({ submitting: false, payShow: false, remark: '' })
      this.setTabBarHidden(false)
      this.refreshCart()
      wx.showToast({ title: '下单成功', icon: 'none' })
      console.log('[createOrder] orderNo =', res.result && res.result.orderNo)
    } catch (e) {
      wx.hideLoading()
      this.setData({ submitting: false })
      wx.showToast({ title: (e && (e.errMsg || e.message)) || '下单失败，再试一次', icon: 'none' })
    }
  },

  /* —— 右上角入口 —— */
  goWishlist() {
    wx.navigateTo({
      url: '/pages/wishlist/wishlist',
      fail: () => wx.showToast({ title: '心愿单马上就来', icon: 'none' })
    })
  },

  goOrders() {
    wx.navigateTo({
      url: '/pages/orders/orders',
      fail: () => wx.showToast({ title: '订单页马上就来', icon: 'none' })
    })
  },

  goAdmin() {
    wx.navigateTo({
      url: '/pages/admin/admin',
      fail: () => wx.showToast({ title: '管家面板马上就来', icon: 'none' })
    })
  }
})
