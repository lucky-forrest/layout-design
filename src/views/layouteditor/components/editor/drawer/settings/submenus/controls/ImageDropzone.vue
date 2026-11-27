<template>
  <div
    :class="['image-drop', { 'is-dragover': dragover, 'is-busy': busy }]"
    :aria-label="label"
    :aria-busy="busy ? 'true' : 'false'"
    role="button"
    tabindex="0"
    @click="pick"
    @keydown.enter.prevent="pick"
    @keydown.space.prevent="pick"
    @dragover.prevent="onDragOver"
    @dragleave.prevent="onDragLeave"
    @drop.prevent="onDrop">
    <i :class="busy ? 'el-icon-loading' : 'el-icon-upload2'" class="image-drop__icon"/>
    <span class="image-drop__text">{{ busy ? busyText : text }}</span>
    <span v-if="hint" class="image-drop__hint">{{ hint }}</span>
    <input
      ref="fileInput"
      type="file"
      accept="image/*"
      aria-hidden="true"
      class="image-drop__file"
      @click.stop
      @change="onFileInputChange">
  </div>
</template>

<script>
/**
 * 上传区：整块可点可拖，比单个按钮的目标面积更大。
 * 只负责交互状态与事件，读文件与压缩由使用方处理：
 * 点击选图与拖拽放图都会触发 pick-file，参数是拿到的 File。
 */
import filePicker from './filePicker'

export default {
  name: 'ImageDropzone',
  mixins: [filePicker],
  props: {
    text: { type: String, default: '上传本地图片' },
    hint: { type: String, default: '' },
    busy: { type: Boolean, default: false },
    busyText: { type: String, default: '正在压缩图片…' },
    label: { type: String, default: '上传本地图片' }
  },
  data() {
    return {
      dragover: false
    }
  },
  methods: {
    pick() {
      if (this.busy) return
      this.openFilePicker()
    },

    /** 拖拽进入/离开上传区：只做高亮，真正的文件在 drop 时读取 */
    onDragOver() {
      if (this.busy) return
      this.dragover = true
    },
    onDragLeave() {
      this.dragover = false
    },
    onDrop(event) {
      this.dragover = false
      if (this.busy) return
      const files = (event && event.dataTransfer && event.dataTransfer.files) || []
      if (files[0]) this.$emit('pick-file', files[0])
    }
  }
}
</script>

<style scoped>
/* 上传区：整块可点可拖，比单个按钮的目标面积更大 */
.image-drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-height: 72px;
  box-sizing: border-box;
  padding: 8px 10px;
  margin-bottom: 14px;
  border: 1px dashed #cfdadb;
  border-radius: 6px;
  background: #fafcfc;
  cursor: pointer;
  transition: border-color 0.15s, background-color 0.15s;
}

.image-drop:hover {
  border-color: #2b6a73;
  background: #f2f7f8;
}

.image-drop.is-dragover {
  border-color: #2b6a73;
  border-style: solid;
  background: #e8f1f2;
}

.image-drop.is-busy {
  border-style: solid;
  border-color: #d5e2e4;
  background: #fafafa;
  cursor: default;
}

.image-drop:focus-visible {
  outline: 2px solid #2b6a73;
  outline-offset: 1px;
}

.image-drop__icon {
  font-size: 18px;
  line-height: 20px;
  color: #2b6a73;
}

.image-drop__text {
  font-size: 12px;
  line-height: 17px;
  color: #3f4a4b;
}

.image-drop__hint {
  font-size: 11px;
  line-height: 15px;
  color: #8b9696;
  text-align: center;
}

.image-drop__file {
  display: none;
}
</style>
