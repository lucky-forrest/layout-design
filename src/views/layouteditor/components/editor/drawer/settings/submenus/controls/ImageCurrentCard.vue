<template>
  <div class="image-current">
    <el-image
      :src="src"
      :fit="fit"
      class="image-current__thumb"/>
    <div class="image-current__meta">
      <span v-if="tag" class="image-current__tag">{{ tag }}</span>
      <span
        v-if="meta"
        :title="title || meta"
        class="image-current__size">{{ meta }}</span>
    </div>
    <div v-if="replaceable || removable" class="image-current__actions">
      <button
        v-if="replaceable"
        type="button"
        class="image-current__replace"
        @click="openFilePicker">更换</button>
      <button
        v-if="removable"
        type="button"
        class="image-current__remove"
        @click="$emit('remove')">移除</button>
    </div>
    <input
      v-if="replaceable"
      ref="fileInput"
      type="file"
      accept="image/*"
      aria-hidden="true"
      class="image-current__file"
      @click.stop
      @change="onFileInputChange">
  </div>
</template>

<script>
/**
 * 当前图片：缩略图 + 来源标签 + 说明文字，右侧是操作。
 * replaceable 时多一个「更换」，点它选中的文件通过 pick-file 交给使用方；
 * removable 时带「移除」，只发事件，是否真的清空由使用方决定。
 */
import filePicker from './filePicker'

export default {
  name: 'ImageCurrentCard',
  mixins: [filePicker],
  props: {
    src: { type: String, default: '' },
    // 来源标签，如「本地上传」「在线图片」
    tag: { type: String, default: '' },
    // 标签下方的说明，如体积、文件名，过长省略，完整内容放在 title 里
    meta: { type: String, default: '' },
    title: { type: String, default: '' },
    fit: { type: String, default: 'contain' },
    replaceable: { type: Boolean, default: false },
    removable: { type: Boolean, default: true }
  }
}
</script>

<style scoped>
.image-current {
  display: flex;
  align-items: center;
  padding: 6px;
  margin-bottom: 14px;
  border: 1px solid #e3e3e3;
  border-radius: 6px;
  background: #fafafa;
}

.image-current__thumb {
  flex: 0 0 44px;
  width: 44px;
  height: 44px;
  border: 1px solid #e6e9e9;
  border-radius: 3px;
  /* 棋盘格底：透明区域一眼可辨，不透明图会整块盖住 */
  background-color: #fff;
  background-image:
    linear-gradient(45deg, #e2e8e8 25%, transparent 25%),
    linear-gradient(-45deg, #e2e8e8 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #e2e8e8 75%),
    linear-gradient(-45deg, transparent 75%, #e2e8e8 75%);
  background-size: 10px 10px;
  background-position: 0 0, 0 5px, 5px -5px, -5px 0;
  overflow: hidden;
}

.image-current__meta {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  margin-left: 8px;
  overflow: hidden;
}

.image-current__tag {
  flex: 0 0 auto;
  max-width: 100%;
  padding: 0 5px;
  border-radius: 3px;
  background: #eef4f5;
  color: #2b6a73;
  font-size: 11px;
  line-height: 16px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.image-current__size {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  line-height: 14px;
  color: #8b9696;
}

.image-current__actions {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 2px;
  margin-left: 8px;
}

.image-current__replace,
.image-current__remove {
  padding: 4px 2px;
  border: 0;
  background: none;
  font-family: inherit;
  font-size: 11px;
  line-height: 16px;
  cursor: pointer;
}

.image-current__replace:hover,
.image-current__remove:hover {
  text-decoration: underline;
}

.image-current__replace {
  color: #2b6a73;
}

.image-current__remove {
  color: #c24648;
}

.image-current__replace:focus-visible,
.image-current__remove:focus-visible {
  outline: 2px solid #2b6a73;
  outline-offset: 1px;
}

.image-current__file {
  display: none;
}
</style>
