<template>
  <div v-show="!hidden" class="menu-toggle">
    <div class="menu-toggle__header" @click="toggleMenu()">
      <span>{{ menuHeader }}</span>
      <svgicon
        :key="isClosed ? 'expand' : 'collapse'"
        :icon="isClosed ? 'system/expand' : 'system/collapse'"
        width="14"
        height="14"
        color="#737373"/>
    </div>
    <div ref="content" :class="{'is-closed': isClosed}" :style="elStyle" class="menu-toggle__content">
      <div ref="inner" class="menu-toggle__inner">
        <slot/>
      </div>
    </div>
  </div>
</template>

<script>
import '@/assets/design/icons/system/collapse'
import '@/assets/design/icons/system/expand'

export default {
  name: 'MenuToggle',
  props: {
    menuHeader: { type: String, default: '' },
    /* eslint-disable */
    startClosed: { type: Boolean, dafault: false },
    hidden: { type: Boolean, dafault: false }
  },
  data: function() {
    return {
      initialized: false,
      isClosed: false,
      maxHeight: 'auto'
    }
  },
  computed: {
    elStyle() {
      return this.isClosed ? { 'max-height': 0 } : { 'max-height': this.maxHeight }
    }
  },
  mounted: function() {
    this.$nextTick(function() {
      this.measureContent()
      this.isClosed = this.startClosed
    })

    // 面板内容会随操作增减（底图上传后才出现设置项、切换显示方式会增减属性行），
    // 高度要跟着内容走，否则超出挂载时高度的部分会被 max-height 裁掉。
    // 观察内层：外层被 max-height 限住后自身尺寸不再变化，量不到内容的增长
    if (window.ResizeObserver) {
      this.contentObserver = new ResizeObserver(this.measureContent)
      this.contentObserver.observe(this.$refs.inner)
    }
  },
  beforeDestroy: function() {
    if (this.contentObserver) this.contentObserver.disconnect()
  },
  // 不支持 ResizeObserver 时退回「每次重渲染后重量一次」
  updated: function() {
    if (!this.contentObserver) this.measureContent()
  },
  methods: {
    /** 展开后的高度上限取内容当前的真实高度；收起时内容被裁，要用 scrollHeight 才量得到 */
    measureContent() {
      const content = this.$refs.content
      if (content) this.maxHeight = content.scrollHeight + 'px'
    },
    toggleMenu() {
      this.measureContent()

      this.isClosed = !this.isClosed
      this.isClosed ? this.$emit('closed') : this.$emit('opened')
    }
  }
}
</script>

<style scoped>
.menu-toggle {
  border-bottom: 1px solid rgba(0,0,0,0.12);
}

.menu-toggle__header {
  padding: 10px 16px;
  font-size: small;
  font-weight: bold;
  cursor: pointer;
  color: rgba(0,0,0,.54)
}

.menu-toggle__header:hover {
  color: rgba(0,0,0,.87)
}

.menu-toggle__header span {
  display: inline-block;
  width: calc(100% - 20px);
  user-select: none;
}

.menu-toggle__header .vue-svg-icon {
  display: inline-block;
  animation: toggle-icon-pop .2s cubic-bezier(.4, 0, .2, 1);
}

@keyframes toggle-icon-pop {
  0% { transform: scale(.6) rotate(-90deg); }
  100% { transform: scale(1) rotate(0deg); }
}

.menu-toggle__content {
  overflow: hidden;
  transition: max-height 0.35s cubic-bezier(0.4, 0, 0.2, 1);
}
.menu-toggle__content.is-closed {
  max-height: 0;
}
</style>
