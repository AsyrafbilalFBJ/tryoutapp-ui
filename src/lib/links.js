// External links configured per deployment through Vite env. Vite inlines
// VITE_* values at build time, so changing them needs a rebuild.

const TELEGRAM_FALLBACK = 'https://t.me/'

/**
 * Invite link to the JurusCPNS Telegram community (VITE_TELEGRAM_URL).
 * Falls back to the Telegram home page when the variable is empty.
 * @type {string}
 */
export const TELEGRAM_URL = (import.meta.env.VITE_TELEGRAM_URL || '').trim() || TELEGRAM_FALLBACK
