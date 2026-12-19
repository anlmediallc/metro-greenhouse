module.exports = {
  content: [
    './app/**/*.{ts,tsx,js,jsx}',
    './components/**/*.{ts,tsx,js,jsx}'
  ],
  theme: {
    extend: {
      colors: {
        obsidian: '#0D0D0D',
        charcoal: '#191919',
        elevated: '#24211F',
        burgundy: '#571B24',
        brass: '#B18A4B',
        brassHover: '#C49A56',
        cedar: '#5A3825',
        ivory: '#F2E9DC',
        muted: '#A8A29A',
        border: '#393431'
      },
      fontFamily: {
        display: ["'Cormorant Garamond'", 'Georgia', 'serif'],
        body: ['Inter', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};
