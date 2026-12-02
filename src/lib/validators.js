// Reusable vee-validate rule functions. Mirror backend constraints
// (api/src/validators/authValidators.js, userValidators.js) so the client gives
// immediate feedback; the server remains authoritative.

/**
 * A validation rule: returns true when valid, otherwise the error message.
 * @typedef {(value: any) => true|string} Rule
 */

/**
 * @param {string} [label='This field'] - Field name used in the message
 * @returns {Rule}
 */
export function required(label = 'This field') {
  return (value) => {
    if (value === undefined || value === null || String(value).trim() === '') {
      return `${label} is required`
    }
    return true
  }
}

/**
 * @param {any} value
 * @returns {true|string}
 */
export function email(value) {
  if (!value) return 'Email is required'
  // Simple, permissive email shape check; backend normalizes/validates.
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim())
  return ok || 'Enter a valid email address'
}

/**
 * Fails on an empty value as well as a short one.
 * @param {number} n - Minimum length
 * @param {string} [label='This field']
 * @returns {Rule}
 */
export function minLength(n, label = 'This field') {
  return (value) => {
    if (!value) return `${label} is required`
    return String(value).length >= n || `${label} must be at least ${n} characters`
  }
}

/**
 * An empty value passes.
 * @param {number} n - Maximum length
 * @param {string} [label='This field']
 * @returns {Rule}
 */
export function maxLength(n, label = 'This field') {
  return (value) => {
    if (!value) return true
    return String(value).length <= n || `${label} must be at most ${n} characters`
  }
}

// Backend password minimum is 8 characters.
/** @type {Rule} */
export const password = minLength(8, 'Password')

/**
 * Passes when the value strictly equals the current value from `getter`.
 * @param {() => unknown} getter - Reads the value to compare against, e.g. the password field
 * @param {string} [message='Values do not match']
 * @returns {Rule}
 */
export function matches(getter, message = 'Values do not match') {
  return (value) => value === getter() || message
}

/**
 * Composes multiple rules; returns the first failure message.
 * @param {...Rule} rules
 * @returns {Rule}
 */
export function compose(...rules) {
  return (value) => {
    for (const rule of rules) {
      const result = rule(value)
      if (result !== true) return result
    }
    return true
  }
}

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/
const YOUTUBE_WATCH_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com']
const YOUTUBE_SHORT_HOSTS = ['youtu.be', 'www.youtu.be']
const YOUTUBE_PATH_PREFIXES = ['embed', 'shorts', 'live', 'v']

/**
 * True when `value` looks like a YouTube video link. Mirrors
 * api/src/utils/youtube.js so the form can warn early; the backend decides.
 * @param {string} value
 * @returns {boolean}
 */
export function isYoutubeUrl(value) {
  const raw = String(value || '').trim()
  if (!raw || raw.length > 255) return false
  let url
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`)
  } catch {
    return false
  }
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.port) return false
  const host = url.hostname.toLowerCase()
  const segments = url.pathname.split('/').filter(Boolean)
  let id = null
  if (YOUTUBE_SHORT_HOSTS.includes(host)) id = segments[0]
  else if (YOUTUBE_WATCH_HOSTS.includes(host)) {
    if (segments[0] === 'watch' && segments.length === 1) id = url.searchParams.get('v')
    else if (YOUTUBE_PATH_PREFIXES.includes(segments[0]) && segments.length >= 2) id = segments[1]
  }
  return Boolean(id && YOUTUBE_ID.test(id))
}

/**
 * Optional YouTube link: an empty value passes.
 * @param {string} [message='Enter a valid YouTube video link']
 * @returns {Rule}
 */
export function youtubeUrl(message = 'Enter a valid YouTube video link') {
  return (value) => {
    if (!value || String(value).trim() === '') return true
    return isYoutubeUrl(value) || message
  }
}
