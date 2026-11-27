<template>
  <div :style="srcImageFrameStyle" class="view-element">
    <el-tooltip :open-delay="300" placement="top" effect="light">
      <div slot="content">{{ elemObj.primaryKey }}</div>
      <img
        v-if="srcIsImage"
        :src="srcImageUrl"
        :style="srcImageStyle"
        class="element-image"
        @load="onSrcImageLoad"
      >
      <svgicon
        v-else-if="elemObj.attrs.src"
        :name="elemObj.attrs.src"
        :style="{
          position: 'absolute',
          left: '50%',
          top: '50%',
          transform: `translate(-50%,-50%) rotate(${elemObj.attrs.rotate}deg)`
        }"
        width="100%"
        height="100%"
      />
    </el-tooltip>
  </div>
</template>
<script>
import mixins from './view-common'
export default {
  mixins: [mixins],
  methods: {
    layoutEleClickEventHandler($event) {
      this.$emit('layoutEleClickEvent', $event)
    }
  }
}
</script>
