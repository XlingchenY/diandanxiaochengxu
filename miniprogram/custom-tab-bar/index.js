Component({
  data: {
    selected: 0,      // 当前选中 tab
    hidden: false,    // 是否隐藏（支付抽屉等场景）
    list: [
      { pagePath: '/pages/index/index', text: '菜单', cls: 'ico-menu' },
      { pagePath: '/pages/mood/mood', text: '心情', cls: 'ico-mood' },
      { pagePath: '/pages/companion/companion', text: '陪伴', cls: 'ico-companion' }
    ]
  },

  methods: {
    switchTab(e) {
      const { path, index } = e.currentTarget.dataset
      const idx = Number(index)
      if (idx >= 0 && idx !== this.data.selected) {
        this.setData({ selected: idx })
        wx.switchTab({ url: path })
      }
    }
  }
})
