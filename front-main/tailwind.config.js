/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./pages/**/*.{js,ts,jsx,tsx}",
    "./*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Outfit', 'sans-serif'],
        display: ['Space Grotesk', 'sans-serif'],
      },
      colors: {
        brand: {
          dark: '#0A0A0A',
          primary: 'hsl(350, 80%, 55%)',
          secondary: 'hsl(280, 70%, 50%)',
          accent: 'hsl(320, 75%, 60%)',
          pink: 'hsl(320, 75%, 60%)',
          purple: 'hsl(280, 70%, 50%)',
          blue: 'hsl(350, 80%, 55%)',
        }
      },
      backgroundImage: {
        'cyber-gradient': 'linear-gradient(135deg, hsl(350, 80%, 55%), hsl(280, 70%, 50%))',
        'cyber-gradient-hover': 'linear-gradient(135deg, hsl(350, 80%, 50%), hsl(280, 70%, 45%))',
        'gradient-primary': 'linear-gradient(135deg, hsl(350, 80%, 55%) 0%, hsl(280, 70%, 50%) 50%, hsl(320, 75%, 60%) 100%)',
      },
      animation: {
        'shine': 'shine 1.5s ease-out infinite',
      },
      keyframes: {
        shine: {
          '0%': { left: '-100px' },
          '60%': { left: '100%' },
          '100%': { left: '100%' },
        }
      }
    }
  },
  plugins: [],
}

