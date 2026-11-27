<template>
  <!-- 胶囊里点状态点也要能展开下拉，所以整颗胶囊的点击都转给下拉框；
       提示气泡只认悬停，且下拉展开期间不出现，否则会挂在弹出面板后面 -->
  <div
    v-tooltip.top.hover="{ content: tip, visible: !menuOpen }"
    class="state-menu"
    @mousedown.self="menuWasOpen = menuOpen"
    @click.self="openMenu">
    <span
      :class="['state-menu__dot', { 'state-menu__dot--alarm': previewState === 'alarm' }]"
      :style="{ backgroundColor: dotColor }"/>
    <el-select
      ref="select"
      :value="previewState"
      size="mini"
      class="state-menu__select"
      @change="onChange"
      @visible-change="onVisibleChange">
      <el-option
        v-for="item in states"
        :key="item.value"
        :label="item.label"
        :value="item.value"/>
    </el-select>
  </div>
</template>

<script>
import { mapState, mapMutations } from 'vuex'
import { PREVIEW_STATES } from '@/helpers/stateColor'
import { _setPreviewState } from '@/store/types'

export default {
  name: 'StateMenu',
  data: function() {
    return {
      states: PREVIEW_STATES,
      menuOpen: false,
      /** 鼠标按下那一刻菜单是否已展开，见 openMenu */
      menuWasOpen: false
    }
  },
  computed: {
    dotColor() {
      if (this.previewState === 'alarm') return '#c24648'
      if (this.previewState === 'offline') return '#9aa3a3'
      return '#3e9a54'
    },
    tip() {
      return this.previewState === 'normal'
        ? '状态预览：绑定状态色的元件按「正常」配色显示'
        : '状态预览：当前是模拟状态，导出图片也会是这套配色，交付前请切回「正常」'
    },
    ...mapState({
      previewState: state => state.layoutEditor.previewState
    })
  },
  methods: {
    onChange(value) {
      this._setPreviewState(value)
    },
    /**
     * 只负责展开。菜单开着时点胶囊空白处，el-select 的 clickoutside 会在 mouseup 时先把它收起，
     * 轮到 click 时 menuOpen 已经是 false，所以要看「按下时」的状态，否则会收起后又立刻展开
     */
    openMenu() {
      if (!this.menuWasOpen) this.$refs.select.toggleMenu()
    },
    /** 下拉面板贴着胶囊上方弹出：展开期间气泡整体禁用（见模板），并收起已经显示的那个 */
    onVisibleChange(visible) {
      this.menuOpen = visible
      if (visible && this.$el.tooltip) this.$el.tooltip.hide()
    },
    ...mapMutations([_setPreviewState])
  }
}
</script>

<style scoped>
/* 嵌在画布右下角那条深色工具条的末尾，做成一颗浅色胶囊 */
.state-menu {
  display: flex;
  align-items: center;
  height: 28px;
  margin: 4px 2px 4px 0;
  padding-left: 10px;
  border-radius: 14px;
  background-color: rgba(255, 255, 255, .14);
  cursor: pointer;
  transition: background-color .15s ease;
}

.state-menu:hover {
  background-color: rgba(255, 255, 255, .22);
}

.state-menu__dot {
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  /* 让点击落到胶囊上，由胶囊统一展开下拉 */
  pointer-events: none;
  transition: background-color .25s ease;
}

/* 模拟告警状态：圆点柔光脉冲，提示当前导出会是告警配色（深色胶囊上白色柔光比红色更醒目） */
.state-menu__dot--alarm {
  animation: state-alarm-pulse 1s ease-in-out infinite;
}

@keyframes state-alarm-pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(255, 255, 255, .6); }
  50% { box-shadow: 0 0 0 5px rgba(255, 255, 255, 0); }
}

.state-menu__select {
  width: 68px;
}

/* 深色胶囊里不画输入框的边和底色，只留白字和箭头 */
.state-menu__select >>> .el-input__inner {
  padding: 0 22px 0 6px;
  border: 0 none;
  border-radius: 14px;
  background-color: transparent;
  color: #fff;
  font-size: 12px;
  cursor: pointer;
}

.state-menu__select >>> .el-select__caret {
  color: rgba(255, 255, 255, .72);
  font-size: 12px;
}
</style>
