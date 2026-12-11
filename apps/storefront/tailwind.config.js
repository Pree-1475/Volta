/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FAF6EF',
        cream: '#F3EBDD',
        sand: '#E6D8C3',
        gold: '#B8925A',
        ink: '#141210',
        coal: '#1C1A19',
      },
      fontFamily: {
        display: ['Italiana', 'serif'],
        accent: ['"Cormorant Garamond"', 'serif'],
        body: ['Jost', 'sans-serif'],
        hero: ['"DM Sans"', 'sans-serif'],
      },
      keyframes: {
        'idol-turn': { from: { transform: 'rotateY(-28deg)' }, to: { transform: 'rotateY(28deg)' } },
        diya: { '0%,100%': { opacity: '0.55', transform: 'scale(0.93)' }, '50%': { opacity: '1', transform: 'scale(1.07)' } },
        twinkle: { '0%,100%': { opacity: '0.1', transform: 'scale(0.7)' }, '50%': { opacity: '0.95', transform: 'scale(1.25)' } },
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
      },
      animation: { marquee: 'marquee 28s linear infinite', 'spin-slow': 'spin 90s linear infinite', 'spin-fast': 'spin 18s linear infinite', twinkle: 'twinkle 4s ease-in-out infinite', diya: 'diya 6s ease-in-out infinite', 'idol-turn': 'idol-turn 9s ease-in-out infinite alternate' },
    },
  },
  plugins: [],
}
