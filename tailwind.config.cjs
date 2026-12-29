/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: '#1e1f22',
          secondary: '#2b2d31',
          tertiary: '#313338',
          hover: '#3a3c42',
          input: '#1e1f22',
        },
        accent: {
          DEFAULT: '#23a55a',
          hover: '#1a8a4a',
          green: '#23a55a',
          red: '#da373c',
          yellow: '#f0b232',
        },
        text: {
          primary: '#f2f3f5',
          secondary: '#b5bac1',
          muted: '#949ba4',
        },
      },
      boxShadow: {
        panel: '0 8px 24px rgba(0,0,0,0.35)',
      },
    },
  },
  plugins: [],
};
