import type { Config } from 'tailwindcss'
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        void:   { DEFAULT:'#060608', 50:'#0c0c10', 100:'#111116' },
        ink:    { DEFAULT:'#141418', 50:'#1a1a20', 100:'#202028', 200:'#2a2a35' },
        zinc:   { 700:'#3a3a48', 600:'#52525e', 500:'#7070828', 400:'#909098', 300:'#b0b0b8' },
        neural: { DEFAULT:'#a3e6cb', 50:'#e8faf3', 100:'#c6f0df', 200:'#a3e6cb', 300:'#72d5af' },
        ember:  { DEFAULT:'#ff7c4c', 50:'#fff0ea', 100:'#ffd5c2', 200:'#ffab85', 300:'#ff7c4c' },
        sapphire:{ DEFAULT:'#5b8dee', 50:'#eef3fd', 100:'#c8d9f8', 200:'#92b4f2', 300:'#5b8dee' },
      },
      fontFamily: {
        display: ['var(--font-display)'],
        body:    ['var(--font-body)'],
        mono:    ['var(--font-mono)'],
      },
      boxShadow: {
        'glow-neural': '0 0 20px rgba(163,230,203,.25)',
        'glow-ember':  '0 0 20px rgba(255,124,76,.25)',
        'glow-sapp':   '0 0 20px rgba(91,141,238,.25)',
      },
      backgroundImage: {
        'noise': "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.04'/%3E%3C/svg%3E\")",
      }
    }
  },
  plugins: [],
}
export default config
