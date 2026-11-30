<script setup>
// Admin assessments list. Shows type, access, question count, release state.
// The list filters by type, access, and release status, searches the title
// (on Enter or the Cari button), and sorts by clicking the Judul, Soal, or
// Dibuat header. Filtering and sorting run on the server.
// Release and unrelease ask for confirmation first. Release is blocked by the
// backend (409) until a question package exists.
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'
import { useAdminAssessmentsStore } from '../../stores/adminAssessments'
import { useUiStore } from '../../stores/ui'
import PageHeader from '../../components/PageHeader.vue'
import StatePanel from '../../components/StatePanel.vue'
import StatusChip from '../../components/StatusChip.vue'
import ConfirmDialog from '../../components/ConfirmDialog.vue'
import SortableTh from '../../components/SortableTh.vue'
import { formatDate, isReleased } from '../../lib/format'
import { ACCESS_TYPE_OPTIONS, ASSESSMENT_TYPE_OPTIONS, RELEASE_STATUS_OPTIONS } from '../../lib/options'

/** @typedef {import('../../types/api').AssessmentFilters} AssessmentFilters */

const MAX_SEARCH_LENGTH = 100

/**
 * @typedef {import('../../types/api').AssessmentSummary & {
 *   is_released?: number|boolean,
 *   created_at: string
 * }} AdminAssessmentRow
 */

const router = useRouter()
const store = useAdminAssessmentsStore()
const uiStore = useUiStore()
const { items, pagination, filters, sort, loading, error } = storeToRefs(store)

/** Text in the search box. Applied only on Enter or the Cari button. */
const searchDraft = ref(filters.value.q ?? '')

/** @returns {string|null} The trimmed search text, or null when empty */
function draftQuery() {
  return (searchDraft.value || '').trim() || null
}

const hasFilters = computed(() => Object.values(filters.value).some((value) => value !== null && value !== ''))
/** Reset also clears a custom sort and unapplied search text. */
const canReset = computed(() => hasFilters.value || sort.value.by !== null || draftQuery() !== null)

/**
 * Applies one select filter. Search text already in the box is applied too,
 * so the list always matches what the filter bar shows.
 * @param {Exclude<keyof AssessmentFilters, 'q'>} key
 * @param {unknown} value
 */
function setFilter(key, value) {
  store.applyFilters({ [key]: value ?? null, q: draftQuery() })
}

function applySearch() {
  store.applyFilters({ q: draftQuery() })
}

function clearSearch() {
  searchDraft.value = ''
  if (filters.value.q !== null) store.applyFilters({ q: null })
}

function resetFilters() {
  searchDraft.value = ''
  store.resetFilters()
}

/**
 * Id of the row whose release toggle is in flight.
 * @type {import('vue').Ref<number|null>}
 */
const togglingId = ref(null)

/** @param {number} [page=1] */
function load(page = 1) {
  store.fetchList({ page, limit: pagination.value.limit })
}

const releaseConfirmOpen = ref(false)
/**
 * Row waiting for release/unrelease confirmation.
 * @type {import('vue').Ref<AdminAssessmentRow|null>}
 */
const releaseTarget = ref(null)
/** Release state of the target when the dialog opened, so its text does not flip while closing. */
const releaseTargetIsReleased = ref(false)
const releaseConfirmMessage = computed(() => {
  const title = releaseTarget.value ? releaseTarget.value.title : ''
  return releaseTargetIsReleased.value
    ? `Apakah yakin untuk membatalkan penerbitan “${title}”? Pengguna tidak akan bisa melihat dan mengerjakan paket soal ini.`
    : `Apakah yakin untuk menerbitkan “${title}”? Paket soal akan langsung terlihat oleh pengguna.`
})

/** @param {AdminAssessmentRow} item */
function askToggleRelease(item) {
  releaseTarget.value = item
  releaseTargetIsReleased.value = isReleased(item.is_released)
  releaseConfirmOpen.value = true
}

async function confirmToggleRelease() {
  const item = releaseTarget.value
  if (!item || togglingId.value !== null) return
  togglingId.value = item.id
  try {
    const next = !releaseTargetIsReleased.value
    await store.setReleased(item.id, next)
    uiStore.success(next ? 'Paket soal diterbitkan.' : 'Paket soal batal diterbitkan.')
  } catch (e) {
    // Common case: releasing without a question package -> backend 409.
    uiStore.error(e.message)
  } finally {
    togglingId.value = null
    releaseConfirmOpen.value = false
  }
}

onMounted(() => load(1))
</script>

<template>
  <div>
    <PageHeader title="Paket soal" subtitle="Kelola paket soal Latihan dan Try Out beserta status terbitnya.">
      <template #actions>
        <v-btn color="primary" prepend-icon="mdi-plus" @click="router.push('/admin/assessments/new')">
          Tambah paket soal
        </v-btn>
      </template>
    </PageHeader>

    <v-card variant="flat" class="pa-4 mb-6">
      <v-row dense align="center">
        <v-col cols="12" md="4">
          <v-text-field
            v-model="searchDraft"
            label="Cari judul"
            prepend-inner-icon="mdi-magnify"
            :maxlength="MAX_SEARCH_LENGTH"
            clearable
            hide-details
            @keydown.enter.prevent="applySearch"
            @click:clear="clearSearch"
          >
            <template #append-inner>
              <v-btn size="small" variant="text" color="primary" :disabled="loading" @click="applySearch">Cari</v-btn>
            </template>
          </v-text-field>
        </v-col>
        <v-col cols="12" sm="4" md="2">
          <v-select
            :model-value="filters.type"
            :items="ASSESSMENT_TYPE_OPTIONS"
            label="Jenis"
            clearable
            hide-details
            @update:model-value="setFilter('type', $event)"
          />
        </v-col>
        <v-col cols="12" sm="4" md="2">
          <v-select
            :model-value="filters.access_type"
            :items="ACCESS_TYPE_OPTIONS"
            label="Akses"
            clearable
            hide-details
            @update:model-value="setFilter('access_type', $event)"
          />
        </v-col>
        <v-col cols="12" sm="4" md="2">
          <v-select
            :model-value="filters.status"
            :items="RELEASE_STATUS_OPTIONS"
            label="Status"
            clearable
            hide-details
            @update:model-value="setFilter('status', $event)"
          />
        </v-col>
        <v-col cols="12" md="2" class="d-flex align-center">
          <v-btn
            variant="text"
            color="primary"
            prepend-icon="mdi-filter-remove-outline"
            block
            :disabled="!canReset || loading"
            @click="resetFilters"
          >
            Reset filter
          </v-btn>
        </v-col>
      </v-row>
    </v-card>

    <StatePanel
      :loading="loading"
      :error="error"
      :empty="!loading && !error && items.length === 0"
      :empty-text="hasFilters ? 'Tidak ada paket soal yang cocok dengan filter ini. Coba ubah atau reset filter.' : 'Belum ada paket soal. Tambahkan paket soal pertama untuk mulai menyusun Latihan atau Try Out.'"
      empty-icon="mdi-clipboard-text-off-outline"
      @retry="load(pagination.page)"
    >
      <v-card variant="flat">
        <v-table hover>
          <thead>
            <tr>
              <SortableTh label="Judul" sort-key="title" :sort="sort" :disabled="loading" @sort="store.applySort" />
              <th>Jenis</th>
              <th>Akses</th>
              <SortableTh label="Soal" sort-key="question_count" align="center" :sort="sort" :disabled="loading" @sort="store.applySort" />
              <th>Status</th>
              <SortableTh label="Dibuat" sort-key="created_at" :sort="sort" :disabled="loading" @sort="store.applySort" />
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="a in items" :key="a.id">
              <td class="font-weight-medium assessments-list__title">{{ a.title }}</td>
              <td class="text-no-wrap"><StatusChip :value="a.type" /></td>
              <td class="text-no-wrap"><StatusChip :value="a.access_type" /></td>
              <td class="text-center">{{ a.question_count || 0 }}</td>
              <td class="text-no-wrap"><StatusChip :value="isReleased(a.is_released) ? 'RELEASED' : 'UNRELEASED'" /></td>
              <td class="text-no-wrap text-medium-emphasis">{{ formatDate(a.created_at) }}</td>
              <td class="text-right text-no-wrap">
                <v-tooltip text="Lihat detail">
                  <template #activator="{ props: tip }">
                    <v-btn
                      v-bind="tip"
                      size="small"
                      variant="text"
                      color="primary"
                      icon="mdi-eye-outline"
                      :aria-label="`Lihat detail ${a.title}`"
                      @click="router.push(`/admin/assessments/${a.id}`)"
                    />
                  </template>
                </v-tooltip>
                <v-tooltip text="Ubah">
                  <template #activator="{ props: tip }">
                    <v-btn
                      v-bind="tip"
                      size="small"
                      variant="text"
                      icon="mdi-pencil-outline"
                      :aria-label="`Ubah ${a.title}`"
                      @click="router.push(`/admin/assessments/${a.id}/edit`)"
                    />
                  </template>
                </v-tooltip>
                <v-tooltip :text="isReleased(a.is_released) ? 'Batalkan terbit' : 'Terbitkan'">
                  <template #activator="{ props: tip }">
                    <v-btn
                      v-bind="tip"
                      size="small"
                      variant="text"
                      :loading="togglingId === a.id"
                      :icon="isReleased(a.is_released) ? 'mdi-publish-off' : 'mdi-publish'"
                      :color="isReleased(a.is_released) ? 'warning' : 'success'"
                      :aria-label="`${isReleased(a.is_released) ? 'Batalkan terbit' : 'Terbitkan'} ${a.title}`"
                      @click="askToggleRelease(a)"
                    />
                  </template>
                </v-tooltip>
              </td>
            </tr>
          </tbody>
        </v-table>

        <div v-if="pagination.totalPages > 1" class="d-flex justify-center py-4">
          <v-pagination
            :model-value="pagination.page"
            :length="pagination.totalPages"
            :total-visible="7"
            @update:model-value="load"
          />
        </div>
      </v-card>
    </StatePanel>

    <ConfirmDialog
      v-model="releaseConfirmOpen"
      :title="releaseTargetIsReleased ? 'Batalkan terbit paket soal?' : 'Terbitkan paket soal?'"
      :message="releaseConfirmMessage"
      :confirm-text="releaseTargetIsReleased ? 'Batalkan terbit' : 'Terbitkan'"
      :confirm-color="releaseTargetIsReleased ? 'warning' : 'success'"
      :loading="togglingId !== null"
      @confirm="confirmToggleRelease"
    />
  </div>
</template>

<style scoped>
/* Keep long titles readable; the table scrolls sideways on narrow screens. */
.assessments-list__title {
  min-width: 220px;
}
</style>
