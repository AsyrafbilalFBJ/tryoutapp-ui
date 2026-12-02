// Storage adapter for "marked for review" questions of an in-progress attempt.
//
// Marks are a learner's private reminder and never reach the backend. They are
// kept in localStorage, one key per attempt, so they survive a page refresh.
// Once an attempt is finalized its key is removed (clearAttemptMarks), so
// storage only holds marks for attempts that are still being worked on.

const KEY_PREFIX = 'tryout.attemptMarks.'

/** @returns {Storage|null} localStorage, or null when the browser blocks it */
function safeStorage() {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

/**
 * @param {number|string} attemptId
 * @returns {string}
 */
function keyOf(attemptId) {
  return `${KEY_PREFIX}${attemptId}`
}

/**
 * Reads the marked question ids of an attempt. Missing or malformed data reads
 * as no marks.
 * @param {number|string} attemptId
 * @returns {number[]}
 */
export function readAttemptMarks(attemptId) {
  const storage = safeStorage()
  if (!storage || attemptId === null || attemptId === undefined) return []
  try {
    const parsed = JSON.parse(storage.getItem(keyOf(attemptId)) || '[]')
    return Array.isArray(parsed) ? parsed.map(Number).filter((id) => Number.isInteger(id) && id > 0) : []
  } catch {
    return []
  }
}

/**
 * Stores the marked question ids of an attempt. An empty list removes the key.
 * Write failures are ignored; marks then last only for this page view.
 * @param {number|string} attemptId
 * @param {number[]} questionIds
 */
export function writeAttemptMarks(attemptId, questionIds) {
  const storage = safeStorage()
  if (!storage || attemptId === null || attemptId === undefined) return
  try {
    if (questionIds.length) storage.setItem(keyOf(attemptId), JSON.stringify(questionIds))
    else storage.removeItem(keyOf(attemptId))
  } catch {
    /* ignore storage write failures */
  }
}

/**
 * Removes the marks of a finalized attempt.
 * @param {number|string} attemptId
 */
export function clearAttemptMarks(attemptId) {
  writeAttemptMarks(attemptId, [])
}
