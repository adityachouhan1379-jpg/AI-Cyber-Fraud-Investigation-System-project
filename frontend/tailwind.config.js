/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          950: '#070a12',
          900: '#0B111E',
          850: '#0F172A',
          800: '#152033',
          750: '#1E293B',
          700: '#334155',
          600: '#475569',
        },
        cyber: {
          blue: '#38bdf8',
          cyan: '#06b6d4',
          teal: '#14b8a6',
          amber: '#f59e0b',
          red: '#ef4444',
          purple: '#8b5cf6',
          emerald: '#10b981',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Menlo', 'Consolas', 'monospace'],
      }
    },
  },
  plugins: [],
}
