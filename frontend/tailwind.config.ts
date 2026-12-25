import type { Config } from 'tailwindcss';

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'studio': {
          'bg-primary': '#F7F7F5',
          'bg-secondary': '#FFFFFF',
          'text-primary': '#101010',
          'text-secondary': '#737373',
          'border': '#111111',
          'workspace': '#161616',
        }
      },
      fontFamily: {
        'display': ['Space Grotesk', 'sans-serif'],
        'body': ['Inter', 'sans-serif'],
        'mono': ['IBM Plex Mono', 'monospace'],
      },
      borderWidth: {
        '3': '1.5px',
      },
      boxShadow: {
        'brutal': '4px 4px 0px rgba(0, 0, 0, 0.1)',
        'brutal-pressed': '2px 2px 0px rgba(0, 0, 0, 0.1)',
        'brutal-lg': '8px 8px 0px rgba(0, 0, 0, 0.15)',
      },
      spacing: {
        'editor-h': 'calc(100vh - 120px)',
      },
      fontSize: {
        'title': ['56px', { lineHeight: '1.1', fontWeight: '600' }],
        'heading': ['32px', { lineHeight: '1.2', fontWeight: '600' }],
        'subheading': ['20px', { lineHeight: '1.3', fontWeight: '500' }],
        'body-lg': ['16px', { lineHeight: '1.5' }],
        'body': ['14px', { lineHeight: '1.5' }],
        'caption': ['12px', { lineHeight: '1.4' }],
        'mono-sm': ['11px', { lineHeight: '1.4' }],
      },
    },
  },
  plugins: [],
} satisfies Config;
