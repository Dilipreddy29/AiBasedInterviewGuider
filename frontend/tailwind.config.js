/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                navy: {
                    900: '#0f172a',
                    800: '#1e293b',
                    700: '#334155',
                    600: '#475569',
                },
                electric: {
                    blue: '#3b82f6',
                    purple: '#8b5cf6',
                },
                // ── Gold Design System ──────────────────────────────
                // Defined as Tailwind colors so bg-*, text-*, border-*
                // utilities all work without CSS var references.
                'gold-accent': '#C6A769',
                'gold-hover':  '#E0C48F',
                'gold-soft':   'rgba(198, 167, 105, 0.12)',
                // ── Dark Background System ───────────────────────────
                'bg-primary':   '#0B0B0F',
                'bg-secondary': '#121218',
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
            },
            animation: {
                'fade-in':    'fadeIn 0.5s ease-in-out',
                'slide-up':   'slideUp 0.5s ease-out',
                'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                'score-fill': 'scoreFill 1.5s ease-out forwards',
                'glow-ring':  'glowRing 2.5s ease-in-out infinite',
                'rec-pulse':  'recPulse 1.4s ease-in-out infinite',
            },
            keyframes: {
                fadeIn: {
                    '0%':   { opacity: '0' },
                    '100%': { opacity: '1' },
                },
                slideUp: {
                    '0%':   { opacity: '0', transform: 'translateY(20px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                scoreFill: {
                    '0%':   { width: '0%' },
                    '100%': { width: 'var(--score-width)' },
                },
                glowRing: {
                    '0%, 100%': { boxShadow: '0 0 8px 2px rgba(198,167,105,0.25)' },
                    '50%':      { boxShadow: '0 0 22px 6px rgba(198,167,105,0.55)' },
                },
                recPulse: {
                    '0%, 100%': { opacity: '1',  transform: 'scale(1)' },
                    '50%':      { opacity: '0.4', transform: 'scale(0.85)' },
                },
            },
        },
    },
    plugins: [],
}
