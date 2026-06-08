const {
  buildSummaryText,
  formatChineseDate,
  loadItems,
  loadShop,
  loadTitle,
  saveItems,
  saveTitle,
  selectedItems,
  toQuantity,
} = require('../../utils/storage')
const { drawReceipt, measureReceipt } = require('../../utils/receipt-canvas')

function systemInfo() {
  if (wx.getWindowInfo) {
    return wx.getWindowInfo()
  }
  return wx.getSystemInfoSync()
}

Page({
  data: {
    page: 'count',
    navBarHeight: 88,
    navContentTop: 44,
    navContentHeight: 44,
    navRightInset: 108,
    items: [],
    summaryItems: [],
    canReset: false,
    shop: {},
    summaryTitle: '物品清单',
    generatedAt: Date.now(),
    dateText: '',
    summaryText: '',
    canvasWidth: 375,
    canvasHeight: 1200,
    showManageSheet: false,
    saving: false,
  },

  onLoad() {
    this.setupNavigationBar()
    this.refreshData()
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

    const navBarHeight = navContentTop + navContentHeight + 8
    this.setData({
      navBarHeight,
      navContentTop,
      navContentHeight,
      navRightInset,
    })
  },

  onShow() {
    this.refreshData()
  },

  refreshData(options = {}) {
    const items = loadItems()
    const shop = loadShop()
    const summaryTitle = loadTitle()
    const generatedAt = options.newTime ? Date.now() : (this.data.generatedAt || Date.now())
    const dateText = formatChineseDate(generatedAt)
    const summaryItems = selectedItems(items).map((item, index) => ({
      ...item,
      displayIndex: String(index + 1).padStart(2, '0'),
      rowAlt: index % 2 === 0,
    }))
    const summaryText = buildSummaryText({
      title: summaryTitle,
      dateText,
      items: summaryItems,
      shop,
    })

    this.setData({
      items,
      shop,
      summaryItems,
      canReset: items.some((item) => item.quantity > 0),
      summaryTitle,
      generatedAt,
      dateText,
      summaryText,
    })
  },

  switchPage(event) {
    const page = event.currentTarget.dataset.page
    if (!page || page === this.data.page) return
    this.setData({ page }, () => {
      this.refreshData({ newTime: page === 'summary' })
    })
  },

  openCountMenu() {
    this.setData({ showManageSheet: true })
  },

  closeManageSheet() {
    this.setData({ showManageSheet: false })
  },

  manageGoItems() {
    this.closeManageSheet()
    wx.navigateTo({ url: '/pages/items/items' })
  },

  manageGoShop() {
    this.closeManageSheet()
    wx.navigateTo({ url: '/pages/shop/shop' })
  },

  manageReset() {
    if (!this.data.canReset) return
    this.closeManageSheet()
    this.confirmReset()
  },

  goItems() {
    wx.navigateTo({ url: '/pages/items/items' })
  },

  goShop() {
    wx.navigateTo({ url: '/pages/shop/shop' })
  },

  openShareMenu() {
    if (!this.data.summaryItems.length) {
      wx.showToast({ title: '暂无清单', icon: 'none' })
      return
    }

    wx.showActionSheet({
      itemList: ['保存到相册', '复制文本'],
      success: ({ tapIndex }) => {
        if (tapIndex === 0) {
          this.saveReceiptImage()
        } else if (tapIndex === 1) {
          this.copySummaryText()
        }
      },
    })
  },

  increase(event) {
    const id = event.currentTarget.dataset.id
    const items = this.data.items.map((item) => (
      item.id === id ? { ...item, quantity: toQuantity(item.quantity) + 1 } : item
    ))
    saveItems(items)
    wx.vibrateShort({ type: 'medium' })
    this.refreshData()
  },

  decrease(event) {
    const id = event.currentTarget.dataset.id
    const items = this.data.items.map((item) => {
      if (item.id !== id) return item
      return { ...item, quantity: Math.max(0, toQuantity(item.quantity) - 1) }
    })
    saveItems(items)
    wx.vibrateShort({ type: 'light' })
    this.refreshData()
  },

  onQuantityInput(event) {
    const id = event.currentTarget.dataset.id
    const quantity = toQuantity(event.detail.value)
    const items = this.data.items.map((item) => (
      item.id === id ? { ...item, quantity } : item
    ))
    saveItems(items)
    this.refreshData()
  },

  confirmReset() {
    wx.showModal({
      title: '确定要重置吗？',
      content: '所有已选物品的数量将清零，此操作不可撤销。',
      confirmText: '重置',
      confirmColor: '#d33a32',
      success: ({ confirm }) => {
        if (!confirm) return
        const items = this.data.items.map((item) => ({ ...item, quantity: 0 }))
        saveItems(items)
        wx.vibrateShort({ type: 'heavy' })
        this.refreshData()
      },
    })
  },

  renameTitle() {
    wx.showModal({
      title: '修改标题',
      content: this.data.summaryTitle,
      editable: true,
      placeholderText: '标题',
      success: ({ confirm, content }) => {
        if (!confirm) return
        const title = saveTitle(content)
        this.setData({ summaryTitle: title }, () => {
          this.refreshData()
        })
      },
    })
  },

  copySummaryText() {
    wx.setClipboardData({
      data: this.data.summaryText,
      success: () => {
        wx.showToast({ title: '已复制', icon: 'success' })
      },
    })
  },

  noop() {},

  shareReceiptImage() {
    if (!this.data.summaryItems.length) {
      wx.showToast({ title: '暂无清单', icon: 'none' })
      return
    }

    if (!wx.showShareImageMenu) {
      wx.showToast({ title: '当前微信版本不支持', icon: 'none' })
      return
    }

    if (this.data.saving) return
    this.setData({ saving: true })
    this.generateReceiptImage()
      .then((path) => {
        wx.showShareImageMenu({
          path,
          complete: () => {
            this.setData({ saving: false })
          },
        })
      })
      .catch(() => {
        this.setData({ saving: false })
      })
  },

  saveReceiptImage() {
    if (this.data.saving) return
    this.setData({ saving: true })
    wx.showLoading({ title: '生成图片' })
    this.generateReceiptImage()
      .then((path) => {
        wx.hideLoading()
        wx.saveImageToPhotosAlbum({
          filePath: path,
          success: () => {
            this.setData({ saving: false })
            wx.showToast({ title: '已保存', icon: 'success' })
          },
          fail: (error) => {
            this.setData({ saving: false })
            this.handleAlbumError(error)
          },
        })
      })
      .catch((error) => {
        this.setData({ saving: false })
        wx.hideLoading()
        wx.showToast({ title: error.message || '保存失败', icon: 'none' })
      })
  },

  handleAlbumError(error) {
    const message = error && error.errMsg ? error.errMsg : ''
    if (/auth|authorize|permission|deny/i.test(message)) {
      wx.showModal({
        title: '无法访问相册',
        content: '保存图片需要相册权限。请在设置里允许保存到相册后重试。',
        confirmText: '去设置',
        success: ({ confirm }) => {
          if (confirm) wx.openSetting()
        },
      })
      return
    }
    wx.showToast({ title: '保存失败', icon: 'none' })
  },

  generateReceiptImage() {
    const info = systemInfo()
    const dpr = info.pixelRatio || 2
    const cssWidth = Math.min(info.windowWidth - 24, 420)
    const payload = {
      title: this.data.summaryTitle,
      dateText: this.data.dateText,
      items: this.data.summaryItems,
      shop: this.data.shop,
    }

    return new Promise((resolve, reject) => {
      this.setData({ canvasWidth: cssWidth, canvasHeight: 1200 }, () => {
        this.createSelectorQuery()
          .select('#receiptCanvas')
          .fields({ node: true, size: true })
          .exec((res) => {
            const canvas = res && res[0] && res[0].node
            if (!canvas) {
              reject(new Error('未找到画布'))
              return
            }

            canvas.width = cssWidth * dpr
            canvas.height = 1200 * dpr
            let ctx = canvas.getContext('2d')
            ctx.scale(dpr, dpr)
            const cssHeight = Math.ceil(measureReceipt(ctx, payload, cssWidth))

            this.setData({ canvasHeight: cssHeight }, () => {
              canvas.width = cssWidth * dpr
              canvas.height = cssHeight * dpr
              ctx = canvas.getContext('2d')
              ctx.scale(dpr, dpr)
              drawReceipt(ctx, payload, cssWidth)

              wx.canvasToTempFilePath({
                canvas,
                fileType: 'jpg',
                quality: 0.96,
                destWidth: canvas.width,
                destHeight: canvas.height,
                success: ({ tempFilePath }) => resolve(tempFilePath),
                fail: () => reject(new Error('图片生成失败')),
              })
            })
          })
      })
    })
  },
})
