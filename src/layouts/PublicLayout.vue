<script setup>
// Public layout: floating pill top bar with brand + auth links, content
// outlet, footer. On the landing page the bar and footer also link to page
// sections. Copy follows docs/ref/landing-page-ref.html.
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { LANDING_SECTIONS, scrollToSection, useLandingCtas } from '../composables/useLandingNav'
import AppBrand from '../components/AppBrand.vue'

const authStore = useAuthStore()
const { isAuthenticated, homeRoute } = storeToRefs(authStore)
const { freeRoute, premiumRoute } = useLandingCtas()
const route = useRoute()

const onLanding = computed(() => route.name === 'landing')
const footerSections = LANDING_SECTIONS.filter((s) => s.footerLabel)
const year = new Date().getFullYear()
</script>

<template>
  <v-app>
    <v-app-bar color="background" height="84">
      <div class="app-content px-3 px-sm-4">
        <div class="public-bar d-flex align-center ga-2 bg-surface rounded-pill ps-3 pe-2 ps-sm-5 py-2">
          <RouterLink to="/" class="text-decoration-none" aria-label="JurusCPNS, halaman utama">
            <AppBrand />
          </RouterLink>

          <v-spacer />
          <nav v-if="onLanding" class="d-none d-md-flex align-center ga-1" aria-label="Bagian halaman">
            <v-btn
              v-for="s in LANDING_SECTIONS"
              :key="s.id"
              variant="text"
              class="text-title-small"
              @click="scrollToSection(s.id)"
            >
              {{ s.label }}
            </v-btn>
          </nav>
          <v-spacer />

          <template v-if="isAuthenticated">
            <v-btn :to="homeRoute" :active="false" color="primary" variant="flat">Buka dasbor</v-btn>
          </template>
          <template v-else>
            <v-btn to="/login" :active="false" variant="text">Masuk</v-btn>
            <v-btn to="/signup" :active="false" color="primary" variant="flat">Coba Gratis</v-btn>
          </template>
        </div>
      </div>
    </v-app-bar>

    <v-main>
      <RouterView />
    </v-main>

    <v-footer color="transparent" class="public-footer d-block pt-12 pb-8">
      <div class="app-content px-4">
        <v-row class="pb-8">
          <v-col cols="12" md="5">
            <AppBrand :height="44" />
            <p class="text-body-medium text-medium-emphasis mt-4 mb-0 public-footer__about">
              Platform Try Out CPNS & Latihan Soal CPNS berbasis simulasi CAT BKN dengan soal HOTS terbaru 2026
              yang dapat diakses 24/7.
            </p>
          </v-col>

          <v-col v-if="onLanding" cols="12" sm="6" md="3">
            <h2 class="text-title-small mb-3">Navigasi</h2>
            <ul class="public-footer__links">
              <li v-for="s in footerSections" :key="s.id">
                <button type="button" class="public-footer__link text-body-medium" @click="scrollToSection(s.id)">
                  {{ s.footerLabel }}
                </button>
              </li>
            </ul>
          </v-col>

          <v-col cols="12" sm="6" md="4" :offset-md="onLanding ? 0 : 3">
            <h2 class="text-title-small mb-3">Mulai Latihan Sekarang</h2>
            <p class="text-body-medium text-medium-emphasis mb-4">
              Sudah punya akun di aplikasi try out JurusCPNS atau ingin mulai mencoba sekarang?
            </p>
            <div class="d-flex flex-wrap ga-2">
              <v-btn :to="freeRoute" :active="false" color="primary" variant="flat">Coba Gratis</v-btn>
              <v-btn :to="premiumRoute" :active="false" color="primary" variant="outlined">Paket Premium</v-btn>
            </div>
          </v-col>
        </v-row>

        <div class="public-footer__bottom d-flex flex-column flex-sm-row justify-space-between ga-2 pt-6">
          <p class="text-body-small text-medium-emphasis mb-0">&copy; {{ year }} JurusCPNS. Seluruh hak cipta dilindungi.</p>
          <p class="text-body-small text-medium-emphasis mb-0">Try Out CPNS & Latihan Soal CAT Berbasis BKN</p>
        </div>
      </div>
    </v-footer>
  </v-app>
</template>

<style scoped>
.public-bar {
  min-height: 60px;
  border: 1px solid rgb(var(--app-line));
  box-shadow: var(--app-shadow-card);
}

.public-footer {
  border-top: 1px solid rgb(var(--app-line));
}

.public-footer__about {
  max-width: 40ch;
}

.public-footer__links {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 8px;
}

.public-footer__link {
  padding: 0;
  border: 0;
  background: none;
  color: rgb(var(--app-navy) / 0.72);
  cursor: pointer;
  text-align: start;
}

.public-footer__link:hover {
  color: rgb(var(--v-theme-primary));
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.public-footer__bottom {
  border-top: 1px solid rgb(var(--app-line));
}
</style>
