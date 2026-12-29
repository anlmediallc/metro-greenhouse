module.exports = {
  content: [
    './app/**/*.{ts,tsx,js,jsx}',
    './components/**/*.{ts,tsx,js,jsx}'
  ],
  theme: {
    extend: {
      colors: {
        forest: 'rgb(var(--color-forest-rgb) / <alpha-value>)',
        charcoal: 'rgb(var(--color-charcoal-rgb) / <alpha-value>)',
        white: 'rgb(var(--color-white-rgb) / <alpha-value>)',
        greenhouseRed: 'rgb(var(--color-red-rgb) / <alpha-value>)',
        houseLime: 'rgb(var(--color-lime-rgb) / <alpha-value>)',
        signageGold: 'rgb(var(--color-gold-rgb) / <alpha-value>)',
        obsidian: 'rgb(var(--color-forest-rgb) / <alpha-value>)',
        elevated: 'rgb(var(--color-elevated-rgb) / <alpha-value>)',
        burgundy: 'rgb(var(--color-red-rgb) / <alpha-value>)',
        brass: 'rgb(var(--color-gold-rgb) / <alpha-value>)',
        brassHover: 'rgb(var(--color-gold-hover-rgb) / <alpha-value>)',
        cedar: 'rgb(var(--color-charcoal-rgb) / <alpha-value>)',
        ivory: 'rgb(var(--color-white-rgb) / <alpha-value>)',
        muted: 'rgb(var(--color-muted-rgb) / <alpha-value>)',
        border: 'rgb(var(--color-border-rgb) / <alpha-value>)'
      },
      fontFamily: {
        display: ["'Cormorant Garamond'", 'Georgia', 'serif'],
        body: ['Inter', 'system-ui', 'sans-serif']
      }
    }
  },
  plugins: []
};
