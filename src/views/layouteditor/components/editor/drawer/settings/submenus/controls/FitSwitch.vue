<template>
  <div class="fit-switch">
    <span class="fit-switch__label">{{ label }}</span>
    <div
      :aria-label="label"
      class="fit-switch__group"
      role="group">
      <button
        v-for="option in options"
        :key="option.value"
        :class="['fit-switch__option', { 'is-active': option.value === value }]"
        :aria-pressed="option.value === value ? 'true' : 'false'"
        type="button"
        @click="onClick(option.value)"
      >{{ option.label }}</button>
    </div>
  </div>
</template>

<script>
/**
 * 显示方式：两段式切换，选中段与图标格同款描边 + 浅底。
 * 画布底图与元件背景图共用，两边的外观和交互保持一致。
 */
export default {
  name: 'FitSwitch',
  props: {
    value: { type: String, default: '' },
    // 可选项，形如 [{ value: 'cover', label: '铺满' }]
    options: {
      type: Array,
      default: function() {
        return []
      }
    },
    label: { type: String, default: '显示方式' }
  },
  methods: {
    onClick(value) {
      if (value !== this.value) this.$emit('change', value)
    }
  }
}
</script>

<style scoped>
.fit-switch {
  display: flex;
  align-items: center;
  padding: 0 20px;
  margin-bottom: 14px;
}

.fit-switch__label {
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

.fit-switch__group {
  display: flex;
  flex: 1;
  min-width: 0;
  gap: 6px;
}

.fit-switch__option {
  flex: 1;
  min-width: 0;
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

.fit-switch__option:hover {
  border-color: #b9cdd0;
  background: #f5f7f7;
}

.fit-switch__option.is-active {
  border-color: #2b6a73;
  background: #eef4f5;
  color: #2b6a73;
  font-weight: 600;
  box-shadow: 0 0 0 2px rgba(43, 106, 115, 0.14);
}

.fit-switch__option:focus-visible {
  outline: 2px solid #2b6a73;
  outline-offset: 1px;
}
</style>
