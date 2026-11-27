<template>
  <div>
    <align-tools/>
    <menu-toggle menu-header="常规">
      <dim-pos
        :height="h"
        :width="w"
        :top="t"
        :bottom="b"
        :left="l"
        :right="r"
        @change="({type, value}) => emitChanges(type, value)"/>
      <color-picker
        :color="sty['background-color']"
        label="背景颜色"
        @input="newColor => onStyleChanges('background-color', newColor)"/>
      <number-field
        :value="sty['opacity'] || 1"
        label="不透明度"
        min="0"
        max="1"
        step="0.01"
        @change="currentValue => onStyleChanges('opacity', currentValue)"/>
      <stack-order
        :z-index="z"
        @change="newValue => emitChanges('zIndex', newValue)"/>
    </menu-toggle>
    <menu-toggle menu-header="边框">
      <icon-select
        :value="borderSelected"
        label="边框"
        @change="newValue => (borderSelected = newValue)"
      >
        <el-option label="全部边框" value=""/>
        <el-option label="上" value="-top"/>
        <el-option label="下" value="-bottom"/>
        <el-option label="左" value="-left"/>
        <el-option label="右" value="-right"/>
      </icon-select>
      <number-field
        :value="parseInt(sty['border-radius']) || 0"
        label="圆角"
        min="0"
        max="500"
        step="1"
        @change="
          currentValue => onStyleChanges('border-radius', currentValue + 'px')
        "
      />
      <icon-select
        :value="sty['border' + borderSelected + '-style'] || 'inherit'"
        label="样式"
        @change="
          currentValue =>
            onStyleChanges('border' + borderSelected + '-style', currentValue)
        "
      >
        <el-option label="无" value="none"/>
        <el-option label="点线" value="dotted"/>
        <el-option label="虚线" value="dashed"/>
        <el-option label="实线" value="solid"/>
        <el-option label="双线" value="double"/>
        <el-option label="槽线" value="groove"/>
        <el-option label="脊线" value="ridge"/>
        <el-option label="内嵌" value="inset"/>
        <el-option label="外凸" value="outset"/>
        <el-option label="继承" value="inherit"/>
      </icon-select>
      <number-field
        :value="parseInt(sty['border' + borderSelected + '-width']) || 0"
        label="边框宽度"
        min="0"
        max="25"
        step="1"
        @change="
          currentValue =>
            onStyleChanges(
              'border' + borderSelected + '-width',
              currentValue + 'px'
            )
        "
      />
      <color-picker
        :color="sty['border' + borderSelected + '-color']"
        label="边框颜色"
        @input="
          newColor =>
            onStyleChanges('border' + borderSelected + '-color', newColor)
        "
      />
    </menu-toggle>
  </div>
</template>

<script>
import cloneDeep from 'clone-deep'
import MenuToggle from '@/views/layouteditor/components/editor/common/MenuToggle'
import NumberField from './controls/NumberField'
import StackOrder from './controls/StackOrder'
import DimPos from './controls/DimPos'
import AlignTools from './controls/AlignTools'
import ColorPicker from './controls/ColorPicker'
import IconSelect from './controls/IconSelect'

export default {
  name: 'ComponentSettings',
  components: { MenuToggle, NumberField, StackOrder, DimPos, AlignTools, ColorPicker, IconSelect },
  /* eslint-disable */
  props: ['height', 'width', 'top', 'left', 'bottom', 'right', 'zIndex', 'styles'],
  data: function() {
    return {
      h: this.height,
      w: this.width,
      t: this.top,
      l: this.left,
      b: this.bottom,
      r: this.right,
      z: this.zIndex,
      sty: cloneDeep(this.styles),
      borderSelected: ''
    }
  },
  watch: {
    'height'(val) { this.h = val.toString() },
    'width'(val) { this.w = val.toString() },
    'top'(val) { this.t = val.toString() },
    'left'(val) { this.l = val.toString() },
    'bottom'(val) { this.b = val.toString() },
    'right'(val) { this.r = val.toString() },
    'zIndex'(val) { this.z = val },
    'styles'(val) { this.sty = cloneDeep(val) }
  },
  methods: {
    onStyleChanges(prop, value) {
      this.sty[prop] = value
      this.emitChanges('styles', this.sty)
    },

    emitChanges(type, value) {
      this.$emit('propchange', { type, value })
    }
  }
}
</script>
