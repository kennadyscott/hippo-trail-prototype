/**
 * Hippo Basecamp: the last fourteen tools (Kennady, December 1, 2026: "I want to finish building all of our tools first"). Rulers,
 * nonstandard measuring tools, balance scales, liquid volume tools, clocks, coins and bills, geoboards, pattern blocks, tangrams,
 * geometric solids, unit cubes, protractors, fraction towers and Cuisenaire rods.
 *
 * Like src/lib/khi-organizers.ts this file imports nothing, so khi-steps.ts can use it without a cycle and the prototype can copy
 * it as it is. A scene is plain data: what the tool shows and what a student has done on it. validateKit keeps every limit, so a
 * saved picture cannot go outside what the drawings can show. No lesson uses these tools yet: each family is planned first.
 */
export const KIT_TOOLS = ['RUL', 'NS', 'BAL', 'LV', 'CLK', 'CN', 'GB', 'PB', 'TAN', 'SOL', 'UC', 'PRO', 'FT', 'CR'] as const
export type KitTool = typeof KIT_TOOLS[number]
export const isKitTool = (code: string): code is KitTool => (KIT_TOOLS as readonly string[]).includes(code)

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(x)))
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/* ---------- Things to measure ---------- */
export const THINGS = { pencil: '#f5b942', crayon: '#e8553d', ribbon: '#e879b9', straw: '#5bb8e8', marker: '#4f9d69', worm: '#c98a6b' } as const
export type Thing = keyof typeof THINGS
const isThing = (x: unknown): x is Thing => typeof x === 'string' && x in THINGS

/* ---------- Rulers ---------- */
/** A ruler's lengths, and how many tick marks each unit can be cut into. Lengths on a ruler are kept in tick marks. */
export const RUL = { in: { name: 'inch', plural: 'inches', lens: [6, 12], pers: [1, 2, 4] }, cm: { name: 'centimeter', plural: 'centimeters', lens: [10, 15, 20, 30], pers: [1, 10] } } as const
export type RulUnit = keyof typeof RUL
/** A length in tick marks as words: 2 and one half, 3 and three fourths, 7.5. Fractions are spelled out, never written with a slash. */
export function tickWords(ticks: number, per: number): string {
  if (per === 10) return String(ticks / 10)
  const whole = Math.floor(ticks / per), rest = ticks - whole * per
  if (!rest) return String(whole)
  const part = rest * 2 === per ? 'one half' : per === 4 ? (rest === 1 ? 'one fourth' : 'three fourths') : `${rest} of ${per}`
  return whole ? `${whole} and ${part}` : part
}

/* ---------- Nonstandard measuring tools ---------- */
/** Each unit's length in cells. A thing to measure is 2 to 24 cells long. */
export const NS_UNITS = { cube: { name: 'cube', plural: 'cubes', size: 1, color: '#7dd3fc' }, clip: { name: 'paper clip', plural: 'paper clips', size: 2, color: '#cbd5e1' }, strip: { name: 'paper strip', plural: 'paper strips', size: 3, color: '#fde68a' }, stick: { name: 'craft stick', plural: 'craft sticks', size: 4, color: '#e7c08f' } } as const
export type NSUnit = keyof typeof NS_UNITS
export const NS_MAX = { obj: 24, rows: 2 } as const
/** How a row of units ends against the thing: short of its end, at its end, or past it. */
export const nsFit = (obj: number, unit: NSUnit, count: number): 'short' | 'even' | 'past' => { const reach = NS_UNITS[unit].size * count; return reach < obj ? 'short' : reach === obj ? 'even' : 'past' }

/* ---------- Balance ---------- */
export const BAL_WEIGHTS = [1, 5, 10] as const
export const BAL_BOXES = ['box', 'apple', 'book', 'bag', 'toy'] as const
export type BalBox = typeof BAL_BOXES[number]
export const BAL_MAX = { items: 12, box: 50 } as const
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0)
/** What each pan holds, counting the hidden weight of a mystery box, and which way the beam leans. */
export function balSides(s: Of<'BAL'>): { left: number; right: number; lean: 'left' | 'right' | 'level' } {
  const left = sum(s.left) + (s.box?.side === 'left' ? s.box.value : 0), right = sum(s.right) + (s.box?.side === 'right' ? s.box.value : 0)
  return { left, right, lean: left > right ? 'left' : right > left ? 'right' : 'level' }
}
/** A number as the fewest 10, 5 and 1 weights. */
export const asWeights = (n: number): number[] => { const out: number[] = []; let rest = Math.max(0, Math.round(n)); for (const w of [10, 5, 1]) while (rest >= w) { out.push(w); rest -= w } return out }

/* ---------- Liquid volume ---------- */
export const LV_UNITS = { mL: 'milliliters', L: 'liters', cups: 'cups', 'fl oz': 'fluid ounces' } as const
export type LVUnit = keyof typeof LV_UNITS
export const LV_BYS = [1, 2, 5, 10, 50, 100, 250] as const
export const LV_MAX = { marks: 10 } as const
/** The amount in a container: its level is kept in half marks. */
export const lvAmount = (s: Pick<Of<'LV'>, 'by'>, level: number): number => (level / 2) * s.by
export const lvWords = (s: Pick<Of<'LV'>, 'by' | 'unit'>, level: number): string => `${s.unit === 'cups' ? tickWords(level * s.by, 2) : lvAmount(s, level)} ${s.unit}`

/* ---------- Clocks ---------- */
export const CLK_STEPS = [1, 5, 15, 30, 60] as const
/** A time kept as minutes after 12:00, 0 to 719. */
export const clockText = (t: number): string => `${Math.floor(t / 60) || 12}:${String(t % 60).padStart(2, '0')}`
/** Where the hands point, in degrees clockwise from the 12. The hour hand moves with the minutes, as on a real clock. */
export const clockHands = (t: number): { hour: number; minute: number } => ({ hour: (t / 720) * 360, minute: (t % 60) * 6 })
/** The minutes from one time to a later one on the same clock face. */
export const clockElapsed = (from: number, to: number): number => (to - from + 720) % 720

/* ---------- Coins and bills ---------- */
export const MONEY = { penny: { name: 'penny', plural: 'pennies', cents: 1 }, nickel: { name: 'nickel', plural: 'nickels', cents: 5 }, dime: { name: 'dime', plural: 'dimes', cents: 10 }, quarter: { name: 'quarter', plural: 'quarters', cents: 25 }, 'half-dollar': { name: 'half dollar', plural: 'half dollars', cents: 50 }, 'bill-1': { name: 'one-dollar bill', plural: 'one-dollar bills', cents: 100 }, 'bill-5': { name: 'five-dollar bill', plural: 'five-dollar bills', cents: 500 }, 'bill-10': { name: 'ten-dollar bill', plural: 'ten-dollar bills', cents: 1000 }, 'bill-20': { name: 'twenty-dollar bill', plural: 'twenty-dollar bills', cents: 2000 } } as const
export type Money = keyof typeof MONEY
export const MONEY_KINDS = Object.keys(MONEY) as Money[]
export const CN_MAX = 20
export const moneyTotal = (items: Money[]): number => sum(items.map(k => MONEY[k].cents))
/** 63¢, or $1.63 from one dollar up. */
export const moneyText = (cents: number): string => (cents < 100 ? `${cents}¢` : `$${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`)
/** What is on the mat, by kind, largest value first: 2 quarters, 1 dime, 3 pennies. */
export const moneyCounts = (items: Money[]): string => [...MONEY_KINDS].reverse().map(k => [k, items.filter(i => i === k).length] as const).filter(([, n]) => n).map(([k, n]) => plural(n, MONEY[k].name, MONEY[k].plural)).join(', ')
/** An amount in the fewest quarters, dimes, nickels and pennies (bills from one dollar up). */
export function asMoney(cents: number, bills = true): Money[] {
  const out: Money[] = []; let rest = Math.max(0, Math.round(cents))
  for (const k of (bills ? ['bill-20', 'bill-10', 'bill-5', 'bill-1', 'quarter', 'dime', 'nickel', 'penny'] : ['quarter', 'dime', 'nickel', 'penny']) as Money[]) while (rest >= MONEY[k].cents && out.length < CN_MAX) { out.push(k); rest -= MONEY[k].cents }
  return out
}

/* ---------- Geoboards ---------- */
export const GB_SIZES = [5, 7, 11] as const
export const GB_MAX = { bands: 3, pegs: 12 } as const
type Pt = [number, number]
const cross = (a: Pt, b: Pt, c: Pt) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
/** The corners of a closed band: a peg the band passes straight through is not a corner. */
export function gbCorners(pts: Pt[]): Pt[] {
  const p = pts.filter((q, i) => i === 0 || q[0] !== pts[i - 1][0] || q[1] !== pts[i - 1][1])
  if (p.length < 3) return p
  return p.filter((q, i) => cross(p[(i + p.length - 1) % p.length], q, p[(i + 1) % p.length]) !== 0)
}
/** The area inside a closed band, in square units (half squares count). */
export const gbArea = (pts: Pt[]): number => Math.abs(pts.reduce((a, p, i) => { const q = pts[(i + 1) % pts.length]; return a + p[0] * q[1] - q[0] * p[1] }, 0)) / 2
/** The distance around a closed band, when every side runs along a row or a column of pegs; otherwise null. */
export const gbPerimeter = (pts: Pt[]): number | null => { let total = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; if (p[0] !== q[0] && p[1] !== q[1]) return null; total += Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) } return total }
const SIDES: Record<number, string> = { 3: 'triangle', 4: 'quadrilateral', 5: 'pentagon', 6: 'hexagon', 7: 'heptagon', 8: 'octagon' }
export const polygonName = (sides: number): string => SIDES[sides] ?? `${sides}-sided shape`

/* ---------- Pattern blocks and tangrams: pieces on a mat ---------- */
/** The mat both sets of pieces sit on, and how big one unit of a shape is on it. */
export const MAT = { w: 600, h: 380, block: 46, tangram: 44 } as const
export type Piece = { k: string; x: number; y: number; r: number; f?: boolean }
type Shape = { name: string; plural: string; color: string; pts: Pt[] }
/** A shape's corners around the middle of its corners, so a piece turns in place. */
const centered = (pts: Pt[]): Pt[] => { const cx = sum(pts.map(p => p[0])) / pts.length, cy = sum(pts.map(p => p[1])) / pts.length; return pts.map(p => [p[0] - cx, p[1] - cy]) }
const H = Math.sqrt(3) / 2
/** The six pattern blocks. Every side is one unit long, except the trapezoid's long side, which is two. */
export const PB_SHAPES: Record<string, Shape> = {
  hex: { name: 'hexagon', plural: 'hexagons', color: '#facc15', pts: centered([[0.5, 0], [1.5, 0], [2, H], [1.5, 2 * H], [0.5, 2 * H], [0, H]]) },
  trap: { name: 'trapezoid', plural: 'trapezoids', color: '#ef4444', pts: centered([[0, H], [0.5, 0], [1.5, 0], [2, H]]) },
  rhom: { name: 'blue rhombus', plural: 'blue rhombuses', color: '#3b82f6', pts: centered([[0, H], [0.5, 0], [1.5, 0], [1, H]]) },
  tri: { name: 'triangle', plural: 'triangles', color: '#22c55e', pts: centered([[0, H], [0.5, 0], [1, H]]) },
  sq: { name: 'square', plural: 'squares', color: '#fb923c', pts: centered([[0, 0], [1, 0], [1, 1], [0, 1]]) },
  thin: { name: 'tan rhombus', plural: 'tan rhombuses', color: '#e5cfa5', pts: centered([[0, 0.5], [H, 0], [1 + H, 0], [1, 0.5]]) },
}
export const PB_KINDS = Object.keys(PB_SHAPES)
export const PB_MAX = 24
/** Outlines to fill with blocks, drawn in the middle of the mat. */
export const PB_OUTLINES: Record<string, { name: string; pts: Pt[] }> = {
  hexagon: { name: 'a hexagon', pts: PB_SHAPES.hex.pts },
  triangle: { name: 'a large triangle', pts: centered([[0, 2 * H], [1, 0], [2, 2 * H]]) },
  trapezoid: { name: 'a trapezoid', pts: PB_SHAPES.trap.pts },
  rhombus: { name: 'a large rhombus', pts: centered([[0, 2 * H], [1, 0], [3, 0], [2, 2 * H]]) },
}
/** The seven tangram pieces, as they lie in the solved square (4 units on a side). Each turns about its own middle. */
const TAN_SOLVED: Array<[string, string, string, Pt[]]> = [
  ['b1', 'large triangle', '#3b82f6', [[0, 0], [4, 0], [2, 2]]], ['b2', 'large triangle', '#ef4444', [[0, 0], [2, 2], [0, 4]]], ['m', 'medium triangle', '#22c55e', [[4, 2], [4, 4], [2, 4]]],
  ['s1', 'small triangle', '#a855f7', [[4, 0], [4, 2], [3, 1]]], ['s2', 'small triangle', '#f97316', [[2, 2], [3, 3], [1, 3]]], ['sq', 'square', '#facc15', [[2, 2], [3, 1], [4, 2], [3, 3]]], ['pa', 'parallelogram', '#14b8a6', [[0, 4], [1, 3], [3, 3], [2, 4]]],
]
export const TAN_SHAPES: Record<string, Shape> = Object.fromEntries(TAN_SOLVED.map(([k, name, color, pts]) => [k, { name, plural: `${name}s`, color, pts: centered(pts) }]))
export const TAN_KINDS = TAN_SOLVED.map(t => t[0])
const round1 = (x: number) => Math.round(x * 10) / 10
/** The seven pieces put together as the square, in the middle of the mat. */
export const tanSolved = (): Piece[] => TAN_SOLVED.map(([k, , , pts]) => ({ k, x: round1(MAT.w / 2 + (sum(pts.map(p => p[0])) / pts.length - 2) * MAT.tangram), y: round1(MAT.h / 2 + (sum(pts.map(p => p[1])) / pts.length - 2) * MAT.tangram), r: 0 }))
/** The seven pieces spread out around the edge of the mat, clear of the square in the middle, each turned a little differently. */
export const tanScattered = (): Piece[] => TAN_KINDS.map((k, i) => ({ k, x: [100, 100, 500, 300, 300, 540, 505][i], y: [100, 280, 80, 48, 325, 300, 195][i], r: [1, 3, 0, 5, 0, 1, 0][i] }))
/** Where a piece's corners are on the mat. Pattern blocks turn in steps of 30 degrees, tangram pieces in steps of 45. */
export function piecePoints(tool: 'PB' | 'TAN', p: Piece): Pt[] {
  const shape = (tool === 'PB' ? PB_SHAPES : TAN_SHAPES)[p.k], scale = tool === 'PB' ? MAT.block : MAT.tangram, a = (p.r * (tool === 'PB' ? 30 : 45) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a)
  return (shape?.pts ?? []).map(([x, y]) => { const fx = p.f ? -x : x; return [p.x + (fx * c - y * s) * scale, p.y + (fx * s + y * c) * scale] })
}
/** How far to nudge a piece so that one of its corners meets the nearest corner of another piece, when one is close enough. */
export function snapShift(moved: Pt[], others: Pt[][], within = 14): Pt | null {
  let best: Pt | null = null, near = within
  for (const m of moved) for (const o of others) for (const q of o) { const d = Math.hypot(q[0] - m[0], q[1] - m[1]); if (d < near) { near = d; best = [q[0] - m[0], q[1] - m[1]] } }
  return best
}
const onMat = (p: Piece): Piece => ({ ...p, x: round1(Math.max(20, Math.min(MAT.w - 20, p.x))), y: round1(Math.max(20, Math.min(MAT.h - 20, p.y))) })
/** A piece moved to a new spot, then pulled corner to corner with a neighbor (or with the outline being filled) if one is near. */
export function movePiece(tool: 'PB' | 'TAN', pieces: Piece[], i: number, x: number, y: number, outline: Pt[] | null = null): Piece[] {
  const moved = onMat({ ...pieces[i], x, y }), shift = snapShift(piecePoints(tool, moved), [...pieces.filter((_, k) => k !== i).map(p => piecePoints(tool, p)), ...(outline ? [outline] : [])])
  return pieces.map((p, k) => (k === i ? (shift ? onMat({ ...moved, x: moved.x + shift[0], y: moved.y + shift[1] }) : moved) : p))
}
/** How many of each block are on the mat: 2 trapezoids, 3 triangles. */
export const pieceCounts = (tool: 'PB' | 'TAN', pieces: Piece[]): string => { const shapes = tool === 'PB' ? PB_SHAPES : TAN_SHAPES, names = [...new Set(pieces.map(p => shapes[p.k]?.name))].filter(Boolean) as string[]
  return names.map(n => { const of = pieces.filter(p => shapes[p.k]?.name === n), sh = shapes[of[0].k]; return plural(of.length, sh.name, sh.plural) }).join(', ') }

/* ---------- Geometric solids ---------- */
export const SOLIDS = {
  cube: { name: 'cube', faces: 6, edges: 12, vertices: 8, flat: '6 squares', curved: false },
  'rect-prism': { name: 'rectangular prism', faces: 6, edges: 12, vertices: 8, flat: '6 rectangles', curved: false },
  'tri-prism': { name: 'triangular prism', faces: 5, edges: 9, vertices: 6, flat: '2 triangles and 3 rectangles', curved: false },
  pyramid: { name: 'square pyramid', faces: 5, edges: 8, vertices: 5, flat: '1 square and 4 triangles', curved: false },
  cylinder: { name: 'cylinder', faces: 2, edges: 0, vertices: 0, flat: '2 circles', curved: true },
  cone: { name: 'cone', faces: 1, edges: 0, vertices: 1, flat: '1 circle', curved: true },
  sphere: { name: 'sphere', faces: 0, edges: 0, vertices: 0, flat: 'no flat shapes', curved: true },
} as const
export type Solid = keyof typeof SOLIDS
export const SOLID_KINDS = Object.keys(SOLIDS) as Solid[]
export const SOL_MARKS = ['faces', 'edges', 'vertices'] as const
export type SolMark = typeof SOL_MARKS[number]
export const SOL_MAX = 6
/** What is true of a solid: its flat faces, edges and vertices. A curved solid's flat faces are the ones that are flat shapes. */
export const solidFacts = (k: Solid): string => { const s = SOLIDS[k]; return `${plural(s.faces, 'flat face')} (${s.flat}), ${plural(s.edges, 'straight edge')}, ${plural(s.vertices, 'vertex', 'vertices')}${s.curved ? ', and a curved surface' : ''}` }

/* ---------- Unit cubes ---------- */
export const UC_MAX = 6

/* ---------- Protractors ---------- */
export const angleKind = (deg: number): string => (deg <= 0 ? 'no opening' : deg < 90 ? 'acute' : deg === 90 ? 'right' : deg < 180 ? 'obtuse' : 'straight')

/* ---------- Fraction towers ---------- */
export const FT_DENS = [1, 2, 3, 4, 5, 6, 8, 10, 12] as const
export const FT_MAX = { towers: 4 } as const
const PART_WORDS: Record<number, [string, string]> = { 1: ['whole', 'wholes'], 2: ['half', 'halves'], 3: ['third', 'thirds'], 4: ['fourth', 'fourths'], 5: ['fifth', 'fifths'], 6: ['sixth', 'sixths'], 8: ['eighth', 'eighths'], 10: ['tenth', 'tenths'], 12: ['twelfth', 'twelfths'] }
/** 3 fourths, 1 half, 2 wholes: the pieces in a tower, in words. */
export const partWords = (n: number, den: number): string => `${n} ${(PART_WORDS[den] ?? ['part', 'parts'])[n === 1 ? 0 : 1]}`
export const FT_COLORS: Record<number, string> = { 1: '#ef4444', 2: '#f472b6', 3: '#fb923c', 4: '#facc15', 5: '#4ade80', 6: '#2dd4bf', 8: '#60a5fa', 10: '#a78bfa', 12: '#94a3b8' }

/* ---------- Cuisenaire rods ---------- */
export const RODS: Record<number, { name: string; color: string }> = { 1: { name: 'white', color: '#f8fafc' }, 2: { name: 'red', color: '#ef4444' }, 3: { name: 'light green', color: '#86efac' }, 4: { name: 'purple', color: '#a855f7' }, 5: { name: 'yellow', color: '#fde047' }, 6: { name: 'dark green', color: '#15803d' }, 7: { name: 'black', color: '#1f2937' }, 8: { name: 'brown', color: '#92400e' }, 9: { name: 'blue', color: '#2563eb' }, 10: { name: 'orange', color: '#f97316' } }
export const CR_MAX = { rows: 5, rods: 10, length: 20 } as const

/* ---------- The scenes ---------- */
export type KitScene =
  | { tool: 'RUL'; unit: RulUnit; len: number; per: number; obj: number; at: number; thing: Thing }
  | { tool: 'NS'; thing: Thing; obj: number; rows: { unit: NSUnit; count: number }[] }
  | { tool: 'BAL'; left: number[]; right: number[]; box?: { side: 'left' | 'right'; value: number; name: BalBox } }
  | { tool: 'LV'; unit: LVUnit; max: number; by: number; level: number; other?: number }
  | { tool: 'CLK'; t: number; step: number; face: 'both' | 'analog'; from?: number }
  | { tool: 'CN'; items: Money[]; side: 'front' | 'back'; total?: boolean }
  | { tool: 'GB'; size: number; bands: { pts: Pt[]; closed?: boolean }[] }
  | { tool: 'PB'; pieces: Piece[]; outline?: string }
  | { tool: 'TAN'; pieces: Piece[]; outline?: boolean }
  | { tool: 'SOL'; solids: Solid[]; pick?: number; mark?: SolMark; names?: boolean }
  | { tool: 'UC'; l: number; w: number; h: number; apart?: boolean }
  | { tool: 'PRO'; deg: number; mid?: number; guide?: boolean; read?: boolean }
  | { tool: 'FT'; towers: { den: number; n: number }[]; labels?: boolean }
  | { tool: 'CR'; rows: number[][]; values?: boolean }
type Of<T extends KitTool> = Extract<KitScene, { tool: T }>
export const isKit = (s: { tool: string }): s is KitScene => isKitTool(s.tool)

/** A box of l × w × h cubes for a number of cubes, as close to a cube as the number allows; a row when nothing else fits. */
export function ucFor(n: number): { l: number; w: number; h: number } {
  const total = clamp(n, 1, UC_MAX ** 3); let best: { l: number; w: number; h: number } | null = null
  for (let h = 1; h <= UC_MAX; h++) for (let w = h; w <= UC_MAX; w++) { const l = total / (h * w); if (Number.isInteger(l) && l >= w && l <= UC_MAX && (!best || l - h < best.l - best.h)) best = { l, w, h } }
  return best ?? { l: Math.min(UC_MAX, total), w: 1, h: 1 }
}

/** An empty tool, ready for a student. `target` sizes it where that makes sense. */
export function kitBlank(tool: KitTool, target = 0): KitScene {
  switch (tool) {
    case 'RUL': return target > 12 ? { tool, unit: 'cm', len: 30, per: 1, obj: clamp(target, 1, 30), at: 0, thing: 'pencil' } : { tool, unit: 'in', len: 12, per: 1, obj: clamp(target || 5, 1, 12), at: 0, thing: 'pencil' }
    case 'NS': return { tool, thing: 'pencil', obj: clamp(target * 2 || 10, 2, NS_MAX.obj), rows: [{ unit: 'clip', count: 0 }] }
    case 'BAL': return { tool, left: [], right: [] }
    case 'LV': return { tool, unit: 'mL', max: 10, by: 100, level: 0 }
    case 'CLK': return { tool, t: 0, step: 5, face: 'both' }
    case 'CN': return { tool, items: [], side: 'front' }
    case 'GB': return { tool, size: 5, bands: [] }
    case 'PB': return { tool, pieces: [] }
    case 'TAN': return { tool, pieces: tanScattered() }
    case 'SOL': return { tool, solids: ['cube', 'cylinder', 'cone', 'sphere'] }
    case 'UC': return { tool, l: 1, w: 1, h: 1 }
    case 'PRO': return { tool, deg: 0, guide: true }
    case 'FT': return { tool, towers: [{ den: 4, n: 0 }] }
    case 'CR': return { tool, rows: [[]] }
  }
}
/** A tool showing the number `n`, the way a question picture would. */
export function kitShown(tool: KitTool, n: number): KitScene {
  const k = Math.max(0, Math.round(n))
  switch (tool) {
    case 'RUL': return k > 12 ? { tool, unit: 'cm', len: 30, per: 1, obj: clamp(k, 1, 30), at: 0, thing: 'pencil' } : { tool, unit: 'in', len: 12, per: 1, obj: clamp(k, 1, 12), at: 0, thing: 'pencil' }
    case 'NS': { const count = clamp(k, 1, NS_MAX.obj / 2); return { tool, thing: 'pencil', obj: count * 2, rows: [{ unit: 'clip', count }] } }
    case 'BAL': { const v = clamp(k, 1, BAL_MAX.box); return { tool, left: [], right: asWeights(v), box: { side: 'left', value: v, name: 'box' } } }
    case 'LV': return k <= 10 ? { tool, unit: 'L', max: 10, by: 1, level: k * 2 } : { tool, unit: 'mL', max: 10, by: 100, level: clamp(k / 50, 0, 20) }
    case 'CLK': return { tool, t: k >= 1 && k <= 12 ? (k % 12) * 60 : k % 720, step: 5, face: 'both' }
    case 'CN': return { tool, items: asMoney(k, false), side: 'front' }
    case 'GB': { const total = clamp(k, 1, 36); let h = 1; for (let d = 1; d <= 6; d++) if (total % d === 0 && total / d <= 6 && d <= total / d) h = d; const w = total % h === 0 && total / h <= 6 ? total / h : Math.min(6, total)
      return { tool, size: 7, bands: [{ pts: [[0, 0], [w, 0], [w, h], [0, h]], closed: true }] } }
    case 'PB': return { tool, pieces: Array.from({ length: clamp(k, 0, 12) }, (_, i) => ({ k: 'tri', x: 50 + i * MAT.block, y: MAT.h / 2, r: 0 })) }
    case 'TAN': return { tool, pieces: tanSolved() }
    case 'SOL': return { tool, solids: SOLID_KINDS.slice(0, clamp(k, 1, SOL_MAX)), names: true }
    case 'UC': return { tool, ...ucFor(k) }
    case 'PRO': return { tool, deg: clamp(k, 0, 180), guide: true, read: true }
    case 'FT': return { tool, towers: [{ den: 4, n: clamp(k, 0, 8) }], labels: true }
    case 'CR': { const total = clamp(k, 0, CR_MAX.length), rods: number[] = []; for (let rest = total; rest > 0; rest -= Math.min(10, rest)) rods.push(Math.min(10, rest)); return { tool, rows: [rods], values: true } }
  }
}
/** The number a tool's picture stands for, when it has one. */
export function kitNumber(s: KitScene): number | null {
  switch (s.tool) {
    case 'RUL': return s.obj / s.per
    case 'NS': return s.rows[0]?.count ?? 0
    case 'BAL': return balSides(s).right
    case 'LV': return lvAmount(s, s.level)
    case 'CLK': return s.t
    case 'CN': return moneyTotal(s.items)
    case 'GB': return s.bands.length
    case 'PB': case 'TAN': return s.pieces.length
    case 'SOL': return s.solids.length
    case 'UC': return s.l * s.w * s.h
    case 'PRO': return s.deg
    case 'FT': return s.towers[0]?.n ?? 0
    case 'CR': return sum(s.rows[0] ?? [])
  }
}
const rulEnds = (s: Of<'RUL'>) => `starts at ${tickWords(s.at, s.per)} and ends at ${tickWords(s.at + s.obj, s.per)}`
const fitWords = { short: 'stops short of its end', even: 'ends even with it', past: 'goes past its end' } as const
const handWords = (t: number) => { const h = Math.floor(t / 60) || 12, m = t % 60, next = (h % 12) + 1; return `The hour hand ${m === 0 ? `points to ${h}` : `is between ${h} and ${next}`}. The minute hand ${m % 5 === 0 ? `points to ${m / 5 || 12}` : `is ${m} small marks past the 12`}.` }
/** What the tool shows, for the Toolkit: the measurement, the total, the time. Written for the person setting the tool up. */
export function kitReads(s: KitScene): string {
  switch (s.tool) {
    case 'RUL': return `The ${s.thing} is ${tickWords(s.obj, s.per)} ${s.obj === s.per ? RUL[s.unit].name : RUL[s.unit].plural} long${s.at ? ` (it ${rulEnds(s)})` : ''}`
    case 'NS': return s.rows.map(r => `${plural(r.count, NS_UNITS[r.unit].name, NS_UNITS[r.unit].plural)}: the row ${r.count ? fitWords[nsFit(s.obj, r.unit, r.count)] : 'has not been started'}`).join(' · ')
    case 'BAL': { const b = balSides(s), box = s.box ? ` The ${s.box.name} weighs ${s.box.value}.` : ''; return `Left ${b.left}, right ${b.right}: ${b.lean === 'level' ? 'balanced' : `the ${b.lean} side is heavier`}.${box}` }
    case 'LV': return lvWords(s, s.level) + (s.other !== undefined ? ` and ${lvWords(s, s.other)}` : '')
    case 'CLK': return clockText(s.t) + (s.from !== undefined ? ` · ${clockElapsed(s.from, s.t)} minutes after ${clockText(s.from)}` : '')
    case 'CN': return s.items.length ? `${moneyCounts(s.items)}: ${moneyText(moneyTotal(s.items))}` : 'Nothing on the mat yet'
    case 'GB': return s.bands.length ? s.bands.map((b, i) => { if (!b.closed) return `Band ${i + 1}: open, ${plural(b.pts.length, 'peg')}`; const c = gbCorners(b.pts), per = gbPerimeter(c)
      return `Band ${i + 1}: ${polygonName(c.length)}, ${c.length} sides and ${c.length} vertices, area ${gbArea(c)} square units${per === null ? '' : `, perimeter ${per} units`}` }).join(' · ') : 'No bands yet'
    case 'PB': return (s.pieces.length ? pieceCounts('PB', s.pieces) : 'No blocks yet') + (s.outline ? ` · filling ${PB_OUTLINES[s.outline]?.name}` : '')
    case 'TAN': return `The seven tangram pieces${s.outline ? ', with the square to fill' : ''}`
    case 'SOL': return s.pick !== undefined && s.solids[s.pick] ? `${SOLIDS[s.solids[s.pick]].name}: ${solidFacts(s.solids[s.pick])}` : s.solids.map(k => SOLIDS[k].name).join(', ')
    case 'UC': return `${plural(s.h, 'layer')} of ${s.l} × ${s.w} = ${s.l * s.w * s.h} cubes`
    case 'PRO': return `${s.deg}°: ${angleKind(s.deg)}${s.mid !== undefined ? ` · split into ${s.mid}° and ${s.deg - s.mid}°` : ''}`
    case 'FT': return s.towers.map(t => partWords(t.n, t.den)).join(' · ')
    case 'CR': return s.rows.map((r, i) => `Row ${i + 1}: ${r.length ? `${r.join(' + ')}${r.length > 1 ? ` = ${sum(r)}` : ''}` : 'empty'}`).join(' · ')
  }
}
/**
 * What a student can see on the tool, for a screen reader. It names what is there and never works out the answer: a ruler says
 * where the thing starts and ends, a clock without its digital time says where the hands point, coins are listed without a total.
 */
export function kitSees(s: KitScene): string {
  switch (s.tool) {
    case 'RUL': return `A ${s.thing} on a ruler marked in ${RUL[s.unit].plural}. It ${rulEnds(s)}.`
    case 'NS': return `A ${s.thing}. ${s.rows.map(r => `${plural(r.count, NS_UNITS[r.unit].name, NS_UNITS[r.unit].plural)} in a row under it${r.count ? `; the row ${fitWords[nsFit(s.obj, r.unit, r.count)]}` : ''}`).join('. ')}.`
    case 'BAL': { const pan = (side: 'left' | 'right') => [s.box?.side === side ? `a ${s.box.name}` : '', s[side].length ? `weights ${s[side].join(', ')}` : ''].filter(Boolean).join(' and ') || 'nothing', lean = balSides(s).lean
      return `Left pan: ${pan('left')}. Right pan: ${pan('right')}. ${lean === 'level' ? 'The pans are level.' : `The ${lean} pan is lower.`}` }
    case 'LV': { const at = (level: number) => (level % 2 === 0 ? `at the ${(level / 2) * s.by} mark` : `halfway between the ${((level - 1) / 2) * s.by} and ${((level + 1) / 2) * s.by} marks`)
      return `A container marked in ${LV_UNITS[s.unit]} up to ${s.max * s.by}. The liquid is ${at(s.level)}.${s.other !== undefined ? ` A second container is filled ${at(s.other)}.` : ''}` }
    case 'CLK': return (s.face === 'both' ? `A clock showing ${clockText(s.t)}.` : `An analog clock. ${handWords(s.t)}`) + (s.from !== undefined ? ` It started at ${clockText(s.from)}.` : '')
    case 'CN': return s.items.length ? `${moneyCounts(s.items)}${s.total ? `. Total: ${moneyText(moneyTotal(s.items))}` : ''}` : 'Nothing on the mat yet'
    case 'GB': return s.bands.length ? s.bands.map((b, i) => `Band ${i + 1} ${b.closed ? 'goes around' : 'stretches across'} pegs ${b.pts.map(p => `(${p[0]}, ${p[1]})`).join(', ')}`).join('. ') : 'An empty geoboard'
    case 'PB': case 'TAN': case 'FT': return kitReads(s)
    case 'SOL': return s.names ? kitReads(s) : `${plural(s.solids.length, 'solid')}${s.pick !== undefined && s.mark ? `. The ${s.mark} of solid ${s.pick + 1} are marked` : ''}`
    case 'UC': return `A prism of unit cubes: ${s.l} long, ${s.w} wide, ${plural(s.h, 'layer')} tall`
    case 'PRO': return s.read ? kitReads(s) : `An angle${s.guide ? ' with a protractor on it' : ''}${s.mid !== undefined ? ', split in two by a ray' : ''}`
    case 'CR': return s.values ? kitReads(s) : s.rows.map((r, i) => `Row ${i + 1}: ${r.length ? r.map(n => `${RODS[n].name} rod`).join(', ') : 'empty'}`).join(' · ')
  }
}

/** The moves a Show Me can make on each tool. */
export const KIT_MOVES: Record<KitTool, Array<[string, string]>> = {
  RUL: [['say', 'Just the caption'], ['jump', 'Slide the thing so it starts at this mark']],
  NS: [['say', 'Just the caption'], ['add', 'Lay down this many more units'], ['remove', 'Pick up this many units']],
  BAL: [['say', 'Just the caption'], ['add', 'Put a weight on the right pan (1, 5 or 10)'], ['drop', 'Put a weight on the left pan (1, 5 or 10)'], ['remove', 'Take the last weight off the right pan']],
  LV: [['say', 'Just the caption'], ['add', 'Pour in this many half marks'], ['remove', 'Pour out this many half marks']],
  CLK: [['say', 'Just the caption'], ['add', 'Move the clock forward this many minutes'], ['remove', 'Move it back this many minutes'], ['jump', 'Set the time: 215 is 2:15']],
  CN: [['say', 'Just the caption'], ['add', 'Add a coin or bill worth this many cents (1, 5, 10, 25, 50, 100…)'], ['remove', 'Take one worth this many cents away']],
  GB: [['say', 'Just the caption'], ['mark', 'Stretch the band to a peg: 304 is 3 across, 4 down'], ['join', 'Close the band into a shape']],
  PB: [['say', 'Just the caption'], ['add', 'Add a block: 1 hexagon, 2 trapezoid, 3 blue rhombus, 4 triangle, 5 square, 6 tan rhombus'], ['remove', 'Take the last block away']],
  TAN: [['say', 'Just the caption'], ['join', 'Put the pieces together as the square']],
  SOL: [['say', 'Just the caption'], ['mark', 'Point to a solid (1 is the first; 0 points to none)'], ['flip', 'Show the names (1) or hide them (0)']],
  UC: [['say', 'Just the caption'], ['add', 'Add layers'], ['remove', 'Take layers away'], ['jump', 'Set the size: 342 is 3 long, 4 wide, 2 layers']],
  PRO: [['say', 'Just the caption'], ['jump', 'Open the angle to this many degrees'], ['flip', 'Put the protractor on (1) or take it off (0)']],
  FT: [['say', 'Just the caption'], ['add', 'Snap on pieces: 102 adds 2 pieces to the first tower'], ['remove', 'Take pieces off: 102 takes 2 from the first tower']],
  CR: [['say', 'Just the caption'], ['add', 'Add a rod this long to the last row'], ['remove', 'Take the last rod off the last row'], ['drop', 'Start a new row']],
}
const moneyOf = (cents: number): Money | undefined => MONEY_KINDS.find(k => MONEY[k].cents === cents)
/** One Show Me move. Anything a tool cannot do leaves it as it is. */
export function kitMove(s: KitScene, act: string, value: number): KitScene {
  const v = Math.max(0, Math.round(value))
  switch (s.tool) {
    case 'RUL': return act === 'jump' ? { ...s, at: clamp(v * s.per, 0, s.len * s.per - s.obj) } : s
    case 'NS': { if ((act !== 'add' && act !== 'remove') || !s.rows.length) return s; const last = s.rows.length - 1, most = Math.ceil(NS_MAX.obj / NS_UNITS[s.rows[last].unit].size)
      return { ...s, rows: s.rows.map((r, i) => (i === last ? { ...r, count: clamp(r.count + (act === 'add' ? 1 : -1) * Math.max(1, v), 0, most) } : r)) } }
    case 'BAL': { const ok = (BAL_WEIGHTS as readonly number[]).includes(v)
      if (act === 'add') return ok && s.right.length < BAL_MAX.items ? { ...s, right: [...s.right, v] } : s
      if (act === 'drop') return ok && s.left.length < BAL_MAX.items ? { ...s, left: [...s.left, v] } : s
      return act === 'remove' && s.right.length ? { ...s, right: s.right.slice(0, -1) } : s }
    case 'LV': return act === 'add' || act === 'remove' ? { ...s, level: clamp(s.level + (act === 'add' ? 1 : -1) * Math.max(1, v), 0, s.max * 2) } : s
    case 'CLK': { if (act === 'jump') { const h = Math.floor(v / 100), m = v % 100; return h >= 1 && h <= 12 && m < 60 ? { ...s, t: (h % 12) * 60 + m } : s }
      return act === 'add' || act === 'remove' ? { ...s, t: (((s.t + (act === 'add' ? 1 : -1) * v) % 720) + 720) % 720 } : s }
    case 'CN': { const k = moneyOf(v); if (!k) return s
      if (act === 'add') return s.items.length < CN_MAX ? { ...s, items: [...s.items, k] } : s
      if (act === 'remove') { const at = s.items.lastIndexOf(k); return at < 0 ? s : { ...s, items: s.items.filter((_, i) => i !== at) } }
      return s }
    case 'GB': { const last = s.bands[s.bands.length - 1], open = last && !last.closed
      if (act === 'join') return open && last.pts.length >= 3 ? { ...s, bands: [...s.bands.slice(0, -1), { ...last, closed: true }] } : s
      if (act !== 'mark') return s
      const p: Pt = [Math.floor(v / 100), v % 100]; if (p[0] >= s.size || p[1] >= s.size) return s
      if (open) return last.pts.length < GB_MAX.pegs ? { ...s, bands: [...s.bands.slice(0, -1), { pts: [...last.pts, p] }] } : s
      return s.bands.length < GB_MAX.bands ? { ...s, bands: [...s.bands, { pts: [p] }] } : s }
    case 'PB': { if (act === 'remove') return s.pieces.length ? { ...s, pieces: s.pieces.slice(0, -1) } : s
      const k = PB_KINDS[v - 1]; if (act !== 'add' || !k || s.pieces.length >= PB_MAX) return s
      return { ...s, pieces: [...s.pieces, { k, x: 70 + (s.pieces.length % 6) * 92, y: 80 + Math.floor(s.pieces.length / 6) * 80, r: 0 }] } }
    case 'TAN': return act === 'join' ? { ...s, pieces: tanSolved() } : s
    case 'SOL': { const { pick: _p, ...rest } = s; void _p
      if (act === 'mark') return v >= 1 && v <= s.solids.length ? { ...rest, pick: v - 1 } : rest
      return act === 'flip' ? { ...s, names: v >= 1 } : s }
    case 'UC': { if (act === 'add') return { ...s, h: clamp(s.h + Math.max(1, v), 1, UC_MAX) }
      if (act === 'remove') return { ...s, h: clamp(s.h - Math.max(1, v), 1, UC_MAX) }
      return act === 'jump' ? { ...s, l: clamp(Math.floor(v / 100) || 1, 1, UC_MAX), w: clamp(Math.floor(v / 10) % 10 || 1, 1, UC_MAX), h: clamp(v % 10 || 1, 1, UC_MAX) } : s }
    case 'PRO': { if (act === 'flip') return { ...s, guide: v >= 1 }
      if (act !== 'jump') return s
      const deg = clamp(v, 0, 180), { mid, ...rest } = s; return mid !== undefined && mid < deg ? { ...rest, deg, mid } : { ...rest, deg } }
    case 'FT': { const i = Math.floor(v / 100) - 1, n = v % 100; if ((act !== 'add' && act !== 'remove') || !s.towers[i]) return s
      return { ...s, towers: s.towers.map((t, k) => (k === i ? { ...t, n: clamp(t.n + (act === 'add' ? n : -n), 0, t.den * 2) } : t)) } }
    case 'CR': { const last = s.rows.length - 1, row = s.rows[last] ?? []
      if (act === 'drop') return s.rows.length < CR_MAX.rows ? { ...s, rows: [...s.rows, []] } : s
      if (act === 'remove') return row.length ? { ...s, rows: [...s.rows.slice(0, -1), row.slice(0, -1)] } : s
      return act === 'add' && v >= 1 && v <= 10 && row.length < CR_MAX.rods && sum(row) + v <= CR_MAX.length ? { ...s, rows: [...s.rows.slice(0, -1), [...row, v]] } : s }
  }
}

/** Ways the Toolkit sets each tool up, the way a lesson would. */
export const KIT_PRESETS: Record<KitTool, Array<{ label: string; scene: () => KitScene }>> = {
  RUL: [
    { label: 'Inches, whole', scene: () => ({ tool: 'RUL', unit: 'in', len: 12, per: 1, obj: 5, at: 0, thing: 'pencil' }) },
    { label: 'Inches, to the half inch', scene: () => ({ tool: 'RUL', unit: 'in', len: 6, per: 2, obj: 7, at: 0, thing: 'crayon' }) },
    { label: 'Inches, to the fourth inch', scene: () => ({ tool: 'RUL', unit: 'in', len: 6, per: 4, obj: 11, at: 0, thing: 'straw' }) },
    { label: 'Centimeters', scene: () => ({ tool: 'RUL', unit: 'cm', len: 15, per: 1, obj: 9, at: 0, thing: 'marker' }) },
    { label: 'Centimeters and millimeters', scene: () => ({ tool: 'RUL', unit: 'cm', len: 15, per: 10, obj: 84, at: 0, thing: 'ribbon' }) },
    { label: 'Not starting at zero', scene: () => ({ tool: 'RUL', unit: 'in', len: 12, per: 1, obj: 4, at: 2, thing: 'worm' }) },
  ],
  NS: [
    { label: 'Paper clips', scene: () => ({ tool: 'NS', thing: 'pencil', obj: 12, rows: [{ unit: 'clip', count: 0 }] }) },
    { label: 'Cubes', scene: () => ({ tool: 'NS', thing: 'crayon', obj: 8, rows: [{ unit: 'cube', count: 0 }] }) },
    { label: 'Two units: paper clips and craft sticks', scene: () => ({ tool: 'NS', thing: 'ribbon', obj: 16, rows: [{ unit: 'clip', count: 8 }, { unit: 'stick', count: 4 }] }) },
    { label: 'Nearest whole unit', scene: () => ({ tool: 'NS', thing: 'straw', obj: 11, rows: [{ unit: 'clip', count: 5 }] }) },
  ],
  BAL: [
    { label: 'Empty balance', scene: () => kitBlank('BAL') },
    { label: 'Both sides the same', scene: () => ({ tool: 'BAL', left: [5, 1, 1], right: [5, 1, 1] }) },
    { label: 'Which is heavier?', scene: () => ({ tool: 'BAL', left: [10, 1], right: [5, 1, 1] }) },
    { label: 'Weigh a mystery box', scene: () => ({ tool: 'BAL', left: [], right: [], box: { side: 'left', value: 8, name: 'box' } }) },
    { label: 'Find the unknown: box + 3 = 10', scene: () => ({ tool: 'BAL', left: [1, 1, 1], right: [10], box: { side: 'left', value: 7, name: 'box' } }) },
    { label: 'Weigh an apple', scene: () => ({ tool: 'BAL', left: [], right: [5], box: { side: 'left', value: 12, name: 'apple' } }) },
  ],
  LV: [
    { label: 'Beaker, 1,000 mL', scene: () => ({ tool: 'LV', unit: 'mL', max: 10, by: 100, level: 7 }) },
    { label: 'Liters', scene: () => ({ tool: 'LV', unit: 'L', max: 5, by: 1, level: 4 }) },
    { label: 'Measuring cup', scene: () => ({ tool: 'LV', unit: 'cups', max: 4, by: 1, level: 3 }) },
    { label: 'Fluid ounces', scene: () => ({ tool: 'LV', unit: 'fl oz', max: 8, by: 2, level: 6 }) },
    { label: 'Two containers to compare', scene: () => ({ tool: 'LV', unit: 'L', max: 5, by: 1, level: 6, other: 3 }) },
    { label: 'Empty', scene: () => kitBlank('LV') },
  ],
  CLK: [
    { label: 'To the hour', scene: () => ({ tool: 'CLK', t: 180, step: 60, face: 'both' }) },
    { label: 'To the half hour', scene: () => ({ tool: 'CLK', t: 270, step: 30, face: 'both' }) },
    { label: 'To five minutes', scene: () => ({ tool: 'CLK', t: 440, step: 5, face: 'both' }) },
    { label: 'To the minute', scene: () => ({ tool: 'CLK', t: 587, step: 1, face: 'both' }) },
    { label: 'Hands only (read the time)', scene: () => ({ tool: 'CLK', t: 135, step: 5, face: 'analog' }) },
    { label: 'Time that has passed', scene: () => ({ tool: 'CLK', t: 170, step: 5, face: 'both', from: 135 }) },
  ],
  CN: [
    { label: 'One of each coin', scene: () => ({ tool: 'CN', items: ['quarter', 'dime', 'nickel', 'penny'], side: 'front' }) },
    { label: 'Backs of the coins', scene: () => ({ tool: 'CN', items: ['quarter', 'dime', 'nickel', 'penny'], side: 'back' }) },
    { label: 'Count dimes and pennies', scene: () => ({ tool: 'CN', items: ['dime', 'dime', 'dime', 'penny', 'penny', 'penny', 'penny'], side: 'front' }) },
    { label: 'A collection to one dollar', scene: () => ({ tool: 'CN', items: ['quarter', 'quarter', 'dime', 'nickel', 'nickel', 'penny', 'penny'], side: 'front' }) },
    { label: 'Coins and bills, with the total', scene: () => ({ tool: 'CN', items: ['bill-5', 'bill-1', 'bill-1', 'quarter', 'quarter', 'dime'], side: 'front', total: true }) },
    { label: 'Empty mat', scene: () => kitBlank('CN') },
  ],
  GB: [
    { label: 'Empty board', scene: () => kitBlank('GB') },
    { label: 'A square', scene: () => ({ tool: 'GB', size: 5, bands: [{ pts: [[1, 1], [3, 1], [3, 3], [1, 3]], closed: true }] }) },
    { label: 'A triangle and a rectangle', scene: () => ({ tool: 'GB', size: 7, bands: [{ pts: [[0, 3], [2, 0], [4, 3]], closed: true }, { pts: [[1, 4], [5, 4], [5, 6], [1, 6]], closed: true }] }) },
    { label: 'A trapezoid', scene: () => ({ tool: 'GB', size: 7, bands: [{ pts: [[1, 4], [2, 2], [4, 2], [5, 4]], closed: true }] }) },
    { label: 'Large board', scene: () => ({ tool: 'GB', size: 11, bands: [] }) },
  ],
  PB: [
    { label: 'Empty mat', scene: () => kitBlank('PB') },
    { label: 'One of each block', scene: () => ({ tool: 'PB', pieces: PB_KINDS.map((k, i) => ({ k, x: 70 + i * 92, y: 190, r: 0 })) }) },
    { label: 'Fill a hexagon', scene: () => ({ tool: 'PB', pieces: [], outline: 'hexagon' }) },
    { label: 'Fill a large triangle', scene: () => ({ tool: 'PB', pieces: [], outline: 'triangle' }) },
    { label: 'Fill a large rhombus', scene: () => ({ tool: 'PB', pieces: [], outline: 'rhombus' }) },
  ],
  TAN: [
    { label: 'Pieces spread out', scene: () => kitBlank('TAN') },
    { label: 'Spread out, with the square to fill', scene: () => ({ tool: 'TAN', pieces: tanScattered(), outline: true }) },
    { label: 'Put together as the square', scene: () => ({ tool: 'TAN', pieces: tanSolved() }) },
  ],
  SOL: [
    { label: 'Four solids', scene: () => kitBlank('SOL') },
    { label: 'Six solids with names', scene: () => ({ tool: 'SOL', solids: ['cube', 'rect-prism', 'tri-prism', 'cylinder', 'cone', 'sphere'], names: true }) },
    { label: 'Faces of a cube', scene: () => ({ tool: 'SOL', solids: ['cube'], pick: 0, mark: 'faces', names: true }) },
    { label: 'Edges of a triangular prism', scene: () => ({ tool: 'SOL', solids: ['tri-prism'], pick: 0, mark: 'edges', names: true }) },
    { label: 'Vertices of a pyramid', scene: () => ({ tool: 'SOL', solids: ['pyramid'], pick: 0, mark: 'vertices', names: true }) },
    { label: 'Prisms and a pyramid', scene: () => ({ tool: 'SOL', solids: ['cube', 'rect-prism', 'tri-prism', 'pyramid'] }) },
  ],
  UC: [
    { label: 'One cube', scene: () => kitBlank('UC') },
    { label: 'One layer: 4 × 3', scene: () => ({ tool: 'UC', l: 4, w: 3, h: 1 }) },
    { label: 'Three layers of 4 × 2', scene: () => ({ tool: 'UC', l: 4, w: 2, h: 3 }) },
    { label: 'Layers pulled apart', scene: () => ({ tool: 'UC', l: 3, w: 3, h: 3, apart: true }) },
    { label: 'A cube: 4 × 4 × 4', scene: () => ({ tool: 'UC', l: 4, w: 4, h: 4 }) },
  ],
  PRO: [
    { label: 'Acute angle', scene: () => ({ tool: 'PRO', deg: 40 }) },
    { label: 'Right angle', scene: () => ({ tool: 'PRO', deg: 90 }) },
    { label: 'Obtuse angle', scene: () => ({ tool: 'PRO', deg: 130 }) },
    { label: 'Measure with the protractor', scene: () => ({ tool: 'PRO', deg: 65, guide: true }) },
    { label: 'Protractor and degrees shown', scene: () => ({ tool: 'PRO', deg: 115, guide: true, read: true }) },
    { label: 'Two angles side by side', scene: () => ({ tool: 'PRO', deg: 120, mid: 45, guide: true }) },
  ],
  FT: [
    { label: 'One tower of fourths', scene: () => ({ tool: 'FT', towers: [{ den: 4, n: 3 }], labels: true }) },
    { label: 'The whole beside halves and fourths', scene: () => ({ tool: 'FT', towers: [{ den: 1, n: 1 }, { den: 2, n: 2 }, { den: 4, n: 4 }], labels: true }) },
    { label: 'Compare: thirds and sixths', scene: () => ({ tool: 'FT', towers: [{ den: 3, n: 2 }, { den: 6, n: 4 }], labels: true }) },
    { label: 'More parts, smaller parts', scene: () => ({ tool: 'FT', towers: [{ den: 2, n: 1 }, { den: 4, n: 1 }, { den: 8, n: 1 }] }) },
    { label: 'Past one whole', scene: () => ({ tool: 'FT', towers: [{ den: 4, n: 6 }], labels: true }) },
    { label: 'Empty tower', scene: () => kitBlank('FT') },
  ],
  CR: [
    { label: 'Empty', scene: () => kitBlank('CR') },
    { label: 'A staircase, 1 to 5', scene: () => ({ tool: 'CR', rows: [[1], [2], [3], [4], [5]] }) },
    { label: 'Two rods as long as one', scene: () => ({ tool: 'CR', rows: [[6], [4, 2]] }) },
    { label: 'Halves: two reds make a purple', scene: () => ({ tool: 'CR', rows: [[4], [2, 2]] }) },
    { label: 'Trains for 10, with numbers', scene: () => ({ tool: 'CR', rows: [[10], [7, 3], [5, 5]], values: true }) },
  ],
}
/** One line under the Toolkit's number box, saying how each tool is used. */
export const KIT_HELP: Record<KitTool, string> = {
  RUL: '“Show this number” makes the thing that many units long. Slide it along the ruler, change the unit and the marks, and line it up with zero or leave it off zero.',
  NS: '“Show this number” lays that many paper clips. Lay units end to end under the thing with + and −. Add a second row to measure with a different unit.',
  BAL: '“Show this number” hides it in a mystery box. Put weights on either pan; the beam leans to the heavier side. A weight comes off when it is tapped.',
  LV: '“Show this number” fills to that amount. Pour in and out with the buttons. Each tap is half a mark.',
  CLK: 'A number from 1 to 12 sets that hour. Move the hands forward and back; choose how far each tap moves them. Hide the digital time to ask for it.',
  CN: 'The number is cents: 63 makes 63¢ with the fewest coins. Tap a coin or bill below the mat to add it, and tap one on the mat to take it off.',
  GB: '“Show this number” makes a rectangle with that area. Tap pegs in order to stretch a band, and tap the first peg again to close the shape.',
  PB: 'Tap a block to add it, then drag it. Blocks pull together corner to corner. Tap a block to choose it, then turn or remove it.',
  TAN: 'Drag the seven pieces. They pull together corner to corner. Tap a piece to choose it, then turn it (or flip the parallelogram).',
  SOL: '“Show this number” shows that many solids. Tap a solid to choose it, then mark its faces, edges or vertices.',
  UC: '“Show this number” builds a prism with that many cubes. Change the length, width and layers, and pull the layers apart to see them.',
  PRO: 'The number is degrees. Drag the ray or use the buttons to open and close the angle. Put the protractor on to measure it.',
  FT: 'The number counts pieces in the first tower. Snap pieces on and off, change the size of the pieces, and add towers to compare.',
  CR: '“Show this number” makes a train that long. Choose a row, then tap a rod to add it. Rows start at the same line so lengths can be compared.',
}

/** The limits a saved tool keeps. `bad` throws the caller's validation error, so this file stays free of imports. */
export function validateKit(v: Record<string, unknown>, bad: (message: string) => never): KitScene {
  const int = (x: unknown, lo: number, hi: number, what: string): number => (Number.isInteger(x) && (x as number) >= lo && (x as number) <= hi ? (x as number) : bad(`${what} must be a whole number from ${lo} to ${hi}.`))
  const arr = (x: unknown, lo: number, hi: number, what: string): unknown[] => (Array.isArray(x) && x.length >= lo && x.length <= hi ? x : bad(`${what}: ${lo} to ${hi}.`))
  const obj = (x: unknown, what: string): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : bad(`${what} is missing.`))
  const one = <T extends string | number>(x: unknown, list: readonly T[], what: string): T => list.find(k => k === x) ?? bad(what)
  const num = (x: unknown, lo: number, hi: number, what: string): number => (typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi ? round1(x) : bad(`${what} must be from ${lo} to ${hi}.`))
  const thing = (x: unknown): Thing => (isThing(x) ? x : bad('Choose a thing to measure.'))
  const piece = (x: unknown, kinds: string[], turns: number): Piece => { const p = obj(x, 'A piece'), out: Piece = { k: one(p.k, kinds, 'That piece is not in the set.'), x: num(p.x, 0, MAT.w, 'A piece’s place'), y: num(p.y, 0, MAT.h, 'A piece’s place'), r: int(p.r, 0, turns - 1, 'A piece’s turn') }; if (p.f === true) out.f = true; return out }
  switch (v.tool) {
    case 'RUL': {
      const unit = one(v.unit, ['in', 'cm'] as const, 'A ruler is in inches or centimeters.'), len = one(v.len, RUL[unit].lens, 'That ruler length is not offered.'), per = one(v.per, RUL[unit].pers, 'Those marks are not offered.')
      const size = int(v.obj, 1, len * per, 'The length of the thing')
      return { tool: 'RUL', unit, len, per, obj: size, at: int(v.at, 0, len * per - size, 'Where the thing starts'), thing: thing(v.thing) }
    }
    case 'NS': {
      const rows = arr(v.rows, 1, NS_MAX.rows, 'Rows of units').map(r => { const o = obj(r, 'A row'), unit = one(o.unit, Object.keys(NS_UNITS) as NSUnit[], 'Choose cubes, paper clips, paper strips or craft sticks.'); return { unit, count: int(o.count, 0, Math.ceil(NS_MAX.obj / NS_UNITS[unit].size), 'Units in a row') } })
      return { tool: 'NS', thing: thing(v.thing), obj: int(v.obj, 2, NS_MAX.obj, 'The length of the thing'), rows }
    }
    case 'BAL': {
      const pan = (x: unknown, what: string) => arr(x, 0, BAL_MAX.items, what).map(w => one(w, BAL_WEIGHTS, 'A weight is 1, 5 or 10.'))
      const o: Of<'BAL'> = { tool: 'BAL', left: pan(v.left, 'Weights on the left pan'), right: pan(v.right, 'Weights on the right pan') }
      if (v.box !== undefined) { const b = obj(v.box, 'The mystery box'); o.box = { side: one(b.side, ['left', 'right'] as const, 'The box sits on the left or the right pan.'), value: int(b.value, 1, BAL_MAX.box, 'What the box weighs'), name: one(b.name, BAL_BOXES, 'Choose what is being weighed.') } }
      return o
    }
    case 'LV': {
      const max = int(v.max, 2, LV_MAX.marks, 'Marks on the container'), o: Of<'LV'> = { tool: 'LV', unit: one(v.unit, Object.keys(LV_UNITS) as LVUnit[], 'Choose milliliters, liters, cups or fluid ounces.'), max, by: one(v.by, LV_BYS, 'That scale is not offered.'), level: int(v.level, 0, max * 2, 'The level') }
      if (v.other !== undefined) o.other = int(v.other, 0, max * 2, 'The second level')
      return o
    }
    case 'CLK': {
      const o: Of<'CLK'> = { tool: 'CLK', t: int(v.t, 0, 719, 'The time'), step: one(v.step, CLK_STEPS, 'The hands move 1, 5, 15, 30 or 60 minutes at a time.'), face: one(v.face, ['both', 'analog'] as const, 'Show the hands alone, or with the digital time.') }
      if (v.from !== undefined) o.from = int(v.from, 0, 719, 'The starting time')
      return o
    }
    case 'CN': {
      const o: Of<'CN'> = { tool: 'CN', items: arr(v.items, 0, CN_MAX, 'Coins and bills on the mat').map(k => one(k, MONEY_KINDS, 'That coin or bill is not in the set.')), side: one(v.side, ['front', 'back'] as const, 'Coins show their front or their back.') }
      if (v.total === true) o.total = true
      return o
    }
    case 'GB': {
      const size = one(v.size, GB_SIZES, 'A geoboard has 5, 7 or 11 pegs on a side.')
      const bands = arr(v.bands, 0, GB_MAX.bands, 'Bands').map(b => { const o = obj(b, 'A band'), pts = arr(o.pts, 1, GB_MAX.pegs, 'Pegs on a band').map((p): Pt => { const q = arr(p, 2, 2, 'A peg'); return [int(q[0], 0, size - 1, 'A peg'), int(q[1], 0, size - 1, 'A peg')] })
        if (o.closed === true && pts.length < 3) bad('A closed band goes around at least 3 pegs.')
        return o.closed === true ? { pts, closed: true } : { pts } })
      return { tool: 'GB', size, bands }
    }
    case 'PB': {
      const o: Of<'PB'> = { tool: 'PB', pieces: arr(v.pieces, 0, PB_MAX, 'Blocks on the mat').map(p => piece(p, PB_KINDS, 12)) }
      if (v.outline !== undefined) o.outline = one(v.outline, Object.keys(PB_OUTLINES), 'That outline is not offered.')
      return o
    }
    case 'TAN': {
      const pieces = arr(v.pieces, 7, 7, 'Tangram pieces').map((p, i) => piece(p, [TAN_KINDS[i]], 8))
      return v.outline === true ? { tool: 'TAN', pieces, outline: true } : { tool: 'TAN', pieces }
    }
    case 'SOL': {
      const solids = arr(v.solids, 1, SOL_MAX, 'Solids').map(k => one(k, SOLID_KINDS, 'That solid is not in the set.')), o: Of<'SOL'> = { tool: 'SOL', solids }
      if (v.pick !== undefined) o.pick = int(v.pick, 0, solids.length - 1, 'The chosen solid')
      if (v.mark !== undefined) o.mark = one(v.mark, SOL_MARKS, 'Mark faces, edges or vertices.')
      if (v.names === true) o.names = true
      return o
    }
    case 'UC': return { tool: 'UC', l: int(v.l, 1, UC_MAX, 'Length'), w: int(v.w, 1, UC_MAX, 'Width'), h: int(v.h, 1, UC_MAX, 'Layers'), ...(v.apart === true ? { apart: true } : {}) }
    case 'PRO': {
      const deg = int(v.deg, 0, 180, 'The angle'), o: Of<'PRO'> = { tool: 'PRO', deg }
      if (v.mid !== undefined) { if (deg < 2) bad('An angle this small cannot be split.'); o.mid = int(v.mid, 1, deg - 1, 'The ray inside the angle') }
      if (v.guide === true) o.guide = true
      if (v.read === true) o.read = true
      return o
    }
    case 'FT': {
      const towers = arr(v.towers, 1, FT_MAX.towers, 'Towers').map(t => { const o = obj(t, 'A tower'), den = one(o.den, FT_DENS, 'A tower is cut into 1, 2, 3, 4, 5, 6, 8, 10 or 12 pieces.'); return { den, n: int(o.n, 0, den * 2, 'Pieces in a tower') } })
      return v.labels === true ? { tool: 'FT', towers, labels: true } : { tool: 'FT', towers }
    }
    case 'CR': {
      const rows = arr(v.rows, 1, CR_MAX.rows, 'Rows of rods').map(r => { const row = arr(r, 0, CR_MAX.rods, 'Rods in a row').map(n => int(n, 1, 10, 'A rod')); return sum(row) <= CR_MAX.length ? row : bad(`A row of rods is at most ${CR_MAX.length} long.`) })
      return v.values === true ? { tool: 'CR', rows, values: true } : { tool: 'CR', rows }
    }
    default: return bad('Reload: that tool is not available yet.')
  }
}
