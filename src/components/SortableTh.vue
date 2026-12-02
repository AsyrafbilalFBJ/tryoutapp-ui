<script setup>
// Table header cell that sorts its column. The label is a real button, so it
// works with the keyboard, and the cell reports its state through aria-sort.
// The parent owns the sort state and decides what a click does (see
// lib/listSort.js for the asc -> desc -> default cycle).
import { computed } from 'vue'

/** @typedef {import('../types/api').SortState} SortState */

/**
 * @typedef {Object} SortableThProps
 * @property {string} label - Visible column name
 * @property {string} sortKey - Backend `sort_by` key for this column
 * @property {SortState} sort - Current sort of the table
 * @property {'start'|'center'|'end'} [align='start']
 * @property {boolean} [disabled=false] - E.g. while the list is loading
 */

/** @type {SortableThProps} */
const props = defineProps({
  label: { type: String, required: true },
  sortKey: { type: String, required: true },
  sort: { type: Object, required: true },
  align: { type: String, default: 'start' },
  disabled: { type: Boolean, default: false }
})

/**
 * @typedef {Object} SortableThEmits
 * @property {(key: string) => void} sort - The header was activated
 */
const emit = defineEmits(['sort'])

/** @type {import('vue').ComputedRef<'asc'|'desc'|null>} */
const direction = computed(() => (props.sort.by === props.sortKey ? props.sort.dir : null))

/** @type {import('vue').ComputedRef<'ascending'|'descending'|'none'>} */
const ariaSort = computed(() => {
  if (direction.value === 'asc') return 'ascending'
  if (direction.value === 'desc') return 'descending'
  return 'none'
})

const icon = computed(() => {
  if (direction.value === 'asc') return 'mdi-arrow-up'
  if (direction.value === 'desc') return 'mdi-arrow-down'
  return 'mdi-swap-vertical'
})

/** What the next click does, read by screen readers after the label. */
const nextActionText = computed(() => {
  if (direction.value === 'asc') return 'urutkan turun'
  if (direction.value === 'desc') return 'kembalikan ke urutan bawaan'
  return 'urutkan naik'
})

const alignClass = computed(() => `text-${props.align}`)
</script>

<template>
  <th :aria-sort="ariaSort" :class="alignClass">
    <button
      type="button"
      class="sortable-th__button"
      :class="{ 'sortable-th__button--active': direction }"
      :disabled="props.disabled"
      @click="emit('sort', props.sortKey)"
    >
      <span>{{ props.label }}</span>
      <v-icon :icon="icon" size="16" class="sortable-th__icon" aria-hidden="true" />
      <span class="d-sr-only">, {{ nextActionText }}</span>
    </button>
  </th>
</template>

<style scoped>
.sortable-th__button {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
  white-space: nowrap;
}
.sortable-th__button:disabled {
  cursor: default;
}
/* Idle columns show a faint hint icon; the sorted column shows a solid arrow. */
.sortable-th__icon {
  opacity: 0.35;
  transition: opacity 0.15s ease;
}
.sortable-th__button:hover .sortable-th__icon,
.sortable-th__button:focus-visible .sortable-th__icon {
  opacity: 0.7;
}
.sortable-th__button--active {
  color: rgb(var(--v-theme-primary));
}
.sortable-th__button--active .sortable-th__icon {
  opacity: 1;
}
</style>
