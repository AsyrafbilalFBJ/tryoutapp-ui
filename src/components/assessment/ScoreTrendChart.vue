<script setup>
// Lightweight SVG line chart for Try Out total-score history (FU16). It uses no
// chart library: the data set is small (one point per completed attempt) and a
// simple inline SVG keeps the bundle lean, matching the project's "avoid
// unnecessary dependencies" rule.
//
// Hovering, focusing (Tab, Esc closes) or tapping a point shows a tooltip with that
// attempt's details. The tooltip is an HTML overlay positioned in percentages
// of the viewBox, so it follows the SVG as it scales. Near the left and right
// edges it is anchored to the point's side instead of centered, so it stays
// inside the chart.
import { computed, ref } from 'vue'

/**
 * @typedef {Object} TrendPoint
 * @property {string} label - Short label, e.g. "#3"
 * @property {number|string} value - Plotted value (total score)
 * @property {string} [title] - Tooltip heading, e.g. the Try Out name
 * @property {string[]} [details] - Extra tooltip lines, e.g. section scores and date
 */

/**
 * @typedef {Object} ChartCoord
 * @property {number} x
 * @property {number} y
 * @property {TrendPoint} point
 */

/**
 * @typedef {Object} ChartGeometry
 * @property {ChartCoord[]} coords
 * @property {string} line - SVG path data
 * @property {number} maxV
 * @property {number} minV
 * @property {number} innerH
 */

/**
 * @typedef {Object} ScoreTrendChartProps
 * @property {TrendPoint[]} [points] - Ordered oldest to newest
 * @property {number} [height] - SVG viewBox height
 * @property {string} [color] - Line and point color; any CSS color, theme primary by default
 * @property {string} [valueLabel] - Tooltip label for the plotted value
 */

/** @type {ScoreTrendChartProps} */
const props = defineProps({
  points: { type: Array, default: () => [] },
  height: { type: Number, default: 220 },
  color: { type: String, default: 'rgb(var(--v-theme-primary))' },
  valueLabel: { type: String, default: 'Skor total' }
})

const width = 640
const padding = { top: 20, right: 20, bottom: 36, left: 40 }

/** @type {import('vue').ComputedRef<ChartGeometry|null>} */
const geom = computed(() => {
  const data = /** @type {TrendPoint[]} */ (props.points)
  if (data.length === 0) return null
  const innerW = width - padding.left - padding.right
  const innerH = props.height - padding.top - padding.bottom
  const values = data.map((d) => Number(d.value) || 0)
  const maxV = Math.max(...values, 1)
  const minV = Math.min(...values, 0)
  const span = maxV - minV || 1
  const stepX = data.length > 1 ? innerW / (data.length - 1) : 0

  const coords = data.map((d, i) => {
    const x = padding.left + (data.length > 1 ? i * stepX : innerW / 2)
    const y = padding.top + innerH - ((Number(d.value) - minV) / span) * innerH
    return { x, y, point: d }
  })
  const line = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x},${c.y}`).join(' ')
  return { coords, line, maxV, minV, innerH }
})

/**
 * Index of the point whose tooltip is open.
 * @type {import('vue').Ref<number|null>}
 */
const activeIndex = ref(null)

/** @type {import('vue').ComputedRef<ChartCoord|null>} */
const active = computed(() => {
  if (!geom.value || activeIndex.value === null) return null
  return geom.value.coords[activeIndex.value] || null
})

/**
 * Tooltip position and anchoring, in percent of the chart box.
 * @type {import('vue').ComputedRef<Record<string, string>|null>}
 */
const tooltipStyle = computed(() => {
  const c = active.value
  if (!c) return null
  const xPct = (c.x / width) * 100
  const yPct = (c.y / props.height) * 100
  // Anchor: left edge -> tooltip extends right; right edge -> extends left.
  const shiftX = xPct < 25 ? '-12px' : xPct > 75 ? 'calc(-100% + 12px)' : '-50%'
  // Points near the top get the tooltip below them.
  const below = yPct < 45
  return {
    left: `${xPct}%`,
    top: `${yPct}%`,
    transform: `translate(${shiftX}, ${below ? '14px' : 'calc(-100% - 14px)'})`
  }
})

/** @param {number} index */
function show(index) {
  activeIndex.value = index
}

/** @param {number} index */
function hide(index) {
  if (activeIndex.value === index) activeIndex.value = null
}

/**
 * Accessible name of a point, the same facts as its tooltip.
 * @param {TrendPoint} point
 * @returns {string}
 */
function pointLabel(point) {
  return [point.title || point.label, `${props.valueLabel} ${point.value}`, ...(point.details || [])].join(', ')
}
</script>

<template>
  <div v-if="geom" class="trend-chart-wrap">
    <svg :viewBox="`0 0 ${width} ${height}`" class="trend-chart" role="group" aria-label="Tren skor">
      <!-- Colors come from CSS (theme tokens), since SVG attributes can't read var(). -->
      <!-- light grid: top (max) and middle lines; decorative only -->
      <line
        :x1="padding.left"
        :y1="padding.top"
        :x2="width - padding.right"
        :y2="padding.top"
        class="trend-chart__grid"
        stroke-width="1"
        stroke-dasharray="4 4"
      />
      <line
        :x1="padding.left"
        :y1="padding.top + geom.innerH / 2"
        :x2="width - padding.right"
        :y2="padding.top + geom.innerH / 2"
        class="trend-chart__grid"
        stroke-width="1"
        stroke-dasharray="4 4"
      />
      <!-- baseline -->
      <line
        :x1="padding.left"
        :y1="height - padding.bottom"
        :x2="width - padding.right"
        :y2="height - padding.bottom"
        class="trend-chart__grid"
        stroke-width="1.5"
      />
      <!-- max/min labels -->
      <text :x="8" :y="padding.top + 4" font-size="12" class="trend-chart__axis" aria-hidden="true">{{ geom.maxV }}</text>
      <text :x="8" :y="height - padding.bottom" font-size="12" class="trend-chart__axis" aria-hidden="true">{{ geom.minV }}</text>
      <!-- active point guide -->
      <line
        v-if="active"
        :x1="active.x"
        :y1="padding.top"
        :x2="active.x"
        :y2="height - padding.bottom"
        :style="{ stroke: color }"
        stroke-opacity="0.35"
        stroke-width="1"
        aria-hidden="true"
      />
      <!-- line -->
      <path :d="geom.line" fill="none" :style="{ stroke: color }" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
      <!-- points -->
      <g v-for="(c, i) in geom.coords" :key="i">
        <circle
          :cx="c.x"
          :cy="c.y"
          :r="activeIndex === i ? 6.5 : 4.5"
          :style="{ fill: color }"
          stroke="#FFFFFF"
          stroke-width="2"
          class="trend-chart__dot"
          aria-hidden="true"
        />
        <text
          :x="c.x"
          :y="c.y - 10"
          font-size="12"
          font-weight="650"
          text-anchor="middle"
          class="trend-chart__value"
          aria-hidden="true"
        >
          {{ c.point.value }}
        </text>
        <!-- Larger invisible hit area; also the keyboard focus target. -->
        <circle
          :cx="c.x"
          :cy="c.y"
          r="16"
          fill="transparent"
          class="trend-chart__hit"
          tabindex="0"
          role="img"
          :aria-label="pointLabel(c.point)"
          @mouseenter="show(i)"
          @mouseleave="hide(i)"
          @focus="show(i)"
          @blur="hide(i)"
          @click="show(i)"
          @keydown.esc="hide(i)"
        />
      </g>
    </svg>

    <div v-if="active && tooltipStyle" class="trend-chart__tooltip" :style="tooltipStyle" aria-hidden="true">
      <div class="text-body-small font-weight-bold trend-chart__tooltip-title">
        {{ active.point.title || active.point.label }}
      </div>
      <div class="text-body-small">
        {{ valueLabel }}: <span class="font-weight-bold">{{ active.point.value }}</span>
      </div>
      <div v-for="line in active.point.details || []" :key="line" class="text-body-small trend-chart__tooltip-muted">
        {{ line }}
      </div>
    </div>
  </div>
</template>

<style scoped>
.trend-chart-wrap {
  position: relative;
}

.trend-chart {
  width: 100%;
  height: auto;
  display: block;
  font-variant-numeric: tabular-nums;
  /* Tooltips near the edges may extend past the plot; let them show. */
  overflow: visible;
}

.trend-chart__dot {
  transition: r 120ms ease-out;
  pointer-events: none;
}

.trend-chart__hit {
  cursor: pointer;
  outline: none;
}
.trend-chart__hit:focus-visible {
  stroke: rgb(var(--app-navy));
  stroke-width: 2;
}

.trend-chart__grid {
  stroke: rgb(var(--app-line));
}

.trend-chart__axis {
  fill: rgb(var(--app-navy) / 0.68);
}

.trend-chart__value {
  fill: rgb(var(--app-navy));
}

.trend-chart__tooltip {
  position: absolute;
  z-index: 1;
  min-width: 160px;
  max-width: 260px;
  padding: 8px 12px;
  border-radius: 8px;
  background: rgb(var(--app-navy));
  color: #ffffff;
  box-shadow: 0 4px 14px rgb(var(--app-navy) / 0.22);
  pointer-events: none;
  font-variant-numeric: tabular-nums;
}

.trend-chart__tooltip-title {
  overflow-wrap: anywhere;
  margin-bottom: 2px;
}

.trend-chart__tooltip-muted {
  color: rgb(255 255 255 / 0.78);
}

@media (prefers-reduced-motion: reduce) {
  .trend-chart__dot {
    transition: none;
  }
}
</style>
