const { loadItems, makeId, parseImportText, saveItems } = require('../../utils/storage')

Page({
  data: {
    inputText: '',
    newNames: [],
    duplicatesInInput: [],
    alreadyExists: [],
  },

  onLoad() {
    this.parseInput('')
  },

  onInput(event) {
    const inputText = event.detail.value
    this.setData({ inputText })
    this.parseInput(inputText)
  },

  parseInput(text) {
    const items = loadItems()
    const result = parseImportText(text, items.map((item) => item.name))
    this.setData(result)
  },

  importItems() {
    if (!this.data.newNames.length) {
      wx.showToast({ title: '没有可导入物品', icon: 'none' })
      return
    }

    const currentItems = loadItems()
    const newItems = this.data.newNames.map((name, index) => ({
      id: makeId(),
      name,
      quantity: 0,
      sortIndex: index,
      createdAt: Date.now(),
    }))
    saveItems([...newItems, ...currentItems])
    wx.vibrateShort({ type: 'medium' })
    wx.showToast({ title: '已导入', icon: 'success' })
    setTimeout(() => wx.navigateBack(), 450)
  },
})
