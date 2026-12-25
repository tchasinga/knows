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
        ink: '#000000',
        paper: '#FFFFFF',
        line: '#E5E5E5',
        muted: '#737373',
        disabled: '#A3A3A3',
        danger: '#B91C1C',
        primary: '#000000',
        textPrimary: '#000000',
        textSecondary: '#737373',
        textDark: '#000000',
        placeholder: '#A3A3A3',
        background: '#FFFFFF',
        card: '#FFFFFF',
        input: '#FFFFFF'
      }
    }
  },
  plugins: []
}
