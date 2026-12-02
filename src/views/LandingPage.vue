<script setup>
// Public landing page (FUA4). Copy follows the marketing reference in
// docs/ref/landing-page-ref.html, including its claims (soal count, packages,
// HOTS 2026); keep the two in sync when the copy changes. The "Alur belajar"
// section and the hero illustration are not in the reference and keep their
// own copy. The hero illustration is decorative (no real data).
import { useLandingCtas, scrollToSection } from '../composables/useLandingNav'
import { TELEGRAM_URL } from '../lib/links'

const { isAuthenticated, freeRoute, premiumRoute } = useLandingCtas()

/** Decorative navigator state for the hero illustration (30 bubbles). */
const ANSWERED = new Set([1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 13, 14, 15, 17, 18, 20])
const CURRENT = 21
const heroBubbles = Array.from({ length: 30 }, (_, i) => {
  const n = i + 1
  return { n, filled: ANSWERED.has(n), current: n === CURRENT }
})

const heroPoints = ['Skor Langsung Keluar', 'Grafik Perkembangan Nilai', 'Akses 24/7 Mobile & Desktop']

/**
 * @typedef {Object} Feature
 * @property {string} icon - mdi icon name
 * @property {string} title
 * @property {string} text
 */

/**
 * Order follows the reference. The first two get the large cards; the rest
 * share the grid.
 * @type {Feature[]}
 */
const features = [
  {
    icon: 'mdi-clipboard-check-outline',
    title: '300+ Soal Latihan',
    text: 'Bank soal terkurasi mencakup TWK, TIU, dan TKP untuk mengasah ketepatan dan kecepatan menjawab per topik.'
  },
  {
    icon: 'mdi-timer-outline',
    title: '3 Paket Try Out',
    text: 'Paket simulasi ujian menyeluruh untuk menguji kesiapan mental, manajemen waktu, dan pemenuhan ambang batas.'
  },
  {
    icon: 'mdi-book-open-page-variant-outline',
    title: '10+ Materi Terstruktur',
    text: 'Ringkasan materi inti yang disusun sistematis agar konsep dasar mudah dipahami sebelum berlatih soal.'
  },
  {
    icon: 'mdi-lightning-bolt-outline',
    title: 'Soal HOTS Terbaru 2026',
    text: 'Disusun mengikuti karakter soal penalaran dan analisis tingkat tinggi terbaru sesuai kisi-kisi seleksi 2026.'
  },
  {
    icon: 'mdi-monitor',
    title: 'Simulasi CAT Real BKN',
    text: 'Alur ujian try out dirancang menyerupai aplikasi CAT real di BKN lengkap dengan timer dan navigasi soal.'
  },
  {
    icon: 'mdi-check-circle-outline',
    title: 'Skor Langsung Keluar',
    text: 'Hasil rincian nilai TWK, TIU, TKP, dan total skor langsung tampil otomatis begitu sesi latihan atau try out selesai.'
  },
  {
    icon: 'mdi-chart-line',
    title: 'Grafik Perkembangan Nilai',
    text: 'Pantau tren kenaikan skor antar sesi try out lewat visualisasi grafik untuk mengevaluasi progres belajarmu.'
  },
  {
    icon: 'mdi-clock-outline',
    title: 'Akses 24/7 Di Mana Saja',
    text: 'Belajar fleksibel kapan pun dan di mana pun melalui smartphone, tablet, maupun laptop tanpa batas waktu.'
  }
]
const [leadFeature, secondFeature, ...gridFeatures] = features

/** @type {{ n: number, title: string, text: string }[]} */
const steps = [
  { n: 1, title: 'Baca Materi', text: 'Pahami konsep dasar lewat materi yang disusun per topik.' },
  { n: 2, title: 'Kerjakan Latihan', text: 'Latih pemahaman tanpa batas waktu dan ulangi kapan saja.' },
  { n: 3, title: 'Uji dengan Try Out', text: 'Kerjakan paket soal berwaktu seperti di hari ujian.' },
  { n: 4, title: 'Pelajari dan pantau', text: 'Baca pembahasan tiap soal dan lihat perkembangan skormu.' }
]

/**
 * One benefit line; segments with `strong` render in bold.
 * @typedef {Object} Benefit
 * @property {{ text: string, strong?: boolean }[]} parts
 * @property {boolean} [excluded] - Shown as not included in the plan
 */

/** @type {Benefit[]} */
const freeBenefits = [
  { parts: [{ text: 'Akses sampel ' }, { text: 'latihan soal CPNS', strong: true }, { text: ' terbatas' }] },
  { parts: [{ text: 'Uji coba antarmuka ' }, { text: 'simulasi CAT berbasis BKN', strong: true }] },
  { parts: [{ text: 'Skor langsung keluar', strong: true }, { text: ' setelah pengerjaan' }] },
  { parts: [{ text: 'Akses ke ' }, { text: 'komunitas belajar di Telegram', strong: true }] },
  { parts: [{ text: 'Akses penuh 300+ soal, 3 paket try out & 10+ materi' }], excluded: true }
]

/** @type {Benefit[]} */
const premiumBenefits = [
  { parts: [{ text: '300+ Soal Latihan', strong: true }, { text: ' lengkap untuk TWK, TIU, dan TKP' }] },
  { parts: [{ text: '3 Paket Try Out', strong: true }, { text: ' dengan simulasi CAT berdasarkan aplikasi real di BKN' }] },
  { parts: [{ text: '10+ Materi Terstruktur', strong: true }, { text: ' siap pelajari kapan saja' }] },
  { parts: [{ text: 'Soal HOTS Terbaru 2026', strong: true }, { text: ' sesuai kisi-kisi terkini' }] },
  {
    parts: [
      { text: 'Skor langsung keluar', strong: true },
      { text: ' & ' },
      { text: 'grafik perkembangan nilai', strong: true }
    ]
  },
  { parts: [{ text: 'Dapat diakses di mana saja ' }, { text: '24/7', strong: true }, { text: ' + Komunitas Telegram' }] }
]

/** @type {{ q: string, a: string }[]} */
const faqs = [
  {
    q: 'Apakah tampilan dan alur try out mirip dengan CAT BKN asli?',
    a: 'Ya. Fitur Try Out di JurusCPNS dirancang berdasarkan alur dan tampilan aplikasi CAT real di BKN, lengkap dengan penghitung waktu mundur, navigasi nomor soal, serta pemetaan subtes TWK, TIU, dan TKP agar kamu terbiasa mengatur strategi pengerjaan.'
  },
  {
    q: 'Apakah JurusCPNS bisa diakses lewat HP (smartphone)?',
    a: 'Bisa. Website latihan soal dan try out JurusCPNS dapat diakses kapan saja 24/7 melalui smartphone, tablet, maupun laptop/PC dengan tampilan yang responsif.'
  },
  {
    q: 'Apa perbedaan Coba Gratis dengan Paket Premium?',
    a: 'Pada akun Coba Gratis, kamu mendapatkan akses terbatas untuk mencoba sistem CAT dan contoh soal. Sedangkan Paket Premium membuka akses penuh ke 300+ soal latihan, 3 paket try out, 10+ materi pembelajaran, soal HOTS terbaru 2026, skor langsung keluar, dan grafik perkembangan nilai lengkap.'
  },
  {
    q: 'Kapan skor try out dan grafik perkembangan nilai bisa dilihat?',
    a: 'Skor langsung keluar seketika setelah kamu menyelesaikan sesi latihan atau try out, dan otomatis tercatat pada grafik perkembangan nilai di dashboard akunmu.'
  }
]
</script>

<template>
  <div class="landing">
    <!-- Hero -->
    <section class="app-content px-4 pt-8 pt-md-16 pb-12 pb-md-16">
      <v-row align="center">
        <v-col cols="12" md="6" class="pe-md-10">
          <!-- Coral is decorative only (3.5:1 on white), so it colors the icon, not the text. -->
          <v-chip color="primary" variant="tonal" size="small" class="mb-5">
            <template #prepend>
              <v-icon icon="mdi-star-four-points" color="accent" size="16" class="me-1" />
            </template>
            Update Soal HOTS Terbaru 2026
          </v-chip>
          <h1 class="text-display-medium mb-5 landing__title">
            Siapkan dirimu menghadapi seleksi CPNS 2026
          </h1>
          <p class="text-body-large text-medium-emphasis mb-8 landing__lead">
            Persiapkan dirimu lebih matang dengan materi, soal latihan, try out berbasis aplikasi CAT BKN, dan
            grafik perkembangan nilai yang bisa diakses <strong>24/7 dari mana saja</strong>.
          </p>
          <div class="d-flex flex-wrap ga-3">
            <template v-if="isAuthenticated">
              <v-btn :to="freeRoute" color="primary" size="large">Buka dasbor</v-btn>
            </template>
            <template v-else>
              <v-btn to="/signup" color="primary" size="large" append-icon="mdi-arrow-right">Coba Gratis Sekarang</v-btn>
            </template>
            <v-btn size="large" variant="outlined" color="primary" @click="scrollToSection('paket-akses')">
              Lihat Paket Premium
            </v-btn>
          </div>
          <ul class="landing__points mt-6">
            <li v-for="p in heroPoints" :key="p" class="d-inline-flex align-center ga-2 text-body-medium text-medium-emphasis">
              <v-icon icon="mdi-check" size="18" color="success" />
              {{ p }}
            </li>
          </ul>
        </v-col>

        <v-col cols="12" md="6">
          <!-- Decorative: a Try Out screen reduced to its answer sheet. -->
          <div class="hero-sheet bg-surface rounded-xl pa-5 pa-sm-7" aria-hidden="true">
            <div class="d-flex align-center justify-space-between mb-5">
              <div>
                <p class="text-title-medium mb-0">Try Out</p>
                <p class="text-body-small text-medium-emphasis mb-0">16 dari 30 soal terjawab</p>
              </div>
              <div class="hero-sheet__timer d-flex align-center ga-2 px-3 py-2 rounded-lg bg-surface-light">
                <v-icon icon="mdi-timer-outline" size="18" color="primary" />
                <span class="app-figure text-title-medium">01:24:36</span>
              </div>
            </div>
            <v-progress-linear :model-value="53" height="8" class="mb-6" />
            <div class="hero-sheet__grid">
              <span
                v-for="b in heroBubbles"
                :key="b.n"
                class="app-bubble"
                :class="{ 'app-bubble--filled': b.filled, 'app-bubble--current': b.current }"
              >
                {{ b.n }}
              </span>
            </div>
            <div class="d-flex flex-wrap ga-4 mt-6 text-body-small text-medium-emphasis">
              <span class="d-inline-flex align-center ga-2">
                <span class="app-bubble app-bubble--sm app-bubble--filled" /> Terjawab
              </span>
              <span class="d-inline-flex align-center ga-2">
                <span class="app-bubble app-bubble--sm" /> Belum dijawab
              </span>
              <span class="d-inline-flex align-center ga-2">
                <span class="app-bubble app-bubble--sm app-bubble--current" /> Sedang dibuka
              </span>
            </div>
          </div>
        </v-col>
      </v-row>
    </section>

    <!-- Features -->
    <section id="fitur" class="landing__section bg-surface py-12 py-md-16">
      <div class="app-content px-4">
        <div class="text-center mx-auto mb-10 mb-md-12 landing__section-head">
          <p class="text-title-small text-primary mb-2">Fitur Lengkap JurusCPNS</p>
          <h2 class="text-headline-large mb-3">Semua Bekal Latihan & Evaluasi CPNS dalam Satu Platform</h2>
          <p class="text-body-large text-medium-emphasis mb-0">
            Dirancang untuk membantu kamu berlatih secara terstruktur, mengukur kemampuan secara objektif, dan
            terbiasa dengan sistem CAT sesungguhnya.
          </p>
        </div>

        <v-row>
          <v-col cols="12" md="7">
            <v-card color="primary" class="rounded-xl pa-6 pa-md-8 h-100 feature-lead">
              <v-icon :icon="leadFeature.icon" size="36" class="mb-6" />
              <h3 class="text-headline-small mb-3">{{ leadFeature.title }}</h3>
              <p class="text-body-large mb-6 feature-lead__text">{{ leadFeature.text }}</p>
              <div class="d-flex flex-wrap ga-2" aria-hidden="true">
                <span v-for="n in 7" :key="n" class="app-bubble feature-lead__bubble" :class="{ 'feature-lead__bubble--on': n < 5 }">
                  {{ n }}
                </span>
              </div>
            </v-card>
          </v-col>
          <v-col cols="12" md="5">
            <v-card class="rounded-xl pa-6 pa-md-8 h-100">
              <v-avatar color="surface-light" rounded="lg" size="48" class="mb-6">
                <v-icon :icon="secondFeature.icon" color="primary" />
              </v-avatar>
              <h3 class="text-headline-small mb-3">{{ secondFeature.title }}</h3>
              <p class="text-body-large text-medium-emphasis mb-0">{{ secondFeature.text }}</p>
            </v-card>
          </v-col>

          <v-col v-for="f in gridFeatures" :key="f.title" cols="12" sm="6" md="4">
            <v-card variant="flat" class="pa-6 h-100">
              <v-icon :icon="f.icon" color="primary" size="28" class="mb-4" />
              <h3 class="text-title-large mb-2">{{ f.title }}</h3>
              <p class="text-body-medium text-medium-emphasis mb-0">{{ f.text }}</p>
            </v-card>
          </v-col>
        </v-row>
      </div>
    </section>

    <!-- Learning path: a real sequence, so the steps are numbered. -->
    <section id="alur" class="landing__section py-12 py-md-16">
      <div class="app-content px-4">
        <div class="text-center mx-auto mb-10 mb-md-14 landing__section-head">
          <h2 class="text-headline-large mb-3">Alur belajar yang rapi</h2>
          <p class="text-body-large text-medium-emphasis mb-0">
            Empat langkah yang bisa kamu ulangi untuk setiap topik.
          </p>
        </div>

        <ol class="steps">
          <li v-for="s in steps" :key="s.n" class="steps__item">
            <span class="app-bubble app-bubble--lg app-bubble--filled steps__bubble">{{ s.n }}</span>
            <h3 class="text-title-large mt-4 mb-2">{{ s.title }}</h3>
            <p class="text-body-medium text-medium-emphasis mb-0">{{ s.text }}</p>
          </li>
        </ol>
      </div>
    </section>

    <!-- Access plans: free trial vs Premium -->
    <section id="paket-akses" class="landing__section bg-surface py-12 py-md-16">
      <div class="app-content px-4">
        <div class="text-center mx-auto mb-10 mb-md-12 landing__section-head">
          <p class="text-title-small text-primary mb-2">Pilihan Akses Belajar</p>
          <h2 class="text-headline-large mb-3">Mulai Gratis Dulu atau Buka Akses Penuh Sekarang</h2>
          <p class="text-body-large text-medium-emphasis mb-0">
            Coba dulu tampilan dan sistem ujiannya secara gratis, lalu upgrade ke Paket Premium untuk membuka
            seluruh materi, soal latihan, dan paket try out CAT.
          </p>
        </div>

        <v-row class="plans" justify="center">
          <v-col cols="12" md="6" lg="5">
            <v-card class="rounded-xl pa-6 pa-sm-8 h-100 d-flex flex-column">
              <div class="d-flex align-center justify-space-between ga-2 mb-4">
                <v-chip size="small" variant="tonal">Akses Terbatas</v-chip>
                <span class="text-body-small text-medium-emphasis">Tanpa Biaya</span>
              </div>
              <h3 class="text-headline-small mb-2">Coba Gratis</h3>
              <p class="text-body-medium text-medium-emphasis mb-6">
                Cocok untuk mengenal antarmuka simulasi CAT BKN dan mencoba sampel soal HOTS 2026 sebelum
                berlangganan.
              </p>
              <div class="plans__price pb-6 mb-6">
                <span class="app-figure text-display-small">Rp 0</span>
                <span class="text-body-medium text-medium-emphasis"> / akses percobaan</span>
              </div>
              <ul class="plans__list mb-8">
                <li
                  v-for="(b, i) in freeBenefits"
                  :key="i"
                  class="d-flex align-start ga-3 text-body-medium"
                  :class="{ 'plans__item--excluded': b.excluded }"
                >
                  <v-icon
                    :icon="b.excluded ? 'mdi-close' : 'mdi-check'"
                    :color="b.excluded ? undefined : 'success'"
                    size="20"
                    class="flex-shrink-0"
                  />
                  <span>
                    <span class="d-sr-only">{{ b.excluded ? 'Tidak termasuk: ' : '' }}</span>
                    <template v-for="(p, j) in b.parts" :key="j"><strong v-if="p.strong">{{ p.text }}</strong><template v-else>{{ p.text }}</template></template>
                  </span>
                </li>
              </ul>
              <!-- Wrapper keeps the block button from growing inside the column flex card. -->
              <div class="mt-auto">
                <v-btn :to="freeRoute" color="primary" variant="outlined" size="large" block>
                  {{ isAuthenticated ? 'Buka dasbor' : 'Mulai Coba Gratis' }}
                </v-btn>
              </div>
            </v-card>
          </v-col>

          <v-col cols="12" md="6" lg="5">
            <v-card color="navy" class="rounded-xl pa-6 pa-sm-8 h-100 d-flex flex-column premium-card">
              <div class="d-flex flex-wrap align-center justify-space-between ga-2 mb-4">
                <v-chip size="small" variant="tonal" class="premium-card__chip">Akses Penuh 24/7</v-chip>
                <v-chip color="premium" variant="flat" size="small" prepend-icon="mdi-crown">
                  Paling Populer • Rekomendasi
                </v-chip>
              </div>
              <h3 class="text-headline-small mb-2">Paket Premium</h3>
              <p class="text-body-medium mb-6 premium-card__text">
                Persiapan menyeluruh untuk peserta serius yang ingin belajar lebih banyak dan mendapatkan akses
                seluruh materi dan latihan soalnya.
              </p>
              <div class="plans__price plans__price--dark pb-6 mb-6">
                <span class="app-figure text-display-small">Akses Penuh</span>
                <span class="d-block text-body-medium premium-card__text mt-2">Seluruh fitur latihan & try out terbuka</span>
              </div>
              <ul class="plans__list mb-8">
                <li v-for="(b, i) in premiumBenefits" :key="i" class="d-flex align-start ga-3 text-body-medium">
                  <v-icon icon="mdi-check-circle" color="premium" size="20" class="flex-shrink-0" />
                  <span>
                    <template v-for="(p, j) in b.parts" :key="j"><strong v-if="p.strong">{{ p.text }}</strong><template v-else>{{ p.text }}</template></template>
                  </span>
                </li>
              </ul>
              <div class="mt-auto">
                <v-btn :to="premiumRoute" color="premium" size="large" block>
                  Pilih Paket Premium Sekarang
                </v-btn>
              </div>
            </v-card>
          </v-col>
        </v-row>
      </div>
    </section>

    <!-- Telegram community -->
    <section id="komunitas" class="landing__section py-12 py-md-16">
      <div class="app-content px-4">
        <v-card color="primary" class="rounded-xl pa-6 pa-sm-10 pa-md-12">
          <v-row align="center">
            <v-col cols="12" md="8">
              <v-chip size="small" variant="tonal" class="community__chip mb-4">Belajar Bareng Pejuang CPNS 2026</v-chip>
              <h2 class="text-headline-large mb-4">Gabung Komunitas Belajar JurusCPNS di Telegram</h2>
              <p class="text-body-large mb-0 community__text">
                Jangan belajar sendirian. Diskusikan trik cepat mengerjakan soal HOTS, dapatkan info jadwal try out
                terbaru, dan saling bertukar informasi seputar seleksi CPNS bersama ribuan peserta lainnya.
              </p>
            </v-col>
            <v-col cols="12" md="4" class="d-flex flex-column align-start align-md-end">
              <v-btn
                :href="TELEGRAM_URL"
                target="_blank"
                rel="noopener noreferrer"
                color="surface"
                size="large"
              >
                <!-- MDI 7 has no brand icons; Telegram mark from the reference. -->
                <template #prepend>
                  <svg class="community__logo" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"
                    />
                  </svg>
                </template>
                Gabung Komunitas Telegram
              </v-btn>
              <span class="text-body-small mt-3 community__text">Gratis terbuka untuk umum</span>
            </v-col>
          </v-row>
        </v-card>
      </div>
    </section>

    <!-- FAQ -->
    <section id="faq" class="landing__section bg-surface py-12 py-md-16">
      <div class="app-content px-4">
        <div class="text-center mx-auto mb-10 landing__section-head">
          <p class="text-title-small text-primary mb-2">Pertanyaan Umum</p>
          <h2 class="text-headline-large mb-0">Pertanyaan yang Sering Diajukan (FAQ)</h2>
        </div>

        <v-expansion-panels multiple class="faq mx-auto">
          <v-expansion-panel v-for="f in faqs" :key="f.q" elevation="0">
            <v-expansion-panel-title class="text-title-medium">{{ f.q }}</v-expansion-panel-title>
            <v-expansion-panel-text class="text-body-medium text-medium-emphasis">{{ f.a }}</v-expansion-panel-text>
          </v-expansion-panel>
        </v-expansion-panels>
      </div>
    </section>
  </div>
</template>

<style scoped>
.landing__title {
  max-width: 16ch;
}

.landing__lead {
  max-width: 52ch;
}

/* Only the side without a spacing utility is reset here: unlayered scoped
   CSS would otherwise beat Vuetify's layered mt-* / mb-* classes. */
.landing__points {
  list-style: none;
  padding: 0;
  margin-bottom: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 8px 24px;
}

.landing__section {
  scroll-margin-top: 96px;
}

.landing__section-head {
  max-width: 40rem;
}

/* Hero answer sheet */
.hero-sheet {
  border: 1px solid rgb(var(--app-line));
  box-shadow: var(--app-shadow-raised);
}

.hero-sheet__grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 12px;
  justify-items: center;
}

.hero-sheet__grid .app-bubble {
  --app-bubble-size: clamp(32px, 9vw, 42px);
}

@media (min-width: 960px) {
  .hero-sheet__grid .app-bubble {
    --app-bubble-size: 40px;
  }
}

/* Lead feature */
.feature-lead__text {
  max-width: 48ch;
  color: rgb(255 255 255 / 0.88);
}

.feature-lead__bubble {
  background: transparent;
  border-color: rgb(255 255 255 / 0.55);
  color: #fff;
}

.feature-lead__bubble--on {
  background: #fff;
  border-color: #fff;
  color: rgb(var(--v-theme-primary));
}

/* Steps */
.steps {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 32px;
  grid-template-columns: 1fr;
}

.steps__item {
  position: relative;
}

.steps__item p {
  max-width: 34ch;
}

@media (min-width: 600px) {
  .steps {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (min-width: 960px) {
  .steps {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 24px;
  }

  /* Connector line between bubbles. */
  .steps__item:not(:last-child)::after {
    content: '';
    position: absolute;
    top: 20px;
    left: 56px;
    right: -12px;
    border-top: 2px dashed rgb(var(--app-line-strong) / 0.6);
  }
}

/* Access plans */
.plans__price {
  border-bottom: 1px solid rgb(var(--app-line));
}

.plans__price--dark {
  border-bottom-color: rgb(255 255 255 / 0.16);
}

.plans__list {
  list-style: none;
  padding: 0;
  margin-top: 0;
  display: grid;
  gap: 14px;
}

.plans__item--excluded {
  color: rgb(var(--app-navy) / 0.45);
}

.premium-card__text {
  color: rgb(255 255 255 / 0.78);
}

.premium-card__chip {
  color: #fff;
}

/* Community */
.community__text {
  color: rgb(255 255 255 / 0.85);
  max-width: 60ch;
}

.community__chip {
  color: #fff;
}

.community__logo {
  width: 22px;
  height: 22px;
  color: #229ed9;
}

/* FAQ */
/* One outline around the group; Vuetify draws the dividers between panels. */
.faq {
  max-width: 48rem;
  border: 1px solid rgb(var(--app-line));
  border-radius: var(--app-r-card);
}

.faq :deep(.v-expansion-panel-text__wrapper) {
  line-height: 1.6;
}
</style>
