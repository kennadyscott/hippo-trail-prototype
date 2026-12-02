/**
 * A passage to mark (tool PS; Hippo Know Hows, Reading batch 3, December 2, 2026: "Passage (15)"). Built for the Grade 3 Know-Hows on
 * reading a text (TEKS 3.3A, 3.4, 3.6B, 3.8A, 3.9A, 3.9D, 3.10A to D). Stacey's notes on today's ones: "This does not assess
 * comprehension", wrong choices that "aren't in the passage at all", headings that showed as ## and did not turn bold. So here the
 * passage is on screen, drawn properly, and the student marks it: every choice is a piece of the passage itself.
 *
 * A passage is a title and up to twelve lines. A line is plain text, a heading, a caption or a bullet. Inside a line, some pieces can
 * be tapped (`pick`): a sentence, a word, a heading. `picked` lists the tapped pieces by their place among the pieces that can be tapped
 * (from 1). A passage may also ask for a label (`ask`, with `tags` to choose from and the chosen `tag`): its theme, its author's
 * purpose, how it is organized. `at` is the piece a Show Me is pointing to.
 *
 * Pure and stand-alone (no imports). The drawing is src/components/khi-passage.tsx.
 */
export type PSPart = { t: string; pick?: boolean; bold?: boolean }
export type PSLine = { kind?: 'h' | 'c' | 'b'; parts: PSPart[] }
export type PSScene = { tool: 'PS'; title?: string; lines: PSLine[]; picked: number[]; ask?: string; tags?: string[]; tag?: string; at?: number }
export const PS_MAX = { lines: 12, parts: 10, text: 1100, title: 60, ask: 90, tags: 4, tag: 60 } as const

const sorted = (l: number[]) => [...new Set(l)].sort((a, b) => a - b)
/** How many pieces of the passage can be tapped. */
export const psCount = (s: PSScene): number => s.lines.reduce((n, l) => n + l.parts.filter(p => p.pick).length, 0)
/** The words of the nth piece that can be tapped. */
export const psPiece = (s: PSScene, n: number): string => { let k = 0; for (const l of s.lines) for (const p of l.parts) if (p.pick && ++k === n) return p.t; return '' }
export const psTap = (s: PSScene, n: number): PSScene => (n < 1 || n > psCount(s) ? s : { ...s, picked: s.picked.includes(n) ? s.picked.filter(k => k !== n) : sorted([...s.picked, n]) })
export const psTag = (s: PSScene, tag: string): PSScene => { if (!(s.tags ?? []).includes(tag)) return s; const { tag: old, ...rest } = s; return old === tag ? rest : { ...rest, tag } }
export const PS_MOVES: Array<[string, string]> = [['say', 'Just the caption'], ['mark', 'Mark a piece of the passage: 3 is the third piece that can be tapped (0 clears every mark)'], ['jump', 'Choose a label: 2 is the second choice'], ['flip', 'Point to a piece without marking it (0 points to none)']]
export function psMove(s: PSScene, act: string, value: number): PSScene {
  const v = Math.max(0, Math.round(value)), { at: _a, ...flat } = s; void _a
  if (act === 'mark') return v === 0 ? { ...flat, picked: [] } : v <= psCount(s) && !s.picked.includes(v) ? { ...psTap(flat, v), at: v } : s
  if (act === 'jump') { const t = (s.tags ?? [])[v - 1]; return t !== undefined && s.tag !== t ? psTag(flat, t) : s }
  if (act === 'flip') return v >= 1 && v <= psCount(s) ? { ...flat, at: v } : flat
  return s
}
export const psSame = (a: PSScene, b: PSScene): boolean => sorted(a.picked).join() === sorted(b.picked).join() && (a.tag ?? '') === (b.tag ?? '')
/** What a student is given, from the finished passage: nothing marked and no label chosen. */
export const psStart = (goal: PSScene): PSScene => { const { tag: _t, at: _a, ...rest } = goal; void _t; void _a; return { ...rest, picked: [] } }
export const psReads = (s: PSScene): string => `${s.title ? s.title + '. ' : ''}${s.lines.map(l => l.parts.map(p => p.t).join('')).join(' ')}${s.picked.length ? ` Marked: ${s.picked.map(n => psPiece(s, n)).join(' / ')}` : ''}${s.tag ? ` Label: ${s.tag}` : ''}`

/**
 * A passage written as text, the way the builder and the starters write it. `title: The Ant` names it. Each line of text is a line of
 * the passage; `# ` in front makes a heading, `> ` a caption and `- ` a bullet. A piece that can be tapped is in square brackets, and a
 * star marks one that should be tapped: `[The ant kept working.] [*Hard work pays off.]`. Two stars make words bold: `**habitat**`.
 * `ask: What is the theme?`, `labels: a / b / c` and `label: b` set the label question, its choices and the right one.
 */
export function psParse(text: string): PSScene {
  const s: PSScene = { tool: 'PS', lines: [], picked: [] }; let n = 0, used = 0
  for (const raw of text.split('\n').map(l => l.trim()).filter(Boolean)) {
    const head = /^(title|ask|labels|label):\s*(.*)$/i.exec(raw)
    if (head) { const k = head[1].toLowerCase(), v = head[2].trim(); if (!v) continue
      if (k === 'title') s.title = v.slice(0, PS_MAX.title); else if (k === 'ask') s.ask = v.slice(0, PS_MAX.ask); else if (k === 'label') s.tag = v.slice(0, PS_MAX.tag)
      else { const t = [...new Set(v.split('/').map(x => x.trim().slice(0, PS_MAX.tag)).filter(Boolean))].slice(0, PS_MAX.tags); if (t.length >= 2) s.tags = t }
      continue }
    if (s.lines.length >= PS_MAX.lines) continue
    const m = /^(#|>|-)\s+(.*)$/.exec(raw), kind = m ? ({ '#': 'h', '>': 'c', '-': 'b' } as const)[m[1] as '#' | '>' | '-'] : undefined, body = m ? m[2] : raw, parts: PSPart[] = []
    const plain = (t: string, pick: boolean) => { for (const [i, seg] of t.split('**').entries()) if (seg && parts.length < PS_MAX.parts && used < PS_MAX.text) { parts.push({ t: seg, ...(pick ? { pick: true } : {}), ...(i % 2 ? { bold: true } : {}) }); used += seg.length } }
    const re = /\[(\*?)([^\]]*)\]|[^[]+/g; let x: RegExpExecArray | null
    while ((x = re.exec(body))) { if (x[2] === undefined) { plain(x[0], false); continue }
      // Inside the brackets: one star in front marks a piece to tap; two stars on each side make it bold; three in front is both.
      const inner = x[1] + x[2], bold = /^\*?\*\*.+\*\*$/.test(inner), star = bold ? inner.startsWith('***') : inner.startsWith('*'), t = inner.replace(/^\*+|\*\*$/g, '')
      if (!t.trim() || parts.length >= PS_MAX.parts || used >= PS_MAX.text) continue; parts.push({ t, pick: true, ...(bold ? { bold: true } : {}) }); used += t.length; n++; if (star) s.picked.push(n) }
    if (parts.length) s.lines.push({ ...(kind ? { kind } : {}), parts })
  }
  if (!s.lines.length) s.lines.push({ parts: [{ t: 'Write the passage here.', pick: true }] })
  if (s.tag && !(s.tags ?? []).includes(s.tag)) delete s.tag
  return s
}
export function psText(s: PSScene): string {
  let n = 0; const mark = { h: '# ', c: '> ', b: '- ' } as const
  const lines = s.lines.map(l => (l.kind ? mark[l.kind] : '') + l.parts.map(p => (p.pick ? `[${s.picked.includes(++n) ? '*' : ''}${p.bold ? `**${p.t}**` : p.t}]` : p.bold ? `**${p.t}**` : p.t)).join(''))
  return [...(s.title ? [`title: ${s.title}`] : []), ...lines, ...(s.ask ? [`ask: ${s.ask}`] : []), ...(s.tags ? [`labels: ${s.tags.join(' / ')}`] : []), ...(s.tag ? [`label: ${s.tag}`] : [])].join('\n')
}
export const psBlank = (): PSScene => psParse('title: The Garden\n[The beds were dry and cracked.] [Mia carried water every morning.] [By June the first green leaves came up.]')

/** The limits a saved passage keeps. `bad` throws the caller's validation error. */
export function validatePassage(v: Record<string, unknown>, bad: (message: string) => never): PSScene {
  const str = (x: unknown, max: number, what: string): string => (typeof x === 'string' && x.trim().length >= 1 && x.length <= max && !/[\n[\]]/.test(x) ? x : bad(`${what} needs 1 to ${max} characters, with no square brackets.`))
  let used = 0
  const lines = (Array.isArray(v.lines) && v.lines.length >= 1 && v.lines.length <= PS_MAX.lines ? v.lines : bad(`A passage has 1 to ${PS_MAX.lines} lines.`)).map((l): PSLine => {
    const o = l && typeof l === 'object' && !Array.isArray(l) ? l as Record<string, unknown> : bad('A line of the passage is missing.')
    const parts = (Array.isArray(o.parts) && o.parts.length >= 1 && o.parts.length <= PS_MAX.parts ? o.parts : bad(`A line has 1 to ${PS_MAX.parts} pieces.`)).map((p): PSPart => {
      const q = p && typeof p === 'object' && !Array.isArray(p) ? p as Record<string, unknown> : bad('A piece of the passage is missing.'), t = typeof q.t === 'string' && q.t.length >= 1 && q.t.length <= 400 && !/[\n[\]]/.test(q.t) && (q.pick !== true || q.t.trim().length > 0) ? q.t : bad('A piece of the passage needs 1 to 400 characters, with no square brackets.'); used += t.length
      return { t, ...(q.pick === true ? { pick: true } : {}), ...(q.bold === true ? { bold: true } : {}) } })
    const kind = o.kind === undefined ? undefined : o.kind === 'h' || o.kind === 'c' || o.kind === 'b' ? o.kind : bad('A line is plain text, a heading, a caption or a bullet.')
    return { ...(kind ? { kind } : {}), parts } })
  if (used > PS_MAX.text) bad(`A passage has up to ${PS_MAX.text} characters.`)
  const s: PSScene = { tool: 'PS', lines, picked: [] }, count = psCount(s), place = (x: unknown, what: string) => (Number.isInteger(x) && (x as number) >= 1 && (x as number) <= count ? (x as number) : bad(`${what} must be a piece of the passage that can be tapped.`))
  s.picked = sorted((Array.isArray(v.picked) ? v.picked : bad('The marked pieces are missing.')).map(x => place(x, 'A marked piece')))
  if (v.title !== undefined) s.title = str(v.title, PS_MAX.title, 'The title')
  if (v.ask !== undefined) s.ask = str(v.ask, PS_MAX.ask, 'The label question')
  if (v.tags !== undefined) { const t = Array.isArray(v.tags) && v.tags.length >= 2 && v.tags.length <= PS_MAX.tags ? v.tags.map(x => str(x, PS_MAX.tag, 'A label')) : bad(`Labels to choose from: 2 to ${PS_MAX.tags}.`); if (new Set(t).size !== t.length) bad('The labels must all be different.'); s.tags = t }
  if (v.tag !== undefined) { const t = str(v.tag, PS_MAX.tag, 'The label'); if (!(s.tags ?? []).includes(t)) bad('The label must be one of the choices.'); s.tag = t }
  if (v.at !== undefined) s.at = place(v.at, 'The piece pointed to')
  return s
}
