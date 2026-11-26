<template>
  <div class="playground-container">
    <section class="playground">
      <div :style="frameStyle" class="sandbox">
        <div :style="boardStyle" class="board">
          <div v-if="editable" :style="clipStyle" class="clipboard" />
          <handles
            v-if="editable"
            :coords="points"
            @commit="commitClipPath"
            @input="onInput"
            @nudge="onNudge"
          />
        </div>
      </div>
      <p class="playground-hint">{{ hint }}</p>
    </section>
  </div>
</template>

<script>
import { clipCSS } from './lib/utilities'
import Handles from './Handles'

/** 预览外框尺寸，以及元件矩形四周留给手柄的空白（px）；空白要容得下探出一半的手柄，手柄尺寸见 Handles.vue */
const FRAME_WIDTH = 212
const FRAME_HEIGHT = 280
const FRAME_INSET = 10
/** 元件宽高不是具体数值（百分比、auto）时的兜底比例，取默认设备 300×396 */
const FALLBACK_RATIO = 300 / 396
/** clipCSS 只对 Circle 特殊处理，其余形状一律输出 polygon */
const POLYGON = { name: 'Custom' }

const normalizePoints = coords => (Array.isArray(coords) ? coords : [])
  .map(point => [Number(point[0]), Number(point[1])])

const samePoints = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/** 取元件的数值宽高（300、"300"、"300px" 都算），百分比、auto 之类返回 0 */
const toPx = value => (/^\d+(?:\.\d+)?px?$/i.test(String(value || '').trim()) ? parseFloat(value) : 0)

const roundPx = value => Math.round(value * 100) / 100

export default {
  components: {
    Handles: Handles
  },
  props: {
    coords: {
      type: Array,
      default() {
        return []
      }
    },
    // 元件自身的宽高，预览按它的宽高比等比缩放
    elementWidth: {
      type: [String, Number],
      default: null
    },
    elementHeight: {
      type: [String, Number],
      default: null
    }
  },
  data() {
    return {
      // 编辑中的顶点（百分比）。拖拽过程中只改这里做即时预览，松手后才提交给父级
      points: normalizePoints(this.coords),
      // 有拖拽产生的未提交改动
      dirty: false
    }
  },
  computed: {
    editable() {
      return this.points.length >= 3 && this.points.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y))
    },
    boardSize() {
      const width = toPx(this.elementWidth)
      const height = toPx(this.elementHeight)
      const ratio = width && height ? width / height : FALLBACK_RATIO
      const maxWidth = FRAME_WIDTH - FRAME_INSET * 2
      const maxHeight = FRAME_HEIGHT - FRAME_INSET * 2
      // 按元件真实宽高比等比缩放，预览里的形状才和画布上的一致
      return ratio > maxWidth / maxHeight
        ? { width: maxWidth, height: roundPx(maxWidth / ratio) }
        : { width: roundPx(maxHeight * ratio), height: maxHeight }
    },
    frameStyle() {
      return {
        width: FRAME_WIDTH + 'px',
        height: FRAME_HEIGHT + 'px',
        padding: FRAME_INSET + 'px'
      }
    },
    boardStyle() {
      return {
        width: this.boardSize.width + 'px',
        height: this.boardSize.height + 'px'
      }
    },
    clipValue() {
      return clipCSS({ shape: POLYGON, coords: this.points })
    },
    // 预览始终按编辑中的顶点裁剪，拖动过程中形状即时跟随
    clipStyle() {
      return {
        'clip-path': this.clipValue,
        '-webkit-clip-path': this.clipValue
      }
    },
    hint() {
      return this.editable
        ? '拖动圆点调整裁剪顶点；点选圆点后可用方向键微调，按住 Shift 一次移动 10%'
        : '当前裁剪路径不是多边形，无法在这里可视化编辑'
    }
  },
  watch: {
    // 切换元件、撤销重做等外部变化同步到编辑态
    coords(val) {
      // 拖拽过程中父组件重渲染送来的新数组内容仍是提交前的旧值，不能覆盖正在编辑的点
      if (this.dirty) return
      const next = normalizePoints(val)
      if (samePoints(next, this.points)) return
      this.points = next
    }
  },
  methods: {
    onInput({ index, coord }) {
      this.$set(this.points, index, coord)
      this.dirty = true
    },
    onNudge(payload) {
      this.onInput(payload)
      this.dirty = false
      // 方向键会连发，带上 merge 让父级像文本输入那样合并成一次提交，撤销时一步到位
      this.$emit('change', this.clipValue, true)
    },
    commitClipPath() {
      if (!this.dirty) return
      this.dirty = false
      this.$emit('change', this.clipValue)
    }
  }
}
</script>

<style lang="scss" scoped>
.playground-container {
  padding: 12px 8px;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  -webkit-touch-callout: none;
}

.sandbox {
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  // 触屏拖动顶点时不要连带滚动面板
  touch-action: none;
}

.board {
  position: relative;
  flex: none;
  background-color: #fff;
  // 斜纹表示被裁掉的区域
  background-image: repeating-linear-gradient(
    135deg,
    rgba(0, 0, 0, .07) 0,
    rgba(0, 0, 0, .07) 1px,
    transparent 1px,
    transparent 5px
  );
  border-radius: 2px;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, .18);
}

// 与 .handles 铺满同一块区域，百分比坐标才和顶点位置一一对应；
// 实心盖住斜纹，只有被裁掉的区域露出斜纹
.clipboard {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #d9e4e6;
}

.playground-hint {
  margin: 8px 0 0;
  color: #8b9696;
  font-size: 11px;
  line-height: 16px;
  text-align: center;
}
</style>
