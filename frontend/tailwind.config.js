/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#0F2A4A',
          dark: '#091A30',
          light: '#1D416B',
        },
        accent: {
          DEFAULT: '#D97706',
          dark: '#B45309',
        },
        canvas: '#F5F4F0',
        bordergray: '#D9D7D0',
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
