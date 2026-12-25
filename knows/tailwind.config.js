/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
    './lib/**/*.{js,jsx,ts,tsx}'
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: '#4CAF50',
        textPrimary: '#2e5a2e',
        textSecondary: '#688f68',
        textDark: '#1b361b',
        placeholder: '#767676',
        background: '#e8f5e9',
        card: '#f1f8f2',
        input: '#f4faf5',
        line: '#c8e6c9'
      }
    }
  },
  plugins: []
}
