const { DEFAULT_TITLE, selectedItems, toQuantity } = require('./storage')

const COLORS = {
  page: '#f4f5f7',
  paper: '#ffffff',
  rowAlt: '#f3f6fb',
  accent: '#002fa7',
  text: '#17181a',
  secondary: '#5f6875',
  positive: '#138a43',
  red: '#d33a32',
  line: '#aeb6c2',
}

function font(size, weight = '400', family = 'sans-serif') {
  return `${weight} ${size}px ${family}`
}

function wrapText(ctx, text, maxWidth) {
  const source = String(text || '')
  if (!source) return ['']

  const lines = []
  let line = ''
  Array.from(source).forEach((char) => {
    const next = `${line}${char}`
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line)
      line = char
    } else {
      line = next
    }
  })
  if (line) lines.push(line)
  return lines
}

function pushText(ops, ctx, text, options) {
  const {
    x,
    y,
    maxWidth,
    align = 'left',
    color = COLORS.text,
    lineHeight,
    fontValue,
  } = options

  ctx.font = fontValue
  const lines = options.wrap === false ? [String(text || '')] : wrapText(ctx, text, maxWidth)
  lines.forEach((line, index) => {
    ops.push({
      type: 'text',
      text: line,
      x,
      y: y + index * lineHeight,
      align,
      color,
      fontValue,
    })
  })
  return lines.length * lineHeight
}

function buildLayout(ctx, payload, width) {
  const shop = payload.shop || {}
  const title = String(payload.title || DEFAULT_TITLE).trim() || DEFAULT_TITLE
  const items = selectedItems(payload.items || [])
  const paperX = 12
  const paperY = 12
  const edgeHeight = 8
  const paperW = width - paperX * 2
  const contentX = paperX + 18
  const contentW = paperW - 36
  const ops = []
  let y = paperY + edgeHeight + 22

  if (shop.name) {
    const shopFont = font(30, '800', 'monospace')
    y += pushText(ops, ctx, shop.name, {
      x: contentX + contentW / 2,
      y,
      maxWidth: contentW,
      align: 'center',
      color: COLORS.accent,
      lineHeight: 36,
      fontValue: shopFont,
    }) + 8
  }

  const titleFont = font(26, '700', 'monospace')
  y += pushText(ops, ctx, `** ${title} **`, {
    x: contentX + contentW / 2,
    y,
    maxWidth: contentW,
    align: 'center',
    color: COLORS.text,
    lineHeight: 32,
    fontValue: titleFont,
  }) + 8

  y += pushText(ops, ctx, payload.dateText || '', {
    x: contentX + contentW / 2,
    y,
    maxWidth: contentW,
    align: 'center',
    color: COLORS.secondary,
    lineHeight: 22,
    fontValue: font(16, '400', 'monospace'),
  }) + 14

  ops.push({ type: 'dash', x: contentX, y, w: contentW, color: COLORS.accent })
  y += 15

  ops.push({
    type: 'text',
    text: '品名',
    x: contentX,
    y,
    align: 'left',
    color: COLORS.accent,
    fontValue: font(20, '700', 'monospace'),
  })
  ops.push({
    type: 'text',
    text: '数量',
    x: contentX + contentW,
    y,
    align: 'right',
    color: COLORS.accent,
    fontValue: font(20, '700', 'monospace'),
  })
  y += 31
  ops.push({ type: 'dash', x: contentX, y, w: contentW, color: COLORS.line })
  y += 12

  if (items.length === 0) {
    y += pushText(ops, ctx, '还没有已登记物品', {
      x: contentX + contentW / 2,
      y,
      maxWidth: contentW,
      align: 'center',
      color: COLORS.secondary,
      lineHeight: 30,
      fontValue: font(20, '500', 'sans-serif'),
    }) + 8
  } else {
    items.forEach((item, index) => {
      const rowY = y
      const nameFont = font(24, '400', 'monospace')
      const qtyFont = font(24, '800', 'monospace')
      ctx.font = nameFont
      const nameLines = wrapText(ctx, item.name, contentW - 104)
      const rowH = Math.max(46, nameLines.length * 28 + 16)

      ops.push({
        type: 'roundRect',
        x: contentX,
        y: rowY,
        w: contentW,
        h: rowH,
        r: 6,
        color: index % 2 === 0 ? COLORS.rowAlt : COLORS.paper,
      })
      ops.push({
        type: 'badge',
        text: String(index + 1).padStart(2, '0'),
        x: contentX + 8,
        y: rowY + 9,
      })

      nameLines.forEach((line, lineIndex) => {
        ops.push({
          type: 'text',
          text: line,
          x: contentX + 48,
          y: rowY + 9 + lineIndex * 28,
          align: 'left',
          color: COLORS.text,
          fontValue: nameFont,
        })
      })

      ops.push({
        type: 'richQty',
        value: `x${toQuantity(item.quantity)}`,
        x: contentX + contentW - 8,
        y: rowY + 10,
        fontValue: qtyFont,
      })
      y += rowH
    })
  }

  y += 16
  ops.push({ type: 'dash', x: contentX, y, w: contentW, color: COLORS.accent })
  y += 18

  ops.push({
    type: 'text',
    text: '合计',
    x: contentX,
    y,
    align: 'left',
    color: COLORS.text,
    fontValue: font(22, '700', 'monospace'),
  })
  ops.push({
    type: 'text',
    text: `${items.length} 种`,
    x: contentX + contentW,
    y,
    align: 'right',
    color: COLORS.red,
    fontValue: font(22, '800', 'monospace'),
  })
  y += 34

  if (shop.contact || shop.phone || shop.address) {
    ops.push({ type: 'dash', x: contentX, y, w: contentW, color: COLORS.line })
    y += 14
    y += pushText(ops, ctx, '— 联系方式 —', {
      x: contentX + contentW / 2,
      y,
      maxWidth: contentW,
      align: 'center',
      color: COLORS.accent,
      lineHeight: 22,
      fontValue: font(14, '400', 'monospace'),
    }) + 4

    const contactLines = []
    if (shop.contact) contactLines.push({ text: `姓名：${shop.contact}`, color: COLORS.text, weight: '400' })
    if (shop.phone) contactLines.push({ text: `电话：${shop.phone}`, color: COLORS.positive, weight: '700' })
    if (shop.address) contactLines.push({ text: `地址：${shop.address}`, color: COLORS.text, weight: '400' })

    contactLines.forEach((line) => {
      y += pushText(ops, ctx, line.text, {
        x: contentX,
        y,
        maxWidth: contentW,
        align: 'left',
        color: line.color,
        lineHeight: 22,
        fontValue: font(15, line.weight, 'monospace'),
      }) + 2
    })
    y += 8
  }

  ops.push({ type: 'dash', x: contentX, y, w: contentW, color: COLORS.line })
  y += 16
  y += pushText(ops, ctx, '—— 谢谢惠顾 ——', {
    x: contentX + contentW / 2,
    y,
    maxWidth: contentW,
    align: 'center',
    color: COLORS.red,
    lineHeight: 22,
    fontValue: font(14, '700', 'monospace'),
  }) + 10
  y += pushText(ops, ctx, '商务合作 · 软件开发 · 技术咨询', {
    x: contentX + contentW / 2,
    y,
    maxWidth: contentW,
    align: 'center',
    color: COLORS.secondary,
    lineHeight: 16,
    fontValue: font(10, '400', 'monospace'),
  })
  y += pushText(ops, ctx, 'wangjie7629@163.com', {
    x: contentX + contentW / 2,
    y,
    maxWidth: contentW,
    align: 'center',
    color: COLORS.secondary,
    lineHeight: 16,
    fontValue: font(10, '400', 'monospace'),
  })

  const bodyBottom = y + 24
  const height = bodyBottom + edgeHeight + 12
  return {
    height,
    paperX,
    paperY,
    paperW,
    bodyY: paperY + edgeHeight,
    bodyH: bodyBottom - paperY - edgeHeight,
    bottomEdgeY: bodyBottom,
    edgeHeight,
    ops,
  }
}

function drawRoundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

function fillRoundRect(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color
  drawRoundRect(ctx, x, y, w, h, r)
  ctx.fill()
}

function drawZigZag(ctx, x, y, w, h, color, position) {
  const toothWidth = 12
  const toothHeight = 6
  ctx.fillStyle = color
  ctx.beginPath()

  if (position === 'top') {
    ctx.moveTo(x, y)
    ctx.lineTo(x + w, y)
    ctx.lineTo(x + w, y + h - toothHeight)
    let currentX = x + w
    while (currentX > x) {
      ctx.lineTo(Math.max(x, currentX - toothWidth / 2), y + h)
      ctx.lineTo(Math.max(x, currentX - toothWidth), y + h - toothHeight)
      currentX -= toothWidth
    }
  } else {
    ctx.moveTo(x, y + toothHeight)
    let currentX = x
    let down = true
    while (currentX < x + w) {
      const nextX = Math.min(x + w, currentX + toothWidth / 2)
      ctx.lineTo(nextX, down ? y : y + toothHeight)
      currentX = nextX
      down = !down
    }
    ctx.lineTo(x + w, y + h)
    ctx.lineTo(x, y + h)
  }

  ctx.closePath()
  ctx.fill()
}

function drawDash(ctx, op) {
  ctx.save()
  ctx.strokeStyle = op.color
  ctx.globalAlpha = 0.7
  ctx.lineWidth = 1
  ctx.setLineDash([3, 3])
  ctx.beginPath()
  ctx.moveTo(op.x, op.y)
  ctx.lineTo(op.x + op.w, op.y)
  ctx.stroke()
  ctx.restore()
}

function renderLayout(ctx, layout, width) {
  ctx.clearRect(0, 0, width, layout.height)
  ctx.fillStyle = COLORS.page
  ctx.fillRect(0, 0, width, layout.height)
  drawZigZag(ctx, layout.paperX, layout.paperY, layout.paperW, layout.edgeHeight, COLORS.paper, 'top')
  ctx.fillStyle = COLORS.paper
  ctx.fillRect(layout.paperX, layout.bodyY, layout.paperW, layout.bodyH)
  drawZigZag(ctx, layout.paperX, layout.bottomEdgeY, layout.paperW, layout.edgeHeight, COLORS.paper, 'bottom')

  ctx.textBaseline = 'top'
  layout.ops.forEach((op) => {
    if (op.type === 'dash') {
      drawDash(ctx, op)
      return
    }
    if (op.type === 'roundRect') {
      fillRoundRect(ctx, op.x, op.y, op.w, op.h, op.r, op.color)
      return
    }
    if (op.type === 'badge') {
      fillRoundRect(ctx, op.x, op.y, 30, 22, 4, COLORS.accent)
      ctx.fillStyle = COLORS.paper
      ctx.font = font(14, '700', 'monospace')
      ctx.textAlign = 'center'
      ctx.fillText(op.text, op.x + 15, op.y + 3)
      return
    }
    if (op.type === 'richQty') {
      ctx.font = op.fontValue
      ctx.textAlign = 'right'
      ctx.fillStyle = COLORS.text
      ctx.fillText(op.value, op.x, op.y)
      return
    }

    ctx.font = op.fontValue
    ctx.textAlign = op.align
    ctx.fillStyle = op.color
    ctx.fillText(op.text, op.x, op.y)
  })
}

function measureReceipt(ctx, payload, width) {
  return buildLayout(ctx, payload, width).height
}

function drawReceipt(ctx, payload, width) {
  const layout = buildLayout(ctx, payload, width)
  renderLayout(ctx, layout, width)
  return layout.height
}

module.exports = {
  drawReceipt,
  measureReceipt,
}
