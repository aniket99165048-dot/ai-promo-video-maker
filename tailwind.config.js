/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        studio: {
          bg: '#090b10',
          panel: '#111520',
          surface: '#171c2b',
          border: '#252d42',
          accent: '#ef4444',
          cyan: '#06b6d4',
          purple: '#8b5cf6',
        },
      },
    },
  },
  plugins: [],
};
