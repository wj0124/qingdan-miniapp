const { loadShop, saveShop } = require('../../utils/storage')

Page({
  data: {
    shop: {
      name: '',
      contact: '',
      phone: '',
      address: '',
    },
  },

  onLoad() {
    this.setData({ shop: loadShop() })
  },

  onInput(event) {
    const field = event.currentTarget.dataset.field
    this.setData({
      [`shop.${field}`]: event.detail.value,
    })
  },

  save() {
    const shop = saveShop(this.data.shop)
    this.setData({ shop })
    wx.showToast({ title: '已保存', icon: 'success' })
  },

  onUnload() {
    saveShop(this.data.shop)
  },
})
