<template>
  <div>
    <menu-toggle menu-header="常规">
      <dim-pos
        :height="h"
        :width="w"
        :has-pos="false"
        @change="({type, value}) => emitChanges(type, value)"/>
      <number-field
        :value="sty['opacity'] || 1"
        label="不透明度"
        min="0"
        max="1"
        step="0.01"
        @change="currentValue => onStyleChanges('opacity', currentValue)"/>
      <color-picker
        :color="sty['background-color']"
        label="背景颜色"
        @input="newColor => onStyleChanges('background-color', newColor)"/>
    </menu-toggle>
    <menu-toggle menu-header="实际尺寸与比例">
      <div class="setting-row">
        <span class="setting-label">总长</span>
        <el-input
          v-model="mmWidth"
          placeholder="未设置"
          @change="onMmChange">
          <template slot="append">mm</template>
        </el-input>
      </div>
      <div class="setting-row">
        <span class="setting-label">总宽</span>
        <el-input
          v-model="mmHeight"
          placeholder="未设置"
          @change="onMmChange">
          <template slot="append">mm</template>
        </el-input>
      </div>
      <p class="setting-hint">{{ scaleText }}</p>
      <p class="setting-hint">
        填了这一页在现场的实际长宽后，画布会给出比例尺，
        导出的设备清单也会同时给出毫米坐标。
      </p>
    </menu-toggle>
    <menu-toggle menu-header="底图">
      <div class="bg-panel">
        <!-- 已有底图：缩略图 + 来源 + 更换 / 移除 -->
        <image-current-card
          v-if="background"
          :src="background.src"
          :meta="background.name || ''"
          :title="backgroundTitle"
          tag="本地上传"
          fit="cover"
          replaceable
          @pick-file="applyBackgroundFile"
          @remove="removeBackground"/>
        <!-- 还没有底图：整块可点可拖的上传区 -->
        <image-dropzone
          v-else
          text="上传底图"
          hint="点击选择，或把图片拖到这里"
          label="上传底图，点击或拖拽图片到此处"
          @pick-file="applyBackgroundFile"/>
      </div>

      <template v-if="background">
        <fit-switch
          :value="customFit ? 'custom' : 'cover'"
          :options="fitOptions"
          @change="onFitChange"/>
        <!-- 自定义大小与位置：留给需要精确对位的场景（如按 CAD 图摆放元件） -->
        <template v-if="customFit">
          <number-field
            :value="Number(background.width) || 0"
            label="宽度"
            min="20"
            max="20000"
            @change="currentValue => onBackgroundChange('width', currentValue)"/>
          <!-- NumberField 默认取值范围是 0~1，位置要支持负值，必须显式给范围 -->
          <number-field
            :value="Number(background.x) || 0"
            label="水平位置"
            min="-100000"
            max="100000"
            @change="currentValue => onBackgroundChange('x', currentValue)"/>
          <number-field
            :value="Number(background.y) || 0"
            label="垂直位置"
            min="-100000"
            max="100000"
            @change="currentValue => onBackgroundChange('y', currentValue)"/>
          <number-field
            :value="Number(background.rotate) || 0"
            label="旋转"
            min="-180"
            max="180"
            @change="currentValue => onBackgroundChange('rotate', currentValue)"/>
        </template>
        <number-field
          :value="typeof background.opacity === 'number' ? background.opacity : 1"
          label="不透明度"
          min="0"
          max="1"
          step="0.01"
          @change="currentValue => onBackgroundChange('opacity', currentValue)"/>
        <div class="setting-row">
          <span class="setting-label">导出成图</span>
          <el-switch
            :value="background.inExport !== false"
            @change="onBackgroundChange('inExport', $event)"/>
          <span class="setting-state">{{ background.inExport !== false ? '包含底图' : '不含底图' }}</span>
        </div>
      </template>
      <p class="setting-hint">{{ backgroundHint }}</p>
    </menu-toggle>
  </div>
</template>

<script>
import cloneDeep from 'clone-deep'
import { mapMutations } from 'vuex'
import NumberField from './controls/NumberField'
import ColorPicker from './controls/ColorPicker'
import ImageDropzone from './controls/ImageDropzone'
import ImageCurrentCard from './controls/ImageCurrentCard'
import FitSwitch from './controls/FitSwitch'
import MenuToggle from '@/views/layouteditor/components/editor/common/MenuToggle'
import DimPos from './controls/DimPos'
import notify from '@/views/layouteditor/components/mixins/notify'
import { scaleLabel } from '@/helpers/scale'
import { getNodeBoxSize } from '@/helpers/positionDimension'
import { updatePage } from '@/store/types'
import {
  dataUrlSizeLabel,
  getImageNaturalSize,
  IMAGE_MAX_FILE_BYTES
} from '@/helpers/imageSource'

export default {
  name: 'PageSettings',
  components: {
    NumberField,
    ColorPicker,
    ImageDropzone,
    ImageCurrentCard,
    FitSwitch,
    MenuToggle,
    DimPos
  },
  mixins: [notify],
  /* eslint-disable */
  props: ['height', 'width', 'styles','attrs'],
  data: function() {
    return {
      h: this.height,
      w: this.width,
      sty: cloneDeep(this.styles),
      att: cloneDeep(this.attrs),
      mmWidth: '',
      mmHeight: '',
      fitOptions: [
        { value: 'cover', label: '铺满画布' },
        { value: 'custom', label: '自定义' }
      ]
    }
  },
  computed: {
    page() {
      return this.$store.state.layoutEditor.selectedPage
    },
    scaleText() {
      return scaleLabel(this.page)
    },
    background() {
      const bg = this.att && this.att.background
      return bg && bg.src ? bg : null
    },
    /** 自定义大小与位置；旧工程的底图没有 fit 字段，按铺满处理 */
    customFit() {
      const bg = this.background
      return !!bg && bg.fit === 'custom'
    },
    backgroundTitle() {
      const bg = this.background
      return bg ? [bg.name, dataUrlSizeLabel(bg.src)].filter(Boolean).join(' · ') : ''
    },
    backgroundHint() {
      if (!this.background) {
        return '可导入现场照片或 CAD 导出图，对照实际产线摆放元件；底图随工程一起保存，原图请自行留存。'
      }
      if (this.customFit) {
        return '底图按上方填写的宽度、位置摆放，画布上不可点选、不可拖动。'
      }
      return '底图等比放大铺满整块画布，多出的部分居中裁切，不重复、不变形；需要精确对位（如 CAD 图）时切到「自定义」。'
    },
    /** 页面实际像素尺寸，用来给底图定铺满时的初始几何 */
    pageSize() {
      const size = getNodeBoxSize(this.page)
      return {
        width: (size && size.width) || 1200,
        height: (size && size.height) || 800
      }
    }
  },
  watch: {
    'height'(val) { this.h = val.toString() },
    'width'(val) { this.w = val.toString() },
    'styles'(val) { this.sty = cloneDeep(val) },
    'attrs'(val) { this.att = cloneDeep(val) },
    page: {
      handler(val) { this.syncMm(val) },
      immediate: true
    }
  },
  methods: {
    /** 页面切换时同步已填写实际尺寸 */
    syncMm(page) {
      const mm = (page && page.mm) || {}
      this.mmWidth = (mm.width) ? String(mm.width) : ''
      this.mmHeight = (mm.height) ? String(mm.height) : ''
    },
    onMmChange() {
      if (!this.page) return
      this.updatePage({
        page: this.page,
        mm: { width: this.mmWidth, height: this.mmHeight }
      })
    },

    /** 读取本地图片为 dataURL，随工程一起保存，换机器也还在 */
    async applyBackgroundFile(file) {
      if (!file) return
      if (!/^image\//i.test(file.type || '')) {
        this.notifyWarning('请选择图片文件')
        return
      }
      if (file.size > IMAGE_MAX_FILE_BYTES) {
        this.notifyWarning('原始图片超过 ' + Math.round(IMAGE_MAX_FILE_BYTES / 1024 / 1024) + 'MB，请先压缩后再上传')
        return
      }

      const src = await this.readFileAsDataUrl(file)
      const natural = src ? await getImageNaturalSize(src) : null
      if (!natural) {
        this.notifyWarning('图片解析失败，请换一张试试')
        return
      }

      this.att.background = Object.assign({
        src,
        name: file.name,
        // 默认铺满画布；同时记下铺满时的几何，切到「自定义」后从这组值开始微调
        fit: 'cover',
        rotate: 0,
        opacity: 1,
        inExport: true
      }, this.coverRect(natural))
      this.emitChanges('attrs', this.att)
      this.notifySuccess('已上传底图，默认铺满画布')
    },

    readFileAsDataUrl(file) {
      return new Promise(resolve => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = () => resolve('')
        reader.readAsDataURL(file)
      })
    },

    /** 等比放大到盖满画布并居中时，底图在页面坐标里的宽度与位置 */
    coverRect(natural) {
      const page = this.pageSize
      const ratio = Math.max(page.width / natural.width, page.height / natural.height)
      const width = Math.round(natural.width * ratio)
      const height = natural.height * ratio
      return {
        width,
        x: Math.round((page.width - width) / 2),
        y: Math.round((page.height - height) / 2)
      }
    },

    onBackgroundChange(prop, value) {
      if (!this.background) return
      const next = Object.assign({}, this.att.background)
      next[prop] = value
      this.att.background = next
      this.emitChanges('attrs', this.att)
    },

    /** 切到「自定义」时，旧工程的底图可能没有可用的尺寸，先按铺满画布的几何补齐 */
    async onFitChange(fit) {
      const bg = this.background
      if (!bg) return
      const toCustom = fit === 'custom'
      if (toCustom === this.customFit) return

      if (toCustom && !(Number(bg.width) > 0)) {
        const natural = await getImageNaturalSize(bg.src)
        // 等待解码期间底图可能已被移除或更换，这时不再改动
        if (!natural || this.background !== bg) return
        this.att.background = Object.assign({}, bg, this.coverRect(natural))
      }
      this.onBackgroundChange('fit', fit)
    },

    removeBackground() {
      const next = Object.assign({}, this.att)
      delete next.background
      this.att = next
      this.emitChanges('attrs', this.att)
      this.notifySuccess('已移除底图，可用 Ctrl+Z 撤销')
    },
    onStyleChanges(prop, value) {
      this.sty[prop] = value
      this.emitChanges('styles', this.sty)
    },
    onAttrsChanges(prop, value) {
      this.att[prop] = value
      this.emitChanges('attrs', this.att)
    },
    emitChanges(type, value) {
      this.$emit('propchange', { type, value })
    },
    ...mapMutations([updatePage])
  }
}
</script>

<style scoped>
.setting-row {
  display: flex;
  align-items: center;
  padding: 0 20px;
  margin-bottom: 14px;
}

.setting-label {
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

.setting-row > .el-input {
  flex: 1;
  min-width: 0;
}

.setting-row > .el-switch {
  flex: 0 0 auto;
}

/* 开关右侧的当前状态文字：比 el-switch 的双文字并排更清楚 */
.setting-state {
  margin-left: 10px;
  font-size: 12px;
  color: #606266;
  white-space: nowrap;
}

/* 底图卡片 / 上传区：与下方属性行同一左右边距 */
.bg-panel {
  padding: 4px 20px 0;
}

.setting-hint {
  padding: 0 20px;
  margin: -6px 0 12px;
  color: #8b9696;
  font-size: 11px;
  line-height: 16px;
}
</style>
