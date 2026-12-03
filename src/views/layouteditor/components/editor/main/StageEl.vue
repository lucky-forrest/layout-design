
<script>
import components from '@/views/layouteditor/components/editor/main/components'
import MrEl from '@/views/layouteditor/components/editor/common/mr-vue/MrEl'
import { _clearSelectedElements, _addSelectedElement, _removeSelectedElement } from '@/store/types'
import { elementLabel } from '@/helpers/nodeInfo'
import notify from '@/views/layouteditor/components/mixins/notify'
import { isBuiltinImage } from '@/helpers/imageSource'
import { mapState, mapMutations } from 'vuex'

function resolveBgImageUrl(url) {
  if (!url) return url
  const u = String(url).trim()
  if (/^(data:|https?:|\/\/|\/|\.\/|\.\.\/)/.test(u)) return u
  return `./static/img/${u}`
}

export default {
  name: 'StageEl',
  components: {
    ...components,
    MrEl
  },
  mixins: [notify],
  /* eslint-disable */
  props: ['elem', 'isPlain'],
  render: function(createElement) {
    const elementO = this.elem.global
      ? {
          ...this.elem,
          ...this.componentRef,
          id: this.elem.id
        }
      : this.elem
    const styles = Object.assign({}, elementO.styles)
    const rawBg = elementO.attrs && elementO.attrs.backgroundImage
    if (rawBg) {
      // dataURL / http(s) / 协议相对 // / 绝对路径 / 以 ./ ../ 开头的相对路径原样使用；
      // 历史模板存的裸文件名补 static/img 前缀，避免生产 publicPath 下拼成错误路径
      styles.backgroundImage = `url("${resolveBgImageUrl(rawBg)}")`
      styles.backgroundRepeat = 'no-repeat'
      // 显示方式与画布底图同一口径，不重复、不变形；没填过时按图片来源取默认：
      // 本地上传 / 在线图片铺满元件（等比放大到盖满、居中裁切），
      // 内置设备示意图整张显示、贴底对齐（示意图长宽比与元件差得多，铺满会被裁得认不出来）
      const fit = elementO.attrs.backgroundFit
      const contain = fit ? fit === 'contain' : isBuiltinImage(rawBg)
      if (contain) {
        styles.backgroundSize = 'contain'
        styles.backgroundPosition = 'bottom'
      } else {
        styles.backgroundSize = 'cover'
        styles.backgroundPosition = 'center'
      }
    }
    // 圆角与裁剪路径同时生效：外层用 border-radius + overflow 裁圆角，内层用 clip-path 裁路径，
    // 两层叠加的结果即「在圆角基础上做路径裁剪」，路径伸出圆角的部分会被外层裁掉
    const clipPath = styles['clip-path']
    const radiusNum = parseInt(styles['border-radius'], 10)
    const needsRoundedClip = !!clipPath && radiusNum > 0
    // 旋转等变换搬到外层：圆角框和裁剪路径一起转，内层只负责绘制，避免「框不转、内容转」被裁歪
    const innerStyles = Object.assign({}, styles)
    const wrapTransform = {}
    if (needsRoundedClip && innerStyles.transform) {
      wrapTransform.transform = innerStyles.transform
      if (innerStyles['transform-origin']) wrapTransform.transformOrigin = innerStyles['transform-origin']
      delete innerStyles.transform
      delete innerStyles['transform-origin']
    }
    // if(elementO.name==='equipment'){
    //    Object.assign(styles,{'border-width':'3px'})
    // }
    const data = {
      class: elementO.classes,
      // 套了圆角外层时，元件自身不再靠 .mr-el > * 的 100% 撑开，显式给出尺寸
      style: needsRoundedClip
        ? Object.assign({}, innerStyles, { position: 'absolute', width: '100%', height: '100%' })
        : styles,
      attrs: {
        id: elementO.id,
        'data-global': elementO.global,
        'data-element': elementO.element,
        'data-can-contain': elementO.canContain,
        'data-component-type': elementO.componentType,
        'data-is-wrapper': elementO.isWrapper,
        ...elementO.attrs
      }
    }
    const elementNode = createElement(elementO.name, { props: { elemObj: elementO }, ...data })
    // 外层只做圆角裁剪，绘制样式（边框、背景、clip-path）全部留在内层，路径边缘的边框不会被裁掉
    const clipWrapNode = createElement(
      'div',
      {
        class: 'el-clip-box',
        style: {
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          borderRadius: styles['border-radius'],
          overflow: 'hidden',
          ...wrapTransform
        }
      },
      [elementNode]
    )
    const locked = !!elementO.locked
    const mrElProps = {
        active: this.isActive,
        locked,
        left: elementO.left,
        top: elementO.top,
        right: elementO.right,
        bottom: elementO.bottom,
        zIndex: elementO.zIndex,
        width: elementO.width,
        height: elementO.height,
        minWidth: elementO.minWidth,
        minHeight: elementO.minHeight,
        // 旋转挂在选中外壳上：整框连同选中框、手柄一起转
        rotate: Number(elementO.attrs && elementO.attrs.rotate) || 0,
        // 全局元件与锁定元件都不提供缩放手柄
        handles: (elementO.global || locked) ? [] : undefined
      }
    return createElement(
        MrEl,
        {
          props: mrElProps,
          on: { activated: this.activatedHandler }
        },
        [needsRoundedClip ? clipWrapNode : elementNode]
      )
  },
  computed: {
    activeIndex() {
      return this.selectedElements.findIndex(el => el.id === this.elem.id)
    },
    isActive() {
      return this.activeIndex !== -1
    },
    componentRef() {
      return this.projectComponents[this.projectComponents.findIndex(comp => comp.name === this.elem.name)]
    },
    ...mapState({
      selectedElements: state => state.layoutEditor.selectedElements,
      projectComponents: state => state.layoutEditor.project.components
    })
  },
  methods: {
    activatedHandler(e) {
      e.stopPropagation()
      e.preventDefault()

      // 锁定元件默认不可选中；按住 Alt 可临时解锁一次
      if (this.elem.locked && !e.altKey) {
        this.notifyWarning(
          '「' + (elementLabel(this.elem) || '该元件') + '」已锁定，按住 Alt 点击可临时选中'
        )
        return
      }

      const isMultiSelect = e.shiftKey || e.metaKey || e.ctrlKey

      if (isMultiSelect) {
        // Shift 加选 / Ctrl(Cmd) 减选，都在同一次按下里完成
        if (this.isActive) this._removeSelectedElement(this.activeIndex)
        else this._addSelectedElement(this.elem)
        return
      }

      if (!this.isActive) {
        this._clearSelectedElements()
        this._addSelectedElement(this.elem)
      }
    },

    ...mapMutations([
      _clearSelectedElements,
      _addSelectedElement,
      _removeSelectedElement
    ])
  }
}
</script>