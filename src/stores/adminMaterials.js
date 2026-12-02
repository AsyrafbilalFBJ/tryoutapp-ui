// Admin materials store: filterable, sortable list, upload, detail, metadata
// edit, delete, and release/unrelease. Filters and sort live here so they
// survive a trip to the detail page and apply to every reload.
import { defineStore } from 'pinia'
import adminService from '../services/adminService'
import { defaultSort, nextSort, sortParams } from '../lib/listSort'

/** @typedef {import('../types/api').Material} Material */
/** @typedef {import('../types/api').MaterialFilters} MaterialFilters */

/** Id of the newest list request; older responses are dropped. */
let latestRequest = 0

/** @returns {MaterialFilters} */
function emptyFilters() {
  return { type: null, access_type: null, status: null, q: null }
}

export const useAdminMaterialsStore = defineStore('adminMaterials', {
  state: () => ({
    /** @type {Material[]} */
    items: [],
    /** @type {import('../types/api').Pagination} */
    pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
    /** @type {MaterialFilters} */
    filters: emptyFilters(),
    /** @type {import('../types/api').SortState} */
    sort: defaultSort(),
    loading: false,
    uploading: false,
    saving: false,
    error: ''
  }),

  actions: {
    /**
     * Loads one page with the current filters and sort.
     * @param {import('../types/api').PageQuery} [query]
     */
    async fetchList({ page = 1, limit = 20 } = {}) {
      const request = ++latestRequest
      this.loading = true
      this.error = ''
      try {
        const data = await adminService.listMaterials({ page, limit, ...this.filters, ...sortParams(this.sort) })
        if (request !== latestRequest) return
        this.items = data.items || []
        this.pagination = data.pagination || this.pagination
      } catch (error) {
        if (request === latestRequest) this.error = error.message
      } finally {
        if (request === latestRequest) this.loading = false
      }
    },

    /**
     * Merges `patch` into the filters and reloads from page 1.
     * @param {Partial<MaterialFilters>} patch
     */
    async applyFilters(patch) {
      this.filters = { ...this.filters, ...patch }
      await this.fetchList({ page: 1, limit: this.pagination.limit })
    },

    /**
     * Advances the sort cycle of `key` and reloads from page 1.
     * @param {string} key - Backend `sort_by` key
     */
    async applySort(key) {
      this.sort = nextSort(this.sort, key)
      await this.fetchList({ page: 1, limit: this.pagination.limit })
    },

    /** Clears filters and sort. */
    async resetFilters() {
      this.filters = emptyFilters()
      this.sort = defaultSort()
      await this.fetchList({ page: 1, limit: this.pagination.limit })
    },

    /**
     * Uploads a material and reloads page 1 so it appears at the top.
     * @param {Parameters<typeof adminService.uploadMaterial>[0]} payload
     * @returns {Promise<Material>}
     */
    async upload(payload) {
      this.uploading = true
      try {
        const created = await adminService.uploadMaterial(payload)
        await this.fetchList({ page: 1, limit: this.pagination.limit })
        return created
      } finally {
        this.uploading = false
      }
    },

    /**
     * @param {number|string} id
     * @returns {Promise<Material>}
     */
    async fetchDetail(id) {
      return adminService.getMaterial(id)
    },

    /**
     * Saves metadata and the PDF, then patches the matching list row in place
     * from the server response. Only columns the list row already has are
     * copied, so the `File` object and detail-only fields stay out of the list.
     * @param {number|string} id
     * @param {Parameters<typeof adminService.updateMaterial>[1]} payload
     * @returns {Promise<Material>}
     */
    async update(id, payload) {
      this.saving = true
      try {
        const updated = await adminService.updateMaterial(id, payload)
        const row = this.items.find((m) => String(m.id) === String(id))
        if (row) {
          for (const key of Object.keys(row)) {
            if (key in updated) row[key] = updated[key]
          }
        }
        return updated
      } finally {
        this.saving = false
      }
    },

    /**
     * @param {number|string} id
     * @returns {Promise<string>} A fresh signed URL
     */
    async refreshFileUrl(id) {
      const data = await adminService.getMaterialFileUrl(id)
      return data.url
    },

    /**
     * @param {number|string} id
     * @param {boolean} released
     */
    async setReleased(id, released) {
      await adminService.setMaterialReleased(id, released)
      const row = this.items.find((m) => String(m.id) === String(id))
      if (row) row.is_released = released ? 1 : 0
    },

    /** @param {number|string} id */
    async remove(id) {
      await adminService.deleteMaterial(id)
      await this.fetchList({ page: this.pagination.page, limit: this.pagination.limit })
    }
  }
})
