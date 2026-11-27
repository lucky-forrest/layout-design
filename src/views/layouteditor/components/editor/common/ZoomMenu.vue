/* eslint-disable vue/require-default-prop */
<template>
  <!-- 横向胶囊：网格吸附一组、缩放一组、快捷缩放一组，末尾是状态预览胶囊 -->
  <div :class="['action-bar__wrapper', { 'action-bar__wrapper--simulating': isSimulating }]">
    <grid-menu/>

    <div class="action-bar__divider"/>

    <button v-tooltip.top="'放大'" :disabled="!canZoomIn" class="action-btn" @click="zoomIn">
      <svgicon
        :color="canZoomIn ? '#fff' : 'rgba(255,255,255,.5)'"
        icon="system/editor/zoom_in"
        width="24"
        height="24"
      />
    </button>

    <div :key="Math.round(zoom * 100)" class="zoom-value">{{ Math.round(zoom * 100) + '%' }}</div>

    <button v-tooltip.top="'缩小'" :disabled="!canZoomOut" class="action-btn" @click="zoomOut">
      <svgicon
        :color="canZoomOut ? '#fff' : 'rgba(255,255,255,.5)'"
        icon="system/editor/zoom_out"
        width="24"
        height="24"
      />
    </button>

    <div class="action-bar__divider"/>

    <button
      v-tooltip.top="'适应画布'"
      class="action-btn action-btn--text"
      @click="$emit('fit')">
      适应
    </button>

    <button
      v-tooltip.top="'实际大小 100%'"
      class="action-btn action-btn--text"
      @click="$emit('reset')">
      100%
    </button>

    <button
      v-tooltip.top="hasSelection ? '缩放到选中元件' : '先选中元件再缩放到选中'"
      :disabled="!hasSelection"
      class="action-btn action-btn--text"
      @click="hasSelection && $emit('zoomToSelection')">
      选中
    </button>

    <div class="action-bar__divider"/>

    <state-menu/>
  </div>
</template>

<script>
import { mapState } from 'vuex'
import '@/assets/design/icons/system/editor/zoom_in'
import '@/assets/design/icons/system/editor/zoom_out'
import { MIN_ZOOM, MAX_ZOOM, ZOOM_STEP, clampZoom } from '@/helpers/zoom'
import StateMenu from './StateMenu'
import GridMenu from './GridMenu'

export default {
  name: 'ZoomMenu',
  components: {
    GridMenu,
    StateMenu
  },
  props: {
    zoom: {
      type: Number,
      default: 1
    },
    hasSelection: {
      type: Boolean,
      default: false
    }
  },
  computed: {
    canZoomIn() {
      return this.zoom < MAX_ZOOM
    },
    canZoomOut() {
      return this.zoom > MIN_ZOOM
    },
    ...mapState({
      previewState: state => state.layoutEditor.previewState
    }),
    /** 正在模拟报警/离线：画布上的配色不是交付配色 */
    isSimulating() {
      return !!this.previewState && this.previewState !== 'normal'
    }
  },
  methods: {
    zoomIn() {
      this.$emit('zoomChange', clampZoom(this.zoom * ZOOM_STEP))
    },
    zoomOut() {
      this.$emit('zoomChange', clampZoom(this.zoom / ZOOM_STEP))
    }
  }
}
</script>

<style scoped>
.action-bar__wrapper {
  z-index: 1000;
  display: flex;
  align-items: center;
  padding: 4px 6px;
  box-sizing: border-box;
  background-color: rgba(0, 0, 0, 0.78);
  border-radius: 50px;
  /* 静止态不能再淡：白字压在白色画布上要保住 4.5:1 的可读下限，0.75 实测约 5.4:1，给 11px 小字留了余量 */
  opacity: 0.75;
  transition: opacity 0.25s cubic-bezier(0.4, 0, 0.2, 1);
}
.action-bar__wrapper:hover {
  opacity: 1;
}
/* 模拟报警/离线时整条常亮：提醒画布上的配色不是交付配色 */
.action-bar__wrapper--simulating {
  opacity: 1;
}

.action-btn {
  height: 36px;
  width: 36px;
  min-width: 28px;
  min-height: 28px;
  padding: 1px;
  margin: 0 2px;
  border-radius: 100%;

  background-color: transparent;
  border: 0px none;
  user-select: none;
  outline: none;
}
.action-btn:hover:not(:disabled) {
  background-color: rgba(238, 238, 238, 0.12);
}
.action-btn:active:not(:disabled) {
  background-color: rgba(238, 238, 238, 0.38);
}
.action-btn:focus-visible {
  outline: 2px solid rgba(255, 255, 255, .9);
  outline-offset: 2px;
}
.action-btn * {
  vertical-align: middle;
}
.action-btn .vue-svg-icon {
  transition: transform .16s cubic-bezier(0.4, 0, 0.2, 1);
}
.action-btn:hover:not(:disabled) .vue-svg-icon {
  transform: scale(1.12);
}
.action-btn:active:not(:disabled) .vue-svg-icon {
  transform: scale(.88);
}
.action-btn:disabled {
  cursor: not-allowed;
}

.action-btn--text {
  width: auto;
  height: 26px;
  padding: 0 8px;
  margin: 0 2px;
  border-radius: 13px;
  font-size: 11px;
  line-height: 24px;
  color: #fff;
}
.action-btn--text:disabled {
  color: rgba(255, 255, 255, 0.4);
}

.action-bar__divider {
  flex-shrink: 0;
  width: 1px;
  height: 18px;
  margin: 0 8px;
  background-color: rgba(255, 255, 255, 0.24);
}

.zoom-value {
  min-width: 40px;
  padding: 0 2px;
  text-align: center;
  color: #fff;
  font-size: small;
  animation: zoom-pop .22s cubic-bezier(0.4, 0, 0.2, 1);
}

@keyframes zoom-pop {
  0% { transform: scale(.9); }
  100% { transform: scale(1); }
}
</style>
