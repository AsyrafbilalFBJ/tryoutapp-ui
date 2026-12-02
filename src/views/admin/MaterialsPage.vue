<script setup>
// Admin materials: list, upload, release/unrelease, and delete.
// The list filters by section type, access, and release status, searches the
// title (on Enter or the Cari button), and sorts by clicking a column header.
// Filtering and sorting run on the server.
// Upload takes a title, a required section type (TWK/TIU/TKP), an optional
// description, the access type, and the content: a PDF, a YouTube link, or
// both. At least one is required; the backend validates both.
// Release and unrelease ask for confirmation first.
import { computed, onMounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'
import { useForm } from 'vee-validate'
import { useAdminMaterialsStore } from '../../stores/adminMaterials'
import { useUiStore } from '../../stores/ui'
import PageHeader from '../../components/PageHeader.vue'
import StatePanel from '../../components/StatePanel.vue'
import StatusChip from '../../components/StatusChip.vue'
import ConfirmDialog from '../../components/ConfirmDialog.vue'
import SortableTh from '../../components/SortableTh.vue'
import AppTextField from '../../components/form/AppTextField.vue'
import { compose, required, maxLength, youtubeUrl } from '../../lib/validators'
import { formatDate, isReleased } from '../../lib/format'
import { ACCESS_TYPE_OPTIONS, RELEASE_STATUS_OPTIONS, SECTION_TYPE_OPTIONS } from '../../lib/options'

/** @typedef {import('../../types/api').Material} Material */
/** @typedef {import('../../types/api').MaterialFilters} MaterialFilters */
/** @typedef {import('../../types/api').SectionType} SectionType */

const MAX_BYTES = 25 * 1024 * 1024
const MAX_SEARCH_LENGTH = 100

const router = useRouter()
const store = useAdminMaterialsStore()
const uiStore = useUiStore()
const { items, pagination, filters, sort, loading, uploading, error } = storeToRefs(store)

/** Short labels for the filter; the upload form keeps the long ones. */
const sectionFilterOptions = SECTION_TYPE_OPTIONS.map((o) => ({ title: o.value, value: o.value }))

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
 * @param {Exclude<keyof MaterialFilters, 'q'>} key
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

const showUpload = ref(false)
/** @type {import('vue').Ref<File|File[]|null>} */
const file = ref(null)
/** @type {import('vue').Ref<SectionType|null>} */
const sectionType = ref(null)
const accessType = ref('FREE')
const fileError = ref('')
const typeError = ref('')

const { handleSubmit, resetForm, values } = useForm({
  initialValues: { title: '', description: '', video_url: '' }
})
// The "PDF or link" error clears as soon as either one is filled in.
watch(() => values.video_url, () => { fileError.value = '' })

const videoUrlRule = youtubeUrl('Masukkan link video YouTube yang valid, misalnya https://youtu.be/xxxxxxxxxxx.')

/** @param {number} [page=1] */
function load(page = 1) {
  store.fetchList({ page, limit: pagination.value.limit })
}

function openUpload() {
  resetForm()
  file.value = null
  sectionType.value = null
  accessType.value = 'FREE'
  fileError.value = ''
  typeError.value = ''
  showUpload.value = true
}

const onUpload = handleSubmit(async (formValues) => {
  const picked = Array.isArray(file.value) ? file.value[0] : file.value
  const videoUrl = (formValues.video_url || '').trim()
  fileError.value = ''
  typeError.value = sectionType.value ? '' : 'Pilih TWK, TIU, atau TKP.'
  if (!picked && !videoUrl) fileError.value = 'Pilih file PDF atau isi link YouTube.'
  else if (picked && picked.size > MAX_BYTES) fileError.value = 'Ukuran PDF lebih dari 25 MB. Pilih file yang lebih kecil.'
  if (fileError.value || typeError.value) return

  try {
    await store.upload({
      title: formValues.title,
      description: formValues.description,
      type: /** @type {SectionType} */ (sectionType.value),
      access_type: accessType.value,
      file: picked || null,
      video_url: videoUrl || null
    })
    uiStore.success('Materi diunggah.')
    showUpload.value = false
  } catch (e) {
    uiStore.error(e.message)
  }
})

const releaseConfirmOpen = ref(false)
const releasing = ref(false)
/** @type {import('vue').Ref<Material|null>} */
const releaseTarget = ref(null)
/** Release state of the target when the dialog opened, so its text does not flip while closing. */
const releaseTargetIsReleased = ref(false)
const releaseConfirmMessage = computed(() => {
  const title = releaseTarget.value ? releaseTarget.value.title : ''
  return releaseTargetIsReleased.value
    ? `Apakah yakin untuk membatalkan penerbitan materi “${title}”? Pengguna tidak akan bisa membuka materi ini.`
    : `Apakah yakin untuk menerbitkan materi “${title}”? Materi akan langsung terlihat oleh pengguna.`
})

/** @param {Material} item */
function askToggleRelease(item) {
  releaseTarget.value = item
  releaseTargetIsReleased.value = isReleased(item.is_released)
  releaseConfirmOpen.value = true
}

async function confirmToggleRelease() {
  const item = releaseTarget.value
  if (!item || releasing.value) return
  releasing.value = true
  try {
    const next = !releaseTargetIsReleased.value
    await store.setReleased(item.id, next)
    uiStore.success(next ? 'Materi diterbitkan.' : 'Terbit materi dibatalkan.')
  } catch (e) {
    uiStore.error(e.message)
  } finally {
    releasing.value = false
    releaseConfirmOpen.value = false
  }
}

const confirmOpen = ref(false)
const deleting = ref(false)
/** @type {import('vue').Ref<Material|null>} */
const target = ref(null)

/** @param {Material} item */
function askDelete(item) {
  target.value = item
  confirmOpen.value = true
}

async function doDelete() {
  if (!target.value) return
  deleting.value = true
  try {
    await store.remove(target.value.id)
    uiStore.success('Materi dihapus.')
    confirmOpen.value = false
  } catch (e) {
    uiStore.error(e.message)
  } finally {
    deleting.value = false
  }
}

onMounted(() => load(1))
</script>

<template>
  <div>
    <PageHeader title="Materi" subtitle="Materi belajar berupa PDF, video YouTube, atau keduanya. Terbitkan materi agar bisa dilihat pengguna.">
      <template #actions>
        <v-btn color="primary" prepend-icon="mdi-upload" @click="openUpload">Unggah materi</v-btn>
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
            :items="sectionFilterOptions"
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
      :empty-text="hasFilters ? 'Tidak ada materi yang cocok dengan filter ini. Coba ubah atau reset filter.' : 'Belum ada materi. Unggah materi pertama lewat tombol Unggah materi.'"
      empty-icon="mdi-book-off-outline"
      @retry="load(pagination.page)"
    >
      <v-card variant="flat">
        <v-table hover>
          <thead>
            <tr>
              <SortableTh label="Judul" sort-key="title" :sort="sort" :disabled="loading" @sort="store.applySort" />
              <SortableTh label="Jenis" sort-key="type" :sort="sort" :disabled="loading" @sort="store.applySort" />
              <SortableTh label="Akses" sort-key="access_type" :sort="sort" :disabled="loading" @sort="store.applySort" />
              <SortableTh label="Status" sort-key="status" :sort="sort" :disabled="loading" @sort="store.applySort" />
              <SortableTh label="Dibuat" sort-key="created_at" :sort="sort" :disabled="loading" @sort="store.applySort" />
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="m in items" :key="m.id">
              <td class="font-weight-medium">{{ m.title }}</td>
              <td><StatusChip :value="m.type" /></td>
              <td><StatusChip :value="m.access_type" /></td>
              <td class="text-no-wrap"><StatusChip :value="isReleased(m.is_released) ? 'RELEASED' : 'UNRELEASED'" /></td>
              <td class="text-no-wrap">{{ formatDate(m.created_at) }}</td>
              <td class="text-right text-no-wrap">
                <v-tooltip text="Buka materi">
                  <template #activator="{ props: tip }">
                    <v-btn
                      v-bind="tip"
                      size="small"
                      variant="text"
                      color="primary"
                      icon="mdi-eye-outline"
                      aria-label="Buka materi"
                      @click="router.push(`/admin/materials/${m.id}`)"
                    />
                  </template>
                </v-tooltip>
                <v-tooltip :text="isReleased(m.is_released) ? 'Batalkan terbit' : 'Terbitkan'">
                  <template #activator="{ props: tip }">
                    <v-btn
                      v-bind="tip"
                      size="small"
                      variant="text"
                      :loading="releasing && releaseTarget?.id === m.id"
                      :icon="isReleased(m.is_released) ? 'mdi-publish-off' : 'mdi-publish'"
                      :color="isReleased(m.is_released) ? 'warning' : 'success'"
                      :aria-label="`${isReleased(m.is_released) ? 'Batalkan terbit' : 'Terbitkan'} materi ${m.title}`"
                      @click="askToggleRelease(m)"
                    />
                  </template>
                </v-tooltip>
                <v-tooltip text="Hapus materi">
                  <template #activator="{ props: tip }">
                    <v-btn
                      v-bind="tip"
                      size="small"
                      variant="text"
                      color="error"
                      icon="mdi-delete-outline"
                      aria-label="Hapus materi"
                      @click="askDelete(m)"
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

    <v-dialog v-model="showUpload" max-width="560">
      <v-card class="pa-3">
        <v-card-title class="text-title-large text-wrap">Unggah materi</v-card-title>
        <v-card-text>
          <form novalidate @submit.prevent="onUpload">
            <section aria-labelledby="material-upload-details">
              <h3 id="material-upload-details" class="text-title-small mb-3">Detail materi</h3>
              <AppTextField name="title" label="Judul" :rules="compose(required('Title'), maxLength(255, 'Title'))" />
              <AppTextField name="description" label="Deskripsi (opsional)" :rules="maxLength(65535, 'Description')" />
            </section>

            <section aria-labelledby="material-upload-settings" class="mt-2">
              <h3 id="material-upload-settings" class="text-title-small mb-3">Pengaturan</h3>
              <v-select
                v-model="sectionType"
                :items="SECTION_TYPE_OPTIONS"
                label="Jenis"
                :error-messages="typeError ? [typeError] : []"
                @update:model-value="typeError = ''"
              />
              <v-select
                v-model="accessType"
                :items="ACCESS_TYPE_OPTIONS"
                label="Akses"
              />
            </section>

            <section aria-labelledby="material-upload-file" class="mt-2">
              <h3 id="material-upload-file" class="text-title-small mb-1">Isi materi</h3>
              <p class="text-body-small text-medium-emphasis mb-3">Isi minimal salah satu: file PDF atau link YouTube.</p>
              <v-file-input
                v-model="file"
                accept="application/pdf"
                label="File PDF (opsional, maks. 25 MB)"
                prepend-icon=""
                prepend-inner-icon="mdi-file-pdf-box"
                :error-messages="fileError ? [fileError] : []"
                @update:model-value="fileError = ''"
              />
              <AppTextField
                name="video_url"
                label="Link YouTube (opsional)"
                type="url"
                :rules="videoUrlRule"
              />
            </section>

            <div class="d-flex justify-end ga-2 mt-2">
              <v-btn variant="text" :disabled="uploading" @click="showUpload = false">Batal</v-btn>
              <v-btn type="submit" color="primary" variant="flat" prepend-icon="mdi-upload" :loading="uploading">
                Unggah
              </v-btn>
            </div>
          </form>
        </v-card-text>
      </v-card>
    </v-dialog>

    <ConfirmDialog
      v-model="confirmOpen"
      title="Hapus materi?"
      :message="`Materi${target ? ' \u201C' + target.title + '\u201D' : ''} beserta filenya akan dihapus permanen.`"
      confirm-text="Hapus"
      :loading="deleting"
      @confirm="doDelete"
    />

    <ConfirmDialog
      v-model="releaseConfirmOpen"
      :title="releaseTargetIsReleased ? 'Batalkan terbit materi?' : 'Terbitkan materi?'"
      :message="releaseConfirmMessage"
      :confirm-text="releaseTargetIsReleased ? 'Batalkan terbit' : 'Terbitkan'"
      :confirm-color="releaseTargetIsReleased ? 'warning' : 'success'"
      :loading="releasing"
      @confirm="confirmToggleRelease"
    />
  </div>
</template>
