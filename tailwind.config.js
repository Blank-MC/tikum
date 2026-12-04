/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        background: '#F4F0E7',
        surface: '#FFFDF8',
        surfaceAlt: '#EAE3D5',
        line: '#DED5C5',
        primary: '#B4471F',
        amber: '#946314',
        danger: '#B3261E',
        info: '#3F6E8C',
        ink: '#1F1B15',
        muted: '#6A6255',
        faint: '#8B8274',
      },
      borderRadius: {
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
};
