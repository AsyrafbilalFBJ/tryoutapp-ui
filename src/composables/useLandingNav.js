import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '../stores/auth'

/**
 * A landing page section reachable from the navbar and footer.
 * @typedef {Object} LandingSection
 * @property {string} id - Element id of the section
 * @property {string} label - Navbar label
 * @property {string} [footerLabel] - Footer link label; sections without one are not linked in the footer
 */

/** @type {LandingSection[]} */
export const LANDING_SECTIONS = [
  { id: 'fitur', label: 'Fitur', footerLabel: 'Fitur & Keunggulan' },
  { id: 'alur', label: 'Alur belajar' },
  { id: 'paket-akses', label: 'Paket Akses', footerLabel: 'Coba Gratis & Premium' },
  { id: 'komunitas', label: 'Komunitas', footerLabel: 'Komunitas Telegram' }
]

/**
 * Scrolls to a landing section. Uses JS scrolling instead of a hash link so
 * the router (which resets scroll on navigation) is not involved, and jumps
 * without animation when the visitor prefers reduced motion.
 * @param {string} id - Element id of the section
 * @returns {void}
 */
export function scrollToSection(id) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}

/**
 * @typedef {Object} LandingCtas
 * @property {import('vue').Ref<boolean>} isAuthenticated - Whether someone is logged in
 * @property {import('vue').ComputedRef<string>} freeRoute - "Coba Gratis" target: signup for guests, own home otherwise
 * @property {import('vue').ComputedRef<string>} premiumRoute - "Paket Premium" target: signup for guests, subscription page for learners
 */

/**
 * Targets for the landing page calls to action. Guests start at signup;
 * logged-in learners go to their dashboard or the subscription page, and
 * admins go to their own home.
 * @returns {LandingCtas}
 */
export function useLandingCtas() {
  const authStore = useAuthStore()
  const { isAuthenticated, isUser, homeRoute } = storeToRefs(authStore)

  const freeRoute = computed(() => (isAuthenticated.value ? homeRoute.value : '/signup'))
  const premiumRoute = computed(() => {
    if (!isAuthenticated.value) return '/signup'
    return isUser.value ? '/app/subscription' : homeRoute.value
  })

  return { isAuthenticated, freeRoute, premiumRoute }
}
