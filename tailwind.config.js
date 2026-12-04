/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          950: '#040608',
          900: '#070b0f',
          800: '#0b1218',
          700: '#101a22',
          600: '#16232d',
        },
        accent: 'rgb(var(--accent) / <alpha-value>)',
        cyber: {
          cyan: '#22d3ee',
          purple: '#a855f7',
          green: '#39ff14',
          amber: '#fbbf24',
          red: '#fb7185',
        },
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', '"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        neon: '0 0 24px rgb(var(--accent) / 0.25), inset 0 0 24px rgb(var(--accent) / 0.05)',
        panel: '0 20px 60px rgba(0,0,0,0.65)',
      },
      keyframes: {
        flicker: {
          '0%, 100%': { opacity: '1' },
          '42%': { opacity: '0.96' },
          '44%': { opacity: '0.82' },
          '46%': { opacity: '1' },
          '78%': { opacity: '0.94' },
        },
        blink: {
          '0%, 49%': { opacity: '1' },
          '50%, 100%': { opacity: '0' },
        },
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' },
        },
        pulseRing: {
          '0%': { boxShadow: '0 0 0 0 rgb(var(--accent) / 0.5)' },
          '100%': { boxShadow: '0 0 0 12px rgb(var(--accent) / 0)' },
        },
        drift: {
          '0%': { backgroundPosition: '0 0' },
          '100%': { backgroundPosition: '56px 56px' },
        },
      },
      animation: {
        flicker: 'flicker 6s infinite steps(1)',
        blink: 'blink 1.1s infinite steps(1)',
        scan: 'scan 9s linear infinite',
        pulseRing: 'pulseRing 2s ease-out infinite',
        drift: 'drift 24s linear infinite',
      },
    },
  },
  plugins: [],
}
