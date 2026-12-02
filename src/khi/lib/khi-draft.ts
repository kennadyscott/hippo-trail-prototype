/**
 * A draft to edit (tool ED; Hippo Know Hows, December 1, 2026). Built for the Grade 3 editing Know-Hows (TEKS 3.11D: "edit drafts using
 * standard English conventions"). The team's note on today's ones: "This is not editing, it is just completing the sentence" and "it is
 * just choosing the sentence that is wrong." So here the student edits: the draft is on screen, and they tap a word or a mark and fix it.
 *
 * A draft is a few lines of pieces. A piece is a word (or a word with its punctuation). A piece with `opts` can be changed: a tap offers
 * its choices, and the one chosen replaces it. An empty piece with choices is a place where a mark may be missing. `glue` joins a piece to
 * the one before it with no space (a mark after a word). With `caps` every word can be tapped to switch its first letter between a
 * capital and a small letter. `at` is the piece a Show Me is pointing to. `was` is what a piece said before it was changed; it is only
 * for drawing the edit (the old word crossed out) and is never saved.
 *
 * Pure and stand-alone (no imports), like khi-organizers.ts. The drawing is src/components/khi-draft.tsx.
 */
export type EDPiece = { t: string; opts?: string[]; glue?: boolean; was?: string }
export type EDScene = { tool: 'ED'; lines: EDPiece[][]; caps?: boolean; at?: number }
export const ED_MAX = { lines: 6, pieces: 24, opts: 4, text: 28 } as const

/** Every piece in reading order, with where it sits. A piece's number (from 1) is its place in this list. */
export const edPieces = (s: EDScene): EDPiece[] => s.lines.flat()
const mapPiece = (s: EDScene, n: number, f: (p: EDPiece) => EDPiece): EDScene => { let k = 0; return { ...s, lines: s.lines.map(l => l.map(p => (++k === n ? f(p) : p))) } }
/** A piece with new words: the old words are remembered for drawing until it is changed back. */
const reword = (p: EDPiece, t: string): EDPiece => { const { was, ...rest } = p, old = was ?? p.t; return t === old ? { ...rest, t } : { ...rest, t, was: old } }
/** A word with its first letter switched between a capital and a small letter (the first letter, past any opening mark). */
export const edFlip = (t: string): string => { const i = t.search(/[A-Za-z]/); if (i < 0) return t; const c = t[i]; return t.slice(0, i) + (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()) + t.slice(i + 1) }
/** The student (or Hugo) picks a choice for a piece. */
export const edChoose = (s: EDScene, n: number, t: string): EDScene => mapPiece(s, n, p => (p.opts?.includes(t) ? reword(p, t) : p))
/** The student (or Hugo) switches a word's first letter. */
export const edCap = (s: EDScene, n: number): EDScene => (s.caps ? mapPiece(s, n, p => (p.opts || !/[A-Za-z]/.test(p.t) ? p : reword(p, edFlip(p.t)))) : s)
/** What a Show Me can do: point to a piece, change a piece to one of its choices, or switch a word's first letter. */
export const ED_MOVES: Array<[string, string]> = [['say', 'Just the caption'], ['mark', 'Point to a piece of the draft: 4 is the fourth piece (0 points to none)'], ['jump', 'Change a piece: 42 changes the fourth piece to its second choice'], ['flip', 'Switch the first letter of a word between capital and small: 4 is the fourth piece']]
export function edMove(s: EDScene, act: string, value: number): EDScene {
  const v = Math.max(0, Math.round(value)), all = edPieces(s)
  if (act === 'mark') { const { at: _a, ...rest } = s; void _a; return v >= 1 && v <= all.length ? { ...rest, at: v } : rest }
  if (act === 'jump') { const n = Math.floor(v / 10), k = v % 10, p = all[n - 1]; return p?.opts && k >= 1 && k <= p.opts.length ? { ...edChoose(s, n, p.opts[k - 1]), at: n } : s }
  if (act === 'flip') return v >= 1 && v <= all.length ? { ...edCap(s, v), at: v } : s
  return s
}
/** The finished draft drawn as an edit of the starting one: every piece that differs remembers what it said. */
export function edMarked(start: EDScene, goal: EDScene): EDScene {
  const before = edPieces(start); let k = 0
  return { ...goal, lines: goal.lines.map(l => l.map(p => { const old = before[k++]?.t; return old !== undefined && old !== p.t ? { ...p, was: old } : p })) }
}
/**
 * When the builder rewrites a starting draft, the finished one follows it: each piece keeps its edit where the same edit can still be
 * made (the same choice is still offered, or the word still differs only in its first letter), and is the starting piece otherwise.
 */
export function edCarry(start: EDScene, oldGoal: EDScene): EDScene {
  const old = edPieces(oldGoal), same = old.length === edPieces(start).length; let k = 0
  return { ...start, lines: start.lines.map(l => l.map(p => { const g = old[k++]; if (!same || !g || g.t === p.t) return p
    return p.opts ? (p.opts.includes(g.t) ? { ...p, t: g.t } : p) : start.caps && g.t.toLowerCase() === p.t.toLowerCase() ? { ...p, t: g.t } : p })) }
}
/** Do two drafts read the same, piece for piece? */
export const edSame = (a: EDScene, b: EDScene): boolean => { const x = edPieces(a), y = edPieces(b); return x.length === y.length && x.every((p, i) => p.t === y[i].t) }
/** The draft as plain sentences, for screen readers and for Hugo. */
export const edLine = (line: EDPiece[]): string => line.map((p, i) => (i && !p.glue && p.t ? ' ' : '') + p.t).join('')
export const edReads = (s: EDScene): string => s.lines.map(edLine).join(' ')

/**
 * A draft written as text, the way the builder edits it. One line per line of the draft. A piece that can be changed is in square
 * brackets with its choices, what the draft shows first: `Yesterday we [walk|walked|walks] to the park.` A place for a mark is a bracket
 * right after a word, with _ for nothing: `Where is my hat[_|.|?]`. Brackets right after a word join to it with no space.
 */
export function edParse(text: string, caps = false): EDScene {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean).slice(0, ED_MAX.lines).map(line => {
    const out: EDPiece[] = [], re = /\[([^\]]*)\]|[^\s[]+/g; let m: RegExpExecArray | null, end = -1
    while ((m = re.exec(line)) && out.length < ED_MAX.pieces) {
      const glue = m.index === end && out.length > 0; end = m.index + m[0].length
      if (m[1] === undefined) { out.push({ t: m[0].slice(0, ED_MAX.text), ...(glue ? { glue: true } : {}) }); continue }
      const opts = [...new Set(m[1].split('|').map(o => o.trim()).map(o => (o === '_' ? '' : o.slice(0, ED_MAX.text))))].slice(0, ED_MAX.opts)
      if (opts.length >= 2) out.push({ t: opts[0], opts, ...(glue ? { glue: true } : {}) }); else if (opts[0]) out.push({ t: opts[0], ...(glue ? { glue: true } : {}) })
    }
    return out
  }).filter(l => l.length)
  return { tool: 'ED', lines: lines.length ? lines : [[{ t: 'Write' }, { t: 'the' }, { t: 'draft' }, { t: 'here.' }]], ...(caps ? { caps: true } : {}) }
}
/** The same draft back as text. A changed piece is written with what it shows now first. */
export const edText = (s: EDScene): string => s.lines.map(l => l.map((p, i) => (i && !p.glue ? ' ' : '') + (p.opts ? `[${[p.t, ...p.opts.filter(o => o !== p.t)].map(o => o || '_').join('|')}]` : p.t)).join('')).join('\n')
/** A small draft for a new problem or a Toolkit look. */
export const edBlank = (): EDScene => edParse('Yesterday we [walk|walked|will walk] to the park.\nMy dog [ran|runs|will run] ahead of us.')

/** The limits a saved draft keeps. `bad` throws the caller's validation error. */
export function validateDraft(v: Record<string, unknown>, bad: (message: string) => never): EDScene {
  const str = (x: unknown, what: string, empty = false): string => (typeof x === 'string' && x.length <= ED_MAX.text && (empty || x.trim().length > 0) && !/[\n[\]|]/.test(x) ? x : bad(`${what} needs 1 to ${ED_MAX.text} characters, with no brackets or bars.`))
  const lines = Array.isArray(v.lines) && v.lines.length >= 1 && v.lines.length <= ED_MAX.lines ? v.lines : bad(`A draft has 1 to ${ED_MAX.lines} lines.`)
  const out = lines.map(l => (Array.isArray(l) && l.length >= 1 && l.length <= ED_MAX.pieces ? l : bad(`A line of a draft has 1 to ${ED_MAX.pieces} pieces.`)).map((p): EDPiece => {
    const o = p && typeof p === 'object' && !Array.isArray(p) ? p as Record<string, unknown> : bad('A piece of the draft is missing.')
    if (o.opts === undefined) return { t: str(o.t, 'A word'), ...(o.glue === true ? { glue: true } : {}) }
    const opts = Array.isArray(o.opts) && o.opts.length >= 2 && o.opts.length <= ED_MAX.opts ? o.opts.map(x => str(x, 'A choice', true)) : bad(`A piece that can be changed has 2 to ${ED_MAX.opts} choices.`)
    if (new Set(opts).size !== opts.length) bad('The choices for a piece must all be different.')
    const t = str(o.t, 'A word', true); if (!opts.includes(t)) bad('What a piece shows must be one of its choices.')
    return { t, opts, ...(o.glue === true ? { glue: true } : {}) }
  }))
  const count = out.flat().length, s: EDScene = { tool: 'ED', lines: out }
  if (v.caps === true) s.caps = true
  if (v.at !== undefined) { if (!Number.isInteger(v.at) || (v.at as number) < 1 || (v.at as number) > count) bad('The piece pointed to must be in the draft.'); s.at = v.at as number }
  return s
}
