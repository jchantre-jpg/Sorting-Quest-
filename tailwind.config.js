/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bubble: {
          light: '#87CEEB',
          medium: '#4682B4',
          dark: '#1E90FF',
        },
        card: {
          light: '#F5DEB3',
          medium: '#CD853F',
          dark: '#8B4513',
        },
        treasure: {
          light: '#FFD700',
          medium: '#DAA520',
          dark: '#B8860B',
        },
        battle: {
          light: '#C0C0C0',
          medium: '#808080',
          dark: '#2F2F2F',
        },
        construction: {
          light: '#FFA500',
          medium: '#FF8C00',
          dark: '#FF6347',
        },
        space: {
          light: '#9370DB',
          medium: '#4B0082',
          dark: '#191970',
        },
      },
    },
  },
  plugins: [],
}

