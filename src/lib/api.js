// Single shared Axios instance for the whole app.
//
// Base URL: VITE_API_ORIGIN is the API origin only (e.g. http://localhost:3000).
// The backend registers every route under /api (api/src/app.js), so we append
// "/api" exactly once here and all service modules use prefix-less paths such as
// "/auth/login" and "/users/me". This prevents the "/api" double-prefix bug.

import axios from 'axios'
import { getToken, setToken, clearToken } from './tokenStorage'
import { toApiError } from './apiError'

/** Response header carrying a fresh access token (sliding renewal). */
const RENEWED_TOKEN_HEADER = 'x-renewed-token'

const DEFAULT_ORIGIN = 'http://localhost:3000'
const TIMEOUT_MS = 15000 // project convention: 15s

/** @returns {string} The API origin with a single "/api" suffix */
function resolveBaseUrl() {
  const origin = (import.meta.env.VITE_API_ORIGIN || DEFAULT_ORIGIN).trim()
  return `${origin.replace(/\/+$/, '')}/api`
}

// Lightweight event bus so the auth store/router can react to an invalid session
// without creating a circular import between the Axios layer and the store.
/** @type {Set<() => void>} */
const listeners = new Set()

/**
 * Registers a handler that runs when a request fails with 401 while a token
 * is stored.
 * @param {() => void} handler
 * @returns {() => boolean} Unsubscribe function
 */
export function onInvalidSession(handler) {
  listeners.add(handler)
  return () => listeners.delete(handler)
}

/** Calls every invalid-session handler; a throwing handler does not stop the rest. */
function emitInvalidSession() {
  for (const handler of listeners) {
    try {
      handler()
    } catch {
      /* ignore listener errors */
    }
  }
}

const http = axios.create({
  baseURL: resolveBaseUrl(),
  timeout: TIMEOUT_MS,
  headers: { Accept: 'application/json' }
})

// Request interceptor: attach bearer token and content type.
http.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }

  // Let the browser set the multipart boundary for FormData uploads.
  if (config.data instanceof FormData) {
    if (config.headers) delete config.headers['Content-Type']
  } else if (config.data !== undefined && config.data !== null) {
    config.headers = config.headers || {}
    if (!config.headers['Content-Type']) {
      config.headers['Content-Type'] = 'application/json'
    }
  }

  return config
})

/**
 * True when the request was sent with the token that is stored right now.
 * Tabs share the token, so by the time a response arrives another tab may
 * have logged out or logged in as someone else; such a stale response must
 * not overwrite or clear the current session.
 * @param {import('axios').InternalAxiosRequestConfig|undefined} config
 * @returns {boolean}
 */
function sentWithCurrentToken(config) {
  const current = getToken()
  if (!current || !config || !config.headers) return false
  const sent = typeof config.headers.get === 'function' ? config.headers.get('Authorization') : config.headers.Authorization
  return sent === `Bearer ${current}`
}

/**
 * Stores a renewed token from the response, if any. Every tab picks it up
 * through the shared storage.
 * @param {import('axios').AxiosResponse|undefined} response
 */
function applyRenewedToken(response) {
  if (!response || !response.headers) return
  const headers = /** @type {any} */ (response.headers)
  const renewed = typeof headers.get === 'function' ? headers.get(RENEWED_TOKEN_HEADER) : headers[RENEWED_TOKEN_HEADER]
  if (typeof renewed === 'string' && renewed && sentWithCurrentToken(response.config)) setToken(renewed)
}

// Response interceptor: apply renewed tokens, normalize errors, and surface
// invalid sessions.
http.interceptors.response.use(
  (response) => {
    applyRenewedToken(response)
    return response
  },
  (error) => {
    const response = error && error.response
    const status = response && response.status
    if (status === 401) {
      // Only end the session when the rejected token is still the stored one.
      if (sentWithCurrentToken(response.config)) {
        clearToken()
        emitInvalidSession()
      }
    } else {
      // A 403/404/409 on an authenticated route still carries a valid renewal.
      applyRenewedToken(response)
    }
    return Promise.reject(toApiError(error))
  }
)

/**
 * Unwraps the backend { success, data } envelope. Success/message-only
 * responses (logout, password actions) return the whole payload.
 * @param {import('axios').AxiosResponse} response
 * @returns {any} `data` from the envelope, or the full payload when there is none
 */
export function getEnvelopeData(response) {
  const payload = response && response.data
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return payload.data
  }
  return payload
}

export default http
