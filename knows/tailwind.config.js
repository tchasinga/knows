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
        ink: '#1C1917',
        paper: '#F3EFE8',
        canvas: '#F3EFE8',
        surface: '#FFFFFF',
        fill: '#EBE6DC',
        line: '#E4DDD2',
        muted: '#5C574F',
        disabled: '#8A847A',
        danger: '#B42318',
        accent: '#2F5D50',
        accentSoft: '#E4EEE9',
        like: '#C2410C',
        letterbox: '#E7E1D6',
        primary: '#1C1917',
        textPrimary: '#1C1917',
        textSecondary: '#5C574F',
        textDark: '#1C1917',
        placeholder: '#8A847A',
        background: '#F3EFE8',
        card: '#FFFFFF',
        input: '#EBE6DC'
      },
      borderRadius: {
        card: '22px',
        pill: '999px'
      }
    }
  },
  plugins: []
}
