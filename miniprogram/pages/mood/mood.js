const MOODS = [
  { emoji: '😄', label: '开心' },
  { emoji: '😌', label: '平静' },
  { emoji: '🥰', label: '想你' },
  { emoji: '😢', label: '难过' },
  { emoji: '😠', label: '生气' },
  { emoji: '😴', label: '疲惫' }
]

const STORAGE_KEY = 'moods'
const MAX_RECORDS = 100

/* 心情条的配色：最高的一条用灶红，其余走中性色阶 */
const BAR_COLORS = ['#9A3B26', '#BCB1A0', '#D2C9BB', '#E0DAD0', '#EBE6DE']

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

/* 本周小结：次数 / 各心情占比 / 以「想你」收尾的晚上数 */
function weekSummary(list) {
  if (!list.length) return null
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay()).getTime()
  const week = list.filter(r => r.ts >= start)
  if (!week.length) return null

  const freq = {}
  week.forEach(r => { freq[r.label] = (freq[r.label] || 0) + 1 })

  const ranked = Object.keys(freq)
    .map(label => ({ label, count: freq[label] }))
    .sort((a, b) => b.count - a.count)

  const bars = ranked.map((r, i) => ({
    label: r.label,
    count: r.count,
    pct: Math.round((r.count / week.length) * 100),
    color: BAR_COLORS[Math.min(i, BAR_COLORS.length - 1)]
  }))

  const byDay = {}
  week.forEach(r => {
    const d = new Date(r.ts)
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
    if (!byDay[key] || r.ts > byDay[key].ts) byDay[key] = r
  })
  const missNights = Object.values(byDay).filter(r => r.label === '想你').length

  const text = `这周记了 ${week.length} 次，${ranked[0].label}出现最多`
  const note = missNights ? `有 ${missNights} 个晚上是「想你」收尾的` : ''

  return { count: week.length, top: ranked[0].label, missNights, bars, text, note }
}

/* 状态栏高度（顶部栏 padding-top 用） */
const SBH = (() => { try { const i = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync(); return i.statusBarHeight || 20 } catch (e) { return 20 } })()

Page({
  data: {
    statusBarHeight: SBH,
    moods: MOODS,   // 顶部六个心情词
    list: [],       // 时间线记录 [{emoji,label,ts,time,dayTag}]
    summary: null   // 本周小结
  },

  onShow() {
    /* 官方标准：页面显示时把 tabBar 选中态同步到本页 */
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 })
    }
    this.refresh()
  },

  /* 从本地存储读取记录，并把「刚刚」按需刷新成具体时间 */
  refresh() {
    const saved = wx.getStorageSync(STORAGE_KEY) || []
    const list = (Array.isArray(saved) ? saved : []).map(r => ({
      ...r,
      time: formatTime(r.ts),
      dayTag: dayTag(r.ts)
    }))
    this.setData({ list, summary: weekSummary(list) })
  },

  /* 点一下记录此刻的心情 */
  tapMood(e) {
    const { emoji, label } = e.currentTarget.dataset
    if (!emoji || !label) return

    const ts = Date.now()
    const record = { emoji, label, ts, time: '刚刚' }
    const saved = wx.getStorageSync(STORAGE_KEY) || []
    const next = [record, ...(Array.isArray(saved) ? saved : [])].slice(0, MAX_RECORDS)
    wx.setStorageSync(STORAGE_KEY, next)

    this.refresh()
    wx.showToast({ title: `记下了：${label}`, icon: 'none' })
  }
})
