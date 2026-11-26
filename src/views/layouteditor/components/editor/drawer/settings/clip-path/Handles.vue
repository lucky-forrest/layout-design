<template>
  <div
    class="handles"
    @lostpointercapture="finishDrag"
    @pointercancel="finishDrag"
    @pointermove="onPointerMove"
    @pointerup="finishDrag"
  >
    <div
      v-for="(coord, i) in coords"
      :key="i"
      :aria-label="'裁剪路径顶点 ' + (i + 1)"
      :aria-valuemax="100"
      :aria-valuemin="0"
      :aria-valuetext="'横向 ' + coord[0] + '%，纵向 ' + coord[1] + '%'"
      :class="{ 'is-dragging': i === dragging }"
      :style="placeHandle(coord)"
      class="handle"
      role="slider"
      tabindex="0"
      @keydown="onKeydown($event, i)"
      @pointerdown="onPointerDown($event, i)"
    />
  </div>
</template>

<script>
/** 方向键单次微调的步长（%），按住 Shift 取大步长 */
const NUDGE_STEP = 1
const NUDGE_STEP_FAST = 10
/** 按下后位移不足这个像素数视为点击，不移动顶点 */
const DRAG_THRESHOLD = 3

const clampPercent = value => Math.min(100, Math.max(0, value))

export default {
  props: {
    coords: {
      type: Array,
      default() {
        return []
      }
    }
  },
  data() {
    return {
      // 正在拖拽的顶点下标，-1 表示没有拖拽
      dragging: -1,
      // 按下时的指针坐标与顶点坐标，拖动按两者的相对位移换算，顶点不会一按下就跳到指针处
      dragStart: null
    }
  },
  methods: {
    // left/top 直接取顶点的百分比位置，圆心由等量的负外边距落到顶点上
    placeHandle(coord) {
      return {
        left: coord[0] + '%',
        top: coord[1] + '%'
      }
    },
    onPointerDown(e, i) {
      // 只接主键；阻止默认行为免得选中文本，焦点改为手动落到手柄上，松手后可以直接用方向键微调
      if (e.button !== 0) return
      e.preventDefault()
      e.currentTarget.focus()
      // 指针捕获后指针移出手柄也能持续收到 move/up；个别环境捕获会抛错，失败时退化为只在手柄上才能拖
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch (err) {
        // 捕获失败不影响拖拽
      }
      this.dragging = i
      this.dragStart = { clientX: e.clientX, clientY: e.clientY, coord: this.coords[i], moved: false }
    },
    onPointerMove(e) {
      if (this.dragging < 0) return
      const start = this.dragStart
      const offsetX = e.clientX - start.clientX
      const offsetY = e.clientY - start.clientY
      // 轻微抖动算点击，顶点不动；越过阈值后按距按下位置的总位移换算
      if (!start.moved && Math.abs(offsetX) < DRAG_THRESHOLD && Math.abs(offsetY) < DRAG_THRESHOLD) return
      start.moved = true
      const rect = this.$el.getBoundingClientRect()
      this.$emit('input', {
        index: this.dragging,
        coord: [
          clampPercent(Math.round(start.coord[0] + offsetX / rect.width * 100)),
          clampPercent(Math.round(start.coord[1] + offsetY / rect.height * 100))
        ]
      })
    },
    finishDrag() {
      if (this.dragging < 0) return
      this.dragging = -1
      this.dragStart = null
      this.$emit('commit')
    },
    // 键盘微调：拖拽之外的第二种移动方式，也方便对准整数百分比
    onKeydown(e, i) {
      const step = e.shiftKey ? NUDGE_STEP_FAST : NUDGE_STEP
      const [x, y] = this.coords[i]
      let coord
      switch (e.key) {
        case 'ArrowLeft': coord = [x - step, y]; break
        case 'ArrowRight': coord = [x + step, y]; break
        case 'ArrowUp': coord = [x, y - step]; break
        case 'ArrowDown': coord = [x, y + step]; break
        default: return
      }
      e.preventDefault()
      this.$emit('nudge', { index: i, coord: coord.map(clampPercent) })
    }
  }
}
</script>

<style lang="scss" scoped>
$accent: #2b6a73;
$handle-size: 10px; // 圆点可视直径（border-box，含 2px 边框）
$handle-offset: -5px; // 手柄半径，负外边距用它把圆心对到顶点上
$hit-overhang: 9px; // 命中区相对 6px 内盒在四周各探出的宽度，6 + 9 × 2 = 24

.handles {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}

.handle {
  position: absolute;
  width: $handle-size;
  height: $handle-size;
  margin: $handle-offset 0 0 $handle-offset;
  border: 2px solid $accent;
  border-radius: 50%;
  background-color: #fff;
  cursor: grab;
  transition: transform .12s cubic-bezier(.4, 0, .2, 1), background-color .12s ease, border-color .12s ease;

  // 圆点只有 10px，命中区撑到 24px（WCAG 2.5.8 最小目标尺寸）
  &::before {
    content: '';
    position: absolute;
    top: -$hit-overhang;
    right: -$hit-overhang;
    bottom: -$hit-overhang;
    left: -$hit-overhang;
    border-radius: 50%;
  }

  &:hover,
  &.is-dragging {
    z-index: 2;
    transform: scale(1.3);
  }

  // 聚焦即「当前顶点」：实心，提示可以直接用方向键微调
  &:focus,
  &.is-dragging {
    background-color: $accent;
    border-color: #fff;
    box-shadow: 0 0 0 1px $accent;
  }

  &.is-dragging {
    cursor: grabbing;
  }

  // 不支持 :focus-visible 的浏览器整条规则失效，保留默认的 :focus 焦点环
  &:not(:focus-visible) {
    outline: none;
  }

  &:focus-visible {
    outline: 2px solid rgba(43, 106, 115, .55);
    outline-offset: 3px;
  }
}

// 触屏上点按后的 :hover 会粘住，不放大
@media (hover: none) {
  .handle:hover:not(.is-dragging) {
    transform: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .handle {
    transition: none;
  }
}
</style>
