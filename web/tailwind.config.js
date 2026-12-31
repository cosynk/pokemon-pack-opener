/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: { extend: {
    colors: { ink: '#0a0a0b', panel: '#121214', line: '#232326', mute: '#9a9aa3', gold: '#c9a227' },
    fontFamily: { sans: ['-apple-system','BlinkMacSystemFont','"SF Pro Text"','Inter','"Segoe UI"','Roboto','sans-serif'] },
  } },
  plugins: [],
};
