<template>
  <div :style="srcImageFrameStyle" class="view-element">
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
      height="100%" />
  </div>
</template>
<script>
import '@/assets/design/icons'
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

