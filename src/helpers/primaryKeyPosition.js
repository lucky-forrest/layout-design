/**
 * 设备元件的信息条（主键 + 报警 / 连接 / Job 数角标）显示在元件的哪个角。
 *
 * 位置存在 attrs.primaryKeyPosition 里。属性面板的可选项与画布元件的取值
 * 都从这里取，保证两边的可选项、默认值一致。
 */

/** 没设置过、或存了可选项以外的值时用的位置 */
export const PRIMARY_KEY_POSITION_DEFAULT = 'top-left'

/** 可选位置：value 存进 attrs.primaryKeyPosition，label 是面板上的显示名 */
export const PRIMARY_KEY_POSITIONS = [
  { value: 'top-left', label: '左上角' },
  { value: 'top-right', label: '右上角' },
  { value: 'bottom-left', label: '左下角' },
  { value: 'bottom-right', label: '右下角' }
]

/**
 * 元件实际生效的位置。
 *
 * @param {object} attrs : 元件属性
 * @return {string} : PRIMARY_KEY_POSITIONS 里的一个 value
 */
export function primaryKeyPosition(attrs) {
  const value = attrs && attrs.primaryKeyPosition
  return PRIMARY_KEY_POSITIONS.some(item => item.value === value)
    ? value
    : PRIMARY_KEY_POSITION_DEFAULT
}
