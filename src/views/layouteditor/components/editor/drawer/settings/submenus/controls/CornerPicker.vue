<template>
  <div class="corner-picker">
    <span class="corner-picker__label">{{ label }}</span>
    <div
      :aria-label="label"
      class="corner-picker__grid"
      role="group">
      <button
        v-for="option in options"
        :key="option.value"
        :class="['corner-picker__option', { 'is-active': option.value === value }]"
        :aria-pressed="option.value === value ? 'true' : 'false'"
        type="button"
        @click="onClick(option.value)"
      >{{ option.label }}</button>
    </div>
  </div>
</template>

<script>
/**
 * 角落位置：2 × 2 的格子，格子的排布就是元件的四个角，点哪格就把内容放到哪个角。
 * 选中格与图标格同款描边 + 浅底。
 */
export default {
  name: 'CornerPicker',
  props: {
    value: { type: String, default: '' },
    // 可选项，形如 [{ value: 'top-left', label: '左上' }]，按行优先排进格子
    options: {
      type: Array,
      default: function() {
        return []
      }
    },
    label: { type: String, default: '位置' }
  },
  methods: {
    onClick(value) {
      if (value !== this.value) this.$emit('change', value)
    }
  }
}
</script>

<style scoped>
.corner-picker {
  display: flex;
  align-items: flex-start;
  padding: 0 20px;
  margin-bottom: 14px;
}

.corner-picker__label {
  flex: 0 0 56px;
  min-width: 0;
  box-sizing: border-box;
  padding-right: 8px;
  font-size: 12px;
  line-height: 28px;
  color: #606266;
  text-align: right;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.corner-picker__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
  flex: 1;
  min-width: 0;
}

.corner-picker__option {
  height: 28px;
  padding: 0 4px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  background: #fff;
  color: #606266;
  font-family: inherit;
  font-size: 12px;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 0.15s, border-color 0.15s;
}

.corner-picker__option:hover {
  border-color: #b9cdd0;
  background: #f5f7f7;
}

.corner-picker__option.is-active {
  border-color: #2b6a73;
  background: #eef4f5;
  color: #2b6a73;
  font-weight: 600;
  box-shadow: 0 0 0 2px rgba(43, 106, 115, 0.14);
}

.corner-picker__option:focus-visible {
  outline: 2px solid #2b6a73;
  outline-offset: 1px;
}
</style>
