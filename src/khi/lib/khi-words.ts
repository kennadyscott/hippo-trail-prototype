/**
 * Words to take apart (tool WD; Hippo Know Hows, Reading batch 2, December 2, 2026: "Let's do word work next"). Built for the Grade 3
 * word-work Know-Hows (TEKS 3.2A, 3.2B, 3.3C): syllable types, syllable division, sound-spelling patterns and affixes. Most of the
 * team's notes on today's ones are about the voice saying pieces of words wrong ("reads slash between all the syllable divisions",
 * "VCe is said v-sue"). So the pieces are shown, not said: a word is drawn letter by letter, its syllables are divided on the picture,
 * and Hugo's captions say only whole words and letter names.
 *
 * A scene is up to four words. Each word has its letters (`w`), where it is divided (`cuts`: after that many letters), and may have a
 * label (`tag`) chosen from its own choices (`tags`) or the scene's (`bins`). `lit` is the syllable the label is about (0 is the first),
 * drawn brighter. `hot` is a run of letters to look at ([from, to), counted from 0), like the eigh in weigh. With `cut` a student
 * divides the words by tapping between letters. `at` is the word a Show Me is pointing to (from 1).
 *
 * Pure and stand-alone (no imports), like khi-draft.ts. The drawing is src/components/khi-words.tsx.
 */
export type WDWord = { w: string; cuts: number[]; tag?: string; tags?: string[]; lit?: number; hot?: [number, number] }
export type WDScene = { tool: 'WD'; words: WDWord[]; bins?: string[]; cut?: boolean; at?: number }
export const WD_MAX = { words: 4, letters: 16, tags: 4, text: 30 } as const

const sorted = (list: number[]) => [...new Set(list)].sort((a, b) => a - b)
/** A word's syllables, by its cuts. */
export const wdParts = (x: WDWord): string[] => { const at = [0, ...sorted(x.cuts).filter(c => c > 0 && c < x.w.length), x.w.length]; return at.slice(1).map((e, i) => x.w.slice(at[i], e)) }
/** The labels a word can be given. */
export const wdChoices = (s: WDScene, x: WDWord): string[] => x.tags ?? s.bins ?? []
const setWord = (s: WDScene, n: number, f: (x: WDWord) => WDWord): WDScene => ({ ...s, words: s.words.map((x, i) => (i === n - 1 ? f(x) : x)) })
/** Divide a word after `pos` letters, or take that divide away. */
export const wdCut = (s: WDScene, n: number, pos: number): WDScene => setWord(s, n, x => (pos < 1 || pos >= x.w.length ? x : { ...x, cuts: x.cuts.includes(pos) ? x.cuts.filter(c => c !== pos) : sorted([...x.cuts, pos]) }))
/** Give a word a label (the same label again takes it off). */
export const wdTag = (s: WDScene, n: number, tag: string): WDScene => setWord(s, n, x => { if (!wdChoices(s, x).includes(tag)) return x; const { tag: old, ...rest } = x; return old === tag ? rest : { ...rest, tag } })
export const WD_MOVES: Array<[string, string]> = [['say', 'Just the caption'], ['mark', 'Point to a word: 2 is the second word (0 points to none)'], ['cut', 'Divide a word: 203 divides the second word after its third letter (again takes the divide away)'], ['jump', 'Label a word: 21 gives the second word its first choice']]
export function wdMove(s: WDScene, act: string, value: number): WDScene {
  const v = Math.max(0, Math.round(value))
  if (act === 'mark') { const { at: _a, ...rest } = s; void _a; return v >= 1 && v <= s.words.length ? { ...rest, at: v } : rest }
  if (act === 'cut') { const n = Math.floor(v / 100); return n >= 1 && n <= s.words.length ? { ...wdCut(s, n, v % 100), at: n } : s }
  if (act === 'jump') { const n = Math.floor(v / 10), x = s.words[n - 1], t = x ? wdChoices(s, x)[v % 10 - 1] : undefined; return x && t !== undefined && x.tag !== t ? { ...wdTag(s, n, t), at: n } : s }
  return s
}
/** Do two pictures show the same thing: every word divided in the same places and labelled the same? */
export const wdSame = (a: WDScene, b: WDScene): boolean => a.words.length === b.words.length && a.words.every((x, i) => { const y = b.words[i]; return x.w === y.w && sorted(x.cuts).join() === sorted(y.cuts).join() && (x.tag ?? '') === (y.tag ?? '') })
export const wdReads = (s: WDScene): string => s.words.map(x => `${x.w}${x.cuts.length ? `, divided into ${wdParts(x).length} parts` : ''}${x.tag ? `, labelled ${x.tag}` : ''}`).join('. ')

/**
 * Words written as text, the way the builder and the starters write them. One word per line. A bar divides it (`ro|bot`); a star marks
 * the syllable a label is about (`ro|*bot`); braces mark letters to look at (`w{eigh}`). After the word: `= label` is the label it
 * has, and `? a / b / c` are its own choices. Two lines are about the whole picture: `labels: open / closed` (the choices for every
 * word) and `divide` (the student divides the words).
 */
export function wdParse(text: string): WDScene {
  const s: WDScene = { tool: 'WD', words: [] }, list = (t: string) => [...new Set(t.split('/').map(x => x.trim().slice(0, WD_MAX.text)).filter(Boolean))].slice(0, WD_MAX.tags)
  for (const raw of text.split('\n').map(l => l.trim()).filter(Boolean)) {
    if (/^divide$/i.test(raw)) { s.cut = true; continue }
    const bins = /^labels:\s*(.+)$/i.exec(raw); if (bins) { const b = list(bins[1]); if (b.length >= 2) s.bins = b; continue }
    if (s.words.length >= WD_MAX.words) continue
    const m = /^([^=?]+?)(?:\s*=\s*([^?]+?))?(?:\s*\?\s*(.+))?$/.exec(raw); if (!m) continue
    let w = '', lit: number | undefined, from = -1, hot: [number, number] | undefined; const cuts: number[] = []
    for (const ch of m[1].trim()) { if (ch === '|') { if (w.length) cuts.push(w.length) } else if (ch === '*') lit = cuts.length; else if (ch === '{') from = w.length; else if (ch === '}') { if (from >= 0 && w.length > from) hot = [from, w.length]; from = -1 } else if (/[A-Za-z’']/.test(ch) && w.length < WD_MAX.letters) w += ch }
    if (w.length < 2) continue
    const tags = m[3] ? list(m[3]) : [], tag = m[2]?.trim().slice(0, WD_MAX.text)
    s.words.push({ w, cuts: sorted(cuts.filter(c => c < w.length)), ...(tag ? { tag } : {}), ...(tags.length >= 2 ? { tags } : {}), ...(lit !== undefined ? { lit } : {}), ...(hot ? { hot } : {}) })
  }
  if (!s.words.length) s.words.push({ w: 'robot', cuts: [] })
  return s
}
export function wdText(s: WDScene): string {
  const word = (x: WDWord) => { const cuts = new Set(x.cuts); let out = '', syl = 0
    for (let i = 0; i <= x.w.length; i++) { if (i > 0 && cuts.has(i)) { out += '|'; syl++ } if (x.hot && i === x.hot[1]) out += '}'; if (i === x.w.length) break; if (x.lit === syl && (i === 0 || cuts.has(i))) out += '*'; if (x.hot && i === x.hot[0]) out += '{'; out += x.w[i] }
    return out + (x.tag ? ` = ${x.tag}` : '') + (x.tags ? ` ? ${x.tags.join(' / ')}` : '') }
  return [...(s.bins ? [`labels: ${s.bins.join(' / ')}`] : []), ...(s.cut ? ['divide'] : []), ...s.words.map(word)].join('\n')
}
/** What a student is given, from the finished picture: no labels yet, and no divides when the student is the one dividing. */
export const wdStart = (goal: WDScene): WDScene => ({ ...goal, words: goal.words.map(x => { const { tag: _t, ...rest } = x; void _t; return goal.cut ? { ...rest, cuts: [] } : rest }) })
export const wdBlank = (): WDScene => wdParse('divide\nrabbit\nnapkin')

/** The limits a saved picture keeps. `bad` throws the caller's validation error. */
export function validateWords(v: Record<string, unknown>, bad: (message: string) => never): WDScene {
  const label = (x: unknown): string => (typeof x === 'string' && x.trim().length >= 1 && x.length <= WD_MAX.text && !/[\n=?/|{}*]/.test(x) ? x.trim() : bad(`A label needs 1 to ${WD_MAX.text} characters.`))
  const labels = (x: unknown): string[] => { const l = Array.isArray(x) && x.length >= 2 && x.length <= WD_MAX.tags ? x.map(label) : bad(`Labels to choose from: 2 to ${WD_MAX.tags}.`); if (new Set(l).size !== l.length) bad('The labels must all be different.'); return l }
  const bins = v.bins === undefined ? undefined : labels(v.bins)
  const words = (Array.isArray(v.words) && v.words.length >= 1 && v.words.length <= WD_MAX.words ? v.words : bad(`A picture has 1 to ${WD_MAX.words} words.`)).map((p): WDWord => {
    const o = p && typeof p === 'object' && !Array.isArray(p) ? p as Record<string, unknown> : bad('A word is missing.')
    const w = typeof o.w === 'string' && new RegExp(`^[A-Za-z’']{2,${WD_MAX.letters}}$`).test(o.w) ? o.w : bad(`A word has 2 to ${WD_MAX.letters} letters.`)
    const cuts = Array.isArray(o.cuts) ? sorted(o.cuts.map(c => (Number.isInteger(c) && (c as number) >= 1 && (c as number) < w.length ? (c as number) : bad('A word is divided between two of its letters.')))) : bad('Where a word is divided is missing.')
    const x: WDWord = { w, cuts }, tags = o.tags === undefined ? undefined : labels(o.tags)
    if (tags) x.tags = tags
    if (o.tag !== undefined) { const t = label(o.tag); if (!(tags ?? bins ?? []).includes(t)) bad('A word’s label must be one of its choices.'); x.tag = t }
    if (o.lit !== undefined) { if (!Number.isInteger(o.lit) || (o.lit as number) < 0 || (o.lit as number) > cuts.length) bad('The syllable to look at must be one of the word’s syllables.'); x.lit = o.lit as number }
    if (o.hot !== undefined) { const h = Array.isArray(o.hot) && o.hot.length === 2 && o.hot.every(Number.isInteger) ? o.hot as [number, number] : bad('The letters to look at are missing.'); if (h[0] < 0 || h[1] > w.length || h[0] >= h[1]) bad('The letters to look at must be in the word.'); x.hot = [h[0], h[1]] }
    return x
  })
  const s: WDScene = { tool: 'WD', words, ...(bins ? { bins } : {}), ...(v.cut === true ? { cut: true } : {}) }
  if (v.at !== undefined) { if (!Number.isInteger(v.at) || (v.at as number) < 1 || (v.at as number) > words.length) bad('The word pointed to must be in the picture.'); s.at = v.at as number }
  return s
}
