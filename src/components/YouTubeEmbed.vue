<script setup>
// Responsive 16:9 YouTube player for a material video.
// Renders only an embed URL on youtube-nocookie.com, the form the backend
// builds from a validated video id. Any other value shows a fallback instead
// of reaching the iframe `src`.
import { computed } from 'vue'

const EMBED_PREFIX = 'https://www.youtube-nocookie.com/embed/'

const props = defineProps({
  /** Embed URL from `material.video.embed_url`. */
  embedUrl: { type: String, required: true },
  /** Accessible title for the iframe. */
  title: { type: String, default: 'Video materi' },
  /** Watch URL used for the "open on YouTube" fallback link. */
  watchUrl: { type: String, default: '' }
})

/** @type {import('vue').ComputedRef<boolean>} */
const isSafe = computed(() => props.embedUrl.startsWith(EMBED_PREFIX)
  && /^[A-Za-z0-9_-]{11}$/.test(props.embedUrl.slice(EMBED_PREFIX.length).split(/[?#]/)[0]))

/** @type {import('vue').ComputedRef<string>} */
const src = computed(() => `${props.embedUrl.split(/[?#]/)[0]}?rel=0`)
</script>

<template>
  <div v-if="isSafe" class="youtube-embed">
    <iframe
      :src="src"
      :title="title"
      loading="lazy"
      referrerpolicy="strict-origin-when-cross-origin"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowfullscreen
    />
  </div>
  <v-alert v-else type="warning" variant="tonal" density="comfortable">
    Video tidak bisa ditampilkan.
    <a v-if="watchUrl" :href="watchUrl" target="_blank" rel="noopener noreferrer">Buka di YouTube</a>
  </v-alert>
</template>

<style scoped>
.youtube-embed {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 12px;
  overflow: hidden;
  background: #000;
}
.youtube-embed iframe {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
  display: block;
}
</style>
