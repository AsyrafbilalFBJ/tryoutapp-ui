<script setup>
// Brand mark: the JurusCPNS logo image. Purely presentational; wrap it in a
// link where it should navigate. The logo files are trimmed copies of the
// originals in this folder (Logo-JurusCPNS-*-nobg.png) without the padding.
import { computed } from 'vue'
import logoColor from '../assets/logo-juruscpns.png'
import logoWhite from '../assets/logo-juruscpns-white.png'

/**
 * @typedef {Object} AppBrandProps
 * @property {string} [tag] - Optional small tag after the logo, e.g. "Admin"
 * @property {boolean} [onDark] - White logo for dark backgrounds
 * @property {number} [height] - Logo height in pixels
 */

/** @type {AppBrandProps} */
const props = defineProps({
  tag: { type: String, default: '' },
  onDark: { type: Boolean, default: false },
  height: { type: Number, default: 36 }
})

/** @type {import('vue').ComputedRef<string>} */
const src = computed(() => (props.onDark ? logoWhite : logoColor))
</script>

<template>
  <span class="app-brand d-inline-flex align-center ga-2">
    <img
      :src="src"
      alt="JurusCPNS"
      class="app-brand__logo"
      :style="{ height: `${props.height}px` }"
      decoding="async"
    />
    <v-chip v-if="props.tag" size="x-small" color="primary" variant="tonal" class="ms-1">{{ props.tag }}</v-chip>
  </span>
</template>

<style scoped>
.app-brand__logo {
  display: block;
  width: auto;
  flex: none;
}
</style>
