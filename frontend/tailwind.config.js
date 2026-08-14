/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#2C3E50',
          dark: '#1A252F',
          light: '#4A6785',
        },
        secondary: {
          DEFAULT: '#E67E22',
          dark: '#C05F0E',
          light: '#F5A35C',
        },
        success: '#27AE60',
        warning: '#F39C12',
        danger: '#E74C3C',
        info: '#3498DB',
        background: '#F8F9FA',
        card: '#FFFFFF',
        text: {
          DEFAULT: '#2C3E50',
          secondary: '#7F8C8D',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
