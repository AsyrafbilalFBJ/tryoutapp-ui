// Token storage adapter.
//
// Project decision: the access token is kept in localStorage so every tab of
// the same browser shares one login. Logging in or out in one tab reaches the
// other tabs through the browser's `storage` event (see onTokenChange).
//
// localStorage outlives the browser session, so the token must not live
// forever: the backend issues JWTs that expire (JWT_EXPIRES_IN, default 7
// days) and sends a renewed token in the X-Renewed-Token header while the
// session is in use (see lib/api.js). An idle session expires; an active one
// does not. Never store passwords or other sensitive form values here.

const TOKEN_KEY = 'tryout.accessToken'

/** @returns {Storage|null} localStorage, or null when the browser blocks it */
function safeStorage() {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

/**
 * The token used to live in sessionStorage. Move a token left there by an
 * earlier version into localStorage once, so a tab that was logged in before
 * the upgrade stays logged in.
 */
function migrateFromSessionStorage() {
  try {
    const legacy = window.sessionStorage.getItem(TOKEN_KEY)
    if (!legacy) return
    window.sessionStorage.removeItem(TOKEN_KEY)
    const storage = safeStorage()
    if (storage && !storage.getItem(TOKEN_KEY)) storage.setItem(TOKEN_KEY, legacy)
  } catch {
    /* storage blocked: nothing to migrate */
  }
}
migrateFromSessionStorage()

/** @returns {string|null} The stored access token, or null */
export function getToken() {
  const storage = safeStorage()
  if (!storage) return null
  try {
    return storage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

/**
 * Stores the token, or removes it when `token` is empty. Write failures are
 * ignored.
 * @param {string|null|undefined} token
 */
export function setToken(token) {
  const storage = safeStorage()
  if (!storage) return
  try {
    if (token) storage.setItem(TOKEN_KEY, token)
    else storage.removeItem(TOKEN_KEY)
  } catch {
    /* ignore storage write failures */
  }
}

export function clearToken() {
  setToken(null)
}

/**
 * Calls `handler` with the current token whenever ANOTHER tab changes it
 * (login, logout, renewal, or account switch). The browser does not fire the
 * `storage` event in the tab that made the change, so a tab never reacts to
 * its own writes.
 * @param {(token: string|null) => void} handler
 * @returns {() => void} Unsubscribe function
 */
export function onTokenChange(handler) {
  /** @param {StorageEvent} event */
  const listener = (event) => {
    // key === null means localStorage.clear() was called.
    if (event.storageArea !== safeStorage()) return
    if (event.key !== TOKEN_KEY && event.key !== null) return
    handler(getToken())
  }
  window.addEventListener('storage', listener)
  return () => window.removeEventListener('storage', listener)
}

/**
 * Reads the claims of a JWT WITHOUT verifying it. Only for client-side hints
 * (e.g. "is this the same account?"); the backend verifies every request.
 * @param {string|null|undefined} token
 * @returns {{ userId?: number, role?: string, exp?: number }|null} Null when the token is not a readable JWT
 */
export function peekTokenClaims(token) {
  if (!token) return null
  const part = token.split('.')[1]
  if (!part) return null
  try {
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=')
    const claims = JSON.parse(atob(base64))
    return claims && typeof claims === 'object' ? claims : null
  } catch {
    return null
  }
}
