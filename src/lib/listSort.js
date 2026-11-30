// Sort state helpers shared by the admin list stores. Clicking a column header
// cycles: ascending -> descending -> backend default (newest first).

/** @typedef {import('../types/api').SortState} SortState */

/** @returns {SortState} The backend default order */
export function defaultSort() {
  return { by: null, dir: null }
}

/**
 * @param {SortState} current
 * @param {string} key - Column the user clicked
 * @returns {SortState}
 */
export function nextSort(current, key) {
  if (current.by !== key) return { by: key, dir: 'asc' }
  if (current.dir === 'asc') return { by: key, dir: 'desc' }
  return defaultSort()
}

/**
 * @param {SortState} sort
 * @returns {import('../types/api').ListSortQuery} Empty for the default order
 */
export function sortParams(sort) {
  return sort.by && sort.dir ? { sort_by: sort.by, sort_dir: sort.dir } : {}
}
