<template>
  <div class="grid-menu">
    <button
      v-tooltip.top="visible ? '隐藏网格' : '显示网格'"
      :class="['grid-btn', { 'grid-btn--on': visible }]"
      :aria-pressed="visible ? 'true' : 'false'"
      type="button"
      @click="toggle('visible')">
      网格
    </button>
    <button
      v-tooltip.top="'拖动时自动吸附到相邻元件的边缘/中心线与网格线上；按住 Alt 可临时关闭'"
      :class="['grid-btn', { 'grid-btn--on': snap }]"
      :aria-pressed="snap ? 'true' : 'false'"
      type="button"
      @click="toggle('snap')">
      吸附
    </button>
    <el-select
      :value="size"
      class="grid-size"
      size="mini"
      @change="onSizeChange">
      <el-option
        v-for="option in sizes"
        :key="option"
        :label="option + ' px'"
        :value="option"/>
    </el-select>
  </div>
</template>

<script>
import { mapState, mapMutations } from 'vuex'
import { _updateGrid } from '@/store/types'
import { GRID_SIZES } from '@/helpers/grid'

export default {
  name: 'GridMenu',
  data: function() {
    return {
      sizes: GRID_SIZES
    }
  },
  computed: {
    ...mapState({
      grid: state => state.layoutEditor.grid
    }),
    visible() {
      return !!(this.grid && this.grid.visible)
    },
    snap() {
      return !!(this.grid && this.grid.snap)
    },
    size() {
      return (this.grid && this.grid.size) || GRID_SIZES[1]
    }
  },
  methods: {
    toggle(flag) {
      const next = {}
      next[flag] = !(flag === 'visible' ? this.visible : this.snap)
      this._updateGrid(next)
    },
    onSizeChange(size) {
      this._updateGrid({ size })
    },
    ...mapMutations([_updateGrid])
  }
}
</script>

<style scoped>
/* 嵌在画布右下角那条深色工具条的最前一组：尺寸和配色跟着旁边的文字按钮走 */
.grid-menu {
  display: flex;
  align-items: center;
}

.grid-btn {
  height: 28px;
  padding: 0 8px;
  margin: 0 2px;
  border: 0 none;
  border-radius: 14px;
  background-color: transparent;
  color: #fff;
  font-size: 11px;
  line-height: 24px;
  cursor: pointer;
  user-select: none;
  outline: none;
  transition: background-color .15s ease;
}

.grid-btn:hover {
  background-color: rgba(238, 238, 238, 0.12);
}

.grid-btn:active {
  background-color: rgba(238, 238, 238, 0.38);
}

.grid-btn:focus-visible {
  outline: 2px solid rgba(255, 255, 255, .9);
  outline-offset: 2px;
}

/* 开启：亮起浅色底，和末尾的状态预览胶囊同一个语言 */
.grid-btn--on,
.grid-btn--on:hover {
  background-color: rgba(255, 255, 255, .14);
  font-weight: 600;
}

.grid-btn--on:hover {
  background-color: rgba(255, 255, 255, .22);
}

.grid-size {
  width: 64px;
  margin: 0 2px 0 4px;
}

/* 深色胶囊里不画输入框的边，只留白字和箭头 */
.grid-size >>> .el-input__inner {
  height: 28px;
  line-height: 28px;
  padding: 0 22px 0 8px;
  border: 0 none;
  border-radius: 14px;
  background-color: transparent;
  color: #fff;
  font-size: 11px;
  cursor: pointer;
  transition: background-color .15s ease;
}

.grid-size >>> .el-input__inner:hover {
  background-color: rgba(238, 238, 238, 0.12);
}

.grid-size >>> .el-input__inner:focus-visible {
  outline: 2px solid rgba(255, 255, 255, .9);
  outline-offset: 2px;
}

.grid-size >>> .el-select__caret {
  color: rgba(255, 255, 255, 0.72);
  font-size: 11px;
}
</style>
