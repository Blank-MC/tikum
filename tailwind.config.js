/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        background: '#F3EFE6',
        surface: '#FFFCF6',
        surfaceAlt: '#E8E1D3',
        line: '#DCD3C3',
        primary: '#A9431F',
        amber: '#7C5512',
        danger: '#A92B24',
        info: '#3F6E8C',
        ink: '#211C16',
        muted: '#6B6255',
        faint: '#746A5C',
      },
      borderRadius: {
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
};
