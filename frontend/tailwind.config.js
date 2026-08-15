/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // OFFSITE design tokens (01-DESIGN-SYSTEM.md)
        paper: '#F7F5F0',
        surface: '#FFFFFF',
        surfaceWarm: '#FBFAF7',
        ink: '#1D252B',
        graphite: '#4F5A61',
        muted: '#7B858A',
        border: '#E4E1DA',

        navy: '#263B4D',
        navyDark: '#1D2D3A',
        orange: '#D9822B',
        orangeDark: '#B9681E',

        success: '#2F8F6B',
        successSoft: '#EAF5F0',
        warning: '#C58A2A',
        warningSoft: '#FBF3DF',
        danger: '#B95648',
        dangerSoft: '#F9ECE9',
        info: '#477C9B',
        infoSoft: '#EAF2F6',

        // Legacy aliases — kept so existing pages migrate to the new palette
        primary: {
          DEFAULT: '#263B4D',
          dark: '#1D2D3A',
          light: '#4A6785',
        },
        secondary: {
          DEFAULT: '#D9822B',
          dark: '#B9681E',
          light: '#F5A35C',
        },
        background: '#F7F5F0',
        card: '#FFFFFF',
        text: {
          DEFAULT: '#1D252B',
          secondary: '#4F5A61',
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
