<template>
  <div>
    <menu-toggle v-if="primaryKey" menu-header="基础">
      <div class="setting-row">
        <span class="setting-label">主键</span>
        <el-input
          v-model="title"
          @input="value => emitChanges('primaryKey', value, true)"
        />
      </div>
      <div class="setting-row">
        <span class="setting-label">别名</span>
        <el-input
          v-model="att.nickName"
          @input="value => onAttrsChanges('nickName', value, true)"
        />
      </div>
      <div v-if="att.hasOwnProperty('row')" class="setting-row">
        <span class="setting-label">行</span>
        <el-input
          v-model="att.row"
          @input="value => onAttrsChanges('row', value)"
        />
      </div>
      <div v-if="att.hasOwnProperty('col')" class="setting-row">
        <span class="setting-label">列</span>
        <el-input
          v-model="att.col"
          @input="value => onAttrsChanges('col', value)"
        />
      </div>
      <div v-if="att.hasOwnProperty('direction')" class="setting-row">
        <span class="setting-label">方向</span>
        <el-radio-group
          v-model="att.direction"
          @change="value => onAttrsChanges('direction', value)"
        >
          <el-radio label="left">向左</el-radio>
          <el-radio label="right">向右</el-radio>
        </el-radio-group>
      </div>
      <div v-if="['dynamictags'].includes(type)" class="setting-block">
        <span class="setting-label">动态标签</span>
        <table class="tags-table">
          <thead>
            <tr>
              <th>值</th>
              <th>颜色</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(item, index) in att.children" :key="index">
              <td>
                <el-input
                  v-model="item.value"
                  placeholder="请输入..."
                  @change="e => onAttrsChanges('children', att.children)"
                />
              </td>
              <td>
                <el-color-picker
                  v-model="item.color"
                  style="margin-top:5px;"
                  @change="e => onAttrsChanges('children', att.children)"
                />
              </td>
              <td>
                <el-button
                  type="text"
                  icon="el-icon-delete"
                  @click="removeItemHandler(att.children, index)"
                />
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td colspan="3" style="text-align:right;">
                <a @click="addItemHandler(att.children)">
                  <svg-icon :icon-class="'plus'" />新增
                </a>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      <text-align
        v-if="['custom-text', 'custom-button', 'dynamictags'].includes(type)"
        :text-align="sty['text-align']"
        label="对齐"
        @change="newValue => onStyleChanges('text-align', newValue)"
      />
      <slider
        v-if="['custom-text', 'custom-button', 'dynamictags'].includes(type)"
        :value="parseInt(sty['font-size']) || 16"
        label="字号"
        min="1"
        max="100"
        step="1"
        @change="
          currentValue => onStyleChanges('font-size', currentValue + 'px')
        "
      />
      <color-picker
        v-if="['custom-text', 'custom-button', 'dynamictags'].includes(type)"
        :color="sty['color']"
        label="文字颜色"
        @input="newColor => onStyleChanges('color', newColor)"
      />
      <icon-select
        v-if="att.hasOwnProperty('bgColor')"
        :value="att['bgColor'] || ''"
        label="背景色"
        @change="currentValue => onAttrsChanges('bgColor', currentValue)"
      >
        <el-option
          v-for="(item, index) in pageGlobal[type]"
          :key="`bgColor-option${index}`"
          :label="item.nickName"
          :value="item.bindKey"
        />
      </icon-select>
      <icon-select
        v-if="att.hasOwnProperty('borderColor')"
        :value="att['borderColor'] || ''"
        label="边框色"
        @change="currentValue => onAttrsChanges('borderColor', currentValue)"
      >
        <el-option
          v-for="(item, index) in pageGlobal[type]"
          :key="`borderColor-option${index}`"
          :label="item.nickName"
          :value="item.bindKey"
        />
      </icon-select>
    </menu-toggle>
    <menu-toggle menu-header="状态">
      <div class="setting-row">
        <span class="setting-label">锁定</span>
        <el-switch
          :value="locked"
          @change="onLockedChange"
        />
        <span class="setting-state">{{ locked ? '已锁定' : '未锁定' }}</span>
      </div>
      <div class="setting-row">
        <span class="setting-label">隐藏</span>
        <el-switch
          :value="!!att.hidden"
          @change="onHiddenChange"
        />
        <span class="setting-state">{{ att.hidden ? '编辑态隐藏' : '显示' }}</span>
      </div>
      <p class="setting-hint">
        锁定后不可选中、不可拖动，按住 Alt 点击可临时选中；
        隐藏只在编辑态生效，导出的图片与设备清单仍然包含它。
      </p>
    </menu-toggle>
    <menu-toggle :hidden="!sty || !sty.hasOwnProperty('clip-path')" menu-header="裁剪路径">
      <playground
        :coords="getPointsBycss(sty['clip-path'])"
        :element-height="h"
        :element-width="w"
        @change="onClipPathChange"
      />
    </menu-toggle>
    <menu-toggle :hidden="!att.hasOwnProperty('src')" menu-header="图片">
      <div class="image-panel">
        <!-- 当前自定义图片：缩略图 + 来源 + 体积 + 移除 -->
        <div v-if="customImageSrc" class="image-current">
          <el-image
            :src="customImageSrc"
            :fit="'contain'"
            class="image-current__thumb"
          />
          <div class="image-current__meta">
            <span class="image-current__tag">{{ isDataUrl(customImageSrc) ? '本地上传' : '在线图片' }}</span>
            <span class="image-current__size">{{ customImageSize }}</span>
          </div>
          <button
            type="button"
            class="image-current__remove"
            @click="clearCustomImage"
          >移除</button>
        </div>

        <p class="image-panel__label">{{ customImageSrc ? '内置图标 · 点击可切回' : '内置图标' }}</p>
        <div class="icon-grid">
          <button
            v-tooltip="iconTitle(item)"
            v-for="(item, index) in iconList"
            :key="index"
            :aria-label="iconTitle(item)"
            :aria-pressed="elemSrc === `equipment/${item}` ? 'true' : 'false'"
            :class="['icon-cell', { 'is-active': elemSrc === `equipment/${item}` }]"
            type="button"
            @click="onAttrsChanges('src', `equipment/${item}`)"
          >
            <svgicon :icon="`equipment/${item}`" width="28" height="28" />
          </button>
        </div>

        <div
          :class="['image-drop', { 'is-dragover': imageDragover, 'is-busy': uploadingImage }]"
          role="button"
          tabindex="0"
          aria-label="上传本地图片，自动压缩后内嵌"
          @click="pickLocalImage"
          @keydown.enter.prevent="pickLocalImage"
          @keydown.space.prevent="pickLocalImage"
          @dragover.prevent="onImageDragOver"
          @dragleave.prevent="onImageDragLeave"
          @drop.prevent="onImageDrop"
        >
          <i :class="uploadingImage ? 'el-icon-loading' : 'el-icon-upload2'" class="image-drop__icon"/>
          <span class="image-drop__text">{{ uploadingImage ? '正在压缩图片…' : '上传本地图片' }}</span>
          <span class="image-drop__hint">最长边 {{ imageMaxEdge }}px、内嵌 ≤{{ imageMaxKb }}KB</span>
        </div>
        <p v-if="isStateBound" class="image-panel__hint image-panel__hint--tight">透明底才能透出状态色</p>

        <p class="image-panel__label">在线图片地址</p>
        <el-input
          v-model="onlineUrl"
          size="small"
          clearable
          placeholder="输入图片链接"
          @keyup.enter.native="applyOnlineUrl"
        >
          <el-button
            slot="append"
            icon="el-icon-check"
            aria-label="应用在线图片地址"
            @click="applyOnlineUrl"
          />
        </el-input>
        <p v-if="isStateBound" class="image-panel__hint">在线图无法检测透明底</p>

        <input
          ref="imageFileInput"
          type="file"
          accept="image/*"
          aria-hidden="true"
          class="image-file-input"
          @change="onLocalImageChange"
        >
      </div>
      <div class="setting-row setting-row--last">
        <span class="setting-label">旋转</span>
        <el-input-number
          v-model="att['rotate']"
          :step="45"
          :min="-360"
          :max="360"
          :precision="0"
          class="setting-row__control"
          @change="currentValue => onAttrsChanges('rotate', currentValue)"
        />
      </div>
    </menu-toggle>
    <menu-toggle menu-header="常规">
      <dim-pos
        :height="h"
        :width="w"
        :top="t"
        :bottom="b"
        :left="l"
        :right="r"
        @change="onDimPosChange"
      />
      <color-picker
        v-if="!isStateBound"
        :color="sty['background-color']"
        label="背景颜色"
        @input="newColor => onStyleChanges('background-color', newColor)"
      />
      <stack-order
        :z-index="z"
        @change="newValue => emitChanges('zIndex', newValue)"
      />
      <slider
        :value="sty['opacity'] || 1"
        label="不透明度"
        min="0"
        max="1"
        @change="currentValue => onStyleChanges('opacity', currentValue)"
      />
    </menu-toggle>
    <menu-toggle
      :hidden="!showBgImagePanel"
      menu-header="背景图片"
    >
      <ul class="flex-container">
        <li
          v-tooltip="item.name"
          v-for="(item, index) in imageList"
          :key="index"
          class="img-item"
          @click="onAttrsChanges('backgroundImage', item.path)"
        >
          <el-image
            :src="item.path"
            :alt="item.name"
            :fit="'scale-down'"
            style="width:100%;height:100%;"
          />
        </li>
      </ul>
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
      <slider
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
      <slider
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
import MenuToggle from '@/views/layouteditor/components/editor/common/MenuToggle'
import WebSafeFonts from '@/assets/design/WebSafeFonts'
import { getPointsBycss } from './../clip-path/lib/utilities'
import Playground from './../clip-path/Playground'
import ColorPicker from './controls/ColorPicker'
import IconSelect from './controls/IconSelect'
import StackOrder from './controls/StackOrder'
import TextAlign from './controls/TextAlign'
import FontStyle from './controls/FontStyle'
import '@/assets/design/icons/equipment/index'
import iconList from '@/assets/design/unit-port'
import DimPos from './controls/DimPos'
import Slider from './controls/Slider'
import cloneDeep from 'clone-deep'
import { mapActions, mapState } from 'vuex'
import { setElementsFlag } from '@/store/types'
import notify from '@/views/layouteditor/components/mixins/notify'
import {
  isImageUrl,
  isDataUrl,
  compressImageFile,
  IMAGE_MAX_BYTES,
  IMAGE_MAX_EDGE
} from '@/helpers/imageSource'

const iconReqest = require.context(
  '@/assets/images',
  true,
  /\.(jpe?g|gif|png|svg)$/
)
const requireAll = (requireContext, floder) => {
  return requireContext
    .keys()
    .filter(path => {
      return path.includes(floder)
    })
    .map(path => {
      return {
        id: '',
        name: path.replace(/^\.\/\w*\//, '').replace(/\.\w+/, ''),
        type: floder,
        extName: path.substr(path.lastIndexOf('.') + 1),
        path: `${requireContext(path)}`
      }
    })
    .filter(({ path }) => path.includes('/static'))
}
export default {
  name: 'ElementSettings',
  components: {
    Playground,
    MenuToggle,
    Slider,
    IconSelect,
    ColorPicker,
    StackOrder,
    TextAlign,
    FontStyle,
    DimPos
  },
  mixins: [notify],
  /* eslint-disable */
  props: [
    "height",
    "width",
    "top",
    "left",
    "bottom",
    "right",
    "zIndex",
    "primaryKey",
    "name",
    "text",
    "styles",
    "attrs"
  ],
  data: function() {
    return {
      h: this.height,
      w: this.width,
      t: this.top,
      l: this.left,
      b: this.bottom,
      r: this.right,
      z: this.zIndex,
      txt: this.text,
      sty: cloneDeep(this.styles),
      att: cloneDeep(Object.assign({}, this.attrs, { nickName: (this.attrs && this.attrs.nickName) || '' })),
      fonts: WebSafeFonts,
      borderSelected: "",
      title: this.primaryKey,
      type: this.name,
      iconList: iconList,
      pageGlobal: window.config,
      imageList: requireAll(iconReqest, "equipment"),
      // 图片位：本地图片压缩参数 + 在线地址输入框（回填当前外链，输入中不写回 attrs）
      uploadingImage: false,
      imageDragover: false,
      imageMaxKb: Math.round(IMAGE_MAX_BYTES / 1024),
      imageMaxEdge: IMAGE_MAX_EDGE,
      onlineUrl: (this.attrs && isImageUrl(this.attrs.src) && !isDataUrl(this.attrs.src))
        ? String(this.attrs.src).trim()
        : ""
    };
  },
  watch: {
    height(val) {
      this.h = val.toString();
    },
    width(val) {
      this.w = val.toString();
    },
    top(val) {
      this.t = val.toString();
    },
    left(val) {
      this.l = val.toString();
    },
    bottom(val) {
      this.b = val.toString();
    },
    right(val) {
      this.r = val.toString();
    },
    zIndex(val) {
      this.z = val;
    },
    text(val) {
      this.txt = val;
    },
    styles(val) {
      this.sty = cloneDeep(val);
    },
    attrs(val) {
      this.att = cloneDeep(Object.assign({}, val, { nickName: (val && val.nickName) || '' }));
      this.syncOnlineUrl();
    },
    primaryKey(val) {
      this.title = val;
    },
    name(val) {
      this.type = val;
    }
  },
  computed: {
    locked() {
      const element = this.selectedElements[0]
      return !!(element && element.locked)
    },
    // 状态绑定元件：底色由实时状态决定，固定背景色控件对其无效，按「状态色优先」口径隐藏
    isStateBound() {
      return ['unit', 'port', 'equipment', 'oven', 'vcr'].includes(this.type)
    },
    // 背景图片面板：已存该属性的元件直接显示；其余按支持背景图的元件类型开放
    showBgImagePanel() {
      if (this.att && this.att.hasOwnProperty('backgroundImage')) return true
      const supported = ['container', 'equipment', 'oven', 'dataItem', 'carrier', 'basket', 'port', 'unit', 'custom-button', 'custom-text', 'dynamictags', 'custom-image', 'car']
      return supported.includes(this.type)
    },
    // 图片位当前取值：内置图标名 / 内嵌 dataURL / 在线地址，同一个字段三种来源
    elemSrc() {
      return this.att && typeof this.att.src === 'string' ? this.att.src : ''
    },
    // 当前是否自定义图片（本地上传或在线地址），内置图标时为 ''
    customImageSrc() {
      return isImageUrl(this.elemSrc) ? this.elemSrc.trim() : ''
    },
    // 自定义图片的体积/来源说明
    customImageSize() {
      const src = this.customImageSrc
      if (!src) return ''
      if (isDataUrl(src)) return `内嵌 ${Math.max(1, Math.round(src.length / 1024))}KB`
      return '外链'
    },
    ...mapState({
      selectedElements: state => state.layoutEditor.selectedElements || []
    })
  },
  methods: {
    /** 锁定：不可选中、不可拖动，鼠标悬停不显示可拖拽光标 */
    onLockedChange(value) {
      const result = this.setElementsFlag({ flag: 'locked', value })
      if (result.ok) {
        this.notifySuccess(value ? "已锁定，可在「图层」面板解锁" : "已解锁");
      } else {
        this.notifyWarning(result.error);
      }
    },
    /** 编辑态隐藏：只在画布上不显示，导出图片与清单仍然包含 */
    onHiddenChange(value) {
      this.att.hidden = !!value;
      this.onAttrsChanges("hidden", !!value);
      this.notifySuccess(value ? "已在编辑态隐藏，导出仍然包含" : "已恢复显示");
    },
    onStyleChanges(prop, value, merge) {
      this.sty[prop] = value;
      this.emitChanges("styles", this.sty, merge);
    },
    /** 裁剪路径：拖拽松手立即提交；方向键微调传 merge，按文本输入的节奏合并成一次提交 */
    onClipPathChange(clipPath, merge) {
      this.onStyleChanges('clip-path', clipPath, merge);
    },
    onAttrsChanges(prop, value, isText) {
      this.att[prop] = value;
      this.emitChanges("attrs", this.att, isText);
    },
    /** 尺寸/位置输入：手动输入合并提交，勾选框这类离散操作立即提交 */
    onDimPosChange({ type, value, instant }) {
      this.emitChanges(type, value, !instant);
    },
    emitChanges(type, value, isText) {
      this.$emit("propchange", { type, value, isText: !!isText });
    },
    addItemHandler(children) {
      children.push({ value: "", color: "red" });
      this.onAttrsChanges("children", children);
    },
    removeItemHandler(children, removeIndex) {
      children.splice(removeIndex, 1);
      this.onAttrsChanges("children", children);
    },
    isDataUrl,
    /** 内置图标的可读名：去掉 equipment/ 前缀，用于 tooltip 与无障碍标签 */
    iconTitle(item) {
      return String(item).replace("layout-", "");
    },
    /** 在线地址输入框随 attrs 变化回填：当前是外链才回填，内嵌图片与内置图标留空 */
    syncOnlineUrl() {
      const src = this.elemSrc.trim();
      this.onlineUrl = src && isImageUrl(src) && !isDataUrl(src) ? src : "";
    },
    /** 点「上传图片」触发隐藏的 file input */
    pickLocalImage() {
      const input = this.$refs.imageFileInput;
      if (input) input.click();
    },
    /** 拖拽进入/离开上传区：只做高亮，真正的文件在 drop 时读取 */
    onImageDragOver() {
      if (this.uploadingImage) return;
      this.imageDragover = true;
    },
    onImageDragLeave() {
      this.imageDragover = false;
    },
    onImageDrop(event) {
      this.imageDragover = false;
      if (this.uploadingImage) return;
      const files = (event && event.dataTransfer && event.dataTransfer.files) || [];
      this.applyLocalFile(files[0]);
    },
    /** 本地图片：压缩成 dataURL 后写回 attrs.src，失败时按原因提示 */
    async onLocalImageChange(event) {
      const files = (event && event.target && event.target.files) || [];
      const file = files[0];
      // 清空 value，让同一张图能连续选择两次
      if (event && event.target) event.target.value = "";
      this.applyLocalFile(file);
    },
    /** 统一处理 file input 与拖放来的文件 */
    async applyLocalFile(file) {
      if (!file) return;
      if (!/^image\//i.test(file.type || "")) {
        this.notifyWarning("请选择图片文件");
        return;
      }

      this.uploadingImage = true;
      try {
        const compressed = await compressImageFile(file, {
          maxEdge: IMAGE_MAX_EDGE,
          maxBytes: IMAGE_MAX_BYTES
        });
        // 状态绑定元件的底色就是状态色，不透明图会把状态盖住，先问一次再用
        if (!compressed.hasAlpha && this.isStateBound) {
          const accepted = await this.confirmOpaqueImage();
          if (!accepted) {
            this.notifyWarning("已取消，当前图片未替换");
            return;
          }
        }
        this.onAttrsChanges("src", compressed.dataUrl);
        this.notifySuccess(
          `已使用本地图片（${compressed.width}×${compressed.height}，内嵌 ${Math.max(1, Math.round(compressed.bytes / 1024))}KB）`
        );
      } catch (error) {
        this.notifyWarning((error && error.message) || "图片处理失败");
      } finally {
        this.uploadingImage = false;
      }
    },
    /** 不透明图在状态绑定元件上的二次确认 */
    confirmOpaqueImage() {
      return this.$confirm(
        "这张图没有透明区域，会盖住元件底部的状态色（正常/报警靠底色区分）。建议换成透明底 PNG。",
        "图片不透明",
        {
          confirmButtonText: "仍然使用",
          cancelButtonText: "换一张",
          type: "warning"
        }
      ).then(() => true).catch(() => false);
    },
    /** 在线图片：校验协议头后写回 attrs.src */
    applyOnlineUrl() {
      const url = (this.onlineUrl || "").trim();
      if (!url) {
        this.notifyWarning("请填写在线图片地址");
        return;
      }
      if (!/^(https?:|\/\/|\/|\.{1,2}\/)/i.test(url)) {
        this.notifyWarning("地址需以 http(s):// 或 / 开头");
        return;
      }
      this.onAttrsChanges("src", url);
      this.notifySuccess("已使用在线图片地址");
    },
    /** 移除自定义图片：清空 src，回到未选图状态 */
    clearCustomImage() {
      this.onAttrsChanges("src", "");
      this.notifySuccess("已移除自定义图片");
    },
    getPointsBycss,
    ...mapActions([setElementsFlag])
  }
};
</script>

<style lang="scss" scoped>
.setting-row {
  display: flex;
  align-items: center;
  padding: 0 20px;
  margin-bottom: 14px;
}

.setting-hint {
  padding: 0 20px 4px;
  margin: -6px 0 10px;
  color: #8b9696;
  font-size: 11px;
  line-height: 16px;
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

/* 开关右侧的当前状态文字，避免 el-switch 双文字并排拥挤 */
.setting-state {
  margin-left: 10px;
  font-size: 12px;
  color: #606266;
  white-space: nowrap;
}

.setting-row > .el-input,
.setting-row > .el-radio-group {
  flex: 1;
  min-width: 0;
}

.setting-row > .el-input-number.setting-row__control {
  flex: 1;
  min-width: 0;
  width: 100%;
}

.setting-block {
  padding: 0 20px;
  margin-bottom: 14px;
}

.setting-block .setting-label {
  display: block;
  margin-bottom: 6px;
}

.tags-table {
  width: 100%;
  border-collapse: collapse;

  th,
  td {
    padding: 2px 4px;
    text-align: center;
    line-height: 26px;
    border: 1px solid #e3e3e3;
  }
}

.flex-container {
  display: flex;
  flex-flow: row wrap;
  padding: 10px 20px;
  list-style: none;

  .img-item {
    width: 45%;
    height: 80px;
    padding: 5px;
    &:hover {
      box-shadow: 0px 0px 5px 1px #000;
    }
  }
}

/* 图片位：分组标签 + 图标网格 + 上传区 + 在线地址 + 当前图片预览 */
.image-panel {
  padding: 4px 20px 0;
}

.image-panel__label {
  margin: 0 0 6px;
  font-size: 11px;
  line-height: 16px;
  color: #8b9696;
}

/* 内置图标：4 列等宽格子，边框常驻避免 hover 抖动，选中态用描边 + 浅底双重标识 */
.icon-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
  margin: 0 0 14px;
  padding: 0;
  list-style: none;
}

.icon-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 44px;
  padding: 0;
  border: 1px solid #e4ebec;
  border-radius: 4px;
  background: #f4f7f7;
  cursor: pointer;
  transition: background-color 0.15s, border-color 0.15s;

  .vue-svg-icon {
    pointer-events: none;
  }

  &:hover {
    border-color: #b9cdd0;
    background: #eaf2f3;
  }

  &.is-active {
    border-color: #2b6a73;
    background: #eef4f5;
    box-shadow: 0 0 0 2px rgba(43, 106, 115, 0.14);
  }

  &:focus-visible {
    outline: 2px solid #2b6a73;
    outline-offset: 1px;
  }
}

.image-panel__hint {
  margin: 6px 0 0;
  font-size: 11px;
  line-height: 15px;
  color: #8b9696;
}

/* 紧跟上传区的小注：与上传区留白略收，避免和下一个分组标题粘连 */
.image-panel__hint--tight {
  margin: -8px 0 14px;
}

/* 上传区：整块可点可拖，比单个按钮的目标面积更大 */
.image-drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  height: 72px;
  margin-bottom: 14px;
  border: 1px dashed #cfdadb;
  border-radius: 6px;
  background: #fafcfc;
  cursor: pointer;
  transition: border-color 0.15s, background-color 0.15s;

  &:hover {
    border-color: #2b6a73;
    background: #f2f7f8;
  }

  &.is-dragover {
    border-color: #2b6a73;
    border-style: solid;
    background: #e8f1f2;
  }

  &.is-busy {
    border-style: solid;
    border-color: #d5e2e4;
    background: #fafafa;
    cursor: default;
  }

  &:focus-visible {
    outline: 2px solid #2b6a73;
    outline-offset: 1px;
  }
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
}

/* 当前图片：缩略图 + 来源标签 + 体积 + 移除 */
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
  padding: 0 5px;
  border-radius: 3px;
  background: #eef4f5;
  color: #2b6a73;
  font-size: 11px;
  line-height: 16px;
  white-space: nowrap;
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

.image-current__remove {
  flex: 0 0 auto;
  margin-left: 8px;
  padding: 0 2px;
  border: 0;
  background: none;
  font-size: 11px;
  line-height: 16px;
  color: #c24648;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
}

/* 旋转行收尾，与上方图片配置留出分组间距 */
.setting-row--last {
  margin-top: 16px;
  margin-bottom: 16px;
}

.setting-row > .el-button {
  flex: 0 0 auto;
}

.image-file-input {
  display: none;
}
</style>

