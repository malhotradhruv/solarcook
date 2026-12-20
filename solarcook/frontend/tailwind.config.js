/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        display: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['"DM Sans"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        // Solstice Atelier Palette
        limestone: '#F5F2EB', // Primary daylight architectural canvas
        plaster: '#EAE5DA',   // Recessed secondary bands & table headers
        alabaster: '#FAF8F4', // Elevated paper / active drawers
        charcoal: '#141311',  // Kiln Charcoal dark studio canvas (Thermal Lab)
        basalt: '#1D1B18',    // Smoked Basalt dark panels
        obsidian: '#171614',  // Primary Ink (light surface) >14:1 contrast
        graphite: '#5B574F',  // Secondary Ink (light surface) >6.5:1 contrast
        linen: '#F2EFE8',     // Primary Ink (dark surface)
        ash: '#9C968B',       // Secondary Ink / ticks (dark surface)
        mineral: '#D8D2C5',   // Structural 1px hairline rule (light)
        mineralDark: '#2D2A26', // Structural 1px hairline rule (dark)
        terracotta: {
          DEFAULT: '#C84B1F', // Hero thermal accent & primary CTA
          hover: '#B53F16',
          subtle: 'rgba(200, 75, 31, 0.08)',
        },
        emerald: {
          DEFAULT: '#1F6F54', // Safe / GO semantic (light)
          dark: '#34A87B',    // Safe / GO semantic (dark)
        },
        ochre: {
          DEFAULT: '#B97A1B', // Solar / Caution (light)
          dark: '#E0A43B',    // Solar / Caution (dark)
        },
        crimson: {
          DEFAULT: '#B83227', // Warning / NO-GO (light)
          dark: '#E05246',    // Warning / NO-GO (dark)
        },
        slate: {
          DEFAULT: '#7E7A72', // Conventional baseline reference
        },
      },
      borderRadius: {
        'none': '0px',
        'sm': '2px',
        DEFAULT: '2px',
        'md': '4px',
        'lg': '4px',
        'full': '9999px',
      },
    },
  },
  plugins: [],
}
