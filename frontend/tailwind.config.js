/** @type {import('tailwindcss').Config} */
const primaryScale = {
  50:  'rgb(var(--color-primary-50) / <alpha-value>)',
  100: 'rgb(var(--color-primary-100) / <alpha-value>)',
  200: 'rgb(var(--color-primary-200) / <alpha-value>)',
  300: 'rgb(var(--color-primary-300) / <alpha-value>)',
  400: 'rgb(var(--color-primary-400) / <alpha-value>)',
  500: 'rgb(var(--color-primary-500) / <alpha-value>)',
  600: 'rgb(var(--color-primary-600) / <alpha-value>)',
  700: 'rgb(var(--color-primary-700) / <alpha-value>)',
  800: 'rgb(var(--color-primary-800) / <alpha-value>)',
  900: 'rgb(var(--color-primary-900) / <alpha-value>)',
  950: 'rgb(var(--color-primary-950) / <alpha-value>)',
  DEFAULT: 'rgb(var(--color-primary-500) / <alpha-value>)',
  light:   'rgb(var(--color-primary-400) / <alpha-value>)',
  dark:    'rgb(var(--color-primary-600) / <alpha-value>)',
};

export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: primaryScale,
        indigo:  primaryScale,
        violet:  primaryScale,
        accent:   { DEFAULT: '#f59e0b', light: '#fcd34d', dark: '#d97706' },
        success:  '#10b981',
        danger:   '#ef4444',
        warning:  '#f59e0b',
        info:     '#3b82f6',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
