// Admin assessments store (filterable, sortable list, detail, create, update,
// release/unrelease). Filters and sort live here so they survive a trip to the
// detail page. Question-package operations go through adminService directly
// from the builder page since they are one-shot flows that do not need shared
// state.
import { defineStore } from 'pinia'
import adminService from '../services/adminService'
import { defaultSort, nextSort, sortParams } from '../lib/listSort'

/** @typedef {import('../types/api').AssessmentFilters} AssessmentFilters */

/** Id of the newest list request; older responses are dropped. */
let latestRequest = 0

/** @returns {AssessmentFilters} */
function emptyFilters() {
  return { type: null, access_type: null, status: null, q: null }
}

/**
 * Fields shared by the admin list row and the admin detail response.
 * @typedef {Omit<import('../types/api').AssessmentDetail, 'question_count'> & {
 *   is_released: number|boolean,
 *   created_at: string,
 *   updated_at: string
 * }} AdminAssessmentBase
 */

/**
 * @typedef {AdminAssessmentBase & {
 *   question_package_id: number|null,
 *   question_count: number
 * }} AdminAssessmentRow
 */

/**
 * @typedef {AdminAssessmentBase & {
 *   question_package: { id: number, created_at: string, question_count: number }|null
 * }} AdminAssessmentDetail
 */

export const useAdminAssessmentsStore = defineStore('adminAssessments', {
  state: () => ({
    /** @type {AdminAssessmentRow[]} */
    items: [],
    /** @type {import('../types/api').Pagination} */
    pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
    /** @type {AssessmentFilters} */
    filters: emptyFilters(),
    /** @type {import('../types/api').SortState} */
    sort: defaultSort(),
    loading: false,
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
        const data = await adminService.listAssessments({ page, limit, ...this.filters, ...sortParams(this.sort) })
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
     * @param {Partial<AssessmentFilters>} patch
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
     * @param {number|string} id
     * @returns {Promise<AdminAssessmentDetail>}
     */
    async fetchDetail(id) {
      return adminService.getAssessment(id)
    },

    /**
     * @param {Record<string, unknown>} payload
     * @returns {Promise<AdminAssessmentDetail>} The created assessment
     */
    async create(payload) {
      this.saving = true
      try {
        return await adminService.createAssessment(payload)
      } finally {
        this.saving = false
      }
    },

    /**
     * @param {number|string} id
     * @param {Record<string, unknown>} payload - Only the fields to change
     * @returns {Promise<AdminAssessmentDetail>} The updated assessment
     */
    async update(id, payload) {
      this.saving = true
      try {
        return await adminService.updateAssessment(id, payload)
      } finally {
        this.saving = false
      }
    },

    /**
     * Releases or unreleases an assessment and patches the matching list row.
     * @param {number|string} id
     * @param {boolean} released
     */
    async setReleased(id, released) {
      await adminService.setAssessmentReleased(id, released)
      const row = this.items.find((a) => String(a.id) === String(id))
      if (row) row.is_released = released ? 1 : 0
    }
  }
})
