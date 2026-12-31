/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: '#0f1211',
          secondary: '#151918',
          tertiary: '#1b211f',
          hover: '#252d2a',
          input: '#101413',
          elevated: '#1a1f1d',
        },
        accent: {
          DEFAULT: '#2dd46f',
          hover: '#22b85e',
          soft: '#1a8a4a',
          green: '#2dd46f',
          red: '#f05a5f',
          yellow: '#f2c14e',
          cyan: '#4fd1c5',
        },
        text: {
          primary: '#f4f7f6',
          secondary: '#b7c3be',
          muted: '#7f8c87',
        },
        line: 'rgba(255,255,255,0.08)',
      },
      boxShadow: {
        panel: '0 18px 50px rgba(0,0,0,0.45)',
        glow: '0 0 0 1px rgba(45,212,111,0.25), 0 10px 30px rgba(45,212,111,0.18)',
        soft: '0 8px 24px rgba(0,0,0,0.28)',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
      fontFamily: {
        sans: ['Manrope', 'Inter', 'ui-sans-serif', 'system-ui', 'Segoe UI', 'sans-serif'],
      },
      keyframes: {
        floaty: {
          '0%,100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        pulseGlow: {
          '0%,100%': { boxShadow: '0 0 0 0 rgba(45,212,111,0.0)' },
          '50%': { boxShadow: '0 0 0 6px rgba(45,212,111,0.08)' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        floaty: 'floaty 6s ease-in-out infinite',
        pulseGlow: 'pulseGlow 2.8s ease-in-out infinite',
        fadeUp: 'fadeUp .45s ease-out both',
      },
      backgroundImage: {
        'grid-fade': 'linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
};
