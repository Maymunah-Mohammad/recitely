import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        emerald: {
          950: '#062C1E',
          900: '#0B3D29',
          800: '#0F5132',
          700: '#146C43',
          600: '#198754',
          50: '#ECFDF5',
        },
        parchment: {
          50: '#FDFCF9',
          100: '#FAF8F3',
          200: '#F2EDE1',
          300: '#D9CEB8',
        },
        gold: {
          400: '#D4AC53',
          500: '#C89B3C',
          // WCAG AA/AAA >= 5.8:1 contrast on light parchment & gold-50 backgrounds
          600: '#7A540E',
          700: '#5F410A',
          50: '#FBF6EA',
        },
      },
      fontFamily: {
        sans: ['var(--font-ibm-arabic)', 'system-ui', 'sans-serif'],
        quran: ['var(--font-amiri)', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};

export default config;
