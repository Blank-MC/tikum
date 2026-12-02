/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        background: '#0F172A',
        surface: '#1E293B',
        surfaceAlt: '#162033',
        line: '#334155',
        primary: '#10B981',
        primaryDark: '#059669',
        amber: '#F59E0B',
        danger: '#F43F5E',
        info: '#38BDF8',
        ink: '#F8FAFC',
        muted: '#94A3B8',
        faint: '#64748B',
      },
      borderRadius: {
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
};
