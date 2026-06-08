const { loadItems, makeId, saveItems } = require('../../utils/storage')

function systemInfo() {
  if (wx.getWindowInfo) {
    return wx.getWindowInfo()
  }
  return wx.getSystemInfoSync()
}

function trimName(value) {
  return String(value || '').trim()
}

Page({
  data: {
    navBarHeight: 88,
    navContentTop: 44,
    navContentHeight: 44,
    navRightInset: 108,
    items: [],
    viewItems: [],
    sortMode: false,
    selectedIds: [],
    selectedCount: 0,
  },

  onLoad() {
    this.setupNavigationBar()
  },

  onShow() {
    this.refreshItems()
  },

  setupNavigationBar() {
    const info = systemInfo()
    const statusBarHeight = info.statusBarHeight || 20
    let navContentTop = statusBarHeight
    let navContentHeight = 44
    let navRightInset = 108

    if (wx.getMenuButtonBoundingClientRect) {
      const menu = wx.getMenuButtonBoundingClientRect()
      navContentTop = menu.top
      navContentHeight = menu.height
      navRightInset = Math.max(96, info.windowWidth - menu.left + 8)
    }

    this.setData({
      navBarHeight: navContentTop + navContentHeight + 8,
      navContentTop,
      navContentHeight,
      navRightInset,
    })
  },

  goBack() {
    wx.navigateBack()
  },

  refreshItems() {
    const items = loadItems()
    const validSelected = this.data.selectedIds.filter((id) => items.some((item) => item.id === id))
    const viewItems = items.map((item, index) => ({
      ...item,
      selected: validSelected.includes(item.id),
      isFirst: index === 0,
      isLast: index === items.length - 1,
    }))

    this.setData({
      items,
      viewItems,
      selectedIds: validSelected,
      selectedCount: validSelected.length,
    })
  },

  addItem() {
    wx.showModal({
      title: '添加物品',
      editable: true,
      placeholderText: '物品名字',
      success: ({ confirm, content }) => {
        if (!confirm) return
        const name = trimName(content)
        if (!name) return
        if (this.data.items.some((item) => item.name === name)) {
          wx.showToast({ title: '物品已存在', icon: 'none' })
          return
        }

        const item = {
          id: makeId(),
          name,
          quantity: 0,
          sortIndex: 0,
          createdAt: Date.now(),
        }
        saveItems([item, ...this.data.items])
        wx.vibrateShort({ type: 'medium' })
        this.refreshItems()
      },
    })
  },

  handleItemTap(event) {
    const id = event.currentTarget.dataset.id
    if (this.data.sortMode) {
      this.toggleSelectionById(id)
    } else {
      this.renameItemById(id)
    }
  },

  renameItem(event) {
    this.renameItemById(event.currentTarget.dataset.id)
  },

  renameItemById(id) {
    const item = this.data.items.find((candidate) => candidate.id === id)
    if (!item) return

    wx.showModal({
      title: '修改名字',
      content: item.name,
      editable: true,
      placeholderText: '物品名字',
      success: ({ confirm, content }) => {
        if (!confirm) return
        const name = trimName(content)
        if (!name) return
        if (this.data.items.some((candidate) => candidate.id !== id && candidate.name === name)) {
          wx.showToast({ title: '物品已存在', icon: 'none' })
          return
        }
        const items = this.data.items.map((candidate) => (
          candidate.id === id ? { ...candidate, name } : candidate
        ))
        saveItems(items)
        this.refreshItems()
      },
    })
  },

  deleteItem(event) {
    const id = event.currentTarget.dataset.id
    const item = this.data.items.find((candidate) => candidate.id === id)
    if (!item) return

    wx.showModal({
      title: '确定要删除这个物品吗？',
      content: `点击“确定删除”会移除“${item.name}”，并清空它的数量。`,
      confirmText: '确定删除',
      confirmColor: '#d33a32',
      success: ({ confirm }) => {
        if (!confirm) return
        const items = this.data.items.filter((candidate) => candidate.id !== id)
        saveItems(items)
        this.setData({
          selectedIds: this.data.selectedIds.filter((selectedId) => selectedId !== id),
        }, () => this.refreshItems())
      },
    })
  },

  toggleSortMode() {
    this.setData({
      sortMode: !this.data.sortMode,
      selectedIds: [],
      selectedCount: 0,
    }, () => this.refreshItems())
  },

  toggleSelection(event) {
    this.toggleSelectionById(event.currentTarget.dataset.id)
  },

  toggleSelectionById(id) {
    const selectedIds = this.data.selectedIds.includes(id)
      ? this.data.selectedIds.filter((selectedId) => selectedId !== id)
      : [...this.data.selectedIds, id]

    this.setData({
      selectedIds,
      selectedCount: selectedIds.length,
    }, () => this.refreshItems())
  },

  toggleSelectAll() {
    const allSelected = this.data.selectedIds.length === this.data.items.length
    const selectedIds = allSelected ? [] : this.data.items.map((item) => item.id)
    this.setData({
      selectedIds,
      selectedCount: selectedIds.length,
    }, () => {
      wx.vibrateShort({ type: 'light' })
      this.refreshItems()
    })
  },

  moveItem(event) {
    const id = event.currentTarget.dataset.id
    const direction = event.currentTarget.dataset.direction
    const items = [...this.data.items]
    const index = items.findIndex((item) => item.id === id)
    const target = direction === 'up' ? index - 1 : index + 1
    if (index < 0 || target < 0 || target >= items.length) return

    const temp = items[index]
    items[index] = items[target]
    items[target] = temp
    saveItems(items)
    wx.vibrateShort({ type: 'light' })
    this.refreshItems()
  },

  batchDelete() {
    if (!this.data.selectedIds.length) return
    wx.showModal({
      title: `确认删除选中的 ${this.data.selectedIds.length} 个物品？`,
      content: '被删除的物品数量会一并清零，此操作不可撤销。',
      confirmText: '确定删除',
      confirmColor: '#d33a32',
      success: ({ confirm }) => {
        if (!confirm) return
        const selectedSet = new Set(this.data.selectedIds)
        saveItems(this.data.items.filter((item) => !selectedSet.has(item.id)))
        this.setData({ selectedIds: [], selectedCount: 0 }, () => {
          wx.vibrateShort({ type: 'medium' })
          this.refreshItems()
        })
      },
    })
  },

  goImport() {
    wx.navigateTo({ url: '/pages/import/import' })
  },
})
