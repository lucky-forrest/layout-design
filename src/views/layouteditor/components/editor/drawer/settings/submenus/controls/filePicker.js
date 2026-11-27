/**
 * 隐藏的 file input：点按钮选文件与拖拽文件汇成同一个 pick-file 事件，
 * 使用方只管处理拿到的 File，不用各自维护 <input type="file">。
 *
 * 约定：模板里要有 ref="fileInput" 的 <input type="file">，且它的 click 要 .stop，
 * 避免事件冒泡回外层可点区域后再次弹出选择框。
 */
export default {
  methods: {
    openFilePicker() {
      const input = this.$refs.fileInput
      if (input) input.click()
    },

    onFileInputChange(event) {
      const input = event && event.target
      const file = (input && input.files && input.files[0]) || null
      // 清空 value，让同一张图能连续选择两次
      if (input) input.value = ''
      if (file) this.$emit('pick-file', file)
    }
  }
}
