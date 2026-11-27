<template>
  <div class="number-field">
    <span v-if="label" class="number-field__label">{{ label }}</span>
    <el-input-number
      v-model="current"
      :label="label"
      :min="minValue"
      :max="maxValue"
      :step="stepValue"
      :precision="precision"
      controls-position="right"
      class="number-field__control"
      @change="onChange"
      @keydown.enter.native="onEnter"
    />
  </div>
</template>

<script>
/**
 * 带标签的数字输入：可以直接键入精确值，也可以用右侧上下箭头、键盘方向键逐步增减。
 * 点箭头、按方向键立即生效；键入的值在回车或失焦时生效，输入过程中不提交。
 */
export default {
  name: 'NumberField',
  props: {
    value: { type: Number, default: 1 },
    min: { type: [String, Number], default: '0' },
    max: { type: [String, Number], default: '1' },
    // 同时决定显示的小数位数：1 只显示整数，0.01 显示两位
    step: { type: [String, Number], default: null },
    label: { type: String, default: '' }
  },
  data() {
    return {
      current: this.value
    }
  },
  computed: {
    minValue() {
      return Number(this.min)
    },
    maxValue() {
      return Number(this.max)
    },
    stepValue() {
      return this.step ? Number(this.step) : 1
    },
    // 小数位数跟 step 走：step 为 1 时键入的小数也取整后再提交，0.01 保留两位
    precision() {
      const text = String(this.stepValue)
      const dot = text.indexOf('.')
      return dot === -1 ? 0 : text.length - dot - 1
    }
  },
  watch: {
    value(val) {
      this.current = val
    }
  },
  methods: {
    // 回车即应用：让输入框失焦，由 el-input-number 在原生 change 时提交；
    // 输入法选词过程中的回车不是提交，放行
    onEnter(e) {
      if (e.isComposing || e.keyCode === 229) return
      e.target.blur()
    },
    onChange(val) {
      // 清空输入框时 el-input-number 给的是 undefined，视作放弃本次修改，不通知父级
      if (typeof val === 'number') this.$emit('change', val)
      // 重新对齐到父级的值：父级可能改写或不接受这次的值，清空时则回到原值。
      // 必须等本轮更新结束再赋值，否则 v-model 刚写入的内部值会让它变成“没有变化”
      this.$nextTick(() => {
        this.current = this.value
      })
    }
  }
}
</script>

<style scoped>
.number-field {
  display: flex;
  align-items: center;
  padding: 0 20px;
  margin-bottom: 14px;
}

.number-field__label {
  flex: 0 0 56px;
  min-width: 0;
  box-sizing: border-box;
  padding-right: 8px;
  font-size: 12px;
  color: #606266;
  text-align: right;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.number-field__control {
  flex: 1;
  min-width: 0;
  width: 100%;
}
</style>
