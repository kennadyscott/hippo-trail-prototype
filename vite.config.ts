import {defineConfig, type Plugin} from 'vite'
import react from '@vitejs/plugin-react'
import {fileURLToPath} from 'node:url'

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url))

// The live site's ".gw-world button{font:inherit}" (kh-live.css) outranks the lesson player's own text sizes on buttons, because the player
// styles each button with a single class. So Check, Next and the answer buttons came out smaller and lighter here than in the CMS. For
// every single-class rule in the copied lesson styles that sets text size or weight, this adds a "button.<class>" twin at the top of the
// file with just those declarations. A twin weighs the same as the live rule and comes later on the page, so it wins there; every more
// specific rule in the player's own styles comes after the twins and still wins over them, as it does in the CMS.
function lessonButtonText(): Plugin {
  const FONT = /^(font|font-size|font-weight|font-style|line-height)$/
  return {name: 'lesson-button-text', enforce: 'pre', transform(code, id) {
    if (!/\/src\/khi\/components\/[^/]+\.module\.css(\?|$)/.test(id)) return null
    const css = code.replace(/\/\*[\s\S]*?\*\//g, ''), twins: string[] = []
    let start = 0
    while (start < css.length) {
      const open = css.indexOf('{', start)
      if (open < 0) break
      let depth = 1, close = open + 1
      for (; close < css.length && depth > 0; close++) { if (css[close] === '{') depth++; else if (css[close] === '}') depth-- }
      const prelude = css.slice(start, open).trim(), body = css.slice(open + 1, close - 1)
      start = close
      if (prelude.startsWith('@') || body.includes('{')) continue   // rules inside @media keep their own weight
      const fonts = body.split(';').map(d => d.trim()).filter(d => FONT.test(d.slice(0, d.indexOf(':')).trim()))
      if (!fonts.length) continue
      for (const sel of prelude.split(',')) { const m = /^\.([\w-]+)$/.exec(sel.trim()); if (m) twins.push(`button.${m[1]}{${fonts.join(';')}}`) }
    }
    return twins.length ? {code: twins.join('\n') + '\n' + code, map: null} : null
  }}
}

// The lesson code in src/khi is copied from the CMS (ck12-CMS-V2, branch knowhippo-intervention) and keeps its import paths;
// these aliases point them at the copies and at small stand-ins for the two Next.js modules it uses.
export default defineConfig({
  base: './',
  plugins: [lessonButtonText(), react()],
  resolve: {
    alias: [
      {find: '@/lib', replacement: at('./src/khi/lib')},
      {find: '@/components', replacement: at('./src/khi/components')},
      {find: 'next/font/google', replacement: at('./src/shims/next/font/google.ts')},
      {find: 'next/link', replacement: at('./src/shims/next/link.tsx')},
      {find: 'next/navigation', replacement: at('./src/shims/next/navigation.ts')},
    ],
  },
  build: {rollupOptions: {input: {main: at('./index.html')}}},
})
