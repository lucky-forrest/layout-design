import { mapState } from 'vuex'
import { elementStateColors } from '@/helpers/stateColor'
import { isImageUrl, resolveImageUrl } from '@/helpers/imageSource'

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
    /** 自定义图片与内置图标同款定位：居中、等比缩放填满元件框、跟随旋转 */
    srcImageStyle() {
      const attrs = this.elemObj.attrs || {}
      return {
        position: 'absolute',
        left: '50%',
        top: '50%',
        width: '100%',
        height: '100%',
        objectFit: 'contain',
        transform: `translate(-50%, -50%) rotate(${attrs.rotate || 0}deg)`,
        pointerEvents: 'none',
        userSelect: 'none'
      }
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
  }
}
