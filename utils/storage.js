const ITEM_KEY = 'lishi_items_v1'
const SHOP_KEY = 'lishi_shop_v1'
const TITLE_KEY = 'lishi_summary_title_v1'

const DEFAULT_TITLE = '物品清单'

function makeId() {
  return `${Date.now()}_${Math.random().toString(16).slice(2)}`
}

function toQuantity(value) {
  const number = parseInt(value, 10)
  if (!Number.isFinite(number) || number < 0) {
    return 0
  }
  return number
}

function normalizeItem(item, index) {
  const name = String(item && item.name ? item.name : '').trim()
  return {
    id: item && item.id ? String(item.id) : makeId(),
    name,
    quantity: toQuantity(item && item.quantity),
    sortIndex: Number.isFinite(Number(item && item.sortIndex)) ? Number(item.sortIndex) : index,
    createdAt: item && item.createdAt ? Number(item.createdAt) : Date.now(),
  }
}

function loadItems() {
  const stored = wx.getStorageSync(ITEM_KEY)
  const rawItems = Array.isArray(stored) ? stored : []
  return rawItems
    .map(normalizeItem)
    .filter((item) => item.name)
    .sort((a, b) => a.sortIndex - b.sortIndex)
    .map((item, index) => ({ ...item, sortIndex: index }))
}

function saveItems(items) {
  const normalized = (Array.isArray(items) ? items : [])
    .map(normalizeItem)
    .filter((item) => item.name)
    .map((item, index) => ({ ...item, sortIndex: index }))
  wx.setStorageSync(ITEM_KEY, normalized)
  return normalized
}

function loadShop() {
  const shop = wx.getStorageSync(SHOP_KEY) || {}
  return {
    name: String(shop.name || '').trim(),
    contact: String(shop.contact || '').trim(),
    phone: String(shop.phone || '').trim(),
    address: String(shop.address || '').trim(),
  }
}

function saveShop(shop) {
  const normalized = {
    name: String(shop && shop.name ? shop.name : '').trim(),
    contact: String(shop && shop.contact ? shop.contact : '').trim(),
    phone: String(shop && shop.phone ? shop.phone : '').trim(),
    address: String(shop && shop.address ? shop.address : '').trim(),
  }
  wx.setStorageSync(SHOP_KEY, normalized)
  return normalized
}

function loadTitle() {
  const title = String(wx.getStorageSync(TITLE_KEY) || '').trim()
  return title || DEFAULT_TITLE
}

function saveTitle(title) {
  const normalized = String(title || '').trim() || DEFAULT_TITLE
  wx.setStorageSync(TITLE_KEY, normalized)
  return normalized
}

function selectedItems(items) {
  return (Array.isArray(items) ? items : [])
    .filter((item) => toQuantity(item.quantity) > 0)
    .sort((a, b) => a.sortIndex - b.sortIndex)
}

function hasShopInfo(shop) {
  return Boolean(shop && (shop.name || shop.contact || shop.phone || shop.address))
}

function formatChineseDate(timestamp) {
  const date = timestamp ? new Date(timestamp) : new Date()
  const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  const weekday = weekdays[date.getDay()]
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  return `${year}年${month}月${day}日 ${weekday} ${hour}:${minute}`
}

function buildSummaryText({ title, dateText, items, shop }) {
  const safeTitle = String(title || DEFAULT_TITLE).trim() || DEFAULT_TITLE
  const safeShop = shop || {}
  const lines = [`${safeTitle}（${dateText || formatChineseDate()}）`, '']

  selectedItems(items).forEach((item) => {
    lines.push(`${item.name}  ${toQuantity(item.quantity)}`)
  })

  lines.push('')
  lines.push(`共 ${selectedItems(items).length} 种`)

  if (hasShopInfo(safeShop)) {
    lines.push('')
    lines.push('—— 联系方式 ——')
    if (safeShop.name) lines.push(safeShop.name)
    if (safeShop.contact) lines.push(`姓名：${safeShop.contact}`)
    if (safeShop.phone) lines.push(`电话：${safeShop.phone}`)
    if (safeShop.address) lines.push(`地址：${safeShop.address}`)
  }

  return lines.join('\n')
}

function parseImportText(text, existingNames) {
  const existingSet = new Set((existingNames || []).map((name) => String(name).trim()).filter(Boolean))
  const tokens = String(text || '')
    .split(/[,，\n\r]+/)
    .map((name) => name.trim())
    .filter(Boolean)

  const newNames = []
  const duplicatesInInput = []
  const alreadyExists = []
  const seen = new Set()

  tokens.forEach((name) => {
    if (existingSet.has(name)) {
      if (!alreadyExists.includes(name)) alreadyExists.push(name)
      return
    }
    if (seen.has(name)) {
      if (!duplicatesInInput.includes(name)) duplicatesInInput.push(name)
      return
    }
    seen.add(name)
    newNames.push(name)
  })

  return { newNames, duplicatesInInput, alreadyExists }
}

module.exports = {
  DEFAULT_TITLE,
  buildSummaryText,
  formatChineseDate,
  hasShopInfo,
  loadItems,
  loadShop,
  loadTitle,
  makeId,
  parseImportText,
  saveItems,
  saveShop,
  saveTitle,
  selectedItems,
  toQuantity,
}
