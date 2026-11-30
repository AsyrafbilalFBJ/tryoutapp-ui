// Admin feedback store: paginated, filterable, sortable list of learner feedback.
import { defineStore } from 'pinia'
import adminService from '../services/adminService'
import { defaultSort, nextSort, sortParams } from '../lib/listSort'

/** @typedef {import('../types/api').FeedbackEntry} FeedbackEntry */
/** @typedef {import('../types/api').FeedbackFilters} FeedbackFilters */

/** Id of the newest list request; older responses are dropped. */
let latestRequest = 0

/** @returns {FeedbackFilters} */
function emptyFilters() {
  return { assessment_id: null, assessment_type: null, rating: null, difficulty: null }
}

export const useAdminFeedbackStore = defineStore('adminFeedback', {
  state: () => ({
    /** @type {FeedbackEntry[]} */
    items: [],
    /** @type {import('../types/api').Pagination} */
    pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
    /** @type {{ total: number, average_rating: number|null }} */
    summary: { total: 0, average_rating: null },
    /** @type {FeedbackFilters} */
    filters: emptyFilters(),
    /** @type {import('../types/api').SortState} */
    sort: defaultSort(),
    loading: false,
    error: ''
  }),

  actions: {
    /** @param {number} [page=1] */
    async fetchList(page = 1) {
      const request = ++latestRequest
      this.loading = true
      this.error = ''
      try {
        const data = await adminService.listFeedback({
          page,
          limit: this.pagination.limit,
          ...this.filters,
          ...sortParams(this.sort)
        })
        if (request !== latestRequest) return
        this.items = data.items || []
        this.pagination = data.pagination || this.pagination
        this.summary = data.summary || this.summary
      } catch (error) {
        if (request === latestRequest) this.error = error.message
      } finally {
        if (request === latestRequest) this.loading = false
      }
    },

    /**
     * Merges `patch` into the filters and reloads from page 1.
     * @param {Partial<FeedbackFilters>} patch
     */
    async applyFilters(patch) {
      this.filters = { ...this.filters, ...patch }
      await this.fetchList(1)
    },

    /**
     * Advances the sort cycle of `key` and reloads from page 1.
     * @param {string} key - Backend `sort_by` key
     */
    async applySort(key) {
      this.sort = nextSort(this.sort, key)
      await this.fetchList(1)
    },

    /** Clears filters and sort. */
    async resetFilters() {
      this.filters = emptyFilters()
      this.sort = defaultSort()
      await this.fetchList(1)
    }
  }
})
