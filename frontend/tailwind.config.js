/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#F7F1E3',
        'cream-soft': '#FBF8F1',
        'cream-deep': '#EFE6D2',
        orange: {
          DEFAULT: '#FF6330',
          hover: '#E85222',
          soft: '#FFE3D8',
        },
        lavender: {
          DEFAULT: '#9875C9',
          soft: '#EBE2F8',
        },
        yellow: {
          DEFAULT: '#FFD34D',
          soft: '#FFF3C4',
        },
        green: {
          DEFAULT: '#67B98B',
          soft: '#DCF2E5',
        },
        sky: {
          soft: '#DCEBF8',
          DEFAULT: '#4C93C4',
        },
        blush: {
          soft: '#FCE0E6',
          DEFAULT: '#DF6D89',
        },
        charcoal: '#202020',
        ink: '#3A3732',
        muted: '#6E685E',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', '"Space Grotesk"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        card: '0 3px 0 0 #202020',
        'card-lg': '0 5px 0 0 #202020',
        'card-hover': '0 6px 0 0 #202020',
        pill: '0 2px 0 0 #202020',
        soft: '0 10px 30px -12px rgba(32, 32, 32, 0.12)',
      },
      borderRadius: {
        '2xl': '1.25rem',
        '3xl': '1.75rem',
        '4xl': '2.25rem',
      },
    },
  },
  plugins: [],
};
