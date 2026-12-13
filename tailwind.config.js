/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'Cambria', 'Times New Roman', 'serif']
      },
      colors: {
        obsidian: '#202321',
        alabaster: '#F2EFE7',
        champagne: '#B89B72',
        stone: '#D8D0C1',
        sage: '#718078',
        charcoal: '#1C1C1C',
        neon: '#39FF14'
      },
      transitionDuration: {
        DEFAULT: '300ms'
      }
    }
  },
  plugins: []
};
