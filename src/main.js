import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { vuetify } from './plugins/vuetify'
import { onInvalidSession } from './lib/api'
import { onTokenChange } from './lib/tokenStorage'
import { useAuthStore } from './stores/auth'
import { useProfileStore } from './stores/profile'
import { useSubscriptionStore } from './stores/subscription'
import { useUiStore } from './stores/ui'

import './style.css'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)
app.use(vuetify)

/** Clears account data held by stores other than auth. */
function resetAccountStores() {
  useProfileStore().reset()
  useSubscriptionStore().$reset()
}

/**
 * Sends a protected route to login, keeping where the learner was so they
 * return there after logging in again.
 * @returns {boolean} True when a redirect was started
 */
function redirectToLoginIfProtected() {
  const current = router.currentRoute.value
  if (!current.matched.some((r) => r.meta.requiresAuth)) return false
  router.replace({ path: '/login', query: { redirect: current.fullPath } })
  return true
}

// Bridge the Axios invalid-session signal (401 with the stored token) to app
// state: clear auth, profile, and subscription, and send a protected route to
// login. The attempt store is deliberately kept: answers that failed to save
// are sent again when the learner returns to the attempt after logging in.
onInvalidSession(() => {
  useAuthStore().handleInvalidSession()
  resetAccountStores()
  if (redirectToLoginIfProtected()) {
    useUiStore().notify('Sesi kamu sudah berakhir. Masuk lagi untuk melanjutkan.', 'info', 6000)
  }
})

// Follow login, logout, and renewals made in other tabs of this browser.
onTokenChange(async (token) => {
  const authStore = useAuthStore()
  const result = authStore.syncFromStorage(token)
  if (result === 'unchanged' || result === 'renewed') return

  resetAccountStores()

  if (result === 'logged-out') {
    redirectToLoginIfProtected()
    return
  }

  try {
    await authStore.fetchCurrentUser()
  } catch {
    // A 401 here goes through onInvalidSession; other errors leave the
    // profile to be loaded on the next navigation.
    return
  }

  if (result === 'switched') {
    // Another account now owns this browser. Reload at its home page so no
    // page keeps data from the previous account in component state.
    window.location.replace(router.resolve(authStore.homeRoute).href)
    return
  }

  // logged-in: leave login/signup pages; public pages stay where they are.
  if (router.currentRoute.value.matched.some((r) => r.meta.guestOnly)) {
    router.replace(authStore.homeRoute)
  }
})

app.mount('#app')
