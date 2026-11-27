/**
 * 图片位（元件 attrs.src、attrs.backgroundImage）的来源判定与本地图片压缩。
 *
 * 同一个字段历史上只有一种取值：内置 SVG 图标名（如 equipment/layout-AGV），
 * 交给 vue-svgicon 渲染。现在扩展成三种来源：
 * - 内置 SVG 图标：沿用原名，视图继续走 svgicon
 * - 本地上传：FileReader / canvas 压缩后得到 dataURL，内嵌在工程里
 * - 在线图片：http(s)、协议相对、绝对路径或 ./ ../ 开头的相对路径，视图走 <img>
 *
 * 判定只看字符串前缀，老模板无需迁移；本文件只管「是不是图片、怎么压缩」，
 * 具体用哪个标签渲染由各元件视图自己决定。
 */

/** dataURL / blob / http(s) / 协议相对 / 绝对路径 / ./ ../ 相对路径都按图片处理 */
const IMAGE_URL_PATTERN = /^(data:|blob:|https?:|\/\/|\/|\.{1,2}\/)/i

/** 以图片扩展名结尾的裸文件名（历史模板里存过这种写法）也按图片处理 */
const IMAGE_EXT_PATTERN = /\.(png|jpe?g|gif|webp|svg|bmp)$/i

const DATA_URL_PATTERN = /^data:/i

/** 单张本地图片内嵌后的体积上限（按 dataURL 字符串长度计） */
export const IMAGE_MAX_BYTES = 200 * 1024

/** 压缩时图片最长边的像素上限：图标位足够清晰，又不至于把工程撑大 */
export const IMAGE_MAX_EDGE = 256

/** 原始文件体积上限，超过直接拒绝，避免解码时占满内存 */
export const IMAGE_MAX_FILE_BYTES = 20 * 1024 * 1024

/**
 * 元件背景图的压缩预算：背景会铺在比图标大得多的元件上，
 * 沿用图标位的 256px 会发糊，所以分辨率与体积都放宽一档
 */
export const BACKGROUND_MAX_EDGE = 1024
export const BACKGROUND_MAX_BYTES = 400 * 1024

/** 该取值是不是「图片地址」（dataURL、在线/本地路径，或图片扩展名的裸文件名） */
export function isImageUrl(src) {
  if (typeof src !== 'string') return false
  const value = src.trim()
  if (!value) return false
  return IMAGE_URL_PATTERN.test(value) || IMAGE_EXT_PATTERN.test(value)
}

/**
 * 图片地址规范化：
 * - dataURL / blob / http(s) / 协议相对 / 绝对路径 / ./ ../ 开头的相对路径，原样返回
 * - 裸文件名（如 shangxiaoliaoji.png）补 static/img 目录，和生产 publicPath 对齐
 */
export function resolveImageUrl(src) {
  if (!src) return ''
  const value = String(src).trim()
  if (IMAGE_URL_PATTERN.test(value)) return value
  return `./static/img/${value}`
}

/** 该取值是不是内嵌的 dataURL（本地上传的结果） */
export function isDataUrl(src) {
  return typeof src === 'string' && DATA_URL_PATTERN.test(src.trim())
}

/**
 * 内嵌图片的体积文案（1.2 MB / 86 KB）。
 * @param {string} src : dataURL
 * @return {string} : 不是 dataURL 时返回空串
 */
export function dataUrlSizeLabel(src) {
  if (!isDataUrl(src)) return ''
  // Base64 每 4 个字符解码出 3 个字节，结尾的 = 是补位
  const body = src.slice(src.indexOf(',') + 1)
  const padding = body.slice(-2).replace(/[^=]/g, '').length
  const bytes = Math.max(0, Math.floor((body.length * 3) / 4) - padding)
  if (!bytes) return ''
  if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + ' KB'
  return (bytes / 1024 / 1024).toFixed(1) + ' MB'
}

/**
 * 读取图片的原始尺寸。
 * @param {string} src : 图片地址（含 dataURL）
 * @return {Promise<?{width: number, height: number}>} : 解码失败时得到 null
 */
export function getImageNaturalSize(src) {
  if (!src) return Promise.resolve(null)
  return loadImage(src)
    .then(img => ({ width: img.naturalWidth, height: img.naturalHeight }))
    .catch(() => null)
}

/**
 * 图片位来源分类，供属性面板显示来源标签。
 *
 * @param {string} src : attrs.src / attrs.backgroundImage 的值
 * @return {'none'|'data'|'url'|'builtin'} : 空值 / 内嵌图片 / 在线图片 / 内置图标
 */
export function imageKind(src) {
  if (typeof src !== 'string' || !src.trim()) return 'none'
  if (isDataUrl(src)) return 'data'
  if (isImageUrl(src)) return 'url'
  return 'builtin'
}

/**
 * 是不是随包内置的图片：webpack 打进 static/img 的那些，以及历史模板里存的裸文件名。
 * 内置的多是设备示意图，默认要整张看得见；本地上传 / 在线图片默认铺满。
 */
export function isBuiltinImage(src) {
  if (typeof src !== 'string') return false
  const value = src.trim()
  if (!value || isDataUrl(value) || /^(https?:|\/\/)/i.test(value)) return false
  // 打包路径（生产环境可能带 publicPath 前缀），或没有协议、没有目录的裸文件名
  return /\/static\/img\//i.test(value) || !IMAGE_URL_PATTERN.test(value)
}

/** 解码图片；失败时抛可读错误，交给调用方提示 */
function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('图片无法解码，请换一张 png / jpg / webp 图片'))
    img.src = url
  })
}

/**
 * 判断图片是否真的带透明区域：缩到 64px 内扫一遍 alpha 通道，
 * 透明像素占比低于 1% 视为不透明（JPG、白底 PNG 都会落到这里）。
 * @return {{hasAlpha: boolean, transparentRatio: number}}
 */
function detectAlpha(img) {
  const naturalWidth = img.naturalWidth || img.width
  const naturalHeight = img.naturalHeight || img.height
  if (!naturalWidth || !naturalHeight) return { hasAlpha: false, transparentRatio: 0 }

  const ratio = Math.min(1, 64 / Math.max(naturalWidth, naturalHeight))
  const width = Math.max(1, Math.round(naturalWidth * ratio))
  const height = Math.max(1, Math.round(naturalHeight * ratio))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return { hasAlpha: false, transparentRatio: 0 }
  ctx.drawImage(img, 0, 0, width, height)

  let transparent = 0
  try {
    const data = ctx.getImageData(0, 0, width, height).data
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 24) transparent += 1
    }
  } catch (error) {
    return { hasAlpha: false, transparentRatio: 0 }
  }

  const total = width * height
  return { hasAlpha: transparent / total > 0.01, transparentRatio: transparent / total }
}

/** 按最长边等比缩放到 canvas，再按指定编码导出 dataURL */
function renderToDataUrl(img, maxEdge, type, quality) {
  const naturalWidth = img.naturalWidth || img.width
  const naturalHeight = img.naturalHeight || img.height
  if (!naturalWidth || !naturalHeight) throw new Error('图片尺寸异常，无法压缩')

  const ratio = Math.min(1, maxEdge / Math.max(naturalWidth, naturalHeight))
  const width = Math.max(1, Math.round(naturalWidth * ratio))
  const height = Math.max(1, Math.round(naturalHeight * ratio))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('当前浏览器不支持图片压缩')
  // 缩小时按面积平均采样，小图标的边缘比默认双线性干净
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, width, height)

  return {
    dataUrl: canvas.toDataURL(type, quality),
    width,
    height
  }
}

/**
 * 本地图片 → 内嵌 dataURL。
 *
 * 优先 WebP（保留透明通道且体积远小于 PNG），逐级降质量；
 * 仍超限时按 0.75 递减最长边，最后用 PNG 兜底。
 *
 * @param {File} file : 用户选择的图片文件
 * @param {{maxEdge: number, maxBytes: number}} [options]
 * @return {Promise<{dataUrl: string, width: number, height: number, bytes: number, hasAlpha: boolean, transparentRatio: number}>}
 */
export async function compressImageFile(file, options) {
  const maxEdge = (options && options.maxEdge) || IMAGE_MAX_EDGE
  const maxBytes = (options && options.maxBytes) || IMAGE_MAX_BYTES

  if (!file) throw new Error('没有读到图片文件')
  if (file.type && !/^image\//.test(file.type)) {
    throw new Error('请选择图片文件（png / jpg / webp / gif）')
  }
  if (file.size > IMAGE_MAX_FILE_BYTES) {
    throw new Error(`原始图片超过 ${Math.round(IMAGE_MAX_FILE_BYTES / 1024 / 1024)}MB，请先压缩后再上传`)
  }

  const objectUrl = URL.createObjectURL(file)
  let img
  try {
    img = await loadImage(objectUrl)
  } finally {
    URL.revokeObjectURL(objectUrl)
  }

  const alpha = detectAlpha(img)

  const encodings = [
    ['image/webp', 0.92],
    ['image/webp', 0.8],
    ['image/webp', 0.62],
    ['image/png', undefined]
  ]

  let edge = maxEdge
  for (let round = 0; round < 4; round += 1) {
    for (let i = 0; i < encodings.length; i += 1) {
      const type = encodings[i][0]
      const quality = encodings[i][1]
      const rendered = renderToDataUrl(img, edge, type, quality)
      // 浏览器不支持该编码时 toDataURL 会退回 png，跳过同编码的后续尝试
      if (type === 'image/webp' && !DATA_URL_PATTERN.test(rendered.dataUrl)) break
      if (rendered.dataUrl.length <= maxBytes) {
        return {
          dataUrl: rendered.dataUrl,
          width: rendered.width,
          height: rendered.height,
          bytes: rendered.dataUrl.length,
          hasAlpha: alpha.hasAlpha,
          transparentRatio: alpha.transparentRatio
        }
      }
    }
    edge = Math.round(edge * 0.75)
    if (edge < 32) break
  }

  throw new Error(`图片压缩后仍超过 ${Math.round(maxBytes / 1024)}KB，请换一张更简单的图`)
}
