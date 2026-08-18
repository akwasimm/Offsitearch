/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // OFFSITE design tokens (01-DESIGN-SYSTEM.md) — CSS variables so the
        // whole app flips in dark mode (values defined in src/styles/index.css).
        paper: 'rgb(var(--paper) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        surfaceWarm: 'rgb(var(--surface-warm) / <alpha-value>)',
        ink: 'rgb(var(--ink) / <alpha-value>)',
        graphite: 'rgb(var(--graphite) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        border: 'rgb(var(--border) / <alpha-value>)',

        navy: 'rgb(var(--navy) / <alpha-value>)',
        navyDark: 'rgb(var(--navy-dark) / <alpha-value>)',
        orange: 'rgb(var(--orange) / <alpha-value>)',
        orangeDark: 'rgb(var(--orange-dark) / <alpha-value>)',

        success: 'rgb(var(--success) / <alpha-value>)',
        successSoft: 'rgb(var(--success-soft) / <alpha-value>)',
        warning: 'rgb(var(--warning) / <alpha-value>)',
        warningSoft: 'rgb(var(--warning-soft) / <alpha-value>)',
        danger: 'rgb(var(--danger) / <alpha-value>)',
        dangerSoft: 'rgb(var(--danger-soft) / <alpha-value>)',
        info: 'rgb(var(--info) / <alpha-value>)',
        infoSoft: 'rgb(var(--info-soft) / <alpha-value>)',

        // Legacy aliases — kept so existing pages migrate to the new palette
        primary: {
          DEFAULT: 'rgb(var(--navy) / <alpha-value>)',
          dark: 'rgb(var(--navy-dark) / <alpha-value>)',
          light: 'rgb(var(--primary-light) / <alpha-value>)',
        },
        secondary: {
          DEFAULT: 'rgb(var(--orange) / <alpha-value>)',
          dark: 'rgb(var(--orange-dark) / <alpha-value>)',
          light: 'rgb(var(--secondary-light) / <alpha-value>)',
        },
        background: 'rgb(var(--paper) / <alpha-value>)',
        card: 'rgb(var(--surface) / <alpha-value>)',
        text: {
          DEFAULT: 'rgb(var(--ink) / <alpha-value>)',
          secondary: 'rgb(var(--graphite) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', '"Segoe UI"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        display: ['32px', '40px'],
      },
      borderRadius: {
        DEFAULT: '6px',
        sm: '4px',
        md: '6px',
        lg: '10px',
        xl: '12px',
        '2xl': '16px',
      },
      boxShadow: {
        card: '0 1px 3px rgba(29, 37, 43, 0.06)',
        overlay: '0 8px 24px rgba(29, 37, 43, 0.10)',
      },
    },
  },
  plugins: [],
};
