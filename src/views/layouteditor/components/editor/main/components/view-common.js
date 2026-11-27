import { mapState } from 'vuex'
import { elementStateColors } from '@/helpers/stateColor'
import { isImageUrl, resolveImageUrl } from '@/helpers/imageSource'

/**
 * 旋转后的绘制区域留一点余量：区域边缘与图片框边完全重合时，
 * 边缘像素会和框底色混出一条细缝
 */
const ROTATE_OVERSCAN = 1.02

/** 元件宽高统一成像素数：数字直接用，'120px' 这类字符串取数值 */
function toPx(value) {
  return typeof value === 'number' ? value : parseFloat(value) || 0
}

/**
 * 元件视图的公共 mixin。
 *
 * stateColors 把「绑定键 + 当前模拟状态」解成实际配色，
 * 元件各自的默认配色写在自己的 stateColorDefaults 选项里。
 */
export default{
  props: {
    primaryKey: {
      type: String,
      default: ''
    },
    parentKey: {
      type: String,
      default: ''
    },
    viewType: {
      type: String,
      default: 'container'
    },
    elemObj: {
      type: Object,
      default() {
        return {}
      }
    }
  },
  data() {
    return {
      // 自定义图片的原始尺寸，解码完成（load）时记下；
      // 换图期间旧图还显示着，保留旧尺寸正好和它配套，新图加载完会自动覆盖
      imageNatural: null,
      // 图片框每变一次尺寸加一：框尺寸本身不是响应式数据，靠它触发重算
      frameVersion: 0
    }
  },
  watch: {
    imageFollowsFrame(follows) {
      if (follows) this.watchImageFrame()
      else this.unwatchImageFrame()
    }
  },
  mounted() {
    if (this.imageFollowsFrame) this.watchImageFrame()
  },
  beforeDestroy() {
    this.unwatchImageFrame()
  },
  computed: {
    stateColors() {
      const defaults = typeof this.stateColorDefaults === 'object'
        ? this.stateColorDefaults
        : {}
      return elementStateColors(this.elemObj.attrs, this.previewState, defaults)
    },
    /**
     * 图片位（attrs.src）是否来自自定义图片：
     * 本地上传的 dataURL 或在线地址走 <img>，内置 SVG 图标名仍走 svgicon
     */
    srcIsImage() {
      const attrs = this.elemObj.attrs || {}
      return isImageUrl(attrs.src)
    },
    srcImageUrl() {
      const attrs = this.elemObj.attrs || {}
      return this.srcIsImage ? resolveImageUrl(attrs.src) : ''
    },
    /**
     * 自定义图片：居中、跟随旋转，等比放大到盖满整个元件框，多出的部分居中裁切，不变形。
     * 旋转时绘制区域不能沿用框的比例——整张原图绕中心转过后要在两个方向上都盖住框，
     * 所以解码完成后按原图比例重算一遍，否则非正方形框会露出一圈底色
     */
    srcImageStyle() {
      const attrs = this.elemObj.attrs || {}
      const rotate = Number(attrs.rotate) || 0
      const style = {
        position: 'absolute',
        left: '50%',
        top: '50%',
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        transform: `translate(-50%, -50%) rotate(${rotate}deg)`,
        pointerEvents: 'none',
        userSelect: 'none'
      }
      const natural = this.imageNatural
      if (!rotate || !natural || !natural.width || !natural.height) return style
      const frameWidth = this.imageFrameSize.width
      const frameHeight = this.imageFrameSize.height
      if (!(frameWidth > 0 && frameHeight > 0)) return style

      // 图片框反向转同样角度后的外接框，就是原图必须盖住的范围
      const rad = (Math.abs(rotate) * Math.PI) / 180
      const cos = Math.abs(Math.cos(rad))
      const sin = Math.abs(Math.sin(rad))
      // 整 0° / 180° 时框没有转偏，object-fit: cover 本身就刚好盖满
      if (sin < 1e-4) return style

      const needWidth = (frameWidth * cos + frameHeight * sin) * ROTATE_OVERSCAN
      const needHeight = (frameWidth * sin + frameHeight * cos) * ROTATE_OVERSCAN
      // 原图至少要盖满其中一个方向，另一个方向按原图比例随之放宽
      const width = Math.max(
        needWidth,
        (needHeight * natural.width) / natural.height
      )
      return Object.assign(style, {
        width: width + 'px',
        height: (width * natural.height) / natural.width + 'px'
      })
    },
    /**
     * 自定义图片带非整 180° 的旋转：绘制区域取决于图片框尺寸，框一变就得重算。
     * 只在这种情况下才去盯图片框，内置图标和不旋转的图片都不用管
     */
    imageFollowsFrame() {
      const attrs = this.elemObj.attrs || {}
      return this.srcIsImage && (Math.abs(Number(attrs.rotate) || 0) % 180) !== 0
    },
    /**
     * 图片框的内边距盒尺寸，量的是渲染结果（已扣掉边框）。
     * 拖拽缩放时画布只改 DOM、松手才写回元件宽高，百分比尺寸还会随父容器变，
     * 这两种情况元件宽高都不动，所以主要靠 ResizeObserver（frameVersion）触发；
     * 元件宽高留作兜底，浏览器不支持 ResizeObserver 时至少松手后会重算
     */
    imageFrameSize() {
      const declared = {
        width: toPx(this.elemObj.width),
        height: toPx(this.elemObj.height)
      }
      const frame = this.$el
      if (!frame) return declared
      return {
        // frameVersion 是依赖：ResizeObserver 每回调一次就重新量一遍
        version: this.frameVersion,
        width: frame.clientWidth,
        height: frame.clientHeight
      }
    },
    /** 自定义图片铺满元件框后，旋转伸出的部分由元件框裁掉；圆角框里的图片也跟着圆角 */
    srcImageFrameStyle() {
      return this.srcIsImage ? { overflow: 'hidden' } : null
    },
    /**
     * 文字类元件（custom-text / custom-button / dynamictags）从设计器样式中继承的
     * 字号、文字颜色、对齐与背景色；未设置的键不下发，保留组件默认值
     */
    designerTextStyle() {
      const styles = this.elemObj.styles || {}
      const textStyle = {}
      if (styles['font-size']) textStyle.fontSize = styles['font-size']
      if (styles.color) textStyle.color = styles.color
      if (styles['text-align']) textStyle.textAlign = styles['text-align']
      if (styles['background-color']) textStyle.backgroundColor = styles['background-color']
      return textStyle
    },
    ...mapState({
      previewState: state => state.layoutEditor.previewState
    })
  },
  methods: {
    /** 记下自定义图片的原始尺寸，旋转时据此换算刚好盖满元件框的绘制区域 */
    onSrcImageLoad(event) {
      const image = event.target
      this.imageNatural = { width: image.naturalWidth, height: image.naturalHeight }
    },
    /** 盯住图片框：尺寸一变就让绘制区域重算。观察器挂在实例上，不进响应式数据 */
    watchImageFrame() {
      if (this.frameObserver || typeof ResizeObserver === 'undefined' || !this.$el) return
      this.frameObserver = new ResizeObserver(() => {
        this.frameVersion += 1
      })
      this.frameObserver.observe(this.$el)
    },
    unwatchImageFrame() {
      if (!this.frameObserver) return
      this.frameObserver.disconnect()
      this.frameObserver = null
    }
  }
}
