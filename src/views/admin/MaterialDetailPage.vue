<script setup>
// Admin material detail. GET /admin/materials/:id returns the material, its
// file (or null) with a signed URL (60 seconds), and its YouTube video (or
// null). The video and the PDF are embedded inline; "Reload file" mints a
// fresh PDF URL. "Edit details" updates title, description, type, access
// type, the YouTube link, and the PDF: pick a file to replace (or add) it, or
// mark the current one for removal. After saving, the material must still
// have a PDF or a YouTube link; the backend enforces the same rule.
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAdminMaterialsStore } from '../../stores/adminMaterials'
import { useUiStore } from '../../stores/ui'
import PageHeader from '../../components/PageHeader.vue'
import StatePanel from '../../components/StatePanel.vue'
import StatusChip from '../../components/StatusChip.vue'
import YouTubeEmbed from '../../components/YouTubeEmbed.vue'
import { formatBytes, formatDate, isReleased } from '../../lib/format'
import { ACCESS_TYPE_OPTIONS, SECTION_TYPE_OPTIONS } from '../../lib/options'
import { isYoutubeUrl } from '../../lib/validators'

/** @typedef {import('../../types/api').Material} Material */

/** Same limit as the upload form and the backend (MAX_MATERIAL_SIZE). */
const MAX_PDF_BYTES = 25 * 1024 * 1024

const route = useRoute()
const router = useRouter()
const store = useAdminMaterialsStore()
const uiStore = useUiStore()

/** @type {import('vue').Ref<Material|null>} */
const material = ref(null)
const loading = ref(false)
const error = ref('')

const fileUrl = ref('')
const refreshingFile = ref(false)

const editOpen = ref(false)
const saving = ref(false)
const editForm = ref({ title: '', description: '', type: 'TWK', access_type: 'FREE', video_url: '' })
/** Vuetify's file input may hand back a single File or an array. @type {import('vue').Ref<File|File[]|null>} */
const editFile = ref(null)
/** True when the admin marked the current PDF for removal. */
const removeFile = ref(false)

/** @type {import('vue').ComputedRef<File|null>} */
const pickedFile = computed(() => (Array.isArray(editFile.value) ? editFile.value[0] || null : editFile.value))
/** Whether the material will still have a PDF once the edit is saved. */
const hasFileAfterSave = computed(() => {
  if (pickedFile.value) return true
  if (removeFile.value) return false
  return Boolean(material.value && material.value.file)
})
const fileError = computed(() => {
  const picked = pickedFile.value
  if (!picked) return ''
  if (picked.type !== 'application/pdf') return 'Pilih file berformat PDF.'
  if (picked.size > MAX_PDF_BYTES) return 'Ukuran PDF lebih dari 25 MB. Pilih file yang lebih kecil.'
  return ''
})
const titleError = computed(() => {
  const title = editForm.value.title.trim()
  if (!title) return 'Masukkan judul materi.'
  if (title.length > 255) return 'Judul maksimal 255 karakter.'
  return ''
})
const videoError = computed(() => {
  const url = (editForm.value.video_url || '').trim()
  if (!url) {
    if (hasFileAfterSave.value) return ''
    return removeFile.value
      ? 'Isi link YouTube untuk menghapus PDF. Materi butuh PDF atau video.'
      : 'Materi ini tidak punya PDF, jadi link YouTube wajib diisi.'
  }
  return isYoutubeUrl(url) ? '' : 'Masukkan link video YouTube yang valid, misalnya https://youtu.be/xxxxxxxxxxx.'
})
const hasEditError = computed(() => Boolean(titleError.value || videoError.value || fileError.value))

/** Marks the current PDF for removal; a picked replacement is dropped. */
function markFileForRemoval() {
  editFile.value = null
  removeFile.value = true
}

/**
 * @param {Material|null} m
 * @returns {boolean}
 */
const isPdf = (m) => Boolean(m && m.file && m.file.mime_type === 'application/pdf')

async function load() {
  loading.value = true
  error.value = ''
  fileUrl.value = ''
  try {
    material.value = await store.fetchDetail(route.params.id)
    if (material.value.file && material.value.file.url) fileUrl.value = material.value.file.url
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

/** Signed URLs expire after 60 seconds; mint a fresh one when the preview goes stale. */
async function reloadFile() {
  refreshingFile.value = true
  try {
    fileUrl.value = await store.refreshFileUrl(route.params.id)
  } catch (e) {
    uiStore.error(e.message)
  } finally {
    refreshingFile.value = false
  }
}

function openEdit() {
  if (!material.value) return
  editForm.value = {
    title: material.value.title,
    description: material.value.description || '',
    type: material.value.type,
    access_type: material.value.access_type,
    video_url: material.value.video ? material.value.video.url : ''
  }
  editFile.value = null
  removeFile.value = false
  editOpen.value = true
}

async function saveEdit() {
  if (hasEditError.value || !material.value) return
  saving.value = true
  try {
    const updated = await store.update(material.value.id, {
      title: editForm.value.title.trim(),
      description: editForm.value.description.trim() || null,
      type: editForm.value.type,
      access_type: editForm.value.access_type,
      video_url: (editForm.value.video_url || '').trim() || null,
      ...(pickedFile.value ? { file: pickedFile.value } : {}),
      ...(removeFile.value ? { remove_file: true } : {})
    })
    material.value = updated
    fileUrl.value = updated.file && updated.file.url ? updated.file.url : ''
    editOpen.value = false
    uiStore.success('Detail materi disimpan.')
  } catch (e) {
    uiStore.error(e.message)
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<template>
  <div>
    <PageHeader title="Detail materi" subtitle="Informasi materi, video YouTube, dan pratinjau file PDF.">
      <template #actions>
        <v-btn v-if="material" variant="tonal" color="primary" prepend-icon="mdi-pencil-outline" @click="openEdit">
          Ubah detail
        </v-btn>
        <v-btn variant="text" prepend-icon="mdi-arrow-left" @click="router.push('/admin/materials')">Kembali</v-btn>
      </template>
    </PageHeader>

    <StatePanel :loading="loading" :error="error" @retry="load">
      <v-card v-if="material" class="pa-5 pa-md-6" max-width="960">
        <div class="d-flex align-start justify-space-between ga-3 mb-2">
          <h2 class="text-title-large text-break material-detail__title">{{ material.title }}</h2>
          <StatusChip :value="isReleased(material.is_released) ? 'RELEASED' : 'UNRELEASED'" />
        </div>

        <p class="text-body-medium text-medium-emphasis mb-4">
          {{ material.description || 'Belum ada deskripsi.' }}
        </p>

        <v-row no-gutters align="center" class="py-3">
          <v-col cols="5" sm="3" class="text-body-medium text-medium-emphasis">Jenis</v-col>
          <v-col cols="7" sm="9"><StatusChip :value="material.type" /></v-col>
        </v-row>
        <v-divider />
        <v-row no-gutters align="center" class="py-3">
          <v-col cols="5" sm="3" class="text-body-medium text-medium-emphasis">Akses</v-col>
          <v-col cols="7" sm="9"><StatusChip :value="material.access_type" /></v-col>
        </v-row>
        <v-divider />
        <v-row no-gutters align="center" class="py-3">
          <v-col cols="5" sm="3" class="text-body-medium text-medium-emphasis">Dibuat</v-col>
          <v-col cols="7" sm="9" class="text-body-medium">{{ formatDate(material.created_at) }}</v-col>
        </v-row>

        <v-divider class="mt-1 mb-5" />

        <section v-if="material.video" aria-labelledby="material-detail-video" class="mb-6">
          <div class="d-flex flex-wrap align-center justify-space-between ga-3 mb-4">
            <div class="d-flex align-center ga-3 material-detail__file">
              <v-avatar color="surface-light" rounded="lg" size="44">
                <v-icon icon="mdi-youtube" color="primary" />
              </v-avatar>
              <div class="material-detail__file">
                <h3 id="material-detail-video" class="text-title-medium">Video</h3>
                <a
                  :href="material.video.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-body-small text-medium-emphasis text-break"
                >{{ material.video.url }}</a>
              </div>
            </div>
          </div>
          <YouTubeEmbed
            :embed-url="material.video.embed_url"
            :watch-url="material.video.url"
            :title="`Video materi ${material.title}`"
          />
        </section>

        <div v-if="material.file" class="d-flex flex-wrap align-center justify-space-between ga-3 mb-4">
          <div class="d-flex align-center ga-3 material-detail__file">
            <v-avatar color="surface-light" rounded="lg" size="44">
              <v-icon icon="mdi-file-pdf-box" color="primary" />
            </v-avatar>
            <div class="material-detail__file">
              <h3 class="text-title-medium">File</h3>
              <div class="d-flex flex-wrap gc-3 text-body-small text-medium-emphasis">
                <span class="text-break">{{ material.file.original_filename }}</span>
                <span>{{ material.file.mime_type }}</span>
                <span>{{ formatBytes(material.file.size) }}</span>
              </div>
            </div>
          </div>
          <v-btn
            variant="text"
            color="primary"
            prepend-icon="mdi-refresh"
            :loading="refreshingFile"
            @click="reloadFile"
          >
            Muat ulang file
          </v-btn>
        </div>

        <template v-if="material.file">
          <div v-if="isPdf(material) && fileUrl" class="pdf-frame border rounded-lg">
            <iframe :src="fileUrl" title="PDF materi" width="100%" height="100%" />
          </div>
          <v-alert v-else-if="isPdf(material)" type="warning" variant="tonal" density="comfortable">
            Tautan pratinjau sudah tidak berlaku. Pilih "Muat ulang file" untuk membuat tautan baru.
          </v-alert>
          <v-alert v-else type="info" variant="tonal" density="comfortable">
            Pratinjau langsung hanya tersedia untuk file PDF.
          </v-alert>
        </template>
        <p v-else-if="!material.video" class="text-body-medium text-medium-emphasis mb-0">Belum ada file atau video.</p>
      </v-card>
    </StatePanel>

    <v-dialog v-model="editOpen" max-width="560" scrollable :persistent="saving">
      <v-card class="pa-3">
        <v-card-title class="text-title-large text-wrap">Ubah detail materi</v-card-title>
        <v-card-text>
          <form novalidate @submit.prevent="saveEdit">
            <section aria-labelledby="material-edit-details">
              <h3 id="material-edit-details" class="text-title-small mb-3">Detail materi</h3>
              <v-text-field
                v-model="editForm.title"
                label="Judul"
                :error-messages="titleError ? [titleError] : []"
                counter="255"
              />
              <v-textarea v-model="editForm.description" label="Deskripsi (opsional)" rows="3" />
            </section>

            <section aria-labelledby="material-edit-settings" class="mt-2">
              <h3 id="material-edit-settings" class="text-title-small mb-3">Pengaturan</h3>
              <v-select
                v-model="editForm.type"
                :items="SECTION_TYPE_OPTIONS"
                label="Jenis"
              />
              <v-select
                v-model="editForm.access_type"
                :items="ACCESS_TYPE_OPTIONS"
                label="Akses"
              />
            </section>

            <section aria-labelledby="material-edit-file" class="mt-2">
              <h3 id="material-edit-file" class="text-title-small mb-3">File PDF</h3>

              <div
                v-if="material && material.file"
                class="d-flex flex-wrap align-center justify-space-between ga-2 pa-3 mb-4 border rounded-lg"
                :class="{ 'material-edit__file--removed': removeFile }"
              >
                <div class="d-flex align-center ga-3 material-detail__file">
                  <v-icon :icon="removeFile ? 'mdi-file-remove-outline' : 'mdi-file-pdf-box'" :color="removeFile ? 'error' : 'primary'" />
                  <div class="material-detail__file">
                    <div class="text-body-medium text-break material-edit__file-name">{{ material.file.original_filename }}</div>
                    <div class="text-body-small text-medium-emphasis" aria-live="polite">
                      <template v-if="removeFile">Akan dihapus dari materi saat disimpan.</template>
                      <template v-else-if="pickedFile">Akan diganti dengan {{ pickedFile.name }}.</template>
                      <template v-else>File saat ini, {{ formatBytes(material.file.size) }}</template>
                    </div>
                  </div>
                </div>
                <v-btn
                  v-if="removeFile"
                  variant="text"
                  size="small"
                  prepend-icon="mdi-undo"
                  :disabled="saving"
                  @click="removeFile = false"
                >
                  Batalkan hapus
                </v-btn>
                <v-btn
                  v-else
                  variant="text"
                  size="small"
                  color="error"
                  prepend-icon="mdi-delete-outline"
                  :disabled="saving"
                  @click="markFileForRemoval"
                >
                  Hapus PDF
                </v-btn>
              </div>

              <v-file-input
                v-if="!removeFile"
                v-model="editFile"
                accept="application/pdf"
                :label="material && material.file ? 'Ganti file PDF (opsional, maks. 25 MB)' : 'Tambah file PDF (opsional, maks. 25 MB)'"
                prepend-icon=""
                prepend-inner-icon="mdi-file-upload-outline"
                :hint="material && material.file ? 'Biarkan kosong jika PDF tidak diganti.' : ''"
                persistent-hint
                :disabled="saving"
                :error-messages="fileError ? [fileError] : []"
                clearable
              />
            </section>

            <section aria-labelledby="material-edit-video" class="mt-2">
              <h3 id="material-edit-video" class="text-title-small mb-3">Video</h3>
              <v-text-field
                v-model="editForm.video_url"
                label="Link YouTube (opsional)"
                type="url"
                prepend-inner-icon="mdi-youtube"
                clearable
                :hint="hasFileAfterSave ? 'Kosongkan untuk menghapus video.' : ''"
                persistent-hint
                :error-messages="videoError ? [videoError] : []"
                @click:clear="editForm.video_url = ''"
              />
            </section>

            <div class="d-flex justify-end ga-2 mt-2">
              <v-btn variant="text" :disabled="saving" @click="editOpen = false">Batal</v-btn>
              <v-btn type="submit" color="primary" variant="flat" :loading="saving" :disabled="hasEditError">
                Simpan perubahan
              </v-btn>
            </div>
          </form>
        </v-card-text>
      </v-card>
    </v-dialog>
  </div>
</template>

<style scoped>
.material-detail__title,
.material-detail__file {
  min-width: 0;
}
.material-edit__file--removed {
  border-style: dashed !important;
}
.material-edit__file--removed .material-edit__file-name {
  text-decoration: line-through;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
.pdf-frame {
  width: 100%;
  height: 80vh;
  min-height: 480px;
  overflow: hidden;
}
.pdf-frame iframe {
  border: 0;
  display: block;
}
</style>
