/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#5B2EE9', // The purple/blue used in sidebar active state
        secondary: '#64748B',
        accent: '#10B981', // Green for "Y" badges
      }
    },
  },
  plugins: [],
}
