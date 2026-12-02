// Vuetify setup. No vite-plugin-vuetify is installed, so components and
// directives are registered explicitly and styles imported directly.
// Design tokens and global component overrides live in src/style.css; see
// docs/design-system.md for how the theme is meant to be used.

import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'

import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import { id, en } from 'vuetify/locale'

// JurusCPNS palette, taken from the logo: navy #292972 (primary), coral
// #F0515F (decorative accent only, 3.5:1 on white) and yellow #FFDE2F
// (Premium; text on it is navy). See docs/design-system.md.
const NAVY = '#1E1E57'

export const vuetify = createVuetify({
  components,
  directives,
  icons: {
    defaultSet: 'mdi'
  },
  // Built-in component text (no-data, pagination labels, file counters) in Indonesian.
  locale: {
    locale: 'id',
    fallback: 'en',
    messages: { id, en }
  },
  defaults: {
    VAppBar: { flat: true },
    VBtn: { variant: 'flat' },
    VChip: { rounded: 'pill' },
    VTextField: { variant: 'outlined', density: 'comfortable', color: 'primary' },
    VTextarea: { variant: 'outlined', density: 'comfortable', color: 'primary' },
    VSelect: { variant: 'outlined', density: 'comfortable', color: 'primary' },
    VAutocomplete: { variant: 'outlined', density: 'comfortable', color: 'primary' },
    VCombobox: { variant: 'outlined', density: 'comfortable', color: 'primary' },
    VFileInput: { variant: 'outlined', density: 'comfortable', color: 'primary' },
    VCheckbox: { color: 'primary' },
    VRadioGroup: { color: 'primary' },
    VSwitch: { color: 'primary', inset: true },
    VAlert: { variant: 'tonal', rounded: 'lg' },
    VTabs: { color: 'primary' },
    VProgressLinear: { rounded: true, color: 'primary' },
    VProgressCircular: { color: 'primary' },
    VTooltip: { location: 'top' },
    VDataTable: { hover: true },
    VNavigationDrawer: {
      VList: {
        VListItem: { rounded: 'pill', color: 'primary' }
      }
    }
  },
  theme: {
    defaultTheme: 'light',
    themes: {
      light: {
        dark: false,
        colors: {
          background: '#F5F6FB',
          surface: '#FFFFFF',
          'surface-bright': '#FFFFFF',
          'surface-light': '#EBEDF8',
          'surface-variant': NAVY,
          'on-surface-variant': '#FFFFFF',
          primary: '#292972',
          'primary-darken-1': NAVY,
          secondary: NAVY,
          'secondary-darken-1': '#121238',
          accent: '#F0515F',
          navy: NAVY,
          premium: '#FFDE2F',
          'on-premium': NAVY,
          'premium-ink': '#7A5F00',
          error: '#C93A30',
          success: '#12805C',
          warning: '#A15F00',
          info: '#0E7490'
        },
        variables: {
          'border-color': '#292972',
          'border-opacity': 0.14,
          'shadow-color': NAVY,
          'medium-emphasis-opacity': 0.68,
          'hover-opacity': 0.05,
          'theme-on-light': NAVY,
          'theme-code': '#EBEDF8',
          'theme-on-code': NAVY
        }
      }
    }
  }
})
