/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./public/index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: '#131313',
        brand: {
          50: '#f5f3ff',
          100: '#ede9fe',
          200: '#ddd6fe',
          300: '#c4b5fd',
          400: '#a78bfa',
          500: '#8b5cf6', // violet-500
          600: '#7c3aed', // violet-600
          700: '#6d28d9', // violet-700
          800: '#5b21b6', // violet-800
          900: '#4c1d95', // violet-900
        },
        accent: {
          500: '#a855f7', // purple-ish accent
          600: '#9333ea',
          700: '#7e22ce',
        }
      },
      boxShadow: {
        soft: '0 10px 30px rgba(0,0,0,0.35)'
      }
    },
  },
  plugins: [],
};