/**
 * Hippo Basecamp graphic organizers (Kennady, December 1, 2026: "Finish building all the graphic organizers"). The seven that were
 * still outlines in the Toolkit: graph builder, arrays and area models, place value tables, strip diagrams, part-part-whole charts,
 * coordinate grids and input-output tables. Number lines, ten frames and hundreds boards were built earlier (src/lib/khi-steps.ts).
 *
 * This file is the pure part: what each organizer's picture is (its scene), the starting pictures, the changes a Show Me can make, what
 * the picture reads, and the limits a saved scene must keep. It stands alone (no imports), so khi-steps.ts can fold these scenes into
 * the lesson contract. The drawing is src/components/khi-organizers.tsx. docs/knowhippo-intervention.md.
 *
 * They are built for the Toolkit ahead of their lessons: a skill that leads with one waits for its own plan (PLAN_FIRST_TOOLS).
 */
export const ORGANIZER_TOOLS = ['GR', 'AR', 'PVT', 'SD', 'PPW', 'CG', 'IO'] as const
export type OrganizerTool = typeof ORGANIZER_TOOLS[number]
export const isOrganizerTool = (code: string): code is OrganizerTool => (ORGANIZER_TOOLS as readonly string[]).includes(code)

export const GR_KINDS = ['bar', 'picture', 'dot', 'table'] as const
export type GRKind = typeof GR_KINDS[number]
export const GR_EACH = [1, 2, 5, 10] as const
export const GR_MAX = { cats: 6, marks: 10 } as const
export const AR_MAX = { rows: 12, cols: 30, dots: 12 } as const
/** The units a rectangle's sides can be measured in (Hippo Know Hows, December 1, 2026). */
export const AR_UNITS = ['units', 'cm', 'm', 'in', 'ft', 'yd'] as const
export type ARUnit = typeof AR_UNITS[number]
export const PVT_MAX = { top: 6, low: -2, rows: 4 } as const
export const SD_LOOKS = ['parts', 'compare', 'groups'] as const
export type SDLook = typeof SD_LOOKS[number]
export const SD_MAX = { parts: 5, value: 999, groups: 10 } as const
export const PPW_MAX = 100
export const CG_MAX = { points: 12 } as const
export const IO_OPS = ['+', '-', 'x', '/'] as const
export type IOOp = typeof IO_OPS[number]
export const IO_MAX = { rows: 6, input: 999, by: 100 } as const

/**
 * GR graph builder: one graph of up to six categories. kind: a bar graph, a picture graph or a dot plot. vals: the count for each
 * category. each: what one grid line of a bar graph, or one picture, stands for (1, 2, 5 or 10); a dot is always 1. kind table
 * (December 1, 2026, for the Know-Hows on representing data) is a frequency table: each category with its tally marks and its number.
 * title: what the data is about ("Favorite Fruit"). sel: categories picked out (a bar tapped while solving a problem about the graph).
 * lesson and pick are set only while a lesson problem is being worked and are never saved: lesson hides the Toolkit's set-up choices
 * and lets a bar, dot or picture be set by tapping the graph; pick makes a tap choose a category and leaves the counts alone.
 * AR arrays and area models: rows by cols. look dots is an array of counters; look area is a rectangle of unit squares with its side
 * lengths. split: an area model broken after that many columns (4 x 13 as 4 x 10 and 4 x 3); each part is labelled with its own
 * multiplication. bare: the rectangle is drawn without its unit squares, only its side lengths (area is not always shown on a grid).
 * unit: what the sides are measured in. lesson and fixed are set only while a lesson problem is worked and are never saved: lesson
 * hides the Toolkit's set-up choices, fixed also hides the size steppers (the rectangle is given).
 * PVT place value table: several numbers one under another in place value columns (top and low are the highest and lowest place, as
 * powers of ten), for comparing, ordering and adding by place. rows: each number's digits, highest place first.
 * SD strip diagram (bar model, tape diagram). look parts: one strip cut into parts that make a total. compare: two strips, the longer
 * one first, and the difference between them. groups: parts[0] equal groups of parts[1]. hide: the quantity shown as "?": -1 the
 * total, 0 or more a part (in compare, 2 is the difference).
 * PPW part-part-whole chart: a whole and its two parts (a, and the rest), as a number bond or a mat. hide: which one is "?". dots:
 * counters are drawn in each box (to 20).
 * CG coordinate grid: the first quadrant, 0 to size on both axes, with points in the order they were placed (A, B, C…). join: the
 * points are connected in that order.
 * IO input-output table: a rule (op and by) and its inputs. outs: what is written in each output box (null is blank). rule: the rule
 * is shown; hidden, the student works it out from the rows.
 */
export type OrganizerScene =
  | { tool: 'GR'; kind: GRKind; cats: string[]; vals: number[]; each: number; title?: string; sel?: number[]; lesson?: boolean; pick?: boolean }
  | { tool: 'AR'; rows: number; cols: number; look: 'dots' | 'area'; split?: number; bare?: boolean; unit?: ARUnit; lesson?: boolean; fixed?: boolean }
  | { tool: 'PVT'; top: number; low: number; rows: number[][] }
  | { tool: 'SD'; look: SDLook; parts: number[]; hide?: number }
  | { tool: 'PPW'; whole: number; a: number; look: 'bond' | 'mat'; hide?: 'whole' | 'a' | 'b'; dots?: boolean }
  | { tool: 'CG'; size: number; points: [number, number][]; join?: boolean }
  | { tool: 'IO'; op: IOOp; by: number; ins: number[]; outs: (number | null)[]; rule: boolean }
type Of<T extends OrganizerTool> = Extract<OrganizerScene, { tool: T }>
export const isOrganizer = (s: { tool: string }): s is OrganizerScene => isOrganizerTool(s.tool)

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(x)))
/** The place value columns a table can have: their names and the colors of the place value chart. */
export const PVT_PLACES: Record<number, { name: string; color: string }> = {
  [-2]: { name: 'Hundredths', color: '#d9c9ff' }, [-1]: { name: 'Tenths', color: '#ffd3b6' }, 0: { name: 'Ones', color: '#fff35c' }, 1: { name: 'Tens', color: '#9bf78a' }, 2: { name: 'Hundreds', color: '#ee8ff8' },
  3: { name: 'Thousands', color: '#7ecbf2' }, 4: { name: 'Ten Thousands', color: '#a5d97a' }, 5: { name: 'Hundred Thousands', color: '#ffbe76' }, 6: { name: 'Millions', color: '#ff9aa2' },
}
/** The number a row of digits makes. */
export const pvtValue = (digits: number[], top: number): number => Number(digits.reduce((sum, d, i) => sum + d * 10 ** (top - i), 0).toFixed(2))
/** A whole number as the digits of a table whose highest place is `top`. */
export const pvtDigits = (n: number, top: number, low = 0): number[] => Array.from({ length: top - low + 1 }, (_, i) => Math.floor(Math.max(0, n) / 10 ** (top - i)) % 10)
/** The total a strip diagram shows: the sum of its parts, the two amounts of a comparison added (not used), or groups times size. */
export const sdTotal = (s: Of<'SD'>): number => (s.look === 'groups' ? (s.parts[0] ?? 0) * (s.parts[1] ?? 0) : s.look === 'compare' ? Math.abs((s.parts[0] ?? 0) - (s.parts[1] ?? 0)) : s.parts.reduce((a, b) => a + b, 0))
/** What the rule gives for an input. */
export const ioAnswer = (s: Pick<Of<'IO'>, 'op' | 'by'>, input: number): number => (s.op === '+' ? input + s.by : s.op === '-' ? input - s.by : s.op === 'x' ? input * s.by : input / s.by)
export const ioRule = (s: Pick<Of<'IO'>, 'op' | 'by'>): string => (s.op === '+' ? `add ${s.by}` : s.op === '-' ? `subtract ${s.by}` : s.op === 'x' ? `multiply by ${s.by}` : `divide by ${s.by}`)
/** Inputs a rule can take: for dividing they are multiples of the divisor, for subtracting they are at least the number taken away. */
export const ioInputs = (op: IOOp, by: number, n = 5): number[] => Array.from({ length: n }, (_, i) => (op === '/' ? by * (i + 1) : op === '-' ? by + i + 1 : i + 1))
const io = (op: IOOp, by: number, filled: boolean, rule = true): Of<'IO'> => { const ins = ioInputs(op, by); return { tool: 'IO', op, by, ins, outs: ins.map(x => (filled ? ioAnswer({ op, by }, x) : null)), rule } }
const PETS = ['Dog', 'Cat', 'Fish', 'Bird']

/** An empty organizer, ready for a student. `target` sizes it where that makes sense. */
export function organizerBlank(tool: OrganizerTool, target = 0): OrganizerScene {
  switch (tool) {
    case 'GR': return { tool, kind: 'bar', cats: [...PETS], vals: [0, 0, 0, 0], each: 1 }
    case 'AR': return { tool, rows: 1, cols: 1, look: 'dots' }
    case 'PVT': { const top = target > 9999 ? 4 : target > 999 ? 3 : 2; return { tool, top, low: 0, rows: [pvtDigits(0, top), pvtDigits(0, top)] } }
    case 'SD': return { tool, look: 'parts', parts: [0, 0] }
    case 'PPW': return { tool, whole: 0, a: 0, look: 'bond' }
    case 'CG': return { tool, size: 10, points: [] }
    case 'IO': return io('+', clamp(target || 3, 1, 12), false)
  }
}
/** An organizer showing the number `n`, the way a question picture would. */
export function organizerShown(tool: OrganizerTool, n: number): OrganizerScene {
  const k = Math.max(0, Math.round(n))
  switch (tool) {
    case 'GR': return { tool, kind: 'bar', cats: [...PETS], vals: [clamp(k, 0, 10), 4, 2, 6], each: 1 }
    case 'AR': { const total = clamp(k, 1, 100); let rows = 1; for (let r = 1; r <= Math.min(10, Math.floor(Math.sqrt(total))); r++) if (total % r === 0 && total / r <= AR_MAX.dots) rows = r; const cols = Math.min(AR_MAX.dots, total / rows); return { tool, rows, cols: Math.max(1, Math.floor(cols)), look: 'dots' } }
    case 'PVT': { const v = clamp(k, 0, 99999), top = v > 9999 ? 4 : v > 999 ? 3 : 2; return { tool, top, low: 0, rows: [pvtDigits(v, top)] } }
    case 'SD': { const v = clamp(k, 0, SD_MAX.value), a = Math.ceil(v / 2); return { tool, look: 'parts', parts: [a, v - a] } }
    case 'PPW': { const whole = clamp(k, 0, PPW_MAX); return { tool, whole, a: Math.ceil(whole / 2), look: 'bond' } }
    case 'CG': { const x = clamp(k, 0, 10); return { tool, size: 10, points: [[x, clamp(k % 7, 0, 10)]] } }
    case 'IO': return io('+', clamp(k || 3, 1, 12), true)
  }
}
/** The number an organizer's picture stands for, when it has one. */
export function organizerNumber(s: OrganizerScene): number | null {
  switch (s.tool) {
    case 'GR': return s.vals.reduce((a, b) => a + b, 0)
    case 'AR': return s.rows * s.cols
    case 'PVT': return s.rows.length ? pvtValue(s.rows[0], s.top) : null
    case 'SD': return sdTotal(s)
    case 'PPW': return s.whole
    case 'CG': return s.points.length
    case 'IO': return s.by
  }
}
/** What the picture says, in words, for the Toolkit and for screen readers. It names what is there, never an answer that is hidden. */
export function organizerReads(s: OrganizerScene): string {
  switch (s.tool) {
    case 'GR': return `${s.title ? `${s.title}. ` : ''}${s.kind === 'bar' ? 'Bar graph' : s.kind === 'picture' ? 'Picture graph' : s.kind === 'table' ? 'Frequency table' : 'Dot plot'}: ${s.cats.map((c, i) => `${c} ${s.vals[i] ?? 0}`).join(', ')}${s.sel?.length ? `. Chosen: ${s.sel.map(i => s.cats[i]).join(' and ')}` : ''}`
    case 'AR': return s.split && s.look === 'area' ? `${s.rows} × ${s.cols} = (${s.rows} × ${s.split}) + (${s.rows} × ${s.cols - s.split}) = ${s.rows * s.cols}` : `${s.rows} ${s.rows === 1 ? 'row' : 'rows'} of ${s.cols} = ${s.rows * s.cols}`
    case 'PVT': return s.rows.map(r => pvtValue(r, s.top).toLocaleString('en-US')).join(' · ')
    case 'SD': { const v = (i: number) => (s.hide === i ? '?' : String(s.parts[i] ?? 0)), t = s.hide === -1 ? '?' : String(sdTotal(s))
      return s.look === 'groups' ? `${v(0)} groups of ${v(1)} = ${t}` : s.look === 'compare' ? `${v(0)} and ${v(1)}: the difference is ${s.hide === 2 ? '?' : String(sdTotal(s))}` : `${s.parts.map((_, i) => v(i)).join(' + ')} = ${t}` }
    case 'PPW': { const show = (k: 'whole' | 'a' | 'b', n: number) => (s.hide === k ? '?' : String(n)); return `${show('a', s.a)} and ${show('b', s.whole - s.a)} make ${show('whole', s.whole)}` }
    case 'CG': return s.points.length ? s.points.map(([x, y], i) => `${String.fromCharCode(65 + i)} (${x}, ${y})`).join(' · ') : 'No points yet'
    case 'IO': return `${s.rule ? `Rule: ${ioRule(s)}` : 'The rule is hidden'} · ${s.outs.filter(o => o !== null).length} of ${s.outs.length} outputs filled`
  }
}
/** The moves a Show Me can make on each organizer. */
export const ORGANIZER_MOVES: Record<OrganizerTool, Array<[string, string]>> = {
  GR: [['say', 'Just the caption'], ['add', 'Add to a category: 203 adds 3 to the second category'], ['remove', 'Take from a category: 203 takes 3 from the second'], ['mark', 'Point to a category: 2 lights up the second (0 lights none)']],
  AR: [['say', 'Just the caption'], ['add', 'Add rows'], ['remove', 'Take rows away'], ['jump', 'Set the size: 413 is 4 rows of 13'], ['mark', 'Break the area model after this many columns (0 puts it back together)'], ['flip', 'Hide the unit squares of an area model (1) or show them again (0)']],
  PVT: [['say', 'Just the caption'], ['add', 'Write a number on the next row']],
  SD: [['say', 'Just the caption'], ['add', 'Add a part of this size'], ['mark', 'Make one quantity the unknown: 0 the total, 1 the first part, 2 the second (99 shows them all)']],
  PPW: [['say', 'Just the caption'], ['add', 'Move this many into the first part'], ['remove', 'Move this many back to the second part'], ['mark', 'Hide one number: 1 the whole, 2 the first part, 3 the second (0 shows them all)']],
  CG: [['say', 'Just the caption'], ['mark', 'Plot a point: 304 is (3, 4)'], ['join', 'Connect the points in order']],
  IO: [['say', 'Just the caption'], ['mark', 'Fill in the output of this row (1 is the first row)'], ['flip', 'Show the rule (1) or hide it (0)']],
}
/** One Show Me move. Anything an organizer cannot do leaves it as it is. */
export function organizerMove(s: OrganizerScene, act: string, value: number): OrganizerScene {
  const v = Math.max(0, Math.round(value))
  switch (s.tool) {
    case 'GR': { if (act === 'mark') { const { sel: _x, ...flat } = s; void _x; return v >= 1 && v <= s.cats.length ? { ...flat, sel: s.sel?.includes(v - 1) ? s.sel : [...(s.sel ?? []), v - 1].sort((a, b) => a - b) } : flat }
      const i = Math.floor(v / 100) - 1, n = v % 100, max = GR_MAX.marks * s.each; if ((act !== 'add' && act !== 'remove') || i < 0 || i >= s.cats.length) return s
      return { ...s, sel: [i], vals: s.vals.map((x, k) => (k === i ? clamp(act === 'add' ? x + n : x - n, 0, max) : x)) } }   // the category being changed is the one pointed to
    case 'AR': { const most = s.look === 'dots' ? AR_MAX.dots : AR_MAX.cols, { split: _s, ...flat } = s; void _s
      if (act === 'add') return { ...s, rows: clamp(s.rows + Math.max(1, v), 1, AR_MAX.rows) }
      if (act === 'remove') return { ...s, rows: clamp(s.rows - Math.max(1, v), 1, AR_MAX.rows) }
      if (act === 'jump') { const cols = clamp(v % 100 || 1, 1, most); return { ...flat, rows: clamp(Math.floor(v / 100) || 1, 1, AR_MAX.rows), cols, ...(s.split && s.split < cols ? { split: s.split } : {}) } }
      if (act === 'mark') return s.look === 'area' && v >= 1 && v < s.cols ? { ...flat, split: v } : flat
      if (act === 'flip') { const { bare: _b, ...lined } = s; void _b; return s.look === 'area' && v >= 1 ? { ...lined, bare: true } : lined }
      return s }
    case 'PVT': { if (act !== 'add' || s.rows.length >= PVT_MAX.rows) return s; const cap = 10 ** (s.top + 1) - 1; return { ...s, rows: [...s.rows.filter(r => r.some(d => d > 0)), pvtDigits(Math.min(cap, v), s.top, s.low)].slice(0, PVT_MAX.rows) } }
    case 'SD': { const { hide: _h, ...flat } = s; void _h
      if (act === 'add') return s.look === 'parts' && s.parts.length < SD_MAX.parts ? { ...s, parts: [...s.parts.filter((p, i) => p > 0 || i < 1), clamp(v, 0, SD_MAX.value)].slice(0, SD_MAX.parts) } : s
      if (act === 'mark') { const most = s.look === 'compare' ? 2 : s.parts.length - 1, h = v - 1; return v === 99 || h > most ? flat : { ...flat, hide: h } }
      return s }
    case 'PPW': { const { hide: _h, ...flat } = s; void _h
      if (act === 'add') return { ...s, a: clamp(s.a + Math.max(1, v), 0, s.whole) }
      if (act === 'remove') return { ...s, a: clamp(s.a - Math.max(1, v), 0, s.whole) }
      if (act === 'mark') return v === 1 ? { ...flat, hide: 'whole' } : v === 2 ? { ...flat, hide: 'a' } : v === 3 ? { ...flat, hide: 'b' } : flat
      return s }
    case 'CG': { if (act === 'join') return { ...s, join: true }
      if (act !== 'mark') return s
      const x = Math.floor(v / 100), y = v % 100, at = s.points.findIndex(p => p[0] === x && p[1] === y)
      if (x > s.size || y > s.size) return s
      return at >= 0 ? { ...s, points: s.points.filter((_, i) => i !== at) } : s.points.length < CG_MAX.points ? { ...s, points: [...s.points, [x, y]] } : s }
    case 'IO': { if (act === 'flip') return { ...s, rule: v >= 1 }
      if (act !== 'mark' || v < 1 || v > s.ins.length) return s
      return { ...s, outs: s.outs.map((o, i) => (i === v - 1 ? ioAnswer(s, s.ins[i]) : o)) } }
  }
}
/** Ways the Toolkit sets each organizer up, the way a lesson would. */
export const ORGANIZER_PRESETS: Record<OrganizerTool, Array<{ label: string; scene: () => OrganizerScene }>> = {
  GR: [
    { label: 'Bar graph', scene: () => ({ tool: 'GR', kind: 'bar', cats: [...PETS], vals: [5, 3, 2, 4], each: 1 }) },
    { label: 'Bar graph, scale of 2', scene: () => ({ tool: 'GR', kind: 'bar', cats: ['Red', 'Blue', 'Green', 'Yellow'], vals: [8, 12, 6, 10], each: 2 }) },
    { label: 'Picture graph', scene: () => ({ tool: 'GR', kind: 'picture', cats: ['Apples', 'Pears', 'Plums'], vals: [4, 6, 3], each: 1 }) },
    { label: 'Picture graph, each stands for 5', scene: () => ({ tool: 'GR', kind: 'picture', cats: ['Mon', 'Tue', 'Wed', 'Thu'], vals: [15, 25, 10, 20], each: 5 }) },
    { label: 'Dot plot', scene: () => ({ tool: 'GR', kind: 'dot', cats: ['1', '2', '3', '4', '5', '6'], vals: [1, 3, 4, 2, 0, 1], each: 1 }) },
    { label: 'Empty graph', scene: () => organizerBlank('GR') },
  ],
  AR: [
    { label: 'Array: 3 rows of 4', scene: () => ({ tool: 'AR', rows: 3, cols: 4, look: 'dots' }) },
    { label: 'Array: 6 rows of 7', scene: () => ({ tool: 'AR', rows: 6, cols: 7, look: 'dots' }) },
    { label: 'Area model: 4 × 6', scene: () => ({ tool: 'AR', rows: 4, cols: 6, look: 'area' }) },
    { label: 'Area model: 4 × 13, broken at ten', scene: () => ({ tool: 'AR', rows: 4, cols: 13, look: 'area', split: 10 }) },
    { label: 'Area model: 6 × 24, broken at twenty', scene: () => ({ tool: 'AR', rows: 6, cols: 24, look: 'area', split: 20 }) },
  ],
  PVT: [
    { label: 'Compare two numbers', scene: () => ({ tool: 'PVT', top: 2, low: 0, rows: [[3, 4, 7], [3, 7, 4]] }) },
    { label: 'Order three numbers', scene: () => ({ tool: 'PVT', top: 3, low: 0, rows: [[2, 0, 5, 8], [2, 5, 0, 8], [2, 0, 8, 5]] }) },
    { label: 'Tens and ones', scene: () => ({ tool: 'PVT', top: 1, low: 0, rows: [[4, 6], [2, 9]] }) },
    { label: 'To ten thousands', scene: () => ({ tool: 'PVT', top: 4, low: 0, rows: [[1, 2, 4, 5, 0], [1, 2, 5, 4, 0]] }) },
    { label: 'Decimals to hundredths', scene: () => ({ tool: 'PVT', top: 1, low: -2, rows: [[0, 3, 4, 5], [0, 3, 5, 4]] }) },
    { label: 'Empty table', scene: () => organizerBlank('PVT') },
  ],
  SD: [
    { label: 'Two parts and a total', scene: () => ({ tool: 'SD', look: 'parts', parts: [8, 5] }) },
    { label: 'A missing part', scene: () => ({ tool: 'SD', look: 'parts', parts: [27, 18], hide: 1 }) },
    { label: 'Three parts, total unknown', scene: () => ({ tool: 'SD', look: 'parts', parts: [120, 75, 40], hide: -1 }) },
    { label: 'Compare two amounts', scene: () => ({ tool: 'SD', look: 'compare', parts: [42, 28], hide: 2 }) },
    { label: 'Equal groups', scene: () => ({ tool: 'SD', look: 'groups', parts: [4, 6], hide: -1 }) },
  ],
  PPW: [
    { label: 'Number bond', scene: () => ({ tool: 'PPW', whole: 7, a: 3, look: 'bond' }) },
    { label: 'Number bond with counters', scene: () => ({ tool: 'PPW', whole: 8, a: 5, look: 'bond', dots: true }) },
    { label: 'Mat with counters', scene: () => ({ tool: 'PPW', whole: 10, a: 6, look: 'mat', dots: true }) },
    { label: 'A missing part', scene: () => ({ tool: 'PPW', whole: 9, a: 4, look: 'bond', hide: 'b' }) },
    { label: 'A missing whole', scene: () => ({ tool: 'PPW', whole: 12, a: 7, look: 'mat', hide: 'whole' }) },
  ],
  CG: [
    { label: 'Empty grid', scene: () => organizerBlank('CG') },
    { label: 'Three points', scene: () => ({ tool: 'CG', size: 10, points: [[2, 3], [5, 7], [8, 4]] }) },
    { label: 'A rectangle, connected', scene: () => ({ tool: 'CG', size: 10, points: [[2, 2], [7, 2], [7, 6], [2, 6], [2, 2]], join: true }) },
  ],
  IO: [
    { label: 'Add 3, outputs blank', scene: () => io('+', 3, false) },
    { label: 'Multiply by 4, outputs blank', scene: () => io('x', 4, false) },
    { label: 'Subtract 5, filled in', scene: () => io('-', 5, true) },
    { label: 'Divide by 2, outputs blank', scene: () => io('/', 2, false) },
    { label: 'Find the rule (multiply by 6)', scene: () => io('x', 6, true, false) },
  ],
}
/** One line under the Toolkit's number box, saying how each organizer is used. */
export const ORGANIZER_HELP: Record<OrganizerTool, string> = {
  GR: 'Choose the kind of graph, then use + and − under each category. On a bar graph or picture graph, “counts by” sets what one line or one picture stands for.',
  AR: '“Show this number” makes an array with that many counters. Change the rows and columns with the buttons. On an area model, tap a column to break the rectangle there.',
  PVT: '“Show this number” writes it on the first row. Tap a digit to change it. Add a row to compare, order or add numbers place by place.',
  SD: '“Show this number” splits it into two parts. Type each amount, choose which one is the unknown, and switch between parts, comparing and equal groups.',
  PPW: '“Show this number” makes it the whole. Move counters between the two parts with the buttons, and hide one number to ask for it.',
  CG: 'Tap where two grid lines cross to plot a point. Tap a point again to take it off. Points are named A, B, C in the order they are placed.',
  IO: 'The number is the rule’s number. Type an output for each input. Hide the rule to ask students to find it from the rows.',
}
/**
 * The limits a saved organizer keeps. `bad` throws the caller's validation error, so this file stays free of imports.
 */
export function validateOrganizer(v: Record<string, unknown>, bad: (message: string) => never): OrganizerScene {
  const int = (x: unknown, lo: number, hi: number, what: string): number => (Number.isInteger(x) && (x as number) >= lo && (x as number) <= hi ? (x as number) : bad(`${what} must be a whole number from ${lo} to ${hi}.`))
  const arr = (x: unknown, lo: number, hi: number, what: string): unknown[] => (Array.isArray(x) && x.length >= lo && x.length <= hi ? x : bad(`${what}: ${lo} to ${hi}.`))
  switch (v.tool) {
    case 'GR': {
      const kind = GR_KINDS.find(k => k === v.kind) ?? bad('Choose a bar graph, a picture graph, a dot plot or a frequency table.'), each = GR_EACH.find(e => e === v.each) ?? bad('A graph counts by 1, 2, 5 or 10.')
      if (kind === 'dot' && each !== 1) bad('Each dot on a dot plot is 1.')
      const cats = arr(v.cats, 2, GR_MAX.cats, 'Categories').map(c => (typeof c === 'string' && c.trim().length >= 1 && c.trim().length <= 12 ? c.trim() : bad('A category name has 1 to 12 characters.')))
      const vals = arr(v.vals, cats.length, cats.length, 'A count for each category').map(x => int(x, 0, GR_MAX.marks * each, 'A count'))
      if (kind === 'picture' && vals.some(x => (x * 2) % each !== 0)) bad('On a picture graph each count is a whole or half number of pictures.')
      const g: Of<'GR'> = { tool: 'GR', kind, cats, vals, each }
      if (v.title !== undefined) { const t = typeof v.title === 'string' ? v.title.trim() : ''; if (t.length < 1 || t.length > 30) bad('A graph title has 1 to 30 characters.'); g.title = t }
      if (v.sel !== undefined) { const sel = [...new Set(arr(v.sel, 0, cats.length, 'Chosen categories').map(x => int(x, 0, cats.length - 1, 'A chosen category')))].sort((a, b) => a - b); if (sel.length) g.sel = sel }
      return g
    }
    case 'AR': {
      const look = v.look === 'area' ? 'area' as const : v.look === 'dots' ? 'dots' as const : bad('Choose an array or an area model.'), rows = int(v.rows, 1, AR_MAX.rows, 'Rows'), cols = int(v.cols, 1, look === 'dots' ? AR_MAX.dots : AR_MAX.cols, 'Columns')
      const o: Of<'AR'> = { tool: 'AR', rows, cols, look }
      if (v.split !== undefined) { if (look !== 'area' || cols < 2) bad('Only an area model with 2 or more columns can be broken apart.'); o.split = int(v.split, 1, cols - 1, 'Where the area model breaks') }
      if (v.bare === true) { if (look !== 'area') bad('Only an area model can be drawn without its squares.'); o.bare = true }
      if (v.unit !== undefined) o.unit = AR_UNITS.find(u => u === v.unit) ?? bad('Choose a unit for the sides.')
      return o
    }
    case 'PVT': {
      const top = int(v.top, 0, PVT_MAX.top, 'The highest place'), low = int(v.low, PVT_MAX.low, 0, 'The lowest place'), n = top - low + 1
      const rows = arr(v.rows, 1, PVT_MAX.rows, 'Rows in the table').map(r => arr(r, n, n, 'Digits in a row').map(d => int(d, 0, 9, 'A digit')))
      return { tool: 'PVT', top, low, rows }
    }
    case 'SD': {
      const look = SD_LOOKS.find(k => k === v.look) ?? bad('Choose parts, comparing or equal groups.')
      const raw = arr(v.parts, 2, look === 'parts' ? SD_MAX.parts : 2, 'Amounts on the strip')
      const parts = look === 'groups' ? [int(raw[0], 1, SD_MAX.groups, 'Equal groups'), int(raw[1], 0, SD_MAX.value, 'The size of each group')] : raw.map(p => int(p, 0, SD_MAX.value, 'An amount'))
      const o: Of<'SD'> = { tool: 'SD', look, parts }
      if (v.hide !== undefined) o.hide = int(v.hide, -1, look === 'compare' ? 2 : parts.length - 1, 'The unknown')
      if (look === 'compare' && o.hide === -1) bad('When comparing, the unknown is one of the two amounts or the difference.')
      return o
    }
    case 'PPW': {
      const whole = int(v.whole, 0, PPW_MAX, 'The whole'), o: Of<'PPW'> = { tool: 'PPW', whole, a: int(v.a, 0, whole, 'The first part'), look: v.look === 'mat' ? 'mat' : v.look === 'bond' ? 'bond' : bad('Choose a number bond or a mat.') }
      if (v.hide !== undefined) o.hide = v.hide === 'whole' || v.hide === 'a' || v.hide === 'b' ? v.hide : bad('Hide the whole or one of the parts.')
      if (v.dots === true) o.dots = true
      return o
    }
    case 'CG': {
      const size = v.size === 5 ? 5 : v.size === 10 ? 10 : bad('A coordinate grid goes to 5 or to 10.')
      const points = arr(v.points, 0, CG_MAX.points, 'Points').map((p): [number, number] => { const q = arr(p, 2, 2, 'A point'); return [int(q[0], 0, size, 'x'), int(q[1], 0, size, 'y')] })
      return { tool: 'CG', size, points, ...(v.join === true ? { join: true } : {}) }
    }
    case 'IO': {
      const op = IO_OPS.find(k => k === v.op) ?? bad('A rule adds, subtracts, multiplies or divides.'), by = int(v.by, 1, IO_MAX.by, 'The rule’s number')
      const ins = arr(v.ins, 2, IO_MAX.rows, 'Inputs').map(x => int(x, 0, IO_MAX.input, 'An input'))
      if (op === '-' && ins.some(x => x < by)) bad('An input cannot be less than the number the rule takes away.')
      if (op === '/' && ins.some(x => x % by !== 0)) bad('With a dividing rule, every input must divide evenly.')
      const outs = arr(v.outs, ins.length, ins.length, 'An output box for each input').map(x => (x === null ? null : int(x, 0, 99999, 'An output')))
      return { tool: 'IO', op, by, ins, outs, rule: v.rule === true }
    }
    default: return bad('Reload: that tool is not available yet.')
  }
}
