/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#e001b5',
        secondary: '#fe8e07',
        tertiary: '#c4b90d',
      },
    },
  },
  plugins: [],
};
