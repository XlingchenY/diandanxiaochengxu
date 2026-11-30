const STORAGE_KEY = 'companions'
const MAX_RECORDS = 100

function pad(n) {
  return n < 10 ? '0' + n : '' + n
}

/* 「刚刚」或 M月D日 HH:mm */
function formatTime(ts) {
  if (!ts) return ''
  if (Date.now() - ts < 60 * 1000) return '刚刚'
  const d = new Date(ts)
  if (isNaN(d.getTime())) return ''
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/* 今天 / 昨天 / 更早 */
function dayTag(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  if (isNaN(d.getTime())) return ''
  const now = new Date()
  const s = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
  const diff = (s - t) / 86400000
  if (diff === 0) return '今天'
  if (diff === 1) return '昨天'
  return '更早'
}

/* 状态栏高度（顶部栏 padding-top 用） */
const SBH = (() => { try { const i = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync(); return i.statusBarHeight || 20 } catch (e) { return 20 } })()

Page({
  data: {
    statusBarHeight: SBH,
    list: [],        // 互动记录 [{emoji,label,ts,time,dayTag}]
    pressing: false  // 主按钮按压态
  },

  onShow() {
    /* 官方标准：页面显示时把 tabBar 选中态同步到本页 */
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 2 })
    }
    this.refresh()
  },

  refresh() {
    const saved = wx.getStorageSync(STORAGE_KEY) || []
    const list = (Array.isArray(saved) ? saved : []).map(r => ({
      ...r,
      time: formatTime(r.ts),
      dayTag: dayTag(r.ts)
    }))
    this.setData({ list })
  },

  /* ===== 记录互动 ===== */
  addRecord(emoji, label) {
    const ts = Date.now()
    const record = { emoji, label, ts, time: '刚刚' }
    const saved = wx.getStorageSync(STORAGE_KEY) || []
    const next = [record, ...(Array.isArray(saved) ? saved : [])].slice(0, MAX_RECORDS)
    wx.setStorageSync(STORAGE_KEY, next)
    this.refresh()
    wx.showToast({ title: `记下了：${label}`, icon: 'none' })
  },

  tapMiss() {
    this.setData({ pressing: true })
    setTimeout(() => this.setData({ pressing: false }), 180)
    this.addRecord('💗', '想你了')
  },

  tapMorning() {
    this.addRecord('☀️', '早安')
  },

  tapNight() {
    this.addRecord('🌙', '晚安')
  }
})
