/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        // One typeface for the whole system; `font-display` is kept as an alias so existing classes still resolve.
        sans: ['Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        // QCU navy, tuned into a full scale
        brand: {
          50: '#eef4ff', 100: '#dbe6ff', 200: '#b9ceff', 300: '#8aacf5', 400: '#5a83e3',
          500: '#3561cc', 600: '#2148a8', 700: '#173a8a', 800: '#00337c', 900: '#0a2556', 950: '#061633',
        },
        gold: { 400: '#f5c542', 500: '#e5ac16' },
        // QCU seal red
        crimson: { 50: '#fef2f2', 500: '#d4202c', 600: '#b5161f' },
      },
      transitionTimingFunction: { out: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      boxShadow: { card: '0 1px 2px rgb(16 24 40 / .04), 0 1px 3px rgb(16 24 40 / .08)' },
    },
  },
  plugins: [],
};
