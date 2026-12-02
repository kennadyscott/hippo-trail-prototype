/**
 * KnowHippo intervention ("Hippo Basecamp") — the lesson contract.
 * docs/knowhippo-intervention.md. Kennady, November 2026: leveled, hands-on math intervention, separate from KnowHippo core. Every skill has
 * one lesson in five steps (Warm-up, Show Me, Build it together, Build it yourself, Show what you know). A lesson is data, not code: the
 * CMS edits it, the student app (later) plays it with the same tools. Pure module: types, defaults, the draft a publisher starts from,
 * validation, and the rules the tools use to check answers and pick hints.
 */

import { type OrganizerScene, ORGANIZER_MOVES, isOrganizer, organizerBlank, organizerMove, organizerNumber, organizerShown, validateOrganizer } from './khi-organizers.ts'
import { type KitScene, KIT_MOVES, isKit, isKitTool, kitBlank, kitMove, kitNumber, kitShown, validateKit } from './khi-kit.ts'
import { type GameStop, gameFor, validateGame } from './khi-games.ts'
import { type FigScene, FIG_MOVES, figBlank, figMove, validateFigures } from './khi-figures.ts'
import { type EDScene, ED_MOVES, edBlank, edMove, edPieces, validateDraft } from './khi-draft.ts'
import { type WDScene, WD_MOVES, wdBlank, wdMove, validateWords } from './khi-words.ts'
import { type PSScene, PS_MOVES, psBlank, psMove, validatePassage } from './khi-passage.ts'

/** The product's name. It was "Hippo Trail" until November 30, 2026, when Kennady renamed it Hippo Basecamp. Every label reads from here. */
export const TRAIL_NAME = 'Hippo Basecamp'

/** Tools with a working editor and preview. Others in the toolkit show an outline until they are built. */
export const BUILT_TOOLS = ['CTR', 'LC', 'TF', 'NL', 'HB', 'B10', 'UT', 'PVC', 'US', 'FB', 'FS', 'FC',
  // The graphic organizers (Kennady, December 1, 2026: "Finish building all the graphic organizers"): src/lib/khi-organizers.ts.
  'GR', 'AR', 'PVT', 'SD', 'PPW', 'CG', 'IO',
  // The last thirteen (Kennady, December 1, 2026: "I want to finish building all of our tools first"): src/lib/khi-kit.ts.
  'RUL', 'NS', 'BAL', 'LV', 'CLK', 'CN', 'GB', 'PB', 'TAN', 'UC', 'PRO', 'FT', 'CR',

  // Geometric figures (Hippo Know Hows, December 1, 2026): src/lib/khi-figures.ts.
  'SOL',
  // A draft to edit (the Reading Hippo Know Hows, December 1, 2026): src/lib/khi-draft.ts. It is not one of the math manipulatives, so the Toolkit does not list it.
  'ED',
  // Words to take apart (the Reading Hippo Know Hows, batch 2, December 2, 2026): src/lib/khi-words.ts. Not a math manipulative either.
  'WD',
  // A passage to mark (the Reading Hippo Know Hows, batch 3, December 2, 2026): src/lib/khi-passage.ts.
  'PS'] as const
export type ToolCode = typeof BUILT_TOOLS[number]
export const isBuiltTool = (code: string): code is ToolCode => (BUILT_TOOLS as readonly string[]).includes(code)

/**
 * A tool's state: the picture in a question, the start of a Show Me, and what a student builds.
 * CTR counters (red = how many are flipped to the second color, for two-color counters) · LC a train of linking cubes ·
 * TF ten frames (cells = filled squares, 0-19, so the "fill the first frame first" rule can be checked) ·
 * NL number line with an optional marker · HB hundreds board (marked squares; hidden squares show blank) ·
 * B10 base-ten blocks on a hundreds, tens and ones mat: flats, rods and unit cubes, or (sticks) bundles of ten sticks and single sticks
 * (Kennady, November 28, 2026: "we should be using both at this level - base ten blocks and sticks/bundles"). The number is the value
 * of what is on the mat, however it is grouped: 3 tens and 14 ones is 44. places 3 gives the mat a hundreds column before any hundred is on it. ·
 * UT unit tiles (Kennady, November 29, 2026): square tiles on a grid of `cols` by `rows` squares. tiles lists the covered squares, counted
 * across each row from the top left (square 0). tint gives a tile the second, third or fourth color. cover [rows, cols] outlines a
 * rectangle in the top left corner for the student to cover (area by covering). The number is how many tiles are down.
 */
export type Scene =
  | { tool: 'CTR'; count: number; red: number; groups?: number } & PileMore
  | { tool: 'LC'; count: number }
  | { tool: 'TF'; frames: 1 | 2; cells: number[] }
  | { tool: 'NL'; min: number; max: number; step: number; at: number | null; orient: 'h' | 'v' } & NLMore
  | { tool: 'HB'; max: 100 | 120; marked: number[]; hidden: number[]; tint?: Record<string, 2 | 3> }
  | { tool: 'B10'; hundreds: number; tens: number; ones: number; thousands?: number; sticks?: boolean; cups?: boolean; places?: 3 | 4 }
  // rows: more numbers under the first, digit for digit in the same places, for comparing and ordering (December 1, 2026). mark: the one
  // place being looked at, counted from the left (0 = the first column). aside: numbers already put in their place while ordering, by
  // row (0 = the first number), drawn faded so the ones still being compared stand out. A chart with rows is a picture: its digits are not stepped.
  | { tool: 'PVC'; top: number; low: number; digits: number[]; disks?: boolean; rows?: number[][]; mark?: number; aside?: number[] }
  | { tool: 'US'; wholes: number; parts: 10 | 100; shaded: number[] }
  // lesson and paint are set only while a lesson problem is worked and are never saved (Hippo Know Hows, December 1, 2026). lesson: no
  // color choice; with a rectangle to cover, a tap fills that whole row of it (area is rows times the squares in each row). paint: the
  // tiles are a given shape; a tap colors a tile or clears its color, so a shape can be split into two rectangles.
  | { tool: 'UT'; cols: number; rows: number; tiles: number[]; tint?: Record<string, 2 | 3 | 4>; cover?: [number, number]; lesson?: boolean; paint?: boolean }
  | { tool: 'FB'; den: number; wholes: number; fill: number[]; out?: number; joined?: number; outW?: number; size?: number; ref?: FBRef; can?: FBCan[]; rows?: FBRow[]; base?: number; bare?: boolean; cover?: boolean; wall?: FBWallRow[]; plain?: boolean; tap?: boolean }
  | { tool: 'FS'; den: number; way: FSWay; fill: number[]; ref?: FSRef; dots?: number; can?: FSCan[]; cross?: { den: number; n: number }; uneven?: boolean }
  | { tool: 'FC'; den: number; wholes: number; fill: number[]; ref?: FCRef; can?: FCCan[]; uneven?: boolean; plain?: boolean; tap?: boolean }
  | OrganizerScene
  | KitScene
  | FigScene
  | EDScene
  | WDScene
  | PSScene
/**
 * Fraction bars (tool FB; plan agreed with Kennady, November 30, 2026). Each bar is one whole, cut into `den` equal pieces (den 1 is a bar
 * that is not cut yet). `fill` lists the pieces on the bars from the left, each in the first or second color (1 or 2), so two addends or
 * the two parts of a fraction can be told apart. `out` pieces at the end are crossed out (taken away). The first `joined` bars are full
 * and shown as wholes, each labelled 1; `outW` of those wholes are crossed out. What the bars show is the pieces left, over den.
 * - ref: a second bar above, for comparing: its own cut, how many pieces are shaded, and how long its whole is (percent of the main bar).
 * - size: how long each main whole is drawn (percent), when two wholes of different sizes are compared.
 * - can: what the student may do besides adding and removing pieces: cut the whole into pieces, use the second color, split the pieces
 *   into two parts, cross pieces out, and trade a full bar for a whole or cut a whole back into pieces. given: the pieces on the bars
 *   are the problem's own numbers, so none can be added or picked up. recut: bars can be cut into smaller pieces that keep the amount.
 * Unlike denominators (Grade 5; plan agreed with Kennady, November 30, 2026): `rows` are fractions that each sit on a bar of their own,
 * above the main bars, with their own cut (n pieces of size 1/den, drawn cut into `cut` pieces when it has been recut). When every row
 * has the same cut their pieces can be put together on the main bars. base: the cut the main bars' pieces were given in, so they can be
 * recut to any multiple of it. bare: there are no main bars, only the rows (two fractions to compare).
 * cover (December 1, 2026): the bars are covered, for the part of a Show Me that is worked with numbers only.
 * wall (Kennady, December 1, 2026: asked whether fraction strips should be two stacked bars or a full fraction wall, "I want both
 * options"): a fraction wall. Every row is the same whole cut its own way (1 whole, halves, thirds, fourths, sixths, eighths), one under
 * the other, with n pieces shaded from the left. A student taps a piece to shade up to it. A locked row is given and cannot be changed.
 */
export const FB_DENS = [1, 2, 3, 4, 5, 6, 8, 10, 12] as const
export const FB_MAX = { wholes: 4 } as const
export const FB_CAN = ['cut', 'color', 'split', 'take', 'trade', 'given', 'recut'] as const
export type FBCan = typeof FB_CAN[number]
export type FBRef = { den: number; n: number; size?: number }
export type FBRow = { n: number; den: number; cut?: number }
export type FBWallRow = { den: number; n: number; lock?: boolean }
/** The strips of a Grade 3 fraction wall, under the whole. */
export const WALL_DENS = [2, 3, 4, 6, 8] as const
/** How a row is cut now, and how many pieces of that size it has. */
export const rowCut = (r: FBRow): number => r.cut ?? r.den
export const rowPieces = (r: FBRow): number => r.n * rowCut(r) / r.den
/**
 * Fraction squares (tool FS; Kennady, December 1, 2026: "a same size whole could be split differently, but a third is a third"). One
 * square is one whole, split into `den` equal parts in one of several ways: side by side, top to bottom, in two rows, or corner to
 * corner. `fill` lists the shaded parts (part 0 is the first). ref: a second square of the same size, drawn first and split its own
 * way. dots: a faint grid of dots by dots small squares over each square, so equal parts can be checked by counting. can: split = the
 * student chooses how many parts and which way; given = the shading cannot be changed.
 * cross (December 1, 2026, the area model for multiplying and dividing fractions): a square split side by side is cut the other way too,
 * into cross.den equal rows, and the top cross.n rows of the shaded columns are shaded twice. With 3 of 4 columns shaded, a cross of 3
 * rows with 2 taken shows 2/3 of 3/4: 6 of the 12 parts. can cross = the student chooses how many rows to cut.
 * uneven (Levels 1 and 2, December 1, 2026): the parts are drawn in different sizes, for "are these equal parts?" and non-examples of
 * halves, fourths and eighths. An uneven square or circle is a picture to judge, never a model to count on. plain (bars and circles): the
 * pieces carry no number labels, for the grades that name fractions in words only.
 * Counters (CTR) can sit in `groups` equal groups, for a fraction of a group: 8 counters in 4 groups, 3 groups red, is 3/4 of 8.
 */
export const FS_WAYS = ['cols', 'rows', 'grid', 'diag'] as const
export type FSWay = typeof FS_WAYS[number]
export const FS_WAY_NAMES: Record<FSWay, string> = { cols: 'Side by side', rows: 'Top to bottom', grid: 'Two rows', diag: 'Corner to corner' }
export const FS_CAN = ['split', 'given', 'cross'] as const
export type FSCan = typeof FS_CAN[number]
export type FSRef = { den: number; way: FSWay; fill: number[]; uneven?: boolean }
/** The ways a square can be split into `den` equal parts: two rows need an even number, corner to corner works for 2, 4 and 8. */
export const fsWays = (den: number): FSWay[] => (den < 2 ? ['cols'] : FS_WAYS.filter(w => w === 'cols' || w === 'rows' || (w === 'grid' ? den >= 4 && den % 2 === 0 : den === 2 || den === 4 || den === 8)))
/** The outline of each part of a square split into `den` parts, as corners on a square that runs from 0 to 1 across and down. */
/** Where `n` parts that are NOT equal are cut, from 0 to 1: every part clearly a different size from its neighbour. */
export function unevenCuts(n: number): number[] {
  const w = Array.from({ length: Math.max(1, n) }, (_, i) => [0.6, 1.45, 0.85, 1.1][i % 4]), total = w.reduce((a, b) => a + b, 0); let at = 0
  return [0, ...w.map(x => (at += x / total))].map(x => Math.round(x * 1000) / 1000)
}
export function fsParts(den: number, way: FSWay, uneven = false): Array<Array<[number, number]>> {
  const d = Math.max(1, Math.round(den)), w = fsWays(d).includes(way) ? way : 'cols', box = (x0: number, y0: number, x1: number, y1: number): Array<[number, number]> => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
  if (uneven && d > 1) {
    const c = unevenCuts(w === 'grid' ? d / 2 : d)
    if (w === 'rows') return Array.from({ length: d }, (_, i) => box(0, c[i], 1, c[i + 1]))
    if (w === 'grid') return Array.from({ length: d }, (_, i) => { const k = i % (d / 2), top = i < d / 2; return box(c[k], top ? 0 : 0.38, c[k + 1], top ? 0.38 : 1) })
    if (w === 'diag') {
      if (d === 2) return [[[0, 0], [1, 0], [1, 0.62]], [[0, 0], [1, 0.62], [1, 1], [0, 1]]]
      const rim: Array<[number, number]> = d === 4 ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [0.5, 0], [1, 0], [1, 0.5], [1, 1], [0.5, 1], [0, 1], [0, 0.5]]
      return rim.map((p, i) => [[0.36, 0.62], p, rim[(i + 1) % rim.length]])
    }
    return Array.from({ length: d }, (_, i) => box(c[i], 0, c[i + 1], 1))
  }
  if (w === 'rows') return Array.from({ length: d }, (_, i) => box(0, i / d, 1, (i + 1) / d))
  if (w === 'grid') { const c = d / 2; return Array.from({ length: d }, (_, i) => box((i % c) / c, Math.floor(i / c) / 2, (i % c + 1) / c, Math.floor(i / c) / 2 + 0.5)) }
  if (w === 'diag') {
    if (d === 2) return [[[0, 0], [1, 0], [1, 1]], [[0, 0], [1, 1], [0, 1]]]
    const rim: Array<[number, number]> = d === 4 ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [0.5, 0], [1, 0], [1, 0.5], [1, 1], [0.5, 1], [0, 1], [0, 0.5]]
    return rim.map((p, i) => [[0.5, 0.5], p, rim[(i + 1) % rim.length]])
  }
  return Array.from({ length: d }, (_, i) => box(i / d, 0, (i + 1) / d, 1))
}
/**
 * What a number line can carry beyond whole numbers (Kennady, November 28, 2026: "we are also going to need fractions, decimals, and
 * double number lines … and the ability for students to actually BUILD the number lines"). Every field is optional, so a line saved
 * before this reads exactly as it did.
 * - den: each whole is cut into `den` equal pieces, and min, max, step and at count those pieces. With den 4, at 3 is 3/4.
 * - show: how a piece count is written when den is more than 1 (fraction is the default; a whole stays a whole).
 * - labels: which marks carry a label. 'typed' shows only what the student wrote (typed: mark number, from 0, to its label).
 * - second: a double number line. The second scale shares the marks; it runs from second.min to second.max (counted in second.den pieces).
 *   own (December 1, 2026): the second line has its own cut, for equivalent fractions: it is marked and labelled only where its own
 *   pieces fall, in its own pieces (1/2 stays 1/2 under a line of fourths). at: a fixed dot on the second line, counted in its pieces.
 * - unit / second.unit: the name of each scale on a double line (miles, hours).
 * - build: the student builds the line: start, end, how many pieces and the labels are theirs to set.
 * A hundreds board's tint gives a marked square the second or third highlight color (no entry: the first color).
 */
/**
 * A counting collection (Kennady, November 28, 2026: "little piles of objects. Kids can grab and move them into a cup to count them. It
 * should be a variety of ways to count"). Optional parts of the counters scene, so counters saved before this are unchanged.
 * - pile: how many objects are in the collection. With a pile, `count` is how many the student has moved or touched (moved lists which,
 *   in the order they were counted), so "count out 5" is checked like any other build.
 * - way: how they count: move each into the cup, touch each one where it sits, line them up, sort them into ten frames, or bundle
 *   them (ten sticks make a bundle with a band around it, the rest stay single).
 * - look: what the objects are. layout: how the pile sits before it is counted.
 * - tally: each object shows its counting number as it is counted (the guided step); off, the student keeps the count themselves.
 * - Counting in groups (Grade 1 skip counting, planned with Kennady November 28, 2026: pairs of shoes, hands, bundles of ten, "tally marks
 *   and coins"): a group look makes every object worth 2, 5 or 10 (PILE_EACH). `pile` and `count` still count objects (groups); what the
 *   student is asked for is objects times what each is worth, and the tally shows that running total (5, 10, 15).
 * - split: with the domino layout, how many dots are on the left half (the rest are on the right).
 */
export const PILE_WAYS = ['cup', 'tag', 'line', 'frames', 'bundle'] as const
export const PILE_LOOKS = ['counter', 'bear', 'star', 'button', 'cube', 'stick', 'shoes', 'hand', 'tally', 'nickel', 'dime', 'bundle'] as const
export const PILE_LAYOUTS = ['scatter', 'line', 'rows', 'circle', 'dice', 'domino'] as const
export type PileWay = typeof PILE_WAYS[number]
export type PileLook = typeof PILE_LOOKS[number]
export type PileLayout = typeof PILE_LAYOUTS[number]
export type PileMore = { pile?: number; moved?: number[]; way?: PileWay; look?: PileLook; layout?: PileLayout; tally?: boolean; split?: number }
/** What one object is worth. A group look is worth 2, 5 or 10; everything else is 1. */
export const PILE_EACH: Record<PileLook, number> = { counter: 1, bear: 1, star: 1, button: 1, cube: 1, stick: 1, shoes: 2, hand: 5, tally: 5, nickel: 5, dime: 10, bundle: 10 }
export const pileEach = (look: PileLook | undefined): number => PILE_EACH[look ?? 'counter'] ?? 1
/** The words for a group look: what one object is, and what is being counted. */
export const GROUP_WORDS: Partial<Record<PileLook, { one: string; many: string; unit: string; by: string; fact: string }>> = {
  shoes: { one: 'pair of shoes', many: 'pairs of shoes', unit: 'shoes', by: 'twos', fact: 'Each pair is 2 shoes.' },
  hand: { one: 'hand', many: 'hands', unit: 'fingers', by: 'fives', fact: 'Each hand has 5 fingers.' },
  tally: { one: 'group of tally marks', many: 'groups of tally marks', unit: 'tally marks', by: 'fives', fact: 'Each group is 5 tally marks.' },
  nickel: { one: 'nickel', many: 'nickels', unit: 'cents', by: 'fives', fact: 'A nickel is 5 cents.' },
  dime: { one: 'dime', many: 'dimes', unit: 'cents', by: 'tens', fact: 'A dime is 10 cents.' },
  bundle: { one: 'bundle', many: 'bundles', unit: 'sticks', by: 'tens', fact: 'Each bundle is 10 sticks.' },
}
export const BY_WORD: Record<number, string> = { 1: 'ones', 2: 'twos', 5: 'fives', 10: 'tens', 100: 'hundreds', 1000: 'thousands', 10000: 'ten thousands' }
/** The biggest number a lesson uses (a billion, with room), and the jumps a count can make. */
export const NUM_MAX = 9_999_999_999, COUNT_BYS = [2, 5, 10, 100, 1000, 10000] as const
/** How many decimal places a number is written with (0.37 is 2), up to three. */
export const decimalsOf = (n: number): number => { for (let d = 0; d < 3; d++) if (Math.abs(n * 10 ** d - Math.round(n * 10 ** d)) < 1e-9) return d; return 3 }
export type PileScene = Extract<Scene, { tool: 'CTR' }>
export type FBScene = Extract<Scene, { tool: 'FB' }>
export type FSScene = Extract<Scene, { tool: 'FS' }>
/**
 * Fraction circles (tool FC; Kennady, December 1, 2026: "We need to build fraction circles and use those regularly in the lessons.
 * Students should be able to click pieces to fill in the colors to compose fractions, find equivalent fractions, compare, etc."). Each
 * circle is one whole, cut into `den` equal pieces from the top, clockwise. `fill` has one entry for every piece of every circle: 0 empty,
 * 1 the first color, 2 the second (two addends, or the two parts of a fraction). Any piece can be tapped, so the shaded pieces need not
 * sit together. ref: a first circle beside it, the same whole cut its own way with n pieces shaded, for equivalent fractions and for
 * comparing. can: cut = the student cuts the circle; color = the second color is offered; given = the shading cannot be changed.
 */
export const FC_MAX = { wholes: 2 } as const
export const FC_CAN = ['cut', 'color', 'given'] as const
export type FCCan = typeof FC_CAN[number]
export type FCRef = { den: number; n: number; uneven?: boolean }
export type FCScene = Extract<Scene, { tool: 'FC' }>
/** How many pieces are shaded on the circles. */
export const fcPieces = (s: Pick<FCScene, 'fill'>): number => s.fill.filter(c => c > 0).length
/** A collection of `n` objects to count, nothing counted yet. */
export const pileScene = (n: number, more: Omit<PileMore, 'pile' | 'moved'> = {}): PileScene => ({ tool: 'CTR', count: 0, red: 0, pile: Math.max(1, Math.min(30, Math.round(n))), moved: [], ...more })
/** Where object `i` of `n` sits in the pile, as a fraction of the pile area (0 to 1 across and down). The same pile always looks the same. */
export function pileSpot(i: number, n: number, layout: PileLayout = 'scatter', split = 0): { x: number; y: number } {
  const pips: Record<number, [number, number][]> = { 1: [[.5, .5]], 2: [[.25, .25], [.75, .75]], 3: [[.2, .2], [.5, .5], [.8, .8]], 4: [[.25, .25], [.75, .25], [.25, .75], [.75, .75]], 5: [[.2, .2], [.8, .2], [.5, .5], [.2, .8], [.8, .8]], 6: [[.25, .18], [.75, .18], [.25, .5], [.75, .5], [.25, .82], [.75, .82]] }
  if (layout === 'domino') {                                                 // a domino: `split` dots on the left half, the rest on the right
    const left = Math.max(1, Math.min(6, split || Math.ceil(n / 2))), right = Math.max(1, Math.min(6, n - left))
    if (left + right !== n) return pileSpot(i, n, 'rows')
    const [x, y] = pips[i < left ? left : right][i < left ? i : i - left]; return { x: (i < left ? 0.2 : 0.53) + x * 0.27, y: 0.14 + y * 0.72 }
  }
  if (layout === 'dice') {                                                   // the dot patterns on a die; more than six is a five and the rest, side by side
    if (n <= 6) { const [x, y] = pips[n][i]; return { x: 0.25 + x * 0.5, y } }
    if (n <= 12) { const left = n === 12 ? 6 : 5, [x, y] = pips[i < left ? left : n - left][i < left ? i : i - left]; return { x: (i < left ? 0.04 : 0.54) + x * 0.42, y } }
    return pileSpot(i, n, 'rows')
  }
  if (layout === 'line') { const per = n > 10 ? Math.ceil(n / 2) : n, row = Math.floor(i / per), rows = Math.ceil(n / per); return { x: (i % per + 0.5) / per, y: rows === 1 ? 0.5 : 0.3 + row * 0.4 } }
  if (layout === 'rows') { const rows = Math.ceil(n / 5); return { x: (i % 5 + 0.5) / 5, y: (Math.floor(i / 5) + 0.5) / rows } }
  if (layout === 'circle') { const a = (i / n) * Math.PI * 2 - Math.PI / 2, r = n > 12 && i % 2 ? 0.26 : 0.42; return { x: 0.5 + Math.cos(a) * r, y: 0.5 + Math.sin(a) * r } }
  // Scattered: a loose grid, each object nudged off its square by a fixed amount for that object.
  const cols = Math.max(2, Math.ceil(Math.sqrt(n))), rows = Math.ceil(n / cols), h = (k: number) => (((i + 1) * 9301 + k * 49297 + n * 233) % 1000) / 1000
  const order = (i * 7 + 3) % n, used = n % 7 === 0 ? i : order
  return { x: (used % cols + 0.5 + (h(1) - 0.5) * 0.3) / cols, y: (Math.floor(used / cols) + 0.5 + (h(2) - 0.5) * 0.3) / rows }   // nudged a little, never onto a neighbor
}
/**
 * Manipulatives the toolkit lists on their own that are a way of using a built tool (Kennady, November 29, 2026: "I also want to have
 * counters that are sticks/bundles. And then we built that bear/jar counting tool, so that should be in our toolkit too"). The counting
 * collection is the counters tool with a pile; sticks and bundles are the base-ten mat with sticks. A lesson still names the base tool.
 */
export const TOOL_VIEWS: Record<string, { base: ToolCode; scene: () => Scene }> = {
  PIL: { base: 'CTR', scene: () => pileScene(7, { way: 'cup', look: 'bear', layout: 'scatter' }) },
  STK: { base: 'B10', scene: () => ({ tool: 'B10', hundreds: 0, tens: 0, ones: 0, sticks: true }) },
  CUP: { base: 'B10', scene: () => ({ tool: 'B10', hundreds: 0, tens: 0, ones: 0, cups: true }) },
  // Unit squares for area and perimeter (Geometry; Kennady, November 29, 2026): unit tiles with a rectangle to cover.
  USQ: { base: 'UT', scene: () => ({ tool: 'UT', cols: 8, rows: 6, tiles: [], cover: [3, 4] }) },
}
/** Every tool code the toolkit can open: the built tools and the views of them. */
export const TOOLKIT_BUILT: string[] = [...BUILT_TOOLS, ...Object.keys(TOOL_VIEWS)]
export type NLShow = 'fraction' | 'decimal'
export type NLLabels = 'all' | 'ends' | 'none' | 'typed'
export type NLMore = { /** clock: the marks are times of day, in minutes after midnight, labelled 3:15 (Hippo Know Hows, December 1, 2026). */ clock?: boolean; den?: number; show?: NLShow; labels?: NLLabels; typed?: Record<string, string>; second?: { min: number; max: number; den?: number; show?: NLShow; unit?: string; own?: boolean; at?: number }; unit?: string; build?: boolean; trail?: number[] }
export type NLScene = Extract<Scene, { tool: 'NL' }>

/** flash: the picture shows for a moment and then hides (quick look). say: the lesson says this number aloud instead of showing it. */
export type Item = { id: string; prompt: string; scene: Scene | null; choices: [string, string, string]; answer: 0 | 1 | 2; whyWrong: string; source: 'bank' | 'draft'; flash?: boolean; say?: number }
/** One thing that happens on screen in a Show Me, with the caption students read. */
export type MoveAct = 'say' | 'add' | 'remove' | 'flip' | 'jump' | 'mark' | 'trade' | 'cut' | 'drop' | 'join'
export const MOVE_ACTS: readonly MoveAct[] = ['say', 'add', 'remove', 'flip', 'jump', 'mark', 'trade', 'cut', 'drop', 'join']
export type Move = { id: string; act: MoveAct; value: number; caption: string }
/**
 * build: the student makes the number with the tool. read: the tool shows the number and the student types it.
 * change (November 27, 2026): the tool starts at `start` and the student makes `target` (one more, one less, 10 more, make 10).
 * compare: `target` is on the left and `other` on the right; the student picks which is more or less, or that they are the same.
 * fact: `start` `op` `other` = `target`; the student types the answer and can model it on the tool.
 */
export type ProblemKind = 'build' | 'read' | 'change' | 'compare' | 'fact' | 'count' | 'fill' | 'look' | 'match' | 'hear' | 'parts' | 'why' | 'mult' | 'order' | 'work'
/** set: on a Build it or Read it problem with counters, the student counts a collection (a pile and a cup, a line, or touching each one). */
export type ProblemSet = { way: PileWay; look: PileLook; layout: PileLayout; again?: boolean }
/**
 * The Kinder counting activities (plan agreed with Kennady, November 28, 2026):
 * - count: other is the size of each step (1, or 10 for counting by tens).
 * - fill: a five-number counting sequence from start, stepping by other (1, -1, 10 or -10), with the numbers at `gaps` left blank.
 * - look: the picture of `target` shows for a moment, then hides. shown: dice dots, scattered dots, or a ten frame.
 * - match: each number in `nums` is matched to its picture (ten frames, or collections when the problem has a set).
 * - hear: the lesson says `target` aloud and the student taps it among look-alikes (13, 30, 31).
 * - set.again: after counting a collection, it is moved around and the student is asked how many now.
 * Grade 1 counting (plan agreed with Kennady, November 28, 2026):
 * - count and fill: other can also be 2 or 5 (skip counting); fill takes -2 and -5 too.
 * - look: target goes to 20. shown 'domino' is two groups of dots. parts: the two parts the picture shows (5 and 3); with parts the
 *   student is then asked "How did you see it?".
 * - build and read on base-ten blocks: sticks shows bundles of ten sticks and single sticks instead of rods and cubes.
 * - set with a group look (shoes, hands, tally marks, nickels, dimes, bundles): the student counts by 2s, 5s or 10s to find how many.
 */
export type LookShown = 'dice' | 'scatter' | 'frame' | 'domino'
/**
 * Fractions (plan agreed with Kennady, November 30, 2026). A problem with `den` is about fractions: target, start and other count pieces
 * of size 1/den, so target 5 with den 4 is 5/4. Whole-number problems never carry den, so lessons saved before this are unchanged.
 * - build: show target/den on fraction bars (pick: the student also cuts the bar) or a number line. With other and den2, the student
 *   shows the same amount as other/den2 (an equivalent fraction).
 * - read: name what the bars show. fact: start/den plus or minus other/den. mixed: numbers are shown, and answered, as mixed numbers.
 * - compare: target/den against other/den2 (den when den2 is left out). sizes: how long each side's whole is, in percent.
 * - parts: break target/den into the addends `nums`; the ones at `gaps` are typed. way: a way already shown, so the answer must differ.
 *   mixed: the mixed number is typed last (5/4 = 4/4 + 1/4 = 1 1/4).
 * - why: a sentence to finish or a question, with three choices (stem, choices, answer) and an optional picture.
 * Unlike denominators (Grade 5): a fact with den2 adds or subtracts start/den and other/den2. Its target counts pieces of the biggest
 * size both can be cut into (factDen: sixths for halves and thirds). rename: the student first writes both fractions with the same
 * bottom number (1/2 + 1/4 = __ + 1/4 = __). A compare with pick lets the student cut both bars; sign: it is answered with >, < or =.
 * One Fractions climb (December 1, 2026, from Kennady's list):
 * - words: the fraction is written in words (one fourth), for Grade 2, where there is no fraction notation yet.
 * - On counters a build or read is a fraction of a group: `den` counters, `target` of them red.
 * - On fraction squares, shape is how the given square is split. A build with a shape shows that square first and asks for the same
 *   fraction split a different way.
 * - improper: a read of a mixed number that is answered as a fraction (1 1/4 = 5/4); the student can cut the wholes into pieces.
 * - noModel: a fact worked with numbers only. The bars are not shown until the student misses ("models show back up if they miss").
 * - On fraction circles (tool FC) a build, read, compare, a break-apart with its parts given, and an add within the circles are shown
 *   on circles; anything the circles cannot do (taking away, trading, cutting two bars to match) falls back to fraction bars.
 * Multiplying and dividing (kind mult; plan agreed with Kennady, December 1, 2026): start/den op other/den2, where a bottom number of 1 is
 * a whole number and op is x or /. The five forms (multForm): a whole number times a fraction (3 x 2/5, "3 groups of 2/5"), a fraction of
 * a group (3/4 of 8), a fraction times a fraction (2/3 x 3/4), a whole number divided by a unit fraction (2 / 1/3, "how many thirds are
 * in 2?"), and a unit fraction divided by a whole number (1/3 / 2). target is the top number of the answer as it comes out (multAnswer).
 * unit: the student first writes the product as a number of unit pieces (3 x 2/5 = __ x 1/5). count: the fraction is given and only
 * that number is asked (3/4 = __ x 1/4). mixed and noModel work as they do for adding.
 * - wall: an equivalent-fraction build on fraction bars uses the fraction wall: the given fraction is shaded on its own strip, and the
 *   student shades the same amount on the strip cut into `den`.
 * - double: an equivalent-fraction build on a number line shows a second line below, cut into the other fraction's pieces, with a dot
 *   on that fraction (a double number line).
 */
/**
 * Work the tool (Hippo Know Hows, December 1, 2026; Kennady: "I always want them DOING something in build it", and "do the whole thing at
 * once"). The student is given a picture on a tool (`start`), changes it until it matches the finished picture (`goal`), may finish a
 * number sentence, and taps Check once. What "matches" means for each tool is workDone (src/lib/khi-work.ts): an array's rows and
 * columns, a graph's counts, the figures chosen, the tiles covered, where the marker is on a number line.
 * - say: what the student is asked to do. tip: the hint after a miss. why: the answer said the way Hugo explains it; it is also what a
 *   right answer hears.
 * - eq: a number sentence with a blank for each `__` ("4 × 6 = __"); answers: the number that goes in each blank, in order.
 * - alt: a second finished picture that is also right (a shape can be split into two rectangles two ways), with its own answers.
 * A problem's `pic` is shown beside the tool as what the work starts from (the table a graph is made from).
 */
export type Work = { say: string; start: Scene; goal: Scene; why: string; tip?: string; eq?: string; answers?: number[]; alt?: { goal: Scene; answers?: number[]; why?: string } }
export const WORK_BLANK = '__'
export const workBlanks = (eq: string | undefined): number => (eq ? eq.split(WORK_BLANK).length - 1 : 0)
export type Problem = { id: string; kind: ProblemKind; target: number; work?: Work; start?: number; other?: number; op?: '+' | '-' | 'x' | '/'; ask?: 'more' | 'less'; set?: ProblemSet; gaps?: number[]; nums?: number[]; shown?: LookShown; parts?: [number, number]; sticks?: boolean; words?: boolean; disks?: boolean
  den?: number; den2?: number; mixed?: boolean; pick?: boolean; sizes?: [number, number]; way?: number[]; stem?: string; choices?: [string, string, string]; answer?: 0 | 1 | 2; pic?: Scene; rename?: boolean; sign?: boolean; make?: boolean; shape?: FSWay; improper?: boolean; noModel?: boolean; double?: boolean; wall?: boolean; unit?: boolean; count?: boolean }
/** What a collection's objects are called, one and many. */
export const lookWord = (look: PileLook | undefined, n = 2) => GROUP_WORDS[look ?? 'counter']?.unit ?? `${look ?? 'counter'}${n === 1 ? '' : 's'}`
// Voices that sound like a machine or a joke (old Apple voices, eSpeak, compact voices). Never chosen while another English voice exists.
const ROBOTS=/albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|eddy|flo\b|grandma|grandpa|reed|rocko|sandy|shelley|espeak|compact/i
/** How natural a browser voice sounds for reading a lesson aloud: higher is better, -1 is not English. The player reads with the best one. */
export function voiceScore(v: { name: string; lang: string }): number {
 if(!/^en([-_]|$)/i.test(v.lang))return -1
 const n=v.name,us=/^en[-_]us/i.test(v.lang)?10:0
 if(ROBOTS.test(n))return us
 if(/natural|neural/i.test(n))return 500+us+(/aria|jenny|ava|emma/i.test(n)?5:0)
 if(/^google us english/i.test(n))return 400
 if(/premium|enhanced|siri/i.test(n))return 350+us
 if(/^google/i.test(n))return 300+us
 if(/^(samantha|ava|allison|susan|zoe|nicky|joelle|noelle|evan|nathan|tom)\b/i.test(n))return 250+us
 if(/^microsoft (aria|jenny|zira|ava|emma|guy|david|mark)/i.test(n))return 220+us
 if(/^(karen|moira|tessa|daniel|serena|kate|oliver|fiona|rishi|veena)\b/i.test(n))return 200+us
 return 100+us
}
/** A number's name, for reading aloud (to 120). */
export function numberName(n: number): string {
  const ones = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
  if (decimalsOf(n) > 0) return numberWords(n)                                // a decimal is said by its last place: thirty-seven hundredths
  const k = Math.max(0, Math.round(n))
  if (k > 120) return wholeWords(k).replace(/,/g, '')   // spoken without the pause a comma would add
  if (k < 20) return ones[k]
  if (k < 100) return tens[Math.floor(k / 10)] + (k % 10 ? '-' + ones[k % 10] : '')
  return 'one hundred' + (k > 100 ? ' ' + numberName(k - 100) : '')
}
/** The numbers offered when a student hears `n`: the number itself and the ones it is mixed up with (13 with 30 and 31, 14 with 4 and 40), smallest first. */
export function hearChoices(n: number): number[] {
  const sorted = (list: number[]) => list.sort((a, b) => a - b)
  if (decimalsOf(n) > 0) {
    // A decimal is mixed up with: a zero left out (3.047 and 3.47), the point one place over (0.3 with 3 and 0.03) and its last two digits
    // swapped (0.45 and 0.54). Tenths and hundredths stay within hundredths; only a number in thousandths gets thousandths beside it.
    const dp = decimalsOf(n), most = dp === 3 ? 3 : 2, units = Math.round(n * 10 ** dp), whole = Math.floor(units / 10 ** dp), frac = String(units % 10 ** dp).padStart(dp, '0')
    const from = (w: number, f: string) => Number(`${w}.${f || '0'}`), zero = frac.indexOf('0'), shift = (by: number) => Number((units * 10 ** (by - dp)).toFixed(Math.max(0, dp - by)))
    const pool = [zero >= 0 ? from(whole, frac.slice(0, zero) + frac.slice(zero + 1)) : -1, shift(1), dp < most ? shift(-1) : -1, dp > 1 ? from(whole, frac.slice(0, -2) + frac[dp - 1] + frac[dp - 2]) : -1, shift(2), shift(3)], out = [n]
    for (const x of pool) if (x > 0 && x <= NUM_MAX && decimalsOf(x) <= most && !out.includes(x) && out.length < 3) out.push(x)
    for (let k = 1; out.length < 3; k++) { const x = Number((n + k / 10 ** dp).toFixed(dp)); if (!out.includes(x)) out.push(x) }
    return sorted(out)
  }
  if (n > 1200) {
    // Big numbers: two digits swapped (36,040 and 63,040), a zero dropped (20,508 and 2,508) or a zero too many (200,508).
    const t = String(n), swap = (i: number) => Number(t.slice(0, i) + t[i + 1] + t[i] + t.slice(i + 2)), zero = t.indexOf('0', 1)
    const right = [...Array(t.length - 1).keys()].reverse().find(i => t[i] !== t[i + 1]), left = [...Array(t.length - 1).keys()].find(i => t[i] !== t[i + 1])
    const pool = [right === undefined ? -1 : swap(right), zero > 0 ? Number(t.slice(0, zero) + t.slice(zero + 1)) : -1, Number(t[0] + '0' + t.slice(1)), left === undefined ? -1 : swap(left), n % 100 === 0 ? n / 100 : -1, n + 10 ** (t.length - 2), n + 1], out = [n]
    for (const x of pool) if (x > 0 && x <= NUM_MAX && !out.includes(x) && out.length < 3) out.push(x)
    return sorted(out)
  }
  if (n > 120) {
    // Past 120 the mix-ups are about place: a zero in the wrong spot (305 and 350), tens and ones swapped (347 and 374), and writing each
    // part of the name in full (three hundred five as 3005). Past 1,000 the zero trap moves up a place (1,050, 1,005, 1,500).
    const h = Math.floor(n / 100) * 100, t = Math.floor((n % 100) / 10), o = n % 10, rest = n % 100, th = Math.floor(n / 1000) * 1000, low = n - th
    const hh = Math.floor(low / 100)   // past 1,000 the last three digits trade places: 1,050 with 1,005 and 1,500; 1,125 with 1,152 and 1,215
    const pool = n >= 1000 ? [th + hh * 100 + o * 10 + t, th + t * 100 + hh * 10 + o, th + o * 100 + t * 10 + hh, n + 100, n - 100, n + 10]
      : t === 0 && o > 0 ? [h + o * 10, h * 10 + o, n + 10] : o === 0 && t > 0 ? [h + t, h * 10 + rest, n + 100] : [h + o * 10 + t, h * 10 + rest, n + 100, n + 10]
    const picked = [n]; for (const x of pool) if (Number.isInteger(x) && x > 0 && x <= 9999 && !picked.includes(x) && picked.length < 3) picked.push(x)
    for (let x = n + 1; picked.length < 3; x++) if (!picked.includes(x)) picked.push(x)
    return picked.sort((a, b) => a - b)
  }
  const rev = n >= 10 && n < 100 ? (n % 10) * 10 + Math.floor(n / 10) : -1
  // Which neighbours come first changes with the number, so the right answer is not always in the same place.
  const ty = (n - 10) * 10
  const past = n - 100   // past 100 the mix-up is the same one: one hundred thirteen and one hundred thirty
  const pool = n > 100 ? (past >= 13 && past <= 19 ? [100 + (past - 10) * 10, n - 10] : [n + 10, n - 10 >= 100 ? n - 10 : n + 1, n + 1])
    : n >= 13 && n <= 19 ? (n % 3 === 0 ? [n - 10, n - 1] : n % 3 === 1 ? [ty, rev] : [n - 10, ty])
    : n >= 20 && n < 100 && n % 10 === 0 ? [10 + n / 10, (n / 10) % 2 ? n + 10 : n - 10, n + 10]
    : n >= 10 ? [rev, n - 10, n + 10, n + 1, n - 1]
    : n % 3 === 0 ? [n + 1, n + 2] : n % 3 === 1 ? [n - 1, n + 1, n + 2] : [n - 1, n - 2, n + 1, n + 2]
  const out = [n]; for (const x of pool) if (x >= 0 && x <= 190 && !out.includes(x) && out.length < 3) out.push(x)
  for (let x = n + 2; out.length < 3; x++) if (!out.includes(x)) out.push(x)
  return out.sort((a, b) => a - b)
}
/** The five numbers of a Fill the blanks sequence. */
export const fillSeq = (p: Pick<Problem, 'start' | 'other'>): number[] => Array.from({ length: 5 }, (_, i) => (p.start ?? 0) + i * (p.other ?? 1))
/** The picture a Quick look or Match problem shows for `n`. */
export function lookScene(n: number, shown: LookShown = 'dice', set?: ProblemSet, parts?: [number, number]): Scene {
  if (set) return pileScene(Math.max(1, n), { look: set.look, layout: set.layout })
  if (shown === 'frame' || n < 1 || n > 12 || (shown === 'scatter' && n > 10)) return shownScene('TF', n)
  return shown === 'domino' ? pileScene(n, { look: 'counter', layout: 'domino', split: parts?.[0] ?? Math.ceil(n / 2) }) : pileScene(n, { look: 'counter', layout: shown })
}
/** The two parts a quick-look picture shows by itself: a full row of five or a full ten frame and the rest, or a domino's two halves. */
export function lookParts(n: number, shown: LookShown = 'dice'): [number, number] | null {
  if (shown === 'domino') { const a = Math.min(6, Math.ceil(n / 2)); return n >= 2 && n - a <= 6 ? [a, n - a] : null }
  if (shown === 'frame' || n > 12) return n > 10 ? [10, n - 10] : n > 5 ? [5, n - 5] : null
  return shown === 'dice' && n > 6 ? [n === 12 ? 6 : 5, n === 12 ? 6 : n - 5] : null
}
/** The picture a Match problem shows for `n`: ten frames to 20, then base-ten blocks or bundles. */
export const matchScene = (n: number, i: number, set?: ProblemSet): Scene => (set ? lookScene(n, 'frame', set)
  // A decimal is pictured on decimal grids (tenths or hundredths, up to four wholes); thousandths and numbers past 9,999 go on the place value chart.
  : decimalsOf(n) > 0 ? (decimalsOf(n) < 3 && n <= US_MAX_WHOLES ? shownScene('US', n) : shownScene('PVC', n))
  : n <= 20 ? lookScene(n, 'frame') : n > 9999 ? shownScene('PVC', n) : { ...shownScene('B10', n), ...(i % 2 ? { sticks: true } : {}) } as Scene)
/** The collection a problem shows: the whole set to count (Read it), or a bigger pile to count some out of (Build it). */
export const problemPile = (p: Pick<Problem, 'kind' | 'target' | 'set'>, tally: boolean): PileScene => { const { again: _again, ...set } = p.set ?? { way: 'cup' as const, look: 'counter' as const, layout: 'scatter' as const }, each = pileEach(set.look); void _again; return pileScene(p.kind === 'build' ? Math.min(30, p.target + 4) : p.target / each, { ...set, tally }) }
/** The number a picture shows: for a collection that is the whole pile. */
export const shownNumber = (s: Scene): number | null => (s.tool === 'CTR' && s.pile ? s.pile * pileEach(s.look) : sceneNumber(s))
export const PROBLEM_KINDS: Array<[ProblemKind, string, string]> = [['build', 'Build it', 'show a number on the tool'], ['read', 'Read it', 'type the number the tool shows'], ['change', 'Change it', 'start at one number and make another (one more, one less, make 10)'], ['compare', 'Compare two', 'pick which is more or less, or the same (or pick >, < or =)'], ['order', 'Order three', 'tap three numbers from least to greatest, or greatest to least'], ['work', 'Work the tool', 'set the tool to a finished picture (an array, a graph, chosen figures) and finish a number sentence, with one Check'], ['fact', 'Fact', 'type the answer to an add or subtract fact'], ['count', 'Count along', 'count forward or back from one number to another, by ones, twos, fives or tens'],
  ['fill', 'Fill the blanks', 'type the missing numbers in a counting sequence, forward or back'], ['look', 'Quick look', 'see a group for a moment and say how many, without counting'],
  ['match', 'Match', 'match each number card to its picture'], ['hear', 'Hear it, tap it', 'listen to a number and tap it'],
  ['parts', 'Break apart', 'type the missing parts of a fraction (3/4 = 1/4 + 1/4 + __)'], ['why', 'Say why', 'finish a sentence that explains the math, or answer a question, by tapping one of three choices'],
  ['mult', 'Multiply or divide fractions', 'a whole number times a fraction, a fraction of a group, a fraction times a fraction, or dividing with a unit fraction']]
export type PracticeRules = { addPerMiss: number; finishStreak: number; missRow: number; missTotal: number; maxExtra: number }
export type LessonSteps = {
  v: 1
  /** Every question gets a Hear it button that reads it aloud (Levels 1 and 2 of Fractions, for students still learning to read). */
  hear?: boolean
  warmup: { items: Item[] }
  /** pic (Hippo Know Hows, December 1, 2026): a picture beside the tool for the whole example, like the table a graph is made from. */
  showMe: { tool: ToolCode; start: Scene; moves: Move[]; readAloud: boolean; pic?: Scene }
  together: { tool: ToolCode; prompts: 'guided' | 'none'; problems: Problem[] }
  yourself: { tool: ToolCode; problems: Problem[] }
  mastery: { items: Item[]; passMark: number }
  /** A game stop (December 2, 2026): a short game after Build it yourself and before Show what you know. src/lib/khi-games.ts. */
  game?: GameStop
  rules: PracticeRules
  hints: Record<HintKey, string>
}

/** Kennady, November 22, 2026: each missed problem adds 2 more like it; finish with 2 right in a row; move down a level after 3 missed in
 * a row, 4 missed in a step, or 8 extras without finishing. Drafts the team can change per lesson. */
export const DEFAULT_RULES: PracticeRules = { addPerMiss: 2, finishStreak: 2, missRow: 3, missTotal: 4, maxExtra: 8 }
export const DEFAULT_PASS_MARK = 80

/** The mistakes the tools can spot, and the words students read for each. {n} = the number, {have} = what they made. */
export const HINT_KEYS = ['recount', 'offByOne', 'fillFirstFrame', 'countJumps', 'rowsAreTens', 'nextDoor', 'compareAgain', 'placeCompare', 'fracCompare', 'factModel', 'changeAgain', 'countSkip', 'fillAgain', 'lookAgain', 'matchAgain', 'hearAgain', 'stillSame', 'skipBy', 'partsAgain', 'tensOnes', 'placeAgain', 'readPlaces',
  'fracCut', 'fracCount', 'fracName', 'fracSame', 'fracKeep', 'fracModel', 'fracParts', 'mixedParts', 'whyAgain', 'fracUnlike', 'fracTops', 'fracRename', 'fracShape', 'fracGroup', 'mixedCut', 'multGroups', 'multUnit', 'ofGroup', 'multArea', 'divHowMany', 'divShare'] as const
export type HintKey = typeof HINT_KEYS[number]
export const HINT_LABELS: Record<HintKey, string> = {
  recount: 'Counted wrong', offByOne: 'Off by one', fillFirstFrame: 'Started the second ten frame too soon',
  countJumps: 'Number line: wrong spot', rowsAreTens: 'Hundreds board: wrong row', nextDoor: 'Hundreds board: one square off',
  compareAgain: 'Compare: picked the wrong one', placeCompare: 'Compare or order big numbers: wrong', fracCompare: 'Compare fractions you built: wrong symbol', factModel: 'Fact: wrong answer', changeAgain: 'Change it: wrong number', countSkip: 'Count along: skipped a number or went the wrong way',
  fillAgain: 'Fill the blanks: wrong number', lookAgain: 'Quick look: wrong number', matchAgain: 'Match: wrong pair', hearAgain: 'Hear it, tap it: wrong number', stillSame: 'Rearranged set: said a different number',
  skipBy: 'Skip counting: wrong jump', partsAgain: 'Quick look: wrong parts', tensOnes: 'Base-ten blocks: tens and ones mixed up', placeAgain: 'Place value: a digit in the wrong place', readPlaces: 'Chart, blocks or grids: read the wrong number',
  fracCut: 'Fraction bars: cut into the wrong number of pieces', fracCount: 'Fraction bars: wrong number of pieces', fracName: 'Fraction: named it wrong', fracSame: 'Equivalent fractions: not the same amount',
  fracKeep: 'Add or subtract fractions: changed the size of the pieces', fracModel: 'Add or subtract fractions: wrong answer', fracParts: 'Break apart: the parts do not make the fraction', mixedParts: 'Mixed numbers: wholes and pieces', whyAgain: 'Say why: wrong choice',
  fracUnlike: 'Different-sized pieces: wrong answer', fracTops: 'Different-sized pieces: added or subtracted the top and bottom numbers', fracRename: 'Different-sized pieces: renamed a fraction wrong',
  fracShape: 'Fraction squares: split the same way as the first square', fracGroup: 'Fraction of a group: wrong counters', mixedCut: 'Mixed number to a fraction: wrong number of pieces',
  multGroups: 'Whole number times a fraction: wrong answer', multUnit: 'Multiplying: wrong number of unit pieces', ofGroup: 'Fraction of a group: wrong answer', multArea: 'Fraction times a fraction: wrong answer',
  divHowMany: 'Whole number divided by a unit fraction: wrong answer', divShare: 'Unit fraction divided by a whole number: wrong answer',
}
export const DEFAULT_HINTS: Record<HintKey, string> = {
  recount: 'Count again. Touch each one once as you count.',
  offByOne: 'You have {have}. You need {n}. Add or take away one.',
  fillFirstFrame: 'Fill the first ten frame before you start the second one.',
  countJumps: 'Start at 0 and count each jump to {n}.',
  rowsAreTens: 'Each row is 10 more. Find the row for {n} first.',
  nextDoor: 'So close! {n} is right next door.',
  compareAgain: 'Look again. Count each one. Which has more? Which has less?',
  placeCompare: 'Start at the left. Find the first place where the digits are different. That place tells you which number is greater.',
  fracCompare: 'Look at your two bars. The pieces are the same size, so the bar with more shaded pieces is the greater fraction.',
  factModel: 'Show it with the tool, then count how many you have.',
  changeAgain: 'Go back to {n}. Then do just what the question says.',   // {n} is the starting number here, so the hint never gives the answer away
  countSkip: 'Say every number, one at a time. You are on {have}.',
  fillAgain: 'Say the numbers you can see, in order. Which numbers are missing?',
  lookAgain: 'Look again. Try to see the group all at once.',
  matchAgain: 'Count the picture, then find that number.',
  hearAgain: 'Listen again. Say the number slowly to yourself.',
  stillSame: 'Nothing was added or taken away. Count them again if you need to.',
  skipBy: 'Count by {n}s. Each jump is {n} more or {n} less. You are on {have}.',   // {n} is the size of the jump here
  partsAgain: 'Look at the two parts. How many are in each part?',
  tensOnes: 'Look at {n}. The digit on the left tells how many tens. The digit on the right tells how many ones.',
  placeAgain: 'Say {n} slowly. Which places does it have? Give every place its digit, and a zero where there are none.',
  readPlaces: 'Read one place at a time, biggest place first. A place with none gets a zero.',   // for Read it: it never says the number
  fracCut: 'The bottom number tells how many equal pieces make one whole. Cut the whole into that many pieces.',
  fracCount: 'The top number tells how many pieces. Count the shaded pieces again.',
  fracName: 'Count the equal pieces in one whole for the bottom number. Count the shaded pieces for the top number.',
  fracSame: 'Equivalent fractions are the same amount of the same-sized whole. On bars their ends line up. On circles they cover the same part. On a number line they are the same point.',
  fracKeep: 'The pieces stay the same size, so the bottom number does not change. Only the number of pieces changes.',
  fracModel: 'Show it on the bars. Then count the pieces you have.',
  fracParts: 'The parts must add back to the whole fraction. Count the pieces in each part.',
  mixedParts: 'Work with the wholes first, then the pieces. A full bar of pieces is 1 whole. Cut a whole when you need more pieces.',
  whyAgain: 'Read it again and look at the picture. Which choice is true?',
  fracUnlike: 'Cut the bars until the pieces are the same size. Then count the pieces.',
  fracTops: 'The pieces are not the same size, so the top numbers cannot be put together yet. Cut the bars until the pieces match.',
  fracRename: 'Cutting a bar into smaller pieces keeps the amount. Give both fractions the same bottom number, and count the new pieces for the top number.',
  fracShape: 'Use the same number of equal parts as the first square, but split the square a different way.',
  fracGroup: 'The bottom number is how many counters are in the whole group. The top number is how many are red. Count again.',
  mixedCut: 'Cut each whole into pieces. Then count every piece: the pieces from the wholes and the extra pieces.',
  multGroups: 'Make the groups, one at a time. Then count all the pieces. The pieces stay the same size.',
  multUnit: 'Count the unit pieces. Each group has the same number of them.',
  ofGroup: 'Split the group into equal groups. The bottom number tells how many groups. The top number tells how many groups to take.',
  multArea: 'Cut the square one way for one fraction and the other way for the other. Count the parts shaded twice, and count all the parts.',
  divHowMany: 'Cut each whole into those pieces. Then count how many pieces there are in all.',
  divShare: 'Share the shaded piece equally. Cut it the other way, then name one share as a part of the whole square.',
}
export const STEP_NAMES = ['Warm-up', 'Show Me', 'Build it together', 'Build it yourself', 'Show what you know'] as const

export const sceneNumber = (s: Scene): number | null =>
  isOrganizer(s) ? organizerNumber(s) : isKit(s) ? kitNumber(s) : s.tool === 'SOL' ? s.picked.length : s.tool === 'ED' ? edPieces(s).filter(p => p.was !== undefined).length : s.tool === 'PS' ? s.picked.length + (s.tag ? 1 : 0) : s.tool === 'WD' ? s.words.reduce((n, x) => n + x.cuts.length + (x.tag ? 1 : 0), 0) : s.tool === 'CTR' || s.tool === 'LC' ? s.count : s.tool === 'TF' ? s.cells.length : s.tool === 'NL' ? (s.at === null ? null : s.at / (s.den ?? 1)) : s.tool === 'B10' ? (s.thousands ?? 0) * 1000 + s.hundreds * 100 + s.tens * 10 + s.ones : s.tool === 'UT' ? s.tiles.length : s.tool === 'PVC' ? pvcValue(s) : s.tool === 'US' ? Number((s.shaded.length / s.parts).toFixed(2)) : s.tool === 'FB' ? fbPieces(s) / s.den : s.tool === 'FS' ? s.fill.length / s.den : s.tool === 'FC' ? fcPieces(s) / s.den : s.marked.length === 1 ? s.marked[0] : null
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))
/**
 * How the amount num/den is written on a number line: a whole number, a fraction (3/4, or the mixed number 1 1/4), or a decimal.
 * A fraction keeps the denominator the line is cut into (2/4 stays 2/4 on a line of fourths) unless `reduce` is set.
 */
export function nlParts(num: number, den = 1, show: NLShow = 'fraction', reduce = false): { whole: string; num?: string; den?: string } {
  if (den <= 1 || num % den === 0) return { whole: (num / Math.max(1, den)).toLocaleString('en-US') }
  // Tenths, hundredths and thousandths keep their place (0.10 on a line of hundredths); any other cut drops trailing zeros (0.2, 0.25).
  if (show === 'decimal') { const d = den === 10 ? 1 : den === 100 ? 2 : den === 1000 ? 3 : 0; return { whole: d ? (num / den).toFixed(d) : String(Number((num / den).toFixed(3))) } }
  const g = reduce ? gcd(num, den) : 1, n = num / g, d = den / g, w = Math.floor(n / d)
  return { whole: w ? w.toLocaleString('en-US') : '', num: String(n - w * d), den: String(d) }
}
export const nlString = (num: number, den = 1, show: NLShow = 'fraction', reduce = false) => { const p = nlParts(num, den, show, reduce); return p.num ? `${p.whole ? p.whole + ' ' : ''}${p.num}/${p.den}` : p.whole }
/** A label a student typed, split so a fraction can be drawn stacked: "2/5" and "1 2/5" are fractions; anything else is kept as typed. */
export function nlTypedParts(label: string): { whole: string; num?: string; den?: string } {
  const m = /^\s*(?:(\d{1,4})\s+)?(\d{1,3})\s*\/\s*(\d{1,3})\s*$/.exec(label)
  return m ? { whole: m[1] ?? '', num: m[2], den: m[3] } : { whole: label.trim() }
}
/** The marks on a line, in order: each mark's position (in pieces) and its number from 0. */
export function nlMarks(s: Pick<NLScene, 'min' | 'max' | 'step'>): number[] {
  const span = Math.max(1, s.max - s.min), step = Math.max(1, s.step, Math.ceil(span / 40)), n = Math.max(1, Math.floor(span / step))
  return Array.from({ length: n + 1 }, (_, k) => s.min + k * step)
}
/** A line a student builds: from one whole number to another, cut into equal pieces. Positions count pieces of size 1/pieces. */
export function nlBuilt(from: number, to: number, pieces: number, more: NLMore = {}): NLScene {
  const a = Math.max(0, Math.min(99, Math.round(from))), b = Math.max(a + 1, Math.min(100, Math.round(to))), n = Math.max(1, Math.min(20, Math.round(pieces)))
  return { tool: 'NL', min: a * n, max: b * n, step: b - a, at: null, orient: 'h', den: n, build: true, ...more }
}
/** On a double number line, the amount on the second scale at mark `k` of `n`, as num/den. */
export function nlSecond(second: NonNullable<NLMore['second']>, k: number, n: number): { num: number; den: number } {
  const d = (second.den ?? 1) * n; return { num: second.min * n + k * (second.max - second.min), den: d }
}
export const fillHint = (text: string, n: number, have: number | null) => text.replace(/\{n\}/g, n.toLocaleString('en-US')).replace(/\{have\}/g, have === null ? 'nothing' : have.toLocaleString('en-US'))

/** The starting (empty) scene for building `target` with `tool`. */
export function blankScene(tool: ToolCode, target: number): Scene {
  switch (tool) {
    case 'SOL': return figBlank()
    case 'ED': return edBlank()
    case 'WD': return wdBlank()
    case 'PS': return psBlank()
    case 'CTR': return { tool, count: 0, red: 0 }
    case 'LC': return { tool, count: 0 }
    case 'TF': return { tool, frames: target > 10 ? 2 : 1, cells: [] }
    case 'NL': { const r = lineRange(target); return { tool, ...r, at: null, orient: 'h' } }
    case 'HB': return { tool, max: target > 100 ? 120 : 100, marked: [], hidden: [] }
    case 'B10': return { tool, hundreds: 0, tens: 0, ones: 0, ...(target > 999 ? { places: 4 as const } : target > 99 ? { places: 3 as const } : {}) }
    case 'UT': return { tool, ...tileGrid(target), tiles: [] }
    case 'PVC': { const p = pvcScene(target); return { ...p, digits: p.digits.map(() => 0) } }
    case 'US': return { tool, wholes: Math.max(1, Math.min(US_MAX_WHOLES, Math.ceil(target))), parts: decimalsOf(target) > 1 ? 100 : 10, shaded: [] }
    case 'FB': return fbScene(0, 4, { wholes: Math.ceil(target / 4) })   // with no fraction named, a bar of fourths: `target` counts fourths
    case 'FS': return fsScene(0, 4)
    case 'FC': return fcScene(0, 4, { wholes: Math.ceil(target / 4) })
    case 'GR': case 'AR': case 'PVT': case 'SD': case 'PPW': case 'CG': case 'IO': return organizerBlank(tool, target)
    case 'RUL': case 'NS': case 'BAL': case 'LV': case 'CLK': case 'CN': case 'GB': case 'PB': case 'TAN': case 'UC': case 'PRO': case 'FT': case 'CR': return kitBlank(tool, target)
  }
}
/** The most squares a tile grid has across and down. */
export const UT_MAX = { cols: 12, rows: 10 } as const
/** A grid with room for `n` tiles and a row to spare: five across for small numbers, ten across past 20. */
export function tileGrid(n: number): { cols: number; rows: number } {
  const cols = n <= 20 ? 5 : 10
  return { cols, rows: Math.max(2, Math.min(UT_MAX.rows, Math.ceil(Math.max(1, n) / cols) + 1)) }
}
/** A filled rectangle's rows and tiles in each row, when the tiles on the grid make exactly one rectangle; otherwise null. */
export function tileRect(s: Extract<Scene, { tool: 'UT' }>): { rows: number; each: number } | null {
  if (!s.tiles.length) return null
  const r = s.tiles.map(k => Math.floor(k / s.cols)), c = s.tiles.map(k => k % s.cols), rows = Math.max(...r) - Math.min(...r) + 1, each = Math.max(...c) - Math.min(...c) + 1
  return rows * each === new Set(s.tiles).size ? { rows, each } : null
}
/** The perimeter of the shape the tiles make, in unit lengths: every side of a tile that has no tile beside it. */
export function tilePerimeter(s: Extract<Scene, { tool: 'UT' }>): number {
  const on = new Set(s.tiles), has = (r: number, c: number) => r >= 0 && c >= 0 && r < s.rows && c < s.cols && on.has(r * s.cols + c)
  return [...on].reduce((sum, k) => { const r = Math.floor(k / s.cols), c = k % s.cols; return sum + [has(r - 1, c), has(r + 1, c), has(r, c - 1), has(r, c + 1)].filter(x => !x).length }, 0)
}
/** A number as base-ten pieces, in standard form: 113 is 1 hundred, 1 ten and 3 ones. */
export const b10Of = (n: number): { hundreds: number; tens: number; ones: number; thousands?: number } => { const k = Math.max(0, Math.min(9999, Math.round(n))), th = Math.floor(k / 1000); return { ...(th ? { thousands: th } : {}), hundreds: Math.floor((k % 1000) / 100), tens: Math.floor((k % 100) / 10), ones: k % 10 } }
/** The scene that shows `n` (a question picture, or a read-the-tool problem). */
export function shownScene(tool: ToolCode, n: number): Scene {
  switch (tool) {
    case 'SOL': return figBlank()
    case 'ED': return edBlank()
    case 'WD': return wdBlank()
    case 'PS': return psBlank()
    case 'CTR': return { tool, count: n, red: 0 }
    case 'LC': return { tool, count: n }
    case 'TF': return { tool, frames: n > 10 ? 2 : 1, cells: Array.from({ length: Math.min(n, 20) }, (_, i) => i) }
    case 'NL': { const r = lineRange(n); return { tool, ...r, at: n, orient: 'h' } }
    case 'HB': return { tool, max: n > 100 ? 120 : 100, marked: [], hidden: [n] }
    case 'B10': return { tool, ...b10Of(n) }
    case 'UT': { const g = tileGrid(n); return { tool, ...g, tiles: Array.from({ length: Math.min(n, g.cols * g.rows) }, (_, i) => i) } }
    case 'PVC': return pvcScene(n)
    case 'US': return usScene(n, decimalsOf(n) > 1 ? 100 : 10)
    case 'FB': return fbScene(Math.min(16, Math.max(0, Math.round(n))), 4)
    case 'FS': return fsScene(Math.max(0, Math.round(n)), 4)
    case 'FC': return fcScene(Math.max(0, Math.round(n)), 4)
    case 'GR': case 'AR': case 'PVT': case 'SD': case 'PPW': case 'CG': case 'IO': return organizerShown(tool, n)
    case 'RUL': case 'NS': case 'BAL': case 'LV': case 'CLK': case 'CN': case 'GB': case 'PB': case 'TAN': case 'UC': case 'PRO': case 'FT': case 'CR': return kitShown(tool, n)
  }
}
/** Number line window: 0-10, 0-20, then the decade or hundred around the number. */
export function lineRange(n: number): { min: number; max: number; step: number } {
  if (n <= 10) return { min: 0, max: 10, step: 1 }
  if (n <= 20) return { min: 0, max: 20, step: 1 }
  if (n <= 120) { const lo = Math.floor(n / 10) * 10; return { min: lo === n ? lo - 10 : lo, max: (lo === n ? lo : lo + 10), step: 1 } }
  const lo = Math.floor(n / 100) * 100; return { min: lo, max: lo + 100, step: 10 }
}

/** Number lines the Toolkit page offers to play with: the windows lessons use (lineRange) plus the bigger ones the next levels need. */
export const NL_PRESETS: Array<{ label: string; group: 'Whole numbers' | 'Fractions' | 'Decimals'; min: number; max: number; step: number; den?: number; show?: NLShow }> = [
  { label: '0 to 10', group: 'Whole numbers', min: 0, max: 10, step: 1 }, { label: '0 to 20', group: 'Whole numbers', min: 0, max: 20, step: 1 }, { label: '40 to 50', group: 'Whole numbers', min: 40, max: 50, step: 1 },
  { label: '100 to 120', group: 'Whole numbers', min: 100, max: 120, step: 1 }, { label: '0 to 100, by tens', group: 'Whole numbers', min: 0, max: 100, step: 10 },
  { label: '300 to 400, by tens', group: 'Whole numbers', min: 300, max: 400, step: 10 }, { label: '0 to 1,000, by hundreds', group: 'Whole numbers', min: 0, max: 1000, step: 100 },
  { label: 'Halves, 0 to 2', group: 'Fractions', min: 0, max: 4, step: 1, den: 2 }, { label: 'Thirds, 0 to 1', group: 'Fractions', min: 0, max: 3, step: 1, den: 3 },
  { label: 'Fourths, 0 to 1', group: 'Fractions', min: 0, max: 4, step: 1, den: 4 }, { label: 'Fourths, 0 to 2', group: 'Fractions', min: 0, max: 8, step: 1, den: 4 },
  { label: 'Sixths, 0 to 1', group: 'Fractions', min: 0, max: 6, step: 1, den: 6 }, { label: 'Eighths, 0 to 1', group: 'Fractions', min: 0, max: 8, step: 1, den: 8 },
  { label: 'Tenths, 0 to 1', group: 'Decimals', min: 0, max: 10, step: 1, den: 10, show: 'decimal' }, { label: 'Tenths, 0 to 2', group: 'Decimals', min: 0, max: 20, step: 1, den: 10, show: 'decimal' },
  { label: 'Hundredths, 0 to 0.20', group: 'Decimals', min: 0, max: 20, step: 1, den: 100, show: 'decimal' }]
/** The scene a change problem starts from: `start` is already showing, with room to reach `target`. */
export function startScene(tool: ToolCode, start: number, target: number): Scene {
  const top = Math.max(start, target)
  switch (tool) {
    case 'SOL': return figBlank()
    case 'ED': return edBlank()
    case 'WD': return wdBlank()
    case 'PS': return psBlank()
    case 'CTR': return { tool, count: Math.min(30, start), red: 0 }
    case 'LC': return { tool, count: Math.min(30, start) }
    case 'TF': return { tool, frames: top > 10 ? 2 : 1, cells: Array.from({ length: Math.min(start, 20) }, (_, i) => i) }
    case 'NL': return { tool, ...lineRange(top), at: start, orient: 'h' }
    case 'HB': return { tool, max: top > 100 ? 120 : 100, marked: [], hidden: [] }
    case 'B10': return { tool, ...b10Of(start), ...(top > 999 ? { places: 4 as const } : top > 99 ? { places: 3 as const } : {}) }
    case 'UT': { const g = tileGrid(top); return { tool, ...g, tiles: Array.from({ length: Math.min(start, g.cols * g.rows) }, (_, i) => i) } }
    case 'PVC': return pvcScene(start, pvcScene(top).top)
    case 'US': return usScene(start, 10, Math.ceil(top))
    case 'FB': return fbScene(Math.min(16, Math.max(0, Math.round(start))), 4, { wholes: Math.ceil(top / 4) })
    case 'FS': return fsScene(Math.max(0, Math.round(start)), 4)
    case 'FC': return fcScene(Math.max(0, Math.round(start)), 4, { wholes: Math.ceil(top / 4) })
    case 'GR': case 'AR': case 'PVT': case 'SD': case 'PPW': case 'CG': case 'IO': return organizerShown(tool, start)
    case 'RUL': case 'NS': case 'BAL': case 'LV': case 'CLK': case 'CN': case 'GB': case 'PB': case 'TAN': case 'UC': case 'PRO': case 'FT': case 'CR': return kitShown(tool, start)
  }
}
/** Which side a compare problem's right answer is: 0 left, 1 right, 2 the same. */
/** Comparing and ordering whole numbers on a place value chart (Grade 3: to 100,000; Kennady, December 1, 2026). */
export const COMPARE_MAX = 999_999_999
/** The numbers of an Order three problem in the order asked for: least to greatest unless it asks for greatest to least. */
export const orderAnswer = (p: Pick<Problem, 'nums' | 'ask'>): number[] => [...(p.nums ?? [])].sort((a, b) => (p.ask === 'more' ? b - a : a - b))
/** Which symbol goes between two numbers: 0 is >, 1 is <, 2 is =. */
export const signAnswer = (a: number, b: number): 0 | 1 | 2 => (a > b ? 0 : a < b ? 1 : 2)
/** Two or three whole numbers on one place value chart, one under the other, so each place lines up. `mark` looks at one column (0 = the first on the left). */
export function compareChart(nums: number[], mark?: number): Scene {
  const list = nums.slice(0, 3).map(n => Math.max(0, Math.round(n))), top = Math.min(PVC_MAX.top, Math.max(1, ...list.map(n => String(n).length - 1)))
  const row = (n: number) => String(n).padStart(top + 1, '0').slice(-(top + 1)).split('').map(Number), [first, ...rest] = list
  return { tool: 'PVC', top, low: 0, digits: row(first ?? 0), ...(rest.length ? { rows: rest.map(row) } : {}), ...(mark !== undefined && mark >= 0 && mark <= top ? { mark } : {}) }
}
/** The first place, from the left, where two numbers' digits differ on a shared chart (0 = the first column); -1 when the numbers are the same. */
export function firstDifferent(a: number, b: number): number { const c = compareChart([a, b]) as PVCScene, r = c.rows![0]; return c.digits.findIndex((d, i) => d !== r[i]) }
export function compareAnswer(p: Pick<Problem, 'target' | 'other' | 'ask'>): 0 | 1 | 2 {
  const a = p.target, b = p.other ?? p.target
  return a === b ? 2 : (p.ask === 'less' ? a < b : a > b) ? 0 : 1
}
/** What a problem asks, in the words students read (build and read keep their tool wording in the player). */
export function problemPrompt(p: Problem): string {
  if (p.kind === 'work') return p.work?.say ?? ''
  const a = p.start ?? 0, b = p.other ?? 0, d = p.target - a
  if (p.set && p.kind === 'read' && pileEach(p.set.look) > 1) {
    const g = GROUP_WORDS[p.set.look]!, how = p.set.way === 'cup' ? `Move each ${g.one === 'pair of shoes' ? 'pair' : g.one === 'group of tally marks' ? 'group' : g.one} into the cup as you count.` : p.set.way === 'line' ? 'Line them up as you count.' : `Touch each ${g.one === 'pair of shoes' ? 'pair' : g.one === 'group of tally marks' ? 'group' : g.one} as you count.`
    return `How many ${g.unit}? Count by ${g.by}. ${g.fact} ${how}`
  }
  if (p.set && (p.kind === 'read' || p.kind === 'build')) {
    const what = lookWord(p.set.look), how = p.set.way === 'cup' ? `Move each one into the cup as you count.` : p.set.way === 'line' ? 'Line them up as you count.' : p.set.way === 'frames' ? 'Put each one on the ten frames as you count.' : p.set.way === 'bundle' ? 'Move each one over as you count. Ten make a bundle.' : 'Touch each one once as you count.'
    return p.kind === 'read' ? `How many ${what}? ${how}` : p.set.way === 'cup' ? `Count out ${p.target} ${lookWord(p.set.look, p.target)}. Put them in the cup.` : p.set.way === 'line' ? `Count out ${p.target} ${lookWord(p.set.look, p.target)}. Line them up.` : p.set.way === 'frames' ? `Count out ${p.target} ${lookWord(p.set.look, p.target)}. Put them on the ten frames.` : p.set.way === 'bundle' ? `Count out ${p.target} ${lookWord(p.set.look, p.target)}. Bundle ten of them.` : `Count ${p.target} ${lookWord(p.set.look, p.target)}. Touch each one you count.`
  }
  if (p.kind === 'compare' && p.make) return 'Tap the first place where the digits are different. Choose the symbol that goes between the numbers.'
  if (p.kind === 'compare') return p.sign ? 'Which symbol makes this true?' : p.ask === 'less' ? 'Which is less?' : 'Which is more?'
  if (p.kind === 'order') return p.ask === 'more' ? 'Tap the numbers in order from greatest to least.' : 'Tap the numbers in order from least to greatest.'
  if (p.kind === 'fact') return `${a} ${p.op === '-' ? '−' : '+'} ${b} = ?`
  if (p.kind === 'count') { const step = Math.abs(p.other ?? 1), by = step > 1 ? `by ${BY_WORD[step] ?? step} ` : ''; return d > 0 ? `Count forward ${by}from ${a.toLocaleString('en-US')} to ${p.target.toLocaleString('en-US')}. Tap each number as you say it.` : `Count back ${by}from ${a.toLocaleString('en-US')} to ${p.target.toLocaleString('en-US')}. Tap each number as you say it.` }
  if (p.kind === 'fill') { const st = p.other ?? 1, by = Math.abs(st); return `${by > 1 ? `Count ${st < 0 ? 'back ' : ''}by ${BY_WORD[by] ?? by}` : st < 0 ? 'Count back' : 'Count forward'}. Fill in the missing numbers.` }
  if (p.kind === 'look') return 'Quick look! How many did you see?'
  if (p.kind === 'match') return p.words ? 'Match each number to its words.' : 'Match each number to its picture.'
  if (p.kind === 'hear') return 'Listen. Tap the number you hear.'
  if (p.kind === 'change') return d === 1 ? `What is one more than ${a}? Show it.` : d === -1 ? `What is one less than ${a}? Show it.` : d === 10 ? `What is 10 more than ${a}? Show it.` : d === -10 ? `What is 10 less than ${a}? Show it.`
    : p.target === 10 && d > 0 ? `You have ${a}. Add more to make 10.` : d > 0 ? `You have ${a}. Add ${d} more.` : `You have ${a}. Take away ${-d}.`
  return ''
}

/** Is a built scene right for `target`, and if not, which hint fits? */
export function checkBuild(scene: Scene, target: number): { right: boolean; hint: HintKey; have: number | null } {
  const have = sceneNumber(scene)
  if (have === target) return { right: true, hint: 'recount', have }
  if (scene.tool === 'TF' && scene.frames === 2 && scene.cells.some(c => c >= 10) && scene.cells.filter(c => c < 10).length < 10) return { right: false, hint: 'fillFirstFrame', have }
  if (scene.tool === 'NL') return { right: false, hint: have !== null && Math.abs(Math.abs(have - target) * (scene.den ?? 1) - scene.step) < 1e-9 ? 'offByOne' : 'countJumps', have }
  if (scene.tool === 'PVC') return { right: false, hint: have !== null && Math.abs(have - target) === 1 ? 'offByOne' : target > 9 && target < 100 && have === (target % 10) * 10 + Math.floor(target / 10) ? 'tensOnes' : 'recount', have }
  if (scene.tool === 'B10') return { right: false, hint: scene.hundreds === 0 && scene.tens * 10 + scene.ones !== target && scene.ones * 10 + scene.tens === target ? 'tensOnes' : have !== null && Math.abs(have - target) === 1 ? 'offByOne' : 'tensOnes', have }
  if (scene.tool === 'HB') return { right: false, hint: have !== null && Math.abs(have - target) === 10 ? 'rowsAreTens' : have !== null && Math.abs(have - target) === 1 ? 'nextDoor' : 'rowsAreTens', have }
  return { right: false, hint: have !== null && Math.abs(have - target) === 1 ? 'offByOne' : 'recount', have }
}
/**
 * Place value chart (Kennady, November 29, 2026: "let's make the place value tools next"). Columns run from the `top` place down to the
 * `low` place, counted as powers of ten: 0 is ones, 3 is thousands, 9 is billions, -1 is tenths, -3 is thousandths. digits[0] is the top
 * place. A column holds a digit; with `disks` it holds place value disks instead, and may hold more than nine so ten can be traded.
 */
export const PVC_MAX = { top: 9, low: -3, digit: 9, disks: 19 } as const
export const PLACE_NAMES: Record<number, [string, string]> = { [-3]: ['thousandth', 'thousandths'], [-2]: ['hundredth', 'hundredths'], [-1]: ['tenth', 'tenths'], 0: ['one', 'ones'], 1: ['ten', 'tens'], 2: ['hundred', 'hundreds'], 3: ['thousand', 'thousands'], 4: ['ten thousand', 'ten thousands'],
  5: ['hundred thousand', 'hundred thousands'], 6: ['million', 'millions'], 7: ['ten million', 'ten millions'], 8: ['hundred million', 'hundred millions'], 9: ['billion', 'billions'] }
export type PVCScene = Extract<Scene, { tool: 'PVC' }>
/** The chart's amount as a whole number of its smallest place (347 hundredths for 3.47), so nothing is lost to rounding. */
export const pvcUnits = (s: Pick<PVCScene, 'digits'>): number => s.digits.reduce((sum, d, i) => sum + d * 10 ** (s.digits.length - 1 - i), 0)
export const pvcValue = (s: Pick<PVCScene, 'digits' | 'low'>): number => (s.low < 0 ? Number((pvcUnits(s) / 10 ** -s.low).toFixed(-s.low)) : pvcUnits(s))
/** A chart showing `n`: at least tens and ones, wider when the number needs it. `low` below zero adds decimal places. */
export function pvcScene(n: number, top?: number, low = -decimalsOf(n)): PVCScene {
  const lo = Math.max(PVC_MAX.low, Math.min(0, Math.round(low))) || 0, units = Math.max(0, Math.round(n * 10 ** -lo)), text = String(units)
  const need = Math.max(lo < 0 ? 0 : 1, text.length - 1 + lo), hi = Math.min(PVC_MAX.top, Math.max(need, top ?? (lo < 0 ? 0 : 1))), len = hi - lo + 1
  return { tool: 'PVC', top: hi, low: lo, digits: text.padStart(len, '0').slice(-len).split('').map(Number) }
}
/** Standard form: 1,203.47. */
export function pvcStandard(s: Pick<PVCScene, 'digits' | 'low'>): string {
  const text = String(pvcUnits(s)).padStart(1 - s.low, '0'), whole = s.low < 0 ? text.slice(0, s.low) : text, frac = s.low < 0 ? text.slice(s.low) : ''
  return Number(whole).toLocaleString('en-US') + (frac ? `.${frac}` : '')
}
/** Expanded form, one part for each place that has something in it: 400 + 70 + 3, or 3 + 0.4 + 0.07. */
export function pvcExpanded(s: PVCScene): string {
  const parts = s.digits.map((d, i) => { const place = s.top - i; return d === 0 ? '' : place >= 0 ? (d * 10 ** place).toLocaleString('en-US') : (d / 10 ** -place).toFixed(-place) }).filter(Boolean)
  return parts.length ? parts.join(' + ') : '0'
}
const UNDER_20 = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], TENS_WORD = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']
const under1000 = (n: number): string => [n >= 100 ? `${UNDER_20[Math.floor(n / 100)]} hundred` : '', n % 100 >= 20 ? TENS_WORD[Math.floor((n % 100) / 10)] + (n % 10 ? `-${UNDER_20[n % 10]}` : '') : n % 100 > 0 ? UNDER_20[n % 100] : ''].filter(Boolean).join(' ')
/** A whole number in words, to the billions: 1,203 is "one thousand, two hundred three". */
export function wholeWords(n: number): string {
  const k = Math.max(0, Math.round(n)); if (k === 0) return 'zero'
  return [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand'], [1, '']].map(([size, name]) => { const part = Math.floor(k / (size as number)) % 1000; return part ? `${under1000(part)}${name ? ` ${name}` : ''}` : '' }).filter(Boolean).join(', ')
}
/** A number in words, whole or decimal: "four thousand, seventy-three", "three and forty-seven hundredths". */
export const numberWords = (n: number): string => (decimalsOf(n) > 0 ? pvcWords(pvcScene(n, 0)) : wholeWords(n))
/** Word form of what a chart shows: "three and forty-seven hundredths". */
export function pvcWords(s: Pick<PVCScene, 'digits' | 'low'>): string {
  const units = pvcUnits(s); if (s.low === 0) return wholeWords(units)
  const size = 10 ** -s.low, whole = Math.floor(units / size), frac = units % size, name = PLACE_NAMES[s.low][frac === 1 ? 0 : 1]
  return frac === 0 ? wholeWords(whole) : whole === 0 ? `${wholeWords(frac)} ${name}` : `${wholeWords(whole)} and ${wholeWords(frac)} ${name}`
}
/**
 * Decimal grids (tool code US, first built as "unit squares"; Kennady renamed them November 29, 2026): each grid is one whole, cut into ten strips (tenths) or a hundred small squares (hundredths). shaded
 * lists the shaded parts across all the squares; parts are counted down each strip, so the first ten hundredths are the first tenth.
 */
export const US_MAX_WHOLES = 4
export type USScene = Extract<Scene, { tool: 'US' }>
export function usScene(n: number, parts: 10 | 100, wholes = 1): USScene {
  const k = Math.max(0, Math.round(n * parts)), w = Math.max(1, Math.min(US_MAX_WHOLES, Math.max(wholes, Math.ceil(k / parts))))
  return { tool: 'US', wholes: w, parts, shaded: Array.from({ length: Math.min(k, w * parts) }, (_, i) => i) }
}
// ---- Fractions: the bars, how a fraction is written and said, and how fraction problems are set up and checked. ----
/** The pieces the bars show: what is on them, less what is crossed out. */
export const fbPieces = (s: Pick<FBScene, 'fill' | 'out' | 'outW' | 'den'>): number => Math.max(0, s.fill.length - (s.out ?? 0) - (s.outW ?? 0) * s.den)
type FBMore = { b?: number; wholes?: number; joined?: number; out?: number; outW?: number; size?: number; ref?: FBRef; can?: FBCan[]; rows?: FBRow[]; base?: number; bare?: boolean }
/** Bars showing `a` pieces in the first color (then `b` in the second), each whole cut into `den`. Empty options are left out, so the same picture is always the same scene. */
export function fbScene(a: number, den: number, more: FBMore = {}): FBScene {
  const d = FB_DENS.find(x => x === den) ?? 4, fill = [...Array(Math.max(0, Math.round(a))).fill(1), ...Array(Math.max(0, Math.round(more.b ?? 0))).fill(2)].slice(0, FB_MAX.wholes * d) as number[]
  const wholes = Math.max(1, Math.min(FB_MAX.wholes, Math.max(Math.round(more.wholes ?? 0), Math.ceil(fill.length / d)))), joined = Math.max(0, Math.min(Math.floor(fill.length / d), more.joined ?? 0))
  return { tool: 'FB', den: d, wholes, fill, ...(more.out ? { out: more.out } : {}), ...(joined ? { joined } : {}), ...(more.outW ? { outW: Math.min(joined, more.outW) } : {}), ...(more.size ? { size: more.size } : {}), ...(more.ref ? { ref: more.ref } : {}), ...(more.can?.length ? { can: more.can } : {}), ...(more.rows?.length ? { rows: more.rows } : {}), ...(more.base ? { base: more.base } : {}), ...(more.bare ? { bare: true } : {}) }
}
/**
 * A fraction wall: the whole, then a strip for each cut, smallest number of pieces first. `given` puts n/den on its own strip, locked.
 * The strips are the Grade 3 ones (halves, thirds, fourths, sixths, eighths) plus any cut named in `also`.
 */
export function fbWall(given?: { n: number; den: number }, also: number[] = []): FBScene {
  const dens = [...new Set([...WALL_DENS, ...also, ...(given ? [given.den] : [])])].filter(d => FB_DENS.some(x => x === d) && d > 1).sort((a, b) => a - b)
  return { tool: 'FB', den: 1, wholes: 1, fill: [], bare: true, wall: [{ den: 1, n: 0, lock: true }, ...dens.map((d): FBWallRow => (given && given.den === d ? { den: d, n: Math.max(0, Math.min(d, given.n)), lock: true } : { den: d, n: 0 }))] }
}
/** The strip of a wall that is cut into `den` and can be shaded (not the given one). */
export const wallRow = (s: Pick<FBScene, 'wall'>, den: number): FBWallRow | undefined => s.wall?.find(r => r.den === den && !r.lock)
/**
 * Two mixed numbers on the bars the way they are added (Kennady: "adding and subtracting mixed numbers"): wholes with wholes, pieces with
 * pieces. The wholes of both numbers come first, each shown as a whole, then the pieces of both, so the pieces can be counted together.
 */
export function fbGrouped(a: number, b: number, den: number, can: FBCan[] = []): FBScene {
  const wa = Math.floor(a / den), wb = Math.floor(b / den), fill = [...Array(wa * den).fill(1), ...Array(wb * den).fill(2), ...Array(a % den).fill(1), ...Array(b % den).fill(2)] as number[]
  return { tool: 'FB', den, wholes: Math.max(1, Math.min(FB_MAX.wholes, Math.ceil(fill.length / den))), fill: fill.slice(0, FB_MAX.wholes * den), ...(wa + wb ? { joined: wa + wb } : {}), ...(can.length ? { can } : {}) }
}
/** Circles with the first `a` pieces in the first color, then `b` in the second, each whole cut into `den`. */
export function fcScene(a: number, den: number, more: { b?: number; wholes?: number; ref?: FCRef; can?: FCCan[] } = {}): FCScene {
  const d = FB_DENS.find(x => x === den) ?? 4, x = Math.max(0, Math.round(a)), y = Math.max(0, Math.round(more.b ?? 0))
  const wholes = Math.max(1, Math.min(FC_MAX.wholes, Math.max(Math.round(more.wholes ?? 0), Math.ceil((x + y) / d)))), room = wholes * d
  return { tool: 'FC', den: d, wholes, fill: Array.from({ length: room }, (_, i) => (i < x ? 1 : i < x + y ? 2 : 0)), ...(more.ref ? { ref: more.ref } : {}), ...(more.can?.length ? { can: more.can } : {}) }
}
/**
 * One change to the circles. add / flip: shade the next empty pieces in the first or second color. remove: clear the last shaded pieces.
 * toggle: a student's tap on piece `value` (shade it in `color`, or clear it). cut: cut every circle into `value` pieces; pieces that
 * come out as whole smaller pieces keep their amount and color (2/4 becomes 4/8), and anything else starts empty.
 */
export function fcMove(s: FCScene, act: MoveAct | 'toggle', value: number, color: 1 | 2 = 1): FCScene {
  const v = Math.max(1, Math.round(value)), next = (c: number) => { const fill = [...s.fill]; let left = v; for (let i = 0; i < fill.length && left > 0; i++) if (!fill[i]) { fill[i] = c; left-- } return { ...s, fill } }
  switch (act) {
    case 'add': return next(1)
    case 'flip': return next(2)
    case 'remove': { const fill = [...s.fill]; let left = v; for (let i = fill.length - 1; i >= 0 && left > 0; i--) if (fill[i]) { fill[i] = 0; left-- } return { ...s, fill } }
    case 'toggle': return !Number.isInteger(value) || value < 0 || value >= s.fill.length ? s : { ...s, fill: s.fill.map((c, i) => (i === value ? (c ? 0 : color) : c)) }
    case 'cut': { const to = FB_DENS.find(d => d === value); if (!to || to === s.den) return s
      return { ...s, den: to, fill: to % s.den === 0 ? s.fill.flatMap(c => Array(to / s.den).fill(c) as number[]) : Array(s.wholes * to).fill(0) as number[] } }
    default: return s
  }
}
/** A fraction square with the first `n` parts shaded. A way the square cannot be split (thirds corner to corner) becomes side by side. */
export function fsScene(n: number, den: number, way: FSWay = 'cols', more: { ref?: FSRef; dots?: number; can?: FSCan[]; cross?: { den: number; n: number } } = {}): FSScene {
  const d = FB_DENS.find(x => x === den) ?? 4, w = fsWays(d).includes(way) ? way : 'cols'
  return { tool: 'FS', den: d, way: w, fill: Array.from({ length: Math.max(0, Math.min(d, Math.round(n))) }, (_, i) => i), ...(more.ref ? { ref: more.ref } : {}), ...(more.dots ? { dots: more.dots } : {}), ...(more.can?.length ? { can: more.can } : {}), ...(more.cross && w === 'cols' ? { cross: more.cross } : {}) }
}
/** The rows a square can be cut into the other way, so the whole never has more than twelve parts. */
export const fsCrossCuts = (den: number): number[] => [2, 3, 4, 5, 6].filter(r => den * r <= 12)
/** The square drawn first, for comparing: `n` of `den` parts shaded, split `way`. */
export const fsRef = (n: number, den: number, way: FSWay): FSRef => ({ den, way: fsWays(den).includes(way) ? way : 'cols', fill: Array.from({ length: Math.max(0, Math.min(den, n)) }, (_, i) => i) })
/**
 * One change to a fraction square. cut: split into (value % 100) parts, the hundreds choosing the way (4 side by side, 104 top to bottom,
 * 204 two rows, 304 corner to corner); the shading starts over. jump: the next way of splitting. add / remove: shade or unshade parts.
 * toggle: a student's tap on part `value`. mark: lay a grid of value by value small squares over the square (0 takes it off).
 */
export function fsMove(s: FSScene, act: MoveAct | 'toggle' | 'row', value: number): FSScene {
  const { cross, ...flat } = s
  switch (act) {
    case 'cut': { const den = FB_DENS.find(d => d === value % 100) ?? s.den, way = FS_WAYS[Math.floor(value / 100)] ?? 'cols'; return { ...flat, den, way: fsWays(den).includes(way) ? way : 'cols', fill: [] } }
    case 'jump': { const ways = fsWays(s.den); return { ...flat, way: ways[(ways.indexOf(s.way) + 1) % ways.length] } }
    // The area model: trade cuts the square the other way into `value` rows; flip takes that many rows of the shaded part; row is a student's tap on a row.
    case 'trade': { const r = Math.round(value); return s.way === 'cols' && s.den > 1 && r >= 2 && r <= 6 ? { ...flat, cross: { den: r, n: 0 } } : value === 0 ? flat : s }
    case 'flip': return cross ? { ...s, cross: { den: cross.den, n: Math.max(0, Math.min(cross.den, Math.round(value))) } } : s
    case 'row': return cross && Number.isInteger(value) && value >= 0 && value < cross.den ? { ...s, cross: { den: cross.den, n: cross.n === value + 1 ? value : value + 1 } } : s
    case 'add': return { ...s, fill: [...s.fill, ...Array.from({ length: s.den }, (_, i) => i).filter(i => !s.fill.includes(i)).slice(0, Math.max(1, Math.round(value)))] }
    case 'remove': return { ...s, fill: s.fill.slice(0, Math.max(0, s.fill.length - Math.max(1, Math.round(value)))) }
    case 'toggle': return !Number.isInteger(value) || value < 0 || value >= s.den ? s : { ...s, fill: s.fill.includes(value) ? s.fill.filter(i => i !== value) : [...s.fill, value] }
    case 'mark': { const { dots: _d, ...rest } = s, n = Math.round(value); void _d; return n >= 2 && n <= 12 ? { ...rest, dots: n } : rest }
    default: return s
  }
}
/** One change to the bars: a Show Me move, or a student's tap. Anything the bars cannot do leaves them as they are. */
/** The main bars recut into `to` pieces a whole, when every run of pieces comes out as a whole number of new pieces (2/4 can become 1/2 or 4/8, never thirds). */
function fbRecut(s: FBScene, to: number): FBScene | null {
  if (!FB_DENS.some(d => d === to) || to === s.den) return null
  const runs: Array<[number, number]> = []; for (const c of s.fill) { const last = runs[runs.length - 1]; if (last && last[0] === c) last[1]++; else runs.push([c, 1]) }
  const fit = (n: number) => Number.isInteger(n * to / s.den)
  if (!runs.every(r => fit(r[1])) || !fit(s.out ?? 0)) return null
  return { ...s, den: to, fill: runs.flatMap(([c, n]) => Array(n * to / s.den).fill(c) as number[]), ...(s.out ? { out: s.out * to / s.den } : {}) }
}
export function fbMove(s: FBScene, act: MoveAct | 'unremove' | 'undrop' | 'take' | 'apart' | 'wall', value: number): FBScene {
  if (s.wall) {
    // On a wall the value names a strip and a piece: 403 is the third piece of the fourths strip. A tap shades up to that piece, or back
    // to just before it when it is the last one shaded; a Show Me "add" shades up to it. Locked strips never change.
    const den = Math.floor(value / 100), k = value % 100, shade = (n: (r: FBWallRow) => number) => ({ ...s, wall: s.wall!.map(r => (r.den === den && !r.lock && k >= 1 && k <= r.den ? { ...r, n: n(r) } : r)) })
    return act === 'wall' ? shade(r => (r.n === k ? k - 1 : k)) : act === 'add' ? shade(() => k) : act === 'remove' ? shade(() => 0) : s
  }
  const room = s.wholes * s.den, joined = s.joined ?? 0, out = s.out ?? 0, outW = s.outW ?? 0, loose = s.fill.length - joined * s.den, v = Math.max(1, Math.round(value))
  const set = (x: Partial<FBScene>): FBScene => { const n = { ...s, ...x }; if (!n.out) delete n.out; if (!n.joined) delete n.joined; if (!n.outW) delete n.outW; return n }
  switch (act) {
    case 'add': case 'flip': return out ? s : set({ fill: [...s.fill, ...Array(v).fill(act === 'flip' ? 2 : 1)].slice(0, room) })
    case 'take': return out ? s : set({ fill: s.fill.slice(0, Math.max(joined * s.den, s.fill.length - v)) })   // pick up the last pieces put down
    case 'remove': return set({ out: Math.min(loose, out + v) })
    case 'unremove': return set({ out: Math.max(0, out - v) })
    case 'drop': return set({ outW: Math.min(joined, outW + v) })
    case 'undrop': return set({ outW: Math.max(0, outW - v) })
    case 'trade': return s.den > 1 && s.fill.length - out >= (joined + 1) * s.den ? set({ joined: joined + 1 }) : s
    case 'mark': return set({ fill: s.fill.map((_, i) => (i < Math.round(value) ? 1 : 2)) })
    case 'cut': {
      if (value <= 1) return joined > outW ? set({ joined: joined - 1 }) : s      // one whole back into its pieces
      // Bars with fractions of their own: 104 cuts only the first one into fourths, 204 only the second, 904 only the main bars; a plain 4 cuts every bar that can be.
      const which = value >= 100 ? Math.floor(value / 100) - 1 : -1, to = value % 100, okRow = (r: FBRow) => FB_DENS.some(d => d === to) && to % r.den === 0
      const rows = s.rows?.map((r, i) => ((which < 0 || which === i) && okRow(r) ? (to === r.den ? { n: r.n, den: r.den } : { n: r.n, den: r.den, cut: to }) : r))
      const main = (which < 0 || which === 8) && (s.fill.length || !s.rows) && (s.base ? to % s.base === 0 : to % s.den === 0) ? fbRecut(s, to) : null   // every piece becomes smaller pieces: the same amount
      return main || rows ? { ...(main ?? s), ...(rows ? { rows } : {}) } : s
    }
    case 'join': {
      // The rows' pieces go onto the main bars, once they are all the same size: wholes first, then the pieces, each row in its own color.
      const rows = s.rows ?? [], c = rows.length ? rowCut(rows[0]) : 0
      if (!rows.length || s.bare || s.fill.length || rows.some(r => rowCut(r) !== c)) return s
      const pcs = rows.map(rowPieces), fill = [...pcs.flatMap((n, i) => Array(Math.floor(n / c) * c).fill(i % 2 + 1) as number[]), ...pcs.flatMap((n, i) => Array(n % c).fill(i % 2 + 1) as number[])]
      if (fill.length > FB_MAX.wholes * c) return s
      const whole = pcs.reduce((a, n) => a + Math.floor(n / c), 0)
      return set({ den: c, fill, wholes: Math.max(s.wholes, Math.ceil(fill.length / c)), joined: whole, out: 0, outW: 0 })
    }
    case 'apart': return s.rows && !s.base ? set({ den: 1, fill: [], joined: 0, out: 0, outW: 0 }) : s
    case 'jump': { const { cover: _c, ...rest } = s; void _c; return value >= 1 ? { ...rest, cover: true } : rest }   // cover the bars: the rest is worked with numbers only
    default: return s
  }
}
/** What the pieces of a whole cut into `den` are called: fourth, fourths. */
export const FRACTION_NAMES: Record<number, [string, string]> = { 1: ['whole', 'wholes'], 2: ['half', 'halves'], 3: ['third', 'thirds'], 4: ['fourth', 'fourths'], 5: ['fifth', 'fifths'], 6: ['sixth', 'sixths'], 8: ['eighth', 'eighths'], 10: ['tenth', 'tenths'], 12: ['twelfth', 'twelfths'] }
export const pieceName = (den: number, n = 2): string => FRACTION_NAMES[den]?.[n === 1 ? 0 : 1] ?? `${den}th${n === 1 ? '' : 's'}`
/** A fraction the way it is written in a sentence: 3/4, or with `mixed` the mixed number 1 1/4 (a whole number when nothing is left over). The player draws it stacked. */
export function fracText(pieces: number, den: number, mixed = false): string {
  if (den <= 1) return String(pieces)
  if (mixed && (pieces >= den || pieces === 0)) { const w = Math.floor(pieces / den), r = pieces % den; return r ? `${w} ${r}/${den}` : String(w) }
  return `${pieces}/${den}`
}
/** A fraction the way it is said: three fourths, one half, one and one fourth. */
export function fracWords(pieces: number, den: number, mixed = false): string {
  const say = (n: number) => (n < 20 ? UNDER_20[n] : String(n))
  if (den <= 1) return say(pieces)
  if (mixed && pieces >= den) { const w = Math.floor(pieces / den), r = pieces % den; return r ? `${say(w)} and ${fracWords(r, den)}` : say(w) }
  return `${say(pieces)} ${pieceName(den, pieces)}`
}
/** A sentence with its fractions put into words, for reading aloud: "5/4 = 1 1/4" is said "five fourths equals one and one fourth". */
export const sayFractions = (t: string): string => t.replace(/(?:(\d+) )?(\d+)\/(\d+)/g, (_, w: string | undefined, n: string, d: string) => (w ? `${fracWords(Number(w), 1)} and ` : '') + fracWords(Number(n), Number(d))).replace(/\s=\s/g, ' equals ')
/**
 * The number sentence in a Show Me caption, to show large beside the tool while Hugo says it (Kennady, December 1, 2026: "he says 5/8 is
 * greater than 3/8 - it should show that nice and big on the screen"). It is the last run of numbers or fractions joined by signs that
 * has =, > or < in it: "We write 5/8 > 3/8." gives "5/8 > 3/8". Null when the caption has none.
 */
const BIG_NUM = String.raw`(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?`, BIG_TERM = String.raw`(?:(?:\d+ )?\d+/\d+|${BIG_NUM})`
const BIG_LINE = new RegExp(String.raw`${BIG_TERM}(?: [+\-−×÷=<>] ${BIG_TERM})+`, 'g')
export function bigLine(caption: string): string | null {
  const found = (caption.match(BIG_LINE) ?? []).filter(m => /[=<>]/.test(m))
  return found.length ? found[found.length - 1] : null
}
/** Is this a fraction problem (the player gives these their own screen)? */
export const isFraction = (p: Pick<Problem, 'den' | 'kind'>): boolean => p.den !== undefined || p.kind === 'parts' || p.kind === 'why' || p.kind === 'mult'
const lcm = (a: number, b: number): number => a / gcd(a, b) * b
/** Does this fact add or subtract fractions whose pieces are not the same size? */
export const isUnlike = (p: Pick<Problem, 'kind' | 'den' | 'den2'>): boolean => p.kind === 'fact' && p.den2 !== undefined && p.den2 !== p.den
/** The piece size a fact is worked out in: its own pieces, or for two different cuts the biggest piece both can be cut into (sixths for halves and thirds). */
export const factDen = (p: Pick<Problem, 'kind' | 'den' | 'den2'>): number => (isUnlike(p) ? lcm(p.den ?? 4, p.den2!) : p.den ?? 4)
/** Which of an unlike fact's two fractions must be renamed to reach the shared piece size. */
export const renameBlanks = (p: Problem): [boolean, boolean] => [p.den !== factDen(p), p.den2 !== factDen(p)]
/** The renaming step: every fraction typed is the same amount as the one it stands for, and all the fractions now have one bottom number. */
export function checkRename(p: Problem, typed: [FracTyped | null, FracTyped | null]): boolean {
  const was = [{ n: p.start ?? 0, d: p.den ?? 4 }, { n: p.other ?? 0, d: p.den2 ?? p.den ?? 4 }]
  const now = was.map((f, i) => { const t = typed[i]; return t ? (t.d > 1 && (t.w * t.d + t.n) * f.d === f.n * t.d ? t.d : 0) : f.d })
  return now[0] > 0 && now[0] === now[1]
}
/** The two sides of a fraction compare as scenes, and which is more: 0 left, 1 right, 2 the same amount. */
export function fractionSides(p: Problem, tool?: ToolCode): { left: Scene; right: Scene; answer: 0 | 1 | 2; texts: [string, string] } {
  const den = p.den ?? 4, d2 = p.den2 ?? den, b = p.other ?? p.target, sz = p.sizes ?? [100, 100]
  const x = p.target * d2 * sz[0], y = b * den * sz[1], circles = tool === 'FC' && sz[0] === sz[1]   // wholes of two sizes are drawn as bars
  const pl = <T extends Scene>(sc: T): T => (p.words ? { ...sc, plain: true } : sc)   // in words-only lessons the pieces carry no number labels
  return { left: pl(circles ? fcScene(p.target, den) : fbScene(p.target, den, sz[0] !== 100 ? { size: sz[0] } : {})), right: pl(circles ? fcScene(b, d2) : fbScene(b, d2, sz[1] !== 100 ? { size: sz[1] } : {})), answer: x === y ? 2 : (p.ask === 'less' ? x < y : x > y) ? 0 : 1, texts: p.words ? [fracWords(p.target, den), fracWords(b, d2)] : [fracText(p.target, den), fracText(b, d2)] }
}
const barsFor = (pieces: number, den: number) => Math.max(1, Math.min(FB_MAX.wholes, Math.ceil(pieces / den)))
/** Does a Break apart problem leave both of its two parts to the student? */
export const partsOpen = (p: Pick<Problem, 'nums' | 'gaps' | 'way'>): boolean => !!p.way || ((p.nums ?? []).length === 2 && (p.gaps ?? []).length === 2)
// ---- Multiplying and dividing fractions (plan agreed with Kennady, December 1, 2026). ----
/** WF whole x fraction · FW fraction of a group · FF fraction x fraction · WU whole / unit fraction · UW unit fraction / whole. */
export type MultForm = 'WF' | 'FW' | 'FF' | 'WU' | 'UW'
type MultP = Pick<Problem, 'kind' | 'op' | 'start' | 'other' | 'den' | 'den2'>
export const multForm = (p: MultP): MultForm | null => (p.kind !== 'mult' ? null : p.op === '/' ? ((p.den ?? 1) === 1 ? 'WU' : 'UW') : (p.den ?? 1) === 1 ? 'WF' : (p.den2 ?? 1) === 1 ? 'FW' : 'FF')
/** The answer as it comes out, top over bottom, not simplified: 3 x 2/5 is 6/5, 2/3 x 3/4 is 6/12, 2 / 1/3 is 6/1, 1/3 / 2 is 1/6. */
export const multAnswer = (p: MultP): { n: number; d: number } => { const a = p.start ?? 1, b = p.other ?? 1, d1 = p.den ?? 1, d2 = p.den2 ?? 1; return p.op === '/' ? { n: a * d2, d: d1 * b } : { n: a * b, d: d1 * d2 } }
/** The two numbers and the sign between them, as students read them: "3/4 of 8" for a fraction of a group. */
export function multParts(p: MultP): { left: string; sign: string; right: string } {
  const f = multForm(p), a = p.start ?? 1, b = p.other ?? 1, d1 = p.den ?? 1, d2 = p.den2 ?? 1
  return { left: fracText(a, d1), sign: p.op === '/' ? '÷' : f === 'FW' ? 'of' : '×', right: fracText(b, d2) }
}
const multText = (p: MultP) => { const x = multParts(p); return `${x.left} ${x.sign} ${x.right}` }
/** The model a multiply or divide problem is worked on. `guided`: the square is already cut the other way. */
function multScene(p: Problem, tool: ToolCode, guided: boolean): Scene {
  const f = multForm(p), a = p.start ?? 1, b = p.other ?? 1, d1 = p.den ?? 1, d2 = p.den2 ?? 1
  if (f === 'WF') {
    const n = a * b, circles = tool === 'FC' && n <= FC_MAX.wholes * d2
    if (p.count) return circles ? fcScene(n, d2, { can: ['given'] }) : fbScene(n, d2, { can: ['given'] })   // the fraction is there; its unit pieces are counted
    return circles ? fcScene(0, d2, { wholes: barsFor(n, d2), can: ['color'] }) : fbScene(0, d2, { wholes: barsFor(n, d2), can: ['color', ...(n >= d2 ? ['trade' as const] : [])] })
  }
  if (f === 'FW') return b % d1 === 0 && b <= 30 ? { tool: 'CTR', count: b, red: 0, groups: d1 } : fbScene(0, d1, { wholes: barsFor(a * b, d1), can: ['color'] })
  if (f === 'WU') return fbScene(a * d2, d2, { joined: a, can: ['trade', 'given'] })
  // The area model: the second fraction is shaded side by side; the first cuts the square the other way.
  return f === 'FF' ? fsScene(b, d2, 'cols', guided ? { cross: { den: d1, n: 0 }, can: ['given'] } : { can: ['given', 'cross'] }) : fsScene(1, d1, 'cols', guided ? { cross: { den: b, n: 0 }, can: ['given'] } : { can: ['given', 'cross'] })
}
/** Check a multiply or divide answer. `k` is the number of unit pieces typed, when the problem asks for it. Any equal amount is right. */
export function checkMult(p: Problem, t: FracTyped | null, k: number | null = null): FracCheck {
  const f = multForm(p), { n, d } = multAnswer(p), wrong: HintKey = f === 'WF' ? 'multGroups' : f === 'FW' ? 'ofGroup' : f === 'FF' ? 'multArea' : f === 'WU' ? 'divHowMany' : 'divShare'
  if (p.count) return k === n ? { ok: 'right' } : { ok: 'miss', hint: 'multUnit' }
  if (p.unit && k !== n) return { ok: 'miss', hint: 'multUnit' }
  if (!t) return { ok: 'miss', hint: wrong }
  if ((t.w * t.d + t.n) * d === n * t.d) return p.mixed && t.d > 1 && t.n >= t.d ? { ok: 'nudge', note: NOT_MIXED(t.d) } : { ok: 'right' }
  // The classic slip with a whole number times a fraction: multiplying the bottom number too (3 x 2/5 = 6/15).
  return { ok: 'miss', hint: f === 'WF' && t.d === d * (p.start ?? 1) ? 'fracKeep' : wrong }
}
/** Another multiply or divide problem of the same form and the same difficulty, for "more like it". */
function likeMult(p: Problem, k: number): Problem {
  const id = nid('p'), f = multForm(p), a = p.start ?? 1, b = p.other ?? 1, d1 = p.den ?? 1, d2 = p.den2 ?? 1, all: Array<[number, number, number, number]> = [], dens = [2, 3, 4, 5, 6, 8]
  const ok = (d: number) => FB_DENS.some(x => x === d)
  if (f === 'WF') for (const d of dens) for (let w = 2; w <= 6; w++) for (let t = 1; t < d; t++) { if ((b === 1) !== (t === 1) || w * t > FB_MAX.wholes * d || Math.sign(w * t - d) !== Math.sign(a * b - d2) || (!!p.count && w * t >= d)) continue; all.push([w, 1, t, d]) }
  if (f === 'FW') for (const d of [2, 3, 4, 5, 6]) for (let g = 2; g <= 6; g++) for (let t = 1; t < d; t++) { if ((a === 1) !== (t === 1) || d * g > 24) continue; all.push([t, d, d * g, 1]) }
  if (f === 'FF') for (const x of [2, 3, 4, 6]) for (const y of [2, 3, 4, 5, 6]) for (let t = 1; t < x; t++) for (let u = 1; u < y; u++) { if (!ok(x * y) || (a === 1) !== (t === 1) || (b === 1) !== (u === 1)) continue; all.push([t, x, u, y]) }
  if (f === 'WU') for (const d of dens) for (let w = 2; w <= FB_MAX.wholes; w++) all.push([w, 1, 1, d])
  if (f === 'UW') for (const d of [2, 3, 4, 5, 6]) for (let w = 2; w <= 4; w++) if (ok(d * w)) all.push([1, d, w, 1])
  const list = all.filter(q => q[0] !== a || q[1] !== d1 || q[2] !== b || q[3] !== d2).sort((u, v) => Math.abs(u[0] - a) + Math.abs(u[1] - d1) + Math.abs(u[2] - b) + Math.abs(u[3] - d2) - (Math.abs(v[0] - a) + Math.abs(v[1] - d1) + Math.abs(v[2] - b) + Math.abs(v[3] - d2)))
  if (!list.length) return { ...p, id }
  const [s2, e1, o2, e2] = list[(Math.max(1, k) - 1) % list.length], q = { ...p, id, start: s2, den: e1, other: o2, den2: e2 }
  return { ...q, target: multAnswer(q).n }
}
/** The picture a fraction problem starts on (null when it has none of its own). `guided`: the first number is already on the bars. */
export function fractionScene(p: Problem, tool: ToolCode, guided: boolean): Scene | null {
  const sc = sceneOf(p, tool, guided)
  return sc && p.words && (sc.tool === 'FB' || sc.tool === 'FC') ? { ...sc, plain: true } : sc
}
function sceneOf(p: Problem, tool: ToolCode, guided: boolean): Scene | null {
  const den = p.den ?? 4
  if (p.kind === 'why') return p.pic ?? null
  if (p.kind === 'mult') return multScene(p, tool, guided)
  if (p.kind === 'compare' && tool === 'FC' && p.sign && !p.pick) return fcScene(p.other ?? p.target, p.den2 ?? den, { ref: { den, n: p.target }, can: ['given'] })
  if (p.kind === 'compare') return p.pick || p.sign ? fbScene(0, 1, { bare: true, rows: [{ n: p.target, den }, { n: p.other ?? p.target, den: p.den2 ?? den }], can: p.pick ? ['recut', 'given'] : ['given'] }) : null
  if (p.kind === 'parts' && tool === 'FC' && !partsOpen(p) && p.target <= FC_MAX.wholes * den) { const sc = fcScene(0, den, { wholes: barsFor(p.target, den), can: ['given'] }); let i = 0; for (const [k, n] of (p.nums ?? [p.target]).entries()) for (let j = 0; j < n; j++) sc.fill[i++] = k % 2 + 1; return sc }
  if (p.kind === 'parts') return partsOpen(p) ? fbScene(p.target, den, { can: ['split', 'given'] }) : { ...fbScene(0, den, { wholes: barsFor(p.target, den) }), fill: (p.nums ?? [p.target]).flatMap((n, i) => Array(n).fill(i % 2 + 1) as number[]) }
  // Fraction circles: shade a fraction, read one, or match the first circle's amount (an equivalent fraction).
  if (tool === 'FC' && (p.kind === 'build' || p.kind === 'read') && !p.improper && p.target <= FC_MAX.wholes * den) return p.kind === 'read' ? fcScene(p.target, den) : fcScene(0, p.pick ? 1 : den, { wholes: barsFor(p.target, den), ...(p.pick ? { can: ['cut'] as FCCan[] } : {}), ...(p.other !== undefined ? { ref: { den: p.den2 ?? den, n: p.other } } : {}) })
  // A fraction of a group: `den` counters, and the red ones are the fraction. A fraction square: read it, or split a square of your own.
  if (tool === 'CTR' && (p.kind === 'build' || p.kind === 'read')) return { tool: 'CTR', count: den, red: p.kind === 'read' ? Math.min(den, p.target) : 0 }
  if (tool === 'FS' && (p.kind === 'build' || p.kind === 'read')) return p.kind === 'read' ? fsScene(p.target, den, p.shape) : fsScene(0, 1, 'cols', { can: ['split'], ...(p.shape ? { ref: fsRef(p.target, den, p.shape) } : {}) })
  if (tool === 'FB' && p.kind === 'build' && p.wall && p.other !== undefined) return fbWall({ n: p.other, den: p.den2 ?? den }, [den])
  if (tool === 'NL' && (p.kind === 'build' || p.kind === 'read')) { const w = barsFor(p.target, den), d2 = p.den2 ?? den; return { tool: 'NL', min: 0, max: w * den, step: 1, at: p.kind === 'read' ? p.target : null, orient: 'h', den, labels: 'ends', ...(p.kind === 'build' && p.double && p.other !== undefined ? { second: { min: 0, max: w * d2, den: d2, own: true, at: p.other } } : {}) } }
  if (p.kind === 'read') return fbScene(p.target, den, p.mixed || p.improper ? { joined: Math.floor(p.target / den), ...(p.improper ? { can: ['trade', 'given'] as FBCan[] } : {}) } : {})
  if (p.kind === 'build') {
    const can: FBCan[] = [...(p.pick ? ['cut' as const] : []), ...(p.target >= den ? ['trade' as const] : [])]
    return { ...fbScene(0, p.pick ? 1 : den, { wholes: barsFor(p.target, den), can }), ...(p.other !== undefined ? { ref: { den: p.den2 ?? den, n: p.other } } : {}) }
  }
  const a = p.start ?? 0, b = p.other ?? 0, big = !!p.mixed && (a >= den || b >= den)
  if (isUnlike(p)) {
    // Each fraction is on a bar of its own cut. Adding: the bars are recut until the pieces match, then put together on the answer bar.
    // Subtracting: the first number is on the main bars, and the fraction to take away sits above so its pieces can be matched and counted.
    const c = factDen(p), A = a * c / den, B = b * c / p.den2!, more: FBCan[] = p.mixed ? ['trade'] : []
    if (p.op !== '-') return fbScene(0, 1, { wholes: Math.max(1, Math.min(FB_MAX.wholes, Math.floor(A / c) + Math.floor(B / c) + Math.ceil((A % c + B % c) / c))), rows: [{ n: a, den }, { n: b, den: p.den2! }], can: ['recut', 'given', ...(A + B >= c ? ['trade' as const] : [])] })
    return fbScene(a, den, { joined: p.mixed ? Math.floor(a / den) : 0, base: den, rows: [{ n: b, den: p.den2! }], can: ['recut', 'take', 'given', ...more] })
  }
  if (tool === 'FC' && p.op !== '-' && !p.mixed && a + b <= FC_MAX.wholes * den) return fcScene(guided ? a : 0, den, { wholes: barsFor(a + b, den), can: ['color'] })
  if (p.op !== '-') {
    const bars = Math.max(barsFor(a + b, den), big ? Math.floor(a / den) + Math.floor(b / den) + Math.ceil((a % den + b % den) / den) : 0), can: FBCan[] = ['color', ...(a + b >= den ? ['trade' as const] : [])]
    if (!guided) return fbScene(0, den, { wholes: bars, can })
    return big ? fbGrouped(a, b, den, ['trade', 'given']) : fbScene(a, den, { wholes: bars, can })
  }
  const can: FBCan[] = ['take', ...(p.mixed && a >= den ? ['trade' as const] : [])]
  return guided ? fbScene(a, den, { joined: p.mixed ? Math.floor(a / den) : 0, can: [...can, 'given'] }) : fbScene(0, den, { wholes: barsFor(a, den), can })
}
const sumText = (nums: number[], den: number) => nums.map(n => fracText(n, den)).join(' + ')
/** What a fraction problem asks, in the words students read. */
export function fractionPrompt(p: Problem, tool: ToolCode): string {
  const den = p.den ?? 4, f = p.words ? fracWords(p.target, den, !!p.mixed) : fracText(p.target, den, !!p.mixed), names = pieceName(den)
  if (p.kind === 'why') return p.stem ?? ''
  const lead = p.stem && (p.kind === 'build' || p.kind === 'read') ? `${p.stem} ` : ''   // a story before a Build it or Read it (3 brownies shared by 4 friends)
  if (p.kind === 'mult') { const u = fracText(1, p.den2 ?? 1); return p.count ? `${fracText(multAnswer(p).n, p.den2 ?? 1)} is how many pieces of size ${u}? Fill in the blank.` : `${multText(p)} = ?${p.unit ? ` First write it as a number of ${u} pieces.` : ''}` }
  if (p.kind === 'compare' && p.make) return 'Shade both fractions. Choose the symbol that goes between them.'
  if (p.kind === 'compare' && p.words) return `Which part is ${p.ask === 'less' ? 'smaller' : 'bigger'}: ${fracWords(p.target, den)} or ${fracWords(p.other ?? p.target, p.den2 ?? den)}?`
  if ((p.kind === 'build' || p.kind === 'read') && tool === 'CTR') return p.kind === 'read' ? 'What fraction of the group is red?' : `Make ${f} of the group red. Tap a counter to flip it.`
  if ((p.kind === 'build' || p.kind === 'read') && tool === 'FS') return p.kind === 'read' ? 'What fraction of the square is shaded?' : p.shape ? `The first square shows ${f}. Split the second square into ${names} a different way. Then shade ${f}.` : `Split the square into ${names}. Then shade ${f}.`
  if (tool === 'FC' && p.kind === 'read' && !p.improper) return p.mixed ? 'What mixed number do the circles show?' : 'What fraction of the circle is shaded?'
  if (tool === 'FC' && p.kind === 'build') return p.other !== undefined ? `The first circle shows ${fracText(p.other, p.den2 ?? den)}. Shade the same amount on the circle cut into ${names}.` : p.pick ? `Show ${f}. Cut the circle into equal ${p.words ? 'parts' : 'pieces'} first.` : `Show ${f}. Tap pieces of the circle to shade them.`
  if (tool === 'FB' && p.kind === 'build' && p.wall && p.other !== undefined) return `The ${pieceName(p.den2 ?? den)} strip shows ${fracText(p.other, p.den2 ?? den)}. Shade the same amount on the ${names} strip of the fraction wall.`
  if (tool === 'NL' && p.kind === 'build' && p.double && p.other !== undefined) return `The dot on the bottom number line is on ${fracText(p.other, p.den2 ?? den)}. Put the marker on the same point on the line cut into ${names}.`
  if (p.kind === 'read' && p.improper) return `Write ${fracText(p.target, den, true)} as a fraction. Cut each whole into ${names} and count every piece.`
  if (p.kind === 'compare' && p.sign) return `Which symbol makes this true?${p.pick ? ' Cut the bars into same-sized pieces to check.' : ''}`
  if (p.kind === 'compare') return p.sizes && p.sizes[0] !== p.sizes[1] ? `Look at the two wholes. Which shaded part is ${p.ask === 'less' ? 'less' : 'more'}?` : `Which is ${p.ask === 'less' ? 'less' : 'more'}? Or are they equal?`
  if (p.kind === 'parts') return p.way ? `${fracText(p.target, den)} = ${sumText(p.way, den)}. Show another way to break apart ${fracText(p.target, den)}. Tap a piece to split the bar.` : partsOpen(p) ? `Break apart ${fracText(p.target, den)} into two parts. Tap a piece to split the bar.` : p.mixed ? `Fill in the missing part. Then write ${fracText(p.target, den)} as a mixed number.` : (p.gaps ?? []).length > 1 ? 'Fill in the missing parts.' : 'Fill in the missing part.'
  if (p.kind === 'fact') return `${fracText(p.start ?? 0, den, !!p.mixed)} ${p.op === '-' ? '−' : '+'} ${fracText(p.other ?? 0, p.den2 ?? den, !!p.mixed)} = ?`
  if (p.kind === 'read') return lead + (tool === 'NL' ? 'What fraction is the marker on?' : p.mixed ? 'What mixed number do the bars show?' : 'What fraction of the bar is shaded?')
  const same = p.other !== undefined ? fracText(p.other, p.den2 ?? den) : ''
  if (tool === 'NL') return same ? `This number line is cut into ${names}. Put the marker on ${same}.` : `Put the marker on ${f}.`
  return same ? `The top bar shows ${same}. Shade the same amount on the bar of ${names}.` : p.pick ? `Show ${f}. Cut the bar into equal ${p.words ? 'parts' : 'pieces'} first.` : `Show ${f} with fraction pieces.`
}
/** The coaching line under the prompt on Build it together. It says how to work, never whether what is on the bars is right. */
export function fractionCoach(p: Problem, tool: ToolCode): string | null {
  const den = p.den ?? 4, names = pieceName(den), a = p.start ?? 0, b = p.other ?? 0
  if (p.kind === 'why') return null
  if (p.kind === 'mult') {
    const f = multForm(p), d1 = p.den ?? 1, d2 = p.den2 ?? 1, parts = multParts(p)
    if (p.noModel) return f === 'WF' ? `Picture the groups. ${a} groups of ${b} pieces, and the pieces stay ${pieceName(d2)}.` : f === 'FW' ? `Picture ${b} in ${d1} equal groups. How many are in ${a === 1 ? 'one group' : `${a} groups`}?` : f === 'FF' ? 'Picture the square cut both ways. Top numbers give the parts you have. Bottom numbers give the parts in the whole.' : f === 'WU' ? `Picture the wholes cut into ${pieceName(d2)}. How many pieces are there?` : `Picture the ${pieceName(d1, 1)} shared ${b} ways. How many of those small pieces fill the whole?`
    if (p.count) return `Each piece is ${fracText(1, d2)}. Count the pieces.`
    if (f === 'WF') return `Make ${a} groups of ${parts.right}. Use a new color for each group. Then count all the ${pieceName(d2)}.`
    if (f === 'FW') return `The ${b} counters are in ${d1} equal groups. Each group is 1/${d1} of the counters. Make ${a === 1 ? '1 group' : `${a} groups`} red.`
    if (f === 'FF') return `The square shows ${parts.right}. It is cut the other way into ${pieceName(d1)}. Tap ${a === 1 ? 'a row' : 'rows'} to take ${parts.left} of the shaded part. The darkest parts are the answer.`
    if (f === 'WU') return `How many ${pieceName(d2)} are in ${a}? Cut each whole into ${pieceName(d2)} and count the pieces.`
    return `The square shows ${parts.left}. It is cut the other way to share it between ${b}. Tap a row to take one share. What part of the whole square is it?`
  }
  if (p.kind === 'compare' && p.words) return 'Both bars are the same whole. Which bar is cut into more equal parts?'
  if (p.kind === 'build' && p.words) return p.target >= den ? `Count the parts as you shade them. ${fracWords(den, den).replace(/^./, c => c.toUpperCase())} make one whole.${p.target > den ? ' Then keep counting on the next one.' : ''}` : `Make ${den} equal parts. Then shade ${fracWords(p.target, 1)} of them.`
  if ((p.kind === 'build' || p.kind === 'read') && tool === 'CTR') return 'The bottom number is how many counters are in the whole group. The top number is how many are red.'
  if ((p.kind === 'build' || p.kind === 'read') && tool === 'FS') return p.kind === 'build' && p.shape ? 'Use the same number of equal parts. Only the way they are cut changes.' : 'The bottom number is how many equal parts make the whole square. The top number is how many are shaded.'
  if (tool === 'FC' && p.kind === 'build') return p.other !== undefined ? 'Shade pieces until the same part of the circle is covered.' : p.pick ? 'The bottom number tells how many equal pieces to cut. The top number tells how many to shade.' : `Each piece is 1/${den}. Count as you shade: 1/${den}, 2/${den}…`
  if (tool === 'FC' && p.kind === 'compare') return 'Both circles are the same whole. Look at how much of each circle is shaded.'
  if (tool === 'FC' && p.kind === 'fact' && p.op !== '-' && !p.mixed && !p.noModel && !isUnlike(p)) return `${fracText(a, den)} is on the circle. Shade ${fracText(b, den)} in the other color. The pieces are all ${names}, so count them together.`
  if (tool === 'FB' && p.kind === 'build' && p.wall) return `Every strip is the same whole. Find the strip cut into ${names} and shade pieces until its end lines up with the shaded strip.`
  if (tool === 'NL' && p.kind === 'build' && p.double) return 'The two lines are the same length. Find the mark right above the dot.'
  if (p.kind === 'read' && p.improper) return `1 whole is the same as ${den}/${den}. Cut each whole, then count all the ${names}.`
  if (p.kind === 'fact' && p.noModel) return isUnlike(p) ? `Picture the bars. The pieces are not the same size yet, so first write both fractions with same-sized pieces.${p.mixed ? ' Then work with the wholes and the pieces.' : ''}`
    : p.mixed ? `Picture the bars. Work with the wholes, then the pieces. ${den}/${den} make 1 whole.` : `Picture the bars. The pieces are all ${names}, so the bottom number stays ${den}. ${p.op === '-' ? 'Subtract' : 'Add'} the top numbers.`
  if (p.kind === 'compare' && p.pick) return 'The pieces are not the same size yet. Cut both bars until they match. Then compare the top numbers.'
  if (p.kind === 'compare') return p.sizes && p.sizes[0] !== p.sizes[1] ? 'Are the two wholes the same size?' : 'Look at where the shading ends on each bar.'
  if (p.kind === 'parts') return partsOpen(p) ? 'The two parts must add back to the whole fraction. Write each part.' : 'Each color is one part. Count the pieces of each color.'
  if (p.kind === 'read') return p.mixed ? 'Count the whole bars first. Then name the pieces that are left.' : 'The bottom number is how many equal pieces make the whole. The top number is how many are shaded.'
  if (p.kind === 'build') return tool === 'NL' ? (p.other !== undefined ? 'Find the mark that is the same point.' : `Each jump is 1/${den}. Count the jumps from 0.`) : p.other !== undefined ? 'Add pieces until the shaded parts line up.' : p.pick ? 'The bottom number tells how many equal pieces to cut. The top number tells how many to shade.' : p.target >= den ? `${den}/${den} fill one whole bar. Keep counting onto the next bar.` : `Each piece is 1/${den}. Count as you add: 1/${den}, 2/${den}…`
  const big = !!p.mixed && (a >= den || b >= den)
  if (isUnlike(p)) return p.op !== '-' ? `The pieces are not the same size yet. Cut the bars until the pieces match. Then put them together${p.mixed ? ': wholes first, then the pieces' : ''}.`
    : `The pieces are not the same size yet. Cut the bars until the pieces match. Then cross out what you take away.${p.mixed ? ' Cut a whole when you need more pieces.' : ''}`
  if (p.op !== '-') return big ? 'Both numbers are on the bars. Add the wholes first. Then add the pieces. A full bar of pieces is 1 more whole.' : `${fracText(a, den)} is on the bar. Add ${fracText(b, den)} in the other color. The pieces are all ${names}, so count them together.`
  return big || a % den === 0 ? `${fracText(a, den, true)} is on the ${a > den ? 'bars' : 'bar'}. Take away wholes from the wholes and pieces from the pieces. Cut a whole into ${names} when you need more pieces.` : `${fracText(a, den)} is on the bar. Cross out ${fracText(b, den)}. Count the pieces that are left.`
}
/** Is what the student built right for a fraction Build it problem, and if not, which hint fits? */
export function checkFractionBuild(scene: Scene, p: Problem): { right: boolean; hint: HintKey } {
  const den = p.den ?? 4, same = p.other !== undefined
  if (scene.tool === 'NL') return { right: scene.at === p.target && (scene.den ?? 1) === den, hint: same ? 'fracSame' : 'countJumps' }
  if (scene.tool === 'CTR') return { right: scene.count === den && scene.red === p.target, hint: 'fracGroup' }
  if (scene.tool === 'FC') return scene.den !== den ? { right: false, hint: same ? 'fracSame' : 'fracCut' } : { right: fcPieces(scene) === p.target, hint: same ? 'fracSame' : 'fracCount' }
  // A fraction square: the right number of equal parts, the right number shaded, and not split the way the first square is.
  if (scene.tool === 'FS') return scene.den !== den ? { right: false, hint: 'fracCut' } : scene.fill.length !== p.target ? { right: false, hint: 'fracCount' } : { right: !(scene.ref && scene.ref.den === scene.den && scene.ref.way === scene.way), hint: 'fracShape' }
  if (scene.tool !== 'FB') return { right: false, hint: 'recount' }
  if (scene.wall) return { right: wallRow(scene, den)?.n === p.target, hint: 'fracSame' }   // only the strip that was asked for is checked
  if (scene.den !== den) return { right: false, hint: same ? 'fracSame' : 'fracCut' }
  return { right: fbPieces(scene) === p.target, hint: same ? 'fracSame' : 'fracCount' }
}
/** A fraction a student typed: a whole number, a top number and a bottom number (d is 1 when only a whole number was typed). */
export type FracTyped = { w: number; n: number; d: number }
/** What three answer boxes hold: null when all are empty, 'half' when a top or bottom number is missing or something is not a whole number. */
export function fracTyped(w: string, n: string, d: string): FracTyped | null | 'half' {
  const [W, N, D] = [w, n, d].map(x => x.trim())
  if (!W && !N && !D) return null
  if ((N === '') !== (D === '') || ![W, N, D].every(x => x === '' || /^\d{1,3}$/.test(x)) || (D !== '' && Number(D) === 0)) return 'half'
  return { w: W ? Number(W) : 0, n: N ? Number(N) : 0, d: D ? Number(D) : 1 }
}
export type FracCheck = { ok: 'right' } | { ok: 'nudge'; note: string } | { ok: 'miss'; hint: HintKey }
const NOT_MIXED = (den: number) => `That is the right amount. Now write it as a mixed number: ${den}/${den} make 1 whole.`
/** Check a typed answer to a fraction Read it or Fact. Any fraction that is the same amount is right; a mixed-number problem asks again for the mixed number, without a miss. */
export function checkFraction(p: Problem, t: FracTyped | null): FracCheck {
  const den = factDen(p), unlike = isUnlike(p), wrong: HintKey = p.improper ? 'mixedCut' : p.kind !== 'fact' ? 'fracName' : unlike ? 'fracUnlike' : p.mixed && ((p.start ?? 0) >= den || (p.other ?? 0) >= den) ? 'mixedParts' : 'fracModel'
  if (!t) return { ok: 'miss', hint: wrong }
  if ((t.w * t.d + t.n) * den === p.target * t.d) return p.mixed && t.d > 1 && t.n >= t.d ? { ok: 'nudge', note: NOT_MIXED(t.d) } : { ok: 'right' }
  // With different-sized pieces the classic slip is working on the top numbers and the bottom numbers separately: 1/2 + 1/3 = 2/5.
  if (unlike) return { ok: 'miss', hint: t.d === (p.den ?? 0) + p.den2! || t.d === Math.abs((p.den ?? 0) - p.den2!) ? 'fracTops' : wrong }
  return { ok: 'miss', hint: p.kind === 'fact' && t.d !== den && t.d !== 1 ? 'fracKeep' : wrong }
}
/** Check a Break apart answer: `typed` holds what was typed for each blank, in order; `mixed` the mixed number, when the problem asks for it. */
export function checkParts(p: Problem, typed: Array<FracTyped | null>, mixed: FracTyped | null): FracCheck & { parts?: number[] } {
  const den = p.den ?? 4, open = partsOpen(p), nums = open ? [0, 0] : [...(p.nums ?? [p.target])], gaps = open ? [0, 1] : p.gaps ?? []
  for (const [i, g] of gaps.entries()) {
    const t = typed[i]
    if (!t || t.w * t.d + t.n === 0) return { ok: 'miss', hint: 'fracParts' }
    if (t.d !== den && t.d !== 1) return { ok: 'miss', hint: 'fracKeep' }                // the parts keep the same-sized pieces
    nums[g] = t.d === 1 ? t.w * den : t.w * den + t.n
  }
  if (nums.reduce((a, b) => a + b, 0) !== p.target) return { ok: 'miss', hint: 'fracParts' }
  if (p.way && [...nums].sort().join() === [...p.way].sort().join()) return { ok: 'nudge', note: 'That is the way already shown. Find a different way.' }
  if (p.mixed && !p.way) {
    if (!mixed || (mixed.w * mixed.d + mixed.n) * den !== p.target * mixed.d) return { ok: 'miss', hint: 'mixedParts' }
    if (mixed.d > 1 && mixed.n >= mixed.d) return { ok: 'nudge', note: NOT_MIXED(den) }
  }
  return { ok: 'right', parts: nums }
}
/** What a right answer says back. `parts`: the addends a Break apart answer used. */
export function fractionWin(p: Problem, tool: ToolCode, parts?: number[]): string {
  const den = p.den ?? 4, f = fracText(p.target, den), m = fracText(p.target, den, true)
  if (p.kind === 'mult') {
    const a = multAnswer(p), ans = fracText(a.n, a.d, a.n % a.d === 0), mix = p.mixed && a.n > a.d && a.n % a.d ? ` = ${fracText(a.n, a.d, true)}` : '', form = multForm(p), d2 = p.den2 ?? 1
    if (p.count) return `Yes! ${fracText(a.n, d2)} = ${a.n} × ${fracText(1, d2)}.`
    if (form === 'WU') return `Yes! There are ${ans} ${pieceName(d2, a.n)} in ${p.start}. ${multText(p)} = ${ans}.`
    return `Yes! ${multText(p)} = ${p.unit ? `${a.n} × ${fracText(1, d2)} = ` : ''}${ans}${mix}.`
  }
  if (p.kind === 'why') { const stem = (p.stem ?? '').replace(/^Finish the sentence[.:]\s*/i, ''), c = p.choices?.[p.answer ?? 0] ?? ''; return /…$/.test(stem) ? `Yes! ${stem.replace(/…$/, '')} ${c}.` : `Yes! ${c}${/[.!?]$/.test(c) ? '' : '.'}` }
  if (p.kind === 'compare' && p.sign) { const x = fractionSides({ ...p, ask: 'more' }), d2 = p.den2 ?? den, c = lcm(den, d2), [l, r] = x.texts; return `Yes! ${l} ${x.answer === 0 ? '>' : x.answer === 1 ? '<' : '='} ${r}.${den !== d2 ? ` In same-sized pieces that is ${fracText(p.target * c / den, c)} and ${fracText((p.other ?? 0) * c / d2, c)}.` : ''}` }
  if (p.kind === 'compare' && p.words) { const s = fractionSides({ ...p, ask: 'more' }), [l, r] = s.texts, big = s.answer === 0 ? l : r, small = s.answer === 0 ? r : l; return s.answer === 2 ? `Yes! They are the same size.` : `Yes! ${big.charAt(0).toUpperCase()}${big.slice(1)} is bigger than ${small}. Fewer equal parts means bigger parts.` }
  if (p.kind === 'compare') { const s = fractionSides({ ...p, ask: 'more' }), [l, r] = s.texts; return s.answer === 2 ? `Yes! ${l} and ${r} are the same amount.${l !== r ? ' They are equivalent.' : ''}` : l === r ? `Yes! Both are ${l}, but the wholes are not the same size.` : `Yes! ${s.answer === 0 ? l : r} is more than ${s.answer === 0 ? r : l}.` }
  if (p.kind === 'parts') return `Yes! ${f} = ${sumText(parts ?? p.nums ?? [p.target], den)}${p.mixed && !p.way ? ` = ${m}` : ''}.`
  if (isUnlike(p)) { const c = factDen(p), sgn = p.op === '-' ? '−' : '+', A = (p.start ?? 0) * c / den, B = (p.other ?? 0) * c / p.den2!
    return `Yes! ${fracText(p.start ?? 0, den, !!p.mixed)} ${sgn} ${fracText(p.other ?? 0, p.den2!, !!p.mixed)} = ${fracText(A, c, !!p.mixed)} ${sgn} ${fracText(B, c, !!p.mixed)} = ${fracText(p.target, c, !!p.mixed)}.` }
  if (p.kind === 'fact') return `Yes! ${fracText(p.start ?? 0, den, !!p.mixed)} ${p.op === '-' ? '−' : '+'} ${fracText(p.other ?? 0, den, !!p.mixed)} = ${fracText(p.target, den, !!p.mixed)}.`
  if (p.other !== undefined && p.kind === 'build') return `Yes! ${fracText(p.other, p.den2 ?? den)} and ${f} are the same ${tool === 'NL' ? 'point on the number line' : 'amount'}. They are equivalent.`
  if (p.words) { const w = fracWords(p.target, den), W = w.charAt(0).toUpperCase() + w.slice(1); return p.target > den ? `Yes! ${W} is ${fracWords(Math.floor(p.target / den), 1)} whole${p.target >= 2 * den ? 's' : ''}${p.target % den ? ` and ${fracWords(p.target % den, den)}` : ''}.` : p.target === den ? `Yes! ${W} make one whole.` : `Yes! ${p.target} of ${den} equal parts is ${w}.` }
  if (tool === 'CTR') return `Yes! ${p.target} of the ${den} counters ${p.target === 1 ? 'is' : 'are'} red: ${f} of the group.`
  if (tool === 'FS') return `Yes! ${p.target} of ${den} equal parts: ${f}.${p.kind === 'build' && p.shape ? ' The parts look different, but each is the same amount of the same-sized whole.' : ''}`
  if (p.improper) return `Yes! ${m} = ${fracText(Math.floor(p.target / den) * den, den)} + ${fracText(p.target % den, den)} = ${f}.`
  if (p.target > den && p.target % den) return `Yes! ${f} is ${Math.floor(p.target / den) === 1 ? '1 whole' : `${Math.floor(p.target / den)} wholes`} and ${fracText(p.target % den, den)}: ${m}.`
  return p.target === den ? `Yes! ${f} is 1 whole.` : `Yes! ${p.target} of ${den} equal pieces: ${f}.`
}
/** Pairs of fractions for "more like it": equivalent pairs, and pairs that are not. Each is [top, bottom, top, bottom]. */
const F_EQUAL = [[1, 2, 2, 4], [1, 3, 2, 6], [2, 4, 4, 8], [2, 3, 4, 6], [1, 2, 3, 6], [3, 4, 6, 8], [1, 4, 2, 8], [1, 2, 4, 8], [1, 5, 2, 10], [2, 5, 4, 10], [1, 2, 5, 10], [2, 6, 4, 12]]
const F_UNEQUAL = [[3, 4, 5, 8], [2, 3, 3, 6], [1, 2, 3, 8], [2, 5, 3, 10], [4, 6, 6, 8], [1, 3, 1, 6], [3, 4, 2, 4], [5, 6, 2, 3], [1, 2, 1, 4], [3, 8, 1, 4]]
/** Another fraction problem with the same tricky part, for "more like it". */
function likeFraction(p: Problem, k: number): Problem {
  const id = nid('p'), den = p.den ?? 4, K = Math.max(1, k)
  const pick = <T,>(list: T[], fallback: T): T => (list.length ? list[(K - 1) % list.length] : fallback)
  if (p.kind === 'mult') return likeMult(p, K)
  if (p.kind === 'why') { const c = p.choices ?? ['', '', ''], a = p.answer ?? 0, by = 1 + (K % 2); return { ...p, id, choices: [c[(3 - by) % 3], c[(4 - by) % 3], c[(5 - by) % 3]] as [string, string, string], answer: ((a + by) % 3) as 0 | 1 | 2 } }
  if (p.kind === 'compare') {
    const b = p.other ?? p.target, d2 = p.den2 ?? den
    if (p.sizes && p.sizes[0] !== p.sizes[1]) { const [n, d] = pick([[1, 2], [1, 4], [3, 4], [1, 3], [2, 3]].filter(([x, y]) => x !== p.target || y !== den), [1, 2]); return { ...p, id, target: n, den: d, other: n, den2: d, sizes: K % 2 ? [p.sizes[1], p.sizes[0]] : p.sizes } }
    if (p.target === b && den === d2) { const [n, d] = pick([[1, 3], [2, 4], [3, 8], [5, 6], [1, 2]].filter(([x, y]) => x !== p.target || y !== den), [1, 2]); return { ...p, id, target: n, den: d, other: n, den2: d } }
    if (den !== d2 && p.target === b) {                                        // the same top number: another two piece sizes, the bigger piece on the same side
      const dens = p.words ? [2, 4, 8] : [2, 3, 4, 6, 8], all = dens.flatMap(x => dens.filter(y => y !== x).map(y => [x, y] as [number, number])).filter(([x, y]) => (x < y) === (den < d2) && (x !== den || y !== d2))
      // Keep the top number when the new pieces allow it; 5/8 and 5/6 have no other pair, so the count drops to fit (3/6 and 3/4).
      const fits = all.filter(([x, y]) => p.target < Math.min(x, y)), [x, y] = pick(fits.length ? fits : all, [den, d2]), t = Math.max(1, Math.min(p.target, Math.min(x, y) - 1))
      return { ...p, id, den: x, den2: y, target: t, other: t }
    }
    if (den === d2 && p.target !== b) {                                        // same-sized pieces: another two counts, the bigger one on the same side
      const dn = pick([4, 6, 8, 3, 5].filter(x => x !== den), den), lo = 1 + (K % Math.max(1, dn - 2)), hi = Math.min(dn, lo + 1 + (K % 2)); return { ...p, id, den: dn, den2: dn, target: p.target > b ? hi : lo, other: p.target > b ? lo : hi }
    }
    const [a1, b1, a2, b2] = pick((p.target * d2 === b * den ? F_EQUAL : F_UNEQUAL).filter(q => q[0] !== p.target || q[1] !== den || q[2] !== b), F_EQUAL[0])
    return { ...p, id, target: a1, den: b1, other: a2, den2: b2 }
  }
  if (p.kind === 'parts') {
    const nums = p.nums ?? [p.target], gaps = p.gaps ?? [], most = Math.min(den, 12)
    if (p.way || partsOpen(p)) { const from = p.way ? 3 : 2, t = pick(Array.from({ length: Math.max(0, most - from + 1) }, (_, i) => i + from).filter(x => x !== p.target), p.target); return p.way ? { ...p, id, target: t, way: [1, t - 1], nums: [2, t - 2] } : { ...p, id, target: t, nums: [1, t - 1] } }
    if (nums.every(n => n === 1)) { const t = pick(Array.from({ length: Math.min(most, 6) - 1 }, (_, i) => i + 2).filter(x => x !== p.target), p.target), g = Math.min(gaps.length, t); return { ...p, id, target: t, nums: Array(t).fill(1) as number[], gaps: Array.from({ length: g }, (_, i) => t - g + i) } }
    // One blank among given parts: the blank part changes, and the fraction with it. A part that stood for a whole bar stays a whole bar.
    const g = gaps[0] ?? nums.length - 1, rest = p.target - nums[g], top = nums.some(n => n === den) ? den - 1 : Math.max(1, den - rest)
    const v = pick(Array.from({ length: top }, (_, i) => i + 1).filter(x => x !== nums[g]), nums[g]), next = nums.map((n, i) => (i === g ? v : n))
    return { ...p, id, target: rest + v, nums: next }
  }
  if (isUnlike(p)) {
    // Another pair of fractions that is hard in the same way: one cut fits inside the other or neither does, the same wholes, and the same
    // thing happening to the pieces once they match (inside a whole, past it, enough to take away, or a whole must be cut). Lowest terms only.
    const a = p.start ?? 0, b = p.other ?? 0, minus = p.op === '-', cuts = FB_DENS.filter(d => d > 1), d2 = p.den2!
    const shape = (x: number, dx: number, y: number, dy: number) => { const c = lcm(dx, dy), X = x * c / dx, Y = y * c / dy; return [dx % dy === 0 || dy % dx === 0, Math.floor(x / dx), Math.floor(y / dy), minus ? X % c >= Y % c : Math.sign(X % c + Y % c - c), x % dx === 0, y % dy === 0].join() }
    const want = shape(a, den, b, d2), all: Array<[number, number, number, number, number]> = []
    for (const dx of cuts) for (const dy of cuts) {
      const c = lcm(dx, dy); if (dx === dy || !FB_DENS.some(d => d === c)) continue
      for (let x = Math.floor(a / den) * dx; x < (Math.floor(a / den) + 1) * dx; x++) for (let y = Math.floor(b / d2) * dy; y < (Math.floor(b / d2) + 1) * dy; y++) {
        const X = x * c / dx, Y = y * c / dy, low = (n: number, d: number) => n % d === 0 || gcd(n % d, d) === 1
        if (x < 1 || y < 1 || (minus ? Y >= X : X + Y > FB_MAX.wholes * c) || (x === a && dx === den && y === b && dy === d2) || !low(x, dx) || !low(y, dy) || shape(x, dx, y, dy) !== want) continue
        all.push([x, dx, y, dy, (dx === den && dy === d2 ? 0 : 20) + Math.abs(x * den - a * dx) + Math.abs(y * d2 - b * dy)])
      }
    }
    if (!all.length) return { ...p, id }
    const [x, dx, y, dy] = pick(all.sort((u, v) => u[4] - v[4]), all[0]), c = lcm(dx, dy)
    return { ...p, id, start: x, den: dx, other: y, den2: dy, target: minus ? x * c / dx - y * c / dy : x * c / dx + y * c / dy }
  }
  if (p.kind === 'fact') {
    // Every pair of numbers with the same shape: the same wholes, and the same thing happening to the pieces (they stay inside a whole, fill one exactly, or go past it; there are enough to take away, or a whole must be cut).
    const a = p.start ?? 0, b = p.other ?? 0, minus = p.op === '-', shape = (x: number, y: number) => (minus ? [Math.floor(x / den), Math.floor(y / den), x % den === 0, x % den >= y % den, y % den === 0].join() : [Math.floor(x / den), Math.floor(y / den), Math.sign(x % den + y % den - den), x % den === 0, y % den === 0].join())
    const all: Array<[number, number]> = []
    for (let x = 1; x <= FB_MAX.wholes * den; x++) for (let y = 1; y <= (minus ? x - 1 : FB_MAX.wholes * den - x); y++) if ((x !== a || y !== b) && shape(x, y) === shape(a, b)) all.push([x, y])
    // Thirds and halves can leave no other pair of the same shape: then the same numbers are asked in the next bigger cut (1 1/3 + 1 1/3 becomes 1 1/4 + 1 1/4).
    const wider = FB_DENS.find(d => d > den && d <= 8)
    if (!all.length && wider) {
      // The wholes stay. The pieces stay too, unless they went past a whole (then each keeps its distance from a full bar: 2/3 + 2/3 becomes 3/4 + 3/4) or filled one exactly.
      const ra = a % den, rb = b % den, over = !minus && ra + rb > den, exact = !minus && ra + rb === den
      const a2 = Math.floor(a / den) * wider + (over ? wider - (den - ra) : ra), b2 = Math.floor(b / den) * wider + (over ? wider - (den - rb) : exact ? wider - ra : rb)
      return { ...p, id, den: wider, start: a2, other: b2, target: minus ? a2 - b2 : a2 + b2 }
    }
    const [a2, b2] = pick(all.sort((u, v) => Math.abs(u[0] - a) + Math.abs(u[1] - b) - Math.abs(v[0] - a) - Math.abs(v[1] - b)), [a, b])
    return { ...p, id, start: a2, other: b2, target: minus ? a2 - b2 : a2 + b2 }
  }
  if (p.other !== undefined) { const [o, d2, t, d] = pick(F_EQUAL.filter(q => q[2] !== p.target || q[3] !== den), F_EQUAL[0]); return { ...p, id, target: t, den: d, other: o, den2: d2 } }
  if (p.target === 1) return { ...p, id, den: pick((p.words ? [2, 4, 8] : [2, 3, 4, 6, 8]).filter(d => d !== den), 4) }
  const lo = p.target >= den ? den + 1 : 1, hi = p.target >= den ? Math.min(2 * den - 1, FB_MAX.wholes * den) : den - 1
  const t = pick(Array.from({ length: Math.max(0, hi - lo + 1) }, (_, i) => lo + i).filter(x => x !== p.target), p.target)
  return t === p.target ? { ...p, id, den: den === 2 ? 4 : den, target: den === 2 ? 3 : t } : { ...p, id, target: t }
}
/** The most pieces a base-ten mat holds in each place (more than nine, so there is something to trade). */
export const B10_MAX = { thousands: 9, hundreds: 19, tens: 19, ones: 19 } as const
/** Apply one Show Me move to a scene. */
export function applyMove(scene: Scene, m: Move): Scene {
  if (m.act === 'say') return scene
  switch (scene.tool) {
    case 'SOL': return figMove(scene, m.act, m.value)
    case 'ED': return edMove(scene, m.act, m.value)
    case 'WD': return wdMove(scene, m.act, m.value)
    case 'PS': return psMove(scene, m.act, m.value)
    case 'CTR': if (scene.pile) {                                              // a collection: counting one moves the next object; taking one back returns the last
      const moved = scene.moved ?? [], left = Array.from({ length: scene.pile }, (_, i) => i).filter(i => !moved.includes(i))
      const next = m.act === 'add' ? [...moved, ...left.slice(0, Math.max(1, m.value))] : m.act === 'remove' ? moved.slice(0, Math.max(0, moved.length - Math.max(1, m.value))) : moved
      return { ...scene, moved: next, count: next.length }
    }
    return m.act === 'add' ? { ...scene, count: Math.min(30, scene.count + Math.max(1, m.value)) } : m.act === 'remove' ? { ...scene, count: Math.max(0, scene.count - Math.max(1, m.value)), red: Math.min(scene.red, Math.max(0, scene.count - Math.max(1, m.value))) } : m.act === 'flip' ? { ...scene, red: Math.max(0, Math.min(scene.count, m.value)) } : scene
    case 'LC': return m.act === 'add' ? { ...scene, count: Math.min(30, scene.count + Math.max(1, m.value)) } : m.act === 'remove' ? { ...scene, count: Math.max(0, scene.count - Math.max(1, m.value)) } : scene
    case 'TF': { const n = m.act === 'add' ? scene.cells.length + Math.max(1, m.value) : m.act === 'remove' ? scene.cells.length - Math.max(1, m.value) : scene.cells.length
      const k = Math.max(0, Math.min(scene.frames * 10, n)); return { ...scene, cells: Array.from({ length: k }, (_, i) => i) } }
    case 'NL': { if (m.act !== 'jump') return scene; const at = Math.max(scene.min, Math.min(scene.max, m.value)); return { ...scene, at, ...(scene.trail ? { trail: [...scene.trail, at].slice(-41) } : {}) } }   // a line with a trail keeps every stop, so the jumps can be drawn
    case 'HB': return m.act === 'mark' ? { ...scene, marked: scene.marked.includes(m.value) ? scene.marked : [...scene.marked, m.value].slice(-60) } : scene
    case 'PVC': {
      // Adding or taking away a number changes each place by that number's digit (add 300 puts three more in the hundreds). A trade turns ten of a place into one of the next place.
      const max = scene.disks ? PVC_MAX.disks : PVC_MAX.digit
      // Looking at one place (comparing and ordering): 1 is the first column on the left; 0 looks at none.
      if (m.act === 'mark') { const i = Math.round(m.value) - 1, { mark: _was, ...rest } = scene; void _was; return i >= 0 && i < scene.digits.length ? { ...rest, mark: i } : rest }
      // Setting a number aside while ordering: 1 is the first number on the chart. It fades, and the rest are still compared.
      if (m.act === 'drop') { const r = Math.round(m.value) - 1; return scene.rows && r >= 0 && r <= scene.rows.length && !scene.aside?.includes(r) ? { ...scene, aside: [...(scene.aside ?? []), r].sort() } : scene }
      if (m.act === 'trade') { const i = [...scene.digits.keys()].reverse().find(k => k > 0 && scene.digits[k] >= 10 && scene.digits[k - 1] < max); return i === undefined ? scene : { ...scene, digits: scene.digits.map((d, k) => (k === i ? d - 10 : k === i - 1 ? d + 1 : d)) } }
      if (m.act !== 'add' && m.act !== 'remove') return scene
      // On a chart with decimal places the move's number counts the smallest place (on a chart to thousandths, 100 is one tenth), so moves stay whole numbers.
      const v = String(Math.max(1, Math.round(m.value))), sign = m.act === 'add' ? 1 : -1
      return { ...scene, digits: scene.digits.map((d, k) => { const at = scene.top - k - scene.low, dv = at >= 0 && at < v.length ? Number(v[v.length - 1 - at]) : 0; return Math.max(0, Math.min(max, d + sign * dv)) }) }
    }
    case 'US': {
      const total = scene.wholes * scene.parts, k = Math.max(1, m.value)
      if (m.act === 'remove') return { ...scene, shaded: scene.shaded.slice(0, Math.max(0, scene.shaded.length - k)) }
      if (m.act !== 'add') return scene
      return { ...scene, shaded: [...scene.shaded, ...Array.from({ length: total }, (_, i) => i).filter(i => !scene.shaded.includes(i)).slice(0, k)] }
    }
    case 'B10': {
      // Adding or taking away a number moves that many hundreds, tens and ones (add 10 is one ten). A trade turns ten ones into a ten, or ten tens into a hundred.
      if (m.act === 'trade') return scene.ones >= 10 ? { ...scene, ones: scene.ones - 10, tens: Math.min(B10_MAX.tens, scene.tens + 1) } : scene.tens >= 10 ? { ...scene, tens: scene.tens - 10, hundreds: Math.min(B10_MAX.hundreds, scene.hundreds + 1) }
        : scene.hundreds >= 10 ? { ...scene, hundreds: scene.hundreds - 10, thousands: Math.min(B10_MAX.thousands, (scene.thousands ?? 0) + 1) } : scene
      if (m.act !== 'add' && m.act !== 'remove') return scene
      const d = b10Of(Math.max(1, m.value)), sign = m.act === 'add' ? 1 : -1, fit = (v: number, max: number) => Math.max(0, Math.min(max, v))
      const th = fit((scene.thousands ?? 0) + sign * (d.thousands ?? 0), B10_MAX.thousands)
      return { ...scene, ...(th || scene.thousands !== undefined ? { thousands: th } : {}), hundreds: fit(scene.hundreds + sign * d.hundreds, B10_MAX.hundreds), tens: fit(scene.tens + sign * d.tens, B10_MAX.tens), ones: fit(scene.ones + sign * d.ones, B10_MAX.ones) }
    }
    case 'FB': return fbMove(scene, m.act, m.value)
    case 'FS': return fsMove(scene, m.act, m.value)
    case 'FC': return fcMove(scene, m.act, m.value)
    case 'GR': case 'AR': case 'PVT': case 'SD': case 'PPW': case 'CG': case 'IO': return organizerMove(scene, m.act, m.value)
    case 'RUL': case 'NS': case 'BAL': case 'LV': case 'CLK': case 'CN': case 'GB': case 'PB': case 'TAN': case 'UC': case 'PRO': case 'FT': case 'CR': return kitMove(scene, m.act, m.value)
    case 'UT': {
      // Adding puts tiles on the next empty squares, the outlined rectangle first, across each row; taking away lifts the last ones put down.
      if (m.act === 'remove') { const tiles = scene.tiles.slice(0, Math.max(0, scene.tiles.length - Math.max(1, m.value))), tint = Object.fromEntries(Object.entries(scene.tint ?? {}).filter(([k]) => tiles.includes(Number(k)))); const { tint: _t, ...rest } = scene; void _t; return { ...rest, tiles, ...(Object.keys(tint).length ? { tint } : {}) } }
      // Coloring part of a shape (to split it into rectangles): mark colors the tiles in the first rows, cut the tiles in the first columns; 0 clears.
      if (m.act === 'mark' || m.act === 'cut') { const { tint: _t, ...rest } = scene; void _t; const v = Math.max(0, Math.round(m.value)), on = scene.tiles.filter(k => (m.act === 'mark' ? Math.floor(k / scene.cols) : k % scene.cols) < v); return on.length ? { ...rest, tint: Object.fromEntries(on.map(k => [String(k), 2 as const])) } : rest }
      if (m.act !== 'add') return scene
      const all = Array.from({ length: scene.cols * scene.rows }, (_, i) => i), inside = (k: number) => !!scene.cover && Math.floor(k / scene.cols) < scene.cover[0] && k % scene.cols < scene.cover[1]
      const open = [...all.filter(inside), ...all.filter(k => !inside(k))].filter(k => !scene.tiles.includes(k))
      return { ...scene, tiles: [...scene.tiles, ...open.slice(0, Math.max(1, m.value))] }
    }
  }
}
/** The moves a tool offers in the Show Me editor. */
export const MOVE_OPTIONS: Record<ToolCode, Array<[MoveAct, string]>> = {
  SOL: FIG_MOVES as Array<[MoveAct, string]>,
  ED: ED_MOVES as Array<[MoveAct, string]>,
  WD: WD_MOVES as Array<[MoveAct, string]>,
  PS: PS_MOVES as Array<[MoveAct, string]>,
  CTR: [['say', 'Just the caption'], ['add', 'Add counters'], ['remove', 'Take counters away'], ['flip', 'Flip to the second color (how many)']],
  LC: [['say', 'Just the caption'], ['add', 'Add cubes'], ['remove', 'Take cubes away']],
  TF: [['say', 'Just the caption'], ['add', 'Add counters'], ['remove', 'Take counters away']],
  NL: [['say', 'Just the caption'], ['jump', 'Jump to']],
  HB: [['say', 'Just the caption'], ['mark', 'Mark the square']],
  B10: [['say', 'Just the caption'], ['add', 'Add (10 adds a ten, 1 adds a one, 100 a hundred)'], ['remove', 'Take away (10 is a ten, 1 is a one)'], ['trade', 'Trade ten ones for a ten']],
  UT: [['say', 'Just the caption'], ['add', 'Add tiles'], ['remove', 'Take tiles away'], ['mark', 'Color the tiles in the first rows (0 clears the color)'], ['cut', 'Color the tiles in the first columns (0 clears the color)']],
  PVC: [['say', 'Just the caption'], ['add', 'Add a number (100 adds one to the hundreds)'], ['remove', 'Take a number away'], ['trade', 'Trade ten for one of the next place'], ['mark', 'Look at one place (1 = the first place on the left, 0 = none)'], ['drop', 'Set a number aside when it is in order (1 = the first number on the chart)']],
  US: [['say', 'Just the caption'], ['add', 'Shade parts'], ['remove', 'Unshade parts']],
  FB: [['say', 'Just the caption'], ['add', 'Add pieces'], ['flip', 'Add pieces in the second color'], ['remove', 'Cross out pieces (take away)'], ['drop', 'Cross out wholes (take away)'], ['trade', 'Trade a full bar of pieces for 1 whole'],
    ['cut', 'Cut: 0 cuts one whole back into pieces; 4 cuts every bar into 4 pieces; 104 only the first fraction’s bar, 204 only the second'], ['join', 'Put the two fractions’ pieces together on one bar'], ['mark', 'Split into two parts after this many pieces'], ['jump', 'Cover the bars (1), for working with numbers only; 0 shows them again']],   // on a fraction wall, Add 403 shades 3 pieces of the fourths strip
  ...(ORGANIZER_MOVES as Record<keyof typeof ORGANIZER_MOVES, Array<[MoveAct, string]>>),
  ...(KIT_MOVES as Record<keyof typeof KIT_MOVES, Array<[MoveAct, string]>>),
  FC: [['say', 'Just the caption'], ['add', 'Shade pieces'], ['flip', 'Shade pieces in the second color'], ['remove', 'Clear pieces'], ['cut', 'Cut every circle into this many pieces (2/4 cut into 8 stays the same amount: 4/8)']],
  FS: [['say', 'Just the caption'], ['cut', 'Split the square: 4 is four parts side by side, 104 top to bottom, 204 in two rows, 304 corner to corner'], ['jump', 'Split the same parts the next way'], ['add', 'Shade parts'], ['remove', 'Unshade parts'], ['trade', 'Cut the square the other way into this many rows (the area model)'], ['flip', 'Take this many rows of the shaded part'], ['mark', 'Lay a grid of small squares over the square (4 is 4 by 4; 0 takes it off)']],
}

// ---- The draft a publisher starts from. AI drafting replaces these numbers and words later; the shape stays. ----
export type DraftSkill = { code: string; name: string; levelNo: number; categoryCode: string; tools: string[] }
const word = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty']
/** The numbers a skill works with, from its name and level. A Kinder counting skill says its own range (to 10, 11 to 20, to 100): the
 * two Kinder levels became one on November 27, 2026 so every level is one grade. */
export function skillRange(s: Pick<DraftSkill, 'name' | 'levelNo' | 'categoryCode'>): { lo: number; hi: number } {
  const n = s.name.toLowerCase()
  if (/within 5\b/.test(n)) return { lo: 1, hi: 5 }
  if (/within 20\b/.test(n)) return { lo: 1, hi: 20 }
  if (/^make 10\b/.test(n)) return { lo: 1, hi: 10 }
  if (/\b(11|eleven) to (20|nineteen)|teen|10 to 20/.test(n)) return { lo: 11, hi: 19 }
  if (/to 10\b|within 10|\bto ten\b/.test(n)) return { lo: 1, hi: 10 }
  if (/to 20\b/.test(n)) return { lo: 1, hi: 20 }
  if (/to 100\b|by ones and tens/.test(n)) return { lo: 20, hi: 100 }
  if (/to 120\b/.test(n)) return { lo: 20, hi: 120 }
  if (/1,200|10s and 100s/.test(n)) return { lo: 120, hi: 1200 }
  if (s.categoryCode === 'CC') return s.levelNo <= 1 ? { lo: 1, hi: 10 } : s.levelNo === 2 ? { lo: 20, hi: 120 } : { lo: 120, hi: 1200 }   // one level per grade: K, grade 1, grade 2
  if (s.categoryCode === 'NS' && s.levelNo >= 3) return { lo: 20, hi: 120 }
  return { lo: 1, hi: 20 }
}
/**
 * Whether a skill's lesson can be built well today (Kennady, November 27, 2026: "see what it feels like to build a few topics").
 * A lesson today asks students to show a number on a tool or read one, so it fits counting skills whose main tool is built and
 * whose numbers a built tool can show (whole numbers to 1,200). Everything else says what it is waiting on.
 */
export type LessonFit = { ready: true } | { ready: false; needs: 'tool'; tool: string } | { ready: false; needs: 'numbers' } | { ready: false; needs: 'activity' } | { ready: false; needs: 'plan' }
const SHOW_A_NUMBER = new Set(['PV1.2'])
/**
 * What kind of practice a skill's lesson is drafted with (November 27, 2026: Number Sense and Fact Fluency joined Counting &
 * Cardinality). show = build or read a number · change = start from a number and make one more, one less, 10 more or 10 less, or 10 ·
 * compare = which is more or less (sets on a tool, or written numbers) · fact = an addition or subtraction fact ·
 * count = count forward or back from one number to another, one number at a time.
 * null = the skill needs an activity that is not built yet (pairing for even and odd, arrays, rounding …).
 */
export type Activity = { kind: 'show' } | { kind: 'change'; mode: 'oneMoreLess' | 'tenMoreLess' | 'makeTen' } | { kind: 'compare'; sets: boolean } | { kind: 'fact' } | { kind: 'count' }
export function skillActivity(s: Pick<DraftSkill, 'code' | 'name' | 'categoryCode'>): Activity | null {
  const n = s.name.toLowerCase()
  // Counting forward and back is its own activity: the student says each number in turn (Kennady, November 28, 2026, on CC1.1: "it's just
  // identifying a number on the number line").
  if (s.categoryCode === 'CC' && /count forward|count back|forward and back/.test(n)) return { kind: 'count' }
  if (s.categoryCode === 'CC' || SHOW_A_NUMBER.has(s.code)) return { kind: 'show' }
  if (s.categoryCode === 'NS') {
    if (/even or odd|prime/.test(n)) return null
    if (/one more|one less/.test(n)) return { kind: 'change', mode: 'oneMoreLess' }
    if (/10 more|10 less|10 or 100/.test(n)) return { kind: 'change', mode: 'tenMoreLess' }
    if (/compare|more than, less than|greater or less/.test(n)) return { kind: 'compare', sets: /\bsets?\b|objects/.test(n) }
    if (/order|find and name|place a number|number line/.test(n)) return { kind: 'show' }
    return null
  }
  if (s.categoryCode === 'FF') {
    if (/multiplication|division/.test(n)) return null
    return /^make 10\b/.test(n) ? { kind: 'change', mode: 'makeTen' } : { kind: 'fact' }
  }
  return null
}
const PLAN_FIRST_TOOLS = new Set(['B10', 'UT', 'PVC', 'US', 'FB', 'FS', 'FC', 'GR', 'AR', 'PVT', 'SD', 'PPW', 'CG', 'IO', 'RUL', 'NS', 'BAL', 'LV', 'CLK', 'CN', 'GB', 'PB', 'TAN', 'SOL', 'UC', 'PRO', 'FT', 'CR', 'ED', 'WD', 'PS'])
export function lessonFit(s: Pick<DraftSkill, 'code' | 'name' | 'levelNo' | 'categoryCode' | 'tools'>): LessonFit {
  // A skill whose family has been planned (it has a recipe) knows its own tools and activities, so it is ready once any tool it lists is built.
  if (skillRecipe(s) && s.tools.some(isBuiltTool)) return { ready: true }
  if (!isBuiltTool(s.tools[0] ?? '')) return { ready: false, needs: 'tool', tool: s.tools[0] ?? '' }
  // Tools built for the Toolkit ahead of their lessons (base-ten blocks, unit tiles, place value charts, decimal grids): a skill that leads
  // with one waits for its own family plan (Kennady: plan a family before building it).
  if (PLAN_FIRST_TOOLS.has(s.tools[0] ?? '')) return { ready: false, needs: 'plan' }
  if (!skillActivity(s)) return { ready: false, needs: 'activity' }
  if ((s.categoryCode === 'CC' && s.levelNo > 3) || /1,000s|10,000|100,000|1,000,000|decimal|tenths|hundredths|thousandths/i.test(s.name)) return { ready: false, needs: 'numbers' }
  return { ready: true }
}
/** What a not-ready skill is waiting on, for the CMS. toolName turns a tool code into its name. */
export function fitLabel(f: LessonFit, toolName: (code: string) => string): string {
  if (f.ready) return 'Draft ready to review'
  if (f.needs === 'tool') return `Needs the ${toolName(f.tool)}`
  if (f.needs === 'numbers') return 'Needs bigger numbers and decimals on the tools'
  if (f.needs === 'plan') return 'Tool is built. Its lessons are not planned yet'
  return 'Needs a new activity type'
}
/**
 * Stops inside a long level (Kennady, December 1, 2026: "17 lessons in level 4 seems really big … split levels that are really
 * intensive into section so students feel a sense of accomplishment"). A level is still one grade, and growth is still counted by level;
 * a stop (a section) is a named run of lessons with its own finish. Keyed by category and level; `from` is the order of the stop's first
 * skill. The skill map file carries the same names on each skill (a test holds the two together).
 * The rule (Kennady, December 1, 2026: "I want max 4 before a stop would occur. A level can go up to 5 without a stop. So a level with 6
 * would have 1 stop broken into 3/3"): a level of up to NO_STOPS_UP_TO lessons has no stops; a longer level is split into stops of at
 * most STOP_MAX lessons, as few as that allows, grouped by what the lessons teach.
 */
export const NO_STOPS_UP_TO = 5
export const STOP_MAX = 4
/** @deprecated kept for older imports: a level needs stops when it has more than NO_STOPS_UP_TO lessons. */
export const SECTION_OVER = NO_STOPS_UP_TO
export const LEVEL_SECTIONS: Record<string, { name: string; from: number }[]> = {
  CC1: [{ name: 'Numbers to 10', from: 1 }, { name: 'Count to 20', from: 5 }, { name: 'Teen numbers and counting to 100', from: 8 }],
  MD2: [{ name: 'Equal groups and sharing', from: 1 }, { name: 'Multiply, divide and solve', from: 4 }],
  MD3: [{ name: 'Multiply', from: 1 }, { name: 'Divide', from: 4 }],
  MD4: [{ name: 'Big numbers and decimal models', from: 1 }, { name: 'Multiply and divide decimals', from: 4 }],
  FR3: [{ name: 'What a fraction is', from: 1 }, { name: 'Groups and number lines', from: 5 }, { name: 'The same whole', from: 8 }, { name: 'Equivalent fractions', from: 10 }, { name: 'Compare', from: 13 }],
  FR4: [{ name: 'Mixed numbers', from: 1 }, { name: 'Same amount, different amount', from: 4 }, { name: 'Add fractions', from: 7 }, { name: 'Subtract fractions', from: 9 }, { name: 'Add and subtract mixed numbers', from: 12 }, { name: 'Without models', from: 16 }],
  FR5: [{ name: 'Cut one fraction', from: 1 }, { name: 'Cut both fractions', from: 3 }, { name: 'Add and subtract mixed numbers', from: 6 }, { name: 'Without models', from: 8 }, { name: 'Multiply a whole number and a fraction', from: 10 }, { name: 'Divide with unit fractions', from: 14 }, { name: 'Multiply and divide without models', from: 17 }],
  SA1: [{ name: 'Name shapes and solids', from: 1 }, { name: 'Describe, sort and make shapes', from: 4 }],
  LA1: [{ name: 'Lines and angles', from: 1 }, { name: 'Measure angles', from: 5 }],
}
/** A level's skills in their sections, in order. A level without sections comes back as one unnamed section. */
export function levelSections<T extends { order: number }>(category: string, level: number, skills: T[]): { name: string; skills: T[] }[] {
  const secs = LEVEL_SECTIONS[`${category}${level}`], sorted = [...skills].sort((a, b) => a.order - b.order)
  if (!secs) return [{ name: '', skills: sorted }]
  return secs.map((x, i) => ({ name: x.name, skills: sorted.filter(k => k.order >= x.from && (i === secs.length - 1 || k.order < secs[i + 1].from)) })).filter(x => x.skills.length > 0)
}
/** The section a skill is in, or '' when its level has none. */
export const sectionOf = (category: string, level: number, order: number): string => [...(LEVEL_SECTIONS[`${category}${level}`] ?? [])].reverse().find(x => order >= x.from)?.name ?? ''
/** The first built tool the skill lists, else ten frames. */
export const skillTool = (tools: string[]): ToolCode => (tools.find(isBuiltTool) as ToolCode | undefined) ?? 'TF'
/** A tool that can show numbers in this range (ten frames stop at 20, counters and cubes at 30). */
export function toolFor(tools: string[], hi: number): ToolCode {
  const ok = tools.filter(isBuiltTool).filter(t => (t === 'TF' ? hi <= 20 : t === 'CTR' || t === 'LC' ? hi <= 30 : t === 'UT' ? hi <= 100 : t !== 'US' && t !== 'FB' && t !== 'FS' && t !== 'FC' && t !== 'SOL' && t !== 'ED' && t !== 'WD' && t !== 'PS' && !isOrganizer({ tool: t }) && !isKitTool(t))) as ToolCode[]
  return ok[0] ?? (hi <= 20 ? 'TF' : hi <= 120 ? 'HB' : 'NL')
}
function spread(lo: number, hi: number, k: number, seed: number) {
  const out: number[] = [], span = Math.max(1, hi - lo + 1)
  for (let i = 0; out.length < k && i < k * 6; i++) { const v = lo + ((seed * 7 + i * 5 + i * i * 3) % span); if (!out.includes(v)) out.push(v) }
  while (out.length < k) out.push(Math.min(hi, lo + out.length))
  return out
}
const seedOf = (code: string) => [...code].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7)
let idn = 0
const nid = (p: string) => `${p}${(++idn).toString(36)}${Date.now().toString(36).slice(-3)}`
/** A question about a number shown with a tool, with three choices (the right one, one more, one less). */
export function draftItem(tool: ToolCode, n: number, position: number, source: Item['source']): Item {
  const prompt = tool === 'NL' ? 'What number is the marker on?' : tool === 'HB' ? 'Which number is hidden?' : tool === 'LC' ? 'How many cubes are in the train?' : tool === 'B10' ? 'What number does this show?' : tool === 'UT' ? 'How many tiles?' : tool === 'PVC' ? 'What number does the chart show?' : tool === 'US' ? 'How much is shaded?' : tool === 'FB' ? 'How many pieces are shaded?' : 'How many counters?'
  const near = tool === 'NL' && lineRange(n).step === 10 ? 10 : 1
  // Base-ten blocks: the wrong choices are the real mix-ups, tens and ones swapped (47 and 74) and one ten off.
  const swap = tool === 'B10' && n > 10 && n < 100 && n % 11 !== 0 ? (n % 10) * 10 + Math.floor(n / 10) : -1
  const others = swap >= 0 ? [swap, [n + 10, swap].includes(n - 10) || n - 10 < 1 ? n + 10 : position % 2 ? n + 10 : n - 10] : [n + near, Math.max(0, n - near) === n ? n + 2 * near : n - near]
  const answer = (position % 3) as 0 | 1 | 2, choices = others.map(String)
  choices.splice(answer, 0, String(n))
  return { id: nid('q'), prompt, scene: shownScene(tool, n), choices: choices as [string, string, string], answer, whyWrong: tool === 'B10' ? 'Count the tens first: 10, 20, 30. Then count on the ones.' : tool === 'HB' ? 'Each row is 10 more. Count along the row to the hidden square.' : tool === 'NL' ? 'Count the jumps from the start of the line.' : 'Count each one once. Touch it as you count.', source }
}
/** A question with a picture of a collection to count. */
export function pileItem(n: number, position: number, look: PileLook, layout: PileLayout, source: Item['source']): Item {
  const it = draftItem('CTR', n, position, source)
  return { ...it, prompt: `How many ${lookWord(look)}?`, scene: pileScene(n, { look, layout }), whyWrong: 'Count each one once. Move it or touch it as you count.' }
}
const SET_WAYS: PileWay[] = ['cup', 'tag', 'line', 'cup'], SET_LOOKS: PileLook[] = ['bear', 'star', 'button', 'cube', 'counter'], SET_LAYOUTS: PileLayout[] = ['scatter', 'line', 'circle', 'rows']
/** A different way to count each time: the way, the objects and how the pile sits all vary (Kennady: "a variety of ways to count"). */
export const setFor = (i: number, seed: number): ProblemSet => ({ way: SET_WAYS[(i + seed) % SET_WAYS.length], look: SET_LOOKS[(i + seed * 2) % SET_LOOKS.length], layout: SET_LAYOUTS[(i * 3 + seed) % SET_LAYOUTS.length] })
/** The moves that build n from empty, one caption each. */
export function draftMoves(tool: ToolCode, n: number): Move[] {
  const m = (act: MoveAct, value: number, caption: string): Move => ({ id: nid('m'), act, value, caption })
  if (tool === 'NL') { const r = lineRange(n), out = [m('say', 0, `Let's find ${n} on the number line.`)]; let at = r.min; out.push(m('jump', at, `Start at ${at}.`)); const step = n - r.min > 10 ? Math.max(r.step, 10) : r.step; while (at + step <= n && out.length < 24) { at += step; out.push(m('jump', at, `${at}.`)) } if (at !== n) out.push(m('jump', n, `${n}.`)); out.push(m('say', 0, `That's ${n}.`)); return out }
  if (tool === 'HB') { const out = [m('say', 0, `Let's find ${n} on the hundreds board.`)], row = Math.floor((n - 1) / 10) * 10 + 1; if (row > 1) out.push(m('mark', row, `Each row starts 10 more. This row starts at ${row}.`)); out.push(m('mark', n, `Count along the row to ${n}.`)); return out }
  if (tool === 'PVC') {
    const sc = pvcScene(n), out = [m('say', 0, `Let's write ${n.toLocaleString('en-US')} in the place value chart.`)]
    sc.digits.forEach((d, i) => { const place = sc.top - i; if (d > 0) out.push(m('add', d * 10 ** (place - sc.low), `${d} ${PLACE_NAMES[place][d === 1 ? 0 : 1]}`)) })
    out.push(m('say', 0, `${pvcExpanded(sc)} is ${n.toLocaleString('en-US')}.`)); return out
  }
  if (tool === 'B10') {
    const d = b10Of(n), out = [m('say', 0, `Let's show ${n} with tens and ones.`)]; let at = 0
    for (let i = 0; i < d.hundreds; i++) { at += 100; out.push(m('add', 100, `${at}. Ten tens make one hundred.`)) }
    for (let i = 0; i < d.tens; i++) { at += 10; out.push(m('add', 10, String(at))) }
    for (let i = 0; i < d.ones; i++) { at += 1; out.push(m('add', 1, String(at))) }
    out.push(m('say', 0, `${d.hundreds ? `${d.hundreds} hundred, ` : ''}${d.tens} ten${d.tens === 1 ? '' : 's'} and ${d.ones} one${d.ones === 1 ? '' : 's'} make ${n}. We write ${n}.`)); return out
  }
  if (tool === 'FB') { const k = Math.max(1, Math.min(16, Math.round(n))); return [m('say', 0, `Let’s build ${fracText(k, 4)} from pieces of 1/4.`), ...Array.from({ length: k }, (_, i) => m('add', 1, fracText(i + 1, 4))), m('say', 0, `${k} pieces of 1/4 make ${fracText(k, 4)}${k > 4 && k % 4 ? `, which is ${fracText(k, 4, true)}` : ''}.`)] }
  const out = [m('say', 0, `Let's show ${n}.`)]
  const unit = tool === 'LC' ? 'cube' : tool === 'UT' ? 'tile' : 'counter'
  if (n > 12) { out.push(m('add', 10, `Ten ${unit}s make 10.`)); for (let i = 11; i <= n; i++) out.push(m('add', 1, String(i))) }
  else for (let i = 1; i <= n; i++) out.push(m('add', 1, i === 10 && tool === 'TF' ? '10. One full ten frame!' : String(i)))
  out.push(m('say', 0, n > 10 && n < 20 ? `10 and ${n - 10} more make ${n}. We say ${word[n] ?? n}.` : `That's ${n}. The last number we say tells how many.`))
  return out
}
/** A question with a number answer and no picture: the right number, one more, one less. */
function numItem(prompt: string, n: number, position: number, whyWrong: string): Item {
  const others = [n + 1, n - 1 < 0 ? n + 2 : n - 1], answer = (position % 3) as 0 | 1 | 2, choices = others.map(String)
  choices.splice(answer, 0, String(n))
  return { id: nid('q'), prompt, scene: null, choices: choices as [string, string, string], answer, whyWrong, source: 'draft' }
}
const cmpItem = (a: number, b: number, ask: 'more' | 'less'): Item => ({ id: nid('q'), prompt: `Which is ${ask}: ${a} or ${b}?`, scene: null, choices: [String(a), String(b), 'They are the same'], answer: compareAnswer({ target: a, other: b, ask }), whyWrong: 'Look again. The number that comes later when you count is more.', source: 'draft' })
/** The numbers a skill's practice uses, by activity: `k` problems and the same facts as questions. */
function activitySet(skill: DraftSkill, act: Exclude<Activity, { kind: 'show' }>, k: number, seed: number): { problems: Problem[]; items: Item[] } {
  const r = skillRange(skill), problems: Problem[] = [], items: Item[] = []
  const P = (x: Omit<Problem, 'id'>) => problems.push({ id: nid('p'), ...x })
  if (act.kind === 'change') {
    const d = act.mode === 'tenMoreLess' ? 10 : 1
    const starts = act.mode === 'makeTen' ? spread(1, 9, k, seed) : spread(Math.max(r.lo, d), Math.max(r.lo + d, r.hi - d), k, seed)
    starts.forEach((a, i) => {
      if (act.mode === 'makeTen') { P({ kind: 'change', start: a, target: 10 }); items.push(numItem(`${a} and how many more make 10?`, 10 - a, i + seed, 'Fill the ten frame. Count the empty squares.')); return }
      const up = i % 2 === 0, t = up ? a + d : a - d
      P({ kind: 'change', start: a, target: t }); items.push(numItem(`What is ${d === 10 ? '10' : 'one'} ${up ? 'more' : 'less'} than ${a}?`, t, i + seed, d === 10 ? 'Ten more is one row down on the hundreds board.' : `One ${up ? 'more is the next number when you count' : 'less is the number just before'}.`))
    })
  } else if (act.kind === 'count') {
    // Forward, then back, three to five numbers at a time, inside the skill's range. The matching question leaves the next number blank.
    const lo = r.lo <= 1 ? 0 : r.lo
    for (let i = 0; i < k; i++) {
      const len = Math.min(3 + ((seed + i) % 3), Math.max(1, r.hi - lo)), a = lo + ((seed * 3 + i * 4) % Math.max(1, r.hi - lo - len + 1)), up = i % 2 === 0
      P({ kind: 'count', start: up ? a : a + len, target: up ? a + len : a })
      const said = Array.from({ length: 3 }, (_, j) => (up ? a + j : a + len - j)).filter(x => x >= 0)
      items.push(numItem(`Count ${up ? 'forward' : 'back'}: ${said.join(', ')}, __`, up ? a + 3 : Math.max(0, a + len - 3), i + seed, up ? 'Say the numbers in order. The next number is one more.' : 'Count back one at a time. The next number is one less.'))
    }
  } else if (act.kind === 'compare') {
    const gaps = [2, -3, 1, 4, -1, 0, 3, -2, 5]
    spread(r.lo + 3, Math.max(r.lo + 4, r.hi - 5), k, seed).forEach((a, i) => { const b = Math.max(0, a + gaps[i % gaps.length]), ask = i % 2 ? 'less' : 'more'; P({ kind: 'compare', target: a, other: b, ask }); items.push(cmpItem(a, b, ask)) })
  } else {
    const cross = /make a 10/i.test(skill.name), seen = new Set<string>()
    for (let i = 0; i < k; i++) {
      const minus = i % 2 === 1 && !cross
      let a = 1, b = 1
      for (let salt = 0; salt < 8; salt++) {
        const x = seed + i * 3 + salt * 5, y = seed + i * 2 + salt * 3
        if (cross) { a = 6 + (x % 4); b = Math.min(9, 11 - a + (y % 3)) }           // 8 + 5: sums that cross 10
        else if (r.hi <= 10) { if (minus) { a = 2 + (x % (r.hi - 1)); b = 1 + (y % (a - 1)) } else { a = 1 + (x % (r.hi - 1)); b = 1 + (y % (r.hi - a)) } }
        else if (minus) { b = 2 + (y % 8); a = b + 1 + (x % 9) }                     // 13 − 6: single-digit facts
        else { a = 2 + (x % 8); b = 2 + (y % 8) }
        if (!seen.has(`${a}${minus}${b}`)) break
      }
      seen.add(`${a}${minus}${b}`)
      const t = minus ? a - b : a + b
      P({ kind: 'fact', start: a, other: b, op: minus ? '-' : '+', target: t }); items.push(numItem(`${a} ${minus ? '−' : '+'} ${b} = ?`, t, i + seed, 'Show it with counters, then count how many you have.'))
    }
  }
  return { problems, items }
}
/** The worked example for an activity, played on the tool. */
function activityShowMe(tool: ToolCode, p: Problem): { start: Scene; moves: Move[] } {
  const m = (act: MoveAct, value: number, caption: string): Move => ({ id: nid('m'), act, value, caption })
  const a = p.start ?? p.target, b = p.other ?? 0, t = p.target, top = Math.max(a, b, t), unit = tool === 'LC' ? 'cubes' : tool === 'UT' ? 'tiles' : 'counters'
  const put = (n: number, caption: string) => tool === 'NL' ? m('jump', n, caption) : tool === 'HB' ? m('mark', n, caption) : m('add', n, caption)
  const start = tool === 'NL' ? { ...blankScene(tool, top) } : blankScene(tool, top)
  const pointTool = tool === 'NL' || tool === 'HB', moves: Move[] = []
  if (p.kind === 'count') {
    const lo = Math.min(a, t), hi = Math.max(a, t), fwd = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)
    moves.push(m('say', 0, `Let's count forward from ${lo} to ${hi}, then back again.`))
    fwd.forEach((n, i) => moves.push(pointTool ? put(n, i === 0 ? `Start at ${n}.` : String(n)) : i === 0 ? m('add', n, `Start with ${n} ${unit}.`) : m('add', 1, String(n))))
    moves.push(m('say', 0, `Now count back from ${hi}.`))
    fwd.slice(0, -1).reverse().forEach(n => moves.push(pointTool ? put(n, String(n)) : m('remove', 1, String(n))))
    moves.push(m('say', 0, `We counted forward: ${fwd.join(', ')}. Then back: ${[...fwd].reverse().join(', ')}.`))
    return { start, moves }
  }
  if (p.kind === 'change') {
    const d = t - a
    moves.push(m('say', 0, t === 10 && d > 1 ? `How many more does ${a} need to make 10?` : `Let's find ${Math.abs(d) === 10 ? '10' : 'one'} ${d > 0 ? 'more' : 'less'} than ${a}.`), put(a, pointTool ? `Start at ${a}.` : `Here are ${a} ${unit}.`))
    if (pointTool) moves.push(put(t, d > 0 ? `${Math.abs(d) === 10 ? 'Ten' : 'One'} more: ${t}.` : `${Math.abs(d) === 10 ? 'Ten' : 'One'} less: ${t}.`))
    else for (let i = 1; i <= Math.abs(d) && i <= 12; i++) moves.push(m(d > 0 ? 'add' : 'remove', 1, String(d > 0 ? a + i : a - i)))
    moves.push(m('say', 0, t === 10 && d > 1 ? `${a} and ${d} more make 10.` : `${Math.abs(d) === 10 ? 'Ten' : 'One'} ${d > 0 ? 'more' : 'less'} than ${a} is ${t}.`))
  } else if (p.kind === 'compare') {
    const lo = Math.min(t, b), hi = Math.max(t, b)
    moves.push(m('say', 0, `Which is more, ${t} or ${b}?`), put(lo, pointTool ? `Find ${lo}.` : `Here are ${lo} ${unit}.`))
    if (pointTool) moves.push(put(hi, `Now find ${hi}. It comes later.`))
    else for (let i = lo + 1; i <= hi && i <= lo + 12; i++) moves.push(m('add', 1, String(i)))
    moves.push(m('say', 0, hi === lo ? `${lo} and ${hi} are the same.` : `${hi} is more than ${lo}. ${lo} is less than ${hi}.`))
  } else {
    const minus = p.op === '-'
    moves.push(m('say', 0, `Let's work out ${a} ${minus ? '−' : '+'} ${b}.`), put(a, pointTool ? `Start at ${a}.` : `Start with ${a} ${unit}.`))
    if (pointTool) moves.push(put(t, minus ? `Count back ${b}: ${t}.` : `Count on ${b}: ${t}.`))
    else for (let i = 1; i <= b && i <= 12; i++) moves.push(m(minus ? 'remove' : 'add', 1, String(minus ? a - i : a + i)))
    moves.push(m('say', 0, `${a} ${minus ? '−' : '+'} ${b} = ${t}.`))
  }
  return { start, moves }
}
/** Three or four questions on a skill, in its own activity (used for the warm-up on the skill a lesson builds on, and for mastery). */
function skillItems(skill: DraftSkill, k: number, seed: number): Item[] {
  const recipe = skillRecipe(skill)
  if (recipe) return recipeItems(skill, recipe, k, seed)
  // A fraction skill whose own lesson is not planned yet still has to warm up the lesson after it: questions on equal parts.
  if (['FR', 'FN', 'FO', 'FM'].includes(skill.categoryCode)) { const bank = equalPartsItems(); return Array.from({ length: Math.min(k, bank.length) }, (_, i) => bank[(seed + i) % bank.length]) }
  const act = skillActivity(skill), r = skillRange(skill)
  if (act && act.kind !== 'show') return activitySet(skill, act, k, seed).items
  const tool = toolFor(skill.tools, r.hi)
  return spread(r.lo, r.hi, k, seed).map((n, i) => countsSets(skill) && tool === 'CTR' ? pileItem(n, i + seed, setFor(i, seed).look, setFor(i, seed).layout, 'draft') : draftItem(tool, n, i + seed, 'draft'))
}
/**
 * A skill about counting a set that is already there (Kennady, November 28, 2026, on CC1.2: "This lesson is supposed to be counting a set
 * of objects"). Its lesson has students count sets, not make them: the worked example moves a collection into a cup one at a time,
 * and most practice problems give a collection to count, a different way each time.
 */
export const countsSets = (s: Pick<DraftSkill, 'name'>) => /count a set|set of [\w\s]*objects/i.test(s.name)
/** The worked example for counting a set: the objects are already there, and each one moves into the cup as it is counted. */
function countSetMoves(n: number, look: PileLook): Move[] {
  const m = (act: MoveAct, value: number, caption: string): Move => ({ id: nid('m'), act, value, caption })
  return [m('say', 0, `How many ${lookWord(look)} are there? Move each one into the cup and count.`), ...Array.from({ length: n }, (_, i) => m('add', 1, String(i + 1))),
    m('say', 0, `The last number we said is ${n}. There ${n === 1 ? 'is' : 'are'} ${n} ${lookWord(look, n)}.`)]
}
/** The worked example for showing or counting `n` on a tool: where the tool starts and the moves. `sets`: the set is there to be counted. */
export function draftShowMe(tool: ToolCode, n: number, sets: boolean): { start: Scene; moves: Move[] } {
  return sets && tool === 'CTR' && n >= 1 && n <= 30 ? { start: pileScene(n, { way: 'cup', look: 'bear', layout: 'scatter', tally: true }), moves: countSetMoves(n, 'bear') } : { start: blankScene(tool, n), moves: draftMoves(tool, n) }
}
/**
 * The Kinder counting family (plan agreed with Kennady, November 28, 2026). Each kind of counting skill has its own lesson shape:
 * sequence = saying the count forward and back · tens = to 100 by ones and tens · sets = counting a collection ·
 * look = seeing how many without counting · numeral = number and amount, both ways · teenNames = hearing and reading the teens ·
 * tenAndMore = a teen number as 10 and some more.
 */
/**
 * Grade 1 counting (Counting & Cardinality Level 2; plan agreed with Kennady, November 28, 2026): sequence to 120 always crosses a decade
 * or 100 · skip = by 2s, 5s and 10s, on the board and with objects that come in groups · lookParts = quick look to 20, then "How did
 * you see it?" · numeral120 = numbers to 120 on base-ten blocks and on sticks and bundles, read, matched and heard.
 */
/**
 * Grade 2 counting (Counting & Cardinality Level 3; plan agreed with Kennady, November 30, 2026): numeral1200 = numbers to 1,200 on the
 * place value chart and on base-ten blocks, read, heard and matched to their words, with a zero in the middle as the trap · countOn = by
 * tens from any number and by hundreds, always across a hundred or 1,000, on a number line that shows the jumps.
 */
export type Recipe = 'sequence' | 'tens' | 'sets' | 'look' | 'numeral' | 'teenNames' | 'tenAndMore' | 'skip' | 'lookParts' | 'numeral120' | 'numeral1200' | 'countOn'
  // Grades 3 to 5 (Levels 4 to 6; built November 30, 2026 on the Grade 2 pattern so the whole path can be seen): bigNumbers = numbers to 100,000
  // and to a billion on the place value chart · countOnK = by thousands and ten thousands · decimals = tenths, hundredths and thousandths.
  | 'numeral100k' | 'numeralBillion' | 'countOnK' | 'decimals100' | 'decimals1000'
  // Fractions, Grades 3 and 4 (plan agreed with Kennady, November 30, 2026): see FRACTION_RECIPES.
  | FractionRecipe
export function skillRecipe(s: Pick<DraftSkill, 'name' | 'categoryCode'>): Recipe | null {
  const n = s.name.toLowerCase()
  // One Fractions climb (FR) since December 1, 2026. FN and FO are read too, for the minutes between a deploy and the map install.
  if (s.categoryCode === 'FR' || s.categoryCode === 'FN' || s.categoryCode === 'FO') {
    const more: FractionRecipe | null = /^more parts means smaller parts/.test(n) ? 'gParts' : /^bigger denominator/.test(n) ? 'fSize' : /^fraction of a group/.test(n) ? 'fGroup' : /split a different way/.test(n) ? 'fShapes'
      : /^compare fractions with the same denominator$/.test(n) ? 'cDen' : /^compare fractions with the same numerator$/.test(n) ? 'cNum' : /^mixed numbers: wholes and pieces/.test(n) ? 'mName' : /^change a mixed number to a fraction/.test(n) ? 'mToFrac'
      : /^add and subtract fractions without models: same/.test(n) ? 'nAdd' : /^add and subtract mixed numbers without models: same/.test(n) ? 'nMix' : /^add and subtract fractions without models: different/.test(n) ? 'nUnlike' : /^add and subtract mixed numbers without models: different/.test(n) ? 'nUnlikeMix' : null
    if (more) return more
    // Multiplying and dividing (Levels 5 and 6).
    const md: FractionRecipe | null = /^a fraction is a multiple of a unit fraction/.test(n) ? 'xUnit' : /^use unit fractions to multiply/.test(n) ? 'xUnitStep' : /^multiply a fraction by a whole number without models/.test(n) ? 'nMult' : /^multiply a fraction by a whole number$/.test(n) ? 'xWhole'
      : /^a fraction of a group$/.test(n) ? 'xGroup' : /^divide a whole number by a unit fraction$/.test(n) ? 'dHowMany' : /^divide a unit fraction by a whole number$/.test(n) ? 'dShare' : /^which division is it/.test(n) ? 'dWhich' : /^divide with unit fractions without models/.test(n) ? 'nDiv'
      : /^multiplying as scaling/.test(n) ? 'xScale' : /^a unit fraction of a unit fraction/.test(n) ? 'xUnitUnit' : /^multiply a fraction by a fraction$/.test(n) ? 'xFrac' : /^multiply fractions without models/.test(n) ? 'nFrac' : null
    if (md) return md
    // Levels 1 and 2 (in words), and the three Grade 3 lessons that complete the climb.
    const early: FractionRecipe | null = /^equal parts or not/.test(n) ? 'e1Equal' : /^halves: two fair shares/.test(n) ? 'e1Halves' : /^fourths: four fair shares/.test(n) ? 'e1Fourths' : /^halves and fourths: examples/.test(n) ? 'e1NonEx'
      : /^equal parts: halves, fourths and eighths/.test(n) ? 'e2Parts' : /^examples and non-examples: halves, fourths and eighths/.test(n) ? 'e2NonEx' : /^how many parts make one whole/.test(n) ? 'e2Whole' : /^count fractional parts past one whole/.test(n) ? 'e2Past'
      : /^show fractions with objects and strip/.test(n) ? 'g3Strip' : /^share objects among people/.test(n) ? 'g3Share' : /^fractions on a number line/.test(n) ? 'g3Line' : null
    if (early) return early
    return /^unit fractions/.test(n) ? 'fUnit' : /build a fraction from unit fractions/.test(n) ? 'fSum' : /same-sized wholes/.test(n) ? 'fWholes' : /^equivalent fractions (with models|on fraction strips)/.test(n) ? 'fEquiv' : /^equivalent fractions on fraction circles/.test(n) ? 'fEquivC' : /^equivalent fractions on a double number line/.test(n) ? 'fEquivN'
      : /^fractions past one whole|^change a fraction past one whole/.test(n) ? 'fPast' : /^break apart a fraction/.test(n) ? 'fBreak' : /^decide if two fractions are equivalent/.test(n) ? 'fDecide'
      : /^add fractions with same-sized pieces/.test(n) ? 'fAdd' : /^add fractions past one whole/.test(n) ? 'fAddPast' : /^subtract fractions with same-sized pieces/.test(n) ? 'fSub' : /^subtract a fraction from a whole/.test(n) ? 'fSubWhole' : /benchmarks/.test(n) ? 'fBench'
      : /^compare fractions with different numerators/.test(n) ? 'fCompare' : /^add fractions with different-sized pieces: cut one/.test(n) ? 'uAdd1' : /^subtract fractions with different-sized pieces: cut one/.test(n) ? 'uSub1'
      : /^add fractions with different-sized pieces: cut both/.test(n) ? 'uAdd2' : /^subtract fractions with different-sized pieces: cut both/.test(n) ? 'uSub2' : /^add fractions with different-sized pieces past/.test(n) ? 'uAddPast'
      : /^add mixed numbers with different-sized/.test(n) ? 'uMixAdd' : /^subtract mixed numbers with different-sized/.test(n) ? 'uMixSub'
      : /^add mixed numbers: wholes/.test(n) ? 'mAdd' : /^add mixed numbers when/.test(n) ? 'mAddWhole' : /^subtract mixed numbers: wholes/.test(n) ? 'mSub' : /^subtract mixed numbers by/.test(n) ? 'mSubWhole' : null
  }
  if (s.categoryCode !== 'CC') return null
  if (/by ones and tens/.test(n)) return 'tens'
  if (/skip count/.test(n)) return 'skip'
  if (/structured quantities/.test(n)) return 'lookParts'
  if (/read and write numbers to 120/.test(n)) return 'numeral120'
  if (/read, write and say numbers to 1,200/.test(n)) return 'numeral1200'
  if (/count on by 10s and 100s/.test(n)) return 'countOn'
  if (/numbers to 100,000/.test(n)) return 'numeral100k'
  if (/count on by 1,000s/.test(n)) return 'countOnK'
  if (/numbers to 1,000,000,000/.test(n)) return 'numeralBillion'
  if (/name tenths and hundredths/.test(n)) return 'decimals100'
  if (/decimals to thousandths/.test(n)) return 'decimals1000'
  if (/count forward|count back|forward and back/.test(n)) return 'sequence'
  if (countsSets(s)) return 'sets'
  if (/recogni[sz]e [\w\s]*instantly/.test(n)) return 'look'
  if (/say and read the teen/.test(n)) return 'teenNames'
  if (/10 and some more/.test(n)) return 'tenAndMore'
  if (/write and show numbers/.test(n)) return 'numeral'
  return null
}
/** A number the way students read it: 1,050. */
const written = (n: number) => n.toLocaleString('en-US')
/** A run of numbers in a sentence. Past 999 the numbers carry commas of their own, so arrows separate them. */
export const numberRun = (parts: Array<number | string>) => parts.map(x => (typeof x === 'number' ? written(x) : x)).join(parts.some(x => typeof x === 'number' && x > 999) ? ' → ' : ', ')
const choiceItem = (prompt: string, right: number, wrong: [number, number], whyWrong: string, more: Partial<Item> = {}): Item => {
  const nums = [right, ...wrong].sort((a, b) => a - b), answer = nums.indexOf(right) as 0 | 1 | 2
  return { id: nid('q'), prompt, scene: null, choices: nums.map(written) as [string, string, string], answer, whyWrong, source: 'draft', ...more }
}
/** A question the lesson says aloud: the student taps the number they hear, among the ones it is mixed up with. */
export function sayItem(n: number): Item {
  const c = hearChoices(n)
  return { id: nid('q'), prompt: 'Listen. Tap the number you hear.', scene: null, choices: c.map(written) as [string, string, string], answer: c.indexOf(n) as 0 | 1 | 2, whyWrong: 'Listen again. Say the number slowly to yourself.', source: 'draft', say: n }
}
/** A quick-look question: the picture shows for a moment and hides. */
export function lookItem(n: number, shown: LookShown, position: number): Item {
  const it = draftItem('CTR', n, position, 'draft')
  return { ...it, prompt: 'Quick look! How many did you see?', scene: lookScene(n, shown), whyWrong: 'Look again. Try to see the group all at once.', flash: true }
}
/** A sequence question with one number missing: "1, 2, __, 4, 5". */
function gapItem(start: number, step: number, gap: number, position: number): Item {
  const seq = Array.from({ length: 5 }, (_, i) => start + i * step), right = seq[gap], by = Math.abs(step)
  // The right number is the smallest, the middle or the largest choice in turn.
  const near = [[by, 2 * by], [-by, by], [-by, -2 * by]][position % 3].map(d => right + d), wrong = (near.some(x => x < 0) ? [right + by, right + 2 * by] : near) as [number, number]
  return choiceItem(`${numberRun(seq.map((n, i) => (i === gap ? '__' : n)))}. Which number is missing?`, right, wrong, by >= 100 ? `Count by ${BY_WORD[by]}: each number is ${by.toLocaleString('en-US')} ${step < 0 ? 'less' : 'more'}. Only the ${BY_WORD[by]} place and the places to its left change.` : step < 0 && by === 10 ? 'Count back by tens: each number is ten less.' : step < 0 ? 'Count back one at a time. Say each number.' : by === 10 ? 'Count by tens: each number is ten more.' : 'Say the numbers in order. Which one is missing?')
}
const TEENS = [15, 13, 12, 18, 16, 11, 14, 17, 19]
/** Grade 2: numbers to 1,200. Half of them have a zero in the middle or the end, which is where reading and writing them goes wrong. */
const TO_1200 = [347, 305, 460, 518, 1050, 729, 806, 1125, 290, 634, 1007, 973]
/** The number a student most often mixes `n` up with (305 with 350), kept to 1,200 so it can sit beside it in a match. */
const mixUp = (n: number): number => hearChoices(n).find(x => x !== n && x > 120 && x <= 1200) ?? (n + 10 <= 1200 ? n + 10 : n - 10)
/** Word form, both ways: the words for a number, or the number for its words. The wrong choices are the numbers it is mixed up with. */
export function wordItem(n: number, toWords: boolean): Item {
  const c = hearChoices(n), answer = c.indexOf(n) as 0 | 1 | 2
  return toWords
    ? { id: nid('q'), prompt: `How do you say ${written(n)}?`, scene: null, choices: c.map(numberWords) as [string, string, string], answer, whyWrong: decimalsOf(n) > 0 ? 'Read the digits after the point as a number, then name the last place: tenths, hundredths or thousandths.' : n > 9999 ? 'Read one period at a time: millions, thousands, then the ones. A zero means none of that place.' : 'Read each place: thousands, hundreds, tens, ones. A zero means none of that place.', source: 'draft' }
    : { id: nid('q'), prompt: `Which number is ${numberWords(n)}?`, scene: null, choices: c.map(written) as [string, string, string], answer, whyWrong: 'Say the words slowly. Give every place a digit, and a zero where there are none.', source: 'draft' }
}
/** A number to 1,200 with the same shape as `t` (its zeros stay where they are), for "more like it". */
function like1200(t: number, k: number): number {
  // Three-digit numbers move by whole hundreds; past 1,000 they move by tens inside their hundred. Nearest first, a different one for each k.
  const jump = t >= 1000 ? 10 : 100, lo = t >= 1000 ? 1001 : 121, hi = t >= 1000 ? 1200 : 999
  const near = Array.from({ length: 18 }, (_, i) => t + jump * (i % 2 ? -1 : 1) * (Math.floor(i / 2) + 1)).filter(x => x >= lo && x <= hi && (jump === 100 || Math.floor(x / 100) === Math.floor(t / 100)))
  return near.length ? near[(Math.max(1, k) - 1) % near.length] : t > lo ? t - 1 : t + 1
}
/** Grades 3 to 5: the numbers each skill works with. Zeros hold places in the whole numbers; the decimals mix tenths, hundredths and wholes. */
const POOLS: Partial<Record<Recipe, number[]>> = {
  numeral100k: [4073, 20508, 36040, 7009, 58300, 100000, 91006, 12450, 60017, 83902, 5600, 40710],
  numeralBillion: [3406000, 52070300, 708000000, 1000000000, 4050600, 610000020, 93000000, 2500400, 380007000, 76010005, 900400000, 15000308],
  decimals100: [0.3, 0.07, 0.45, 1.25, 0.6, 0.08, 2.6, 0.92, 0.5, 0.05, 3.4, 0.19],
  decimals1000: [0.125, 3.047, 0.008, 12.305, 0.63, 0.409, 2.506, 0.07, 5.002, 0.875, 0.31, 7.19],
}
/** The number a student most often mixes `n` up with, at any size. */
const mixUpAny = (n: number): number => hearChoices(n).find(x => x !== n) ?? n + 1
/**
 * Another number with the same shape as `t`, for "more like it": a decimal keeps its decimal places (0.07 becomes 0.08), a big number keeps
 * every digit but the first (20,508 becomes 30,508), and numbers to 1,200 follow like1200. Nearest first, a different one for each k.
 */
export function likeNumber(t: number, k: number): number {
  const pick = (near: number[], fallback: number) => (near.length ? near[(Math.max(1, k) - 1) % near.length] : fallback), steps = Array.from({ length: 18 }, (_, i) => (i % 2 ? -1 : 1) * (Math.floor(i / 2) + 1))
  const dp = decimalsOf(t)
  if (dp > 0) { const size = 10 ** dp, units = Math.round(t * size), whole = Math.floor(units / size); return pick(steps.map(j => units + j).filter(u => u > 0 && u % 10 !== 0 && Math.floor(u / size) === whole).map(u => u / size), (units + 1) / size) }
  if (t <= 1200) return like1200(t, k)
  const top = 10 ** (String(t).length - 1)
  // 100,000 and 1,000,000,000 are the top of their skills, so their neighbours are the round numbers just below (90,000, 80,000).
  return pick(steps.map(j => t + j * top).filter(x => x >= top && x < top * 10 && x <= capFor(t)), t - Math.max(1, k) * top / 10)
}
/** Grade 1: the objects that come in groups, two-digit numbers whose tens and ones can be swapped, and numbers past 100. */
const GROUP_LOOKS: PileLook[] = ['hand', 'shoes', 'nickel', 'dime', 'tally', 'bundle'], TWO_DIGIT = [34, 47, 62, 58, 29, 86, 73, 93, 46, 38], BIG = [113, 106, 120, 104, 117]
const swapDigits = (n: number) => (n % 10) * 10 + Math.floor(n / 10)
/** A decade for a count to cross: every third one is 100, where Grade 1 students slip most. */
const crossing = (x: number) => (x % 3 === 1 ? 100 : [30, 40, 50, 60, 70, 80, 90, 110][x % 8])
// ---- The fraction lessons (plan agreed with Kennady, November 30, 2026). ----
/**
 * Grade 3 (Fraction Foundations Level 3): unit fractions · a fraction is a sum of unit fractions · same-sized wholes · equivalent fractions
 * on bars and number lines. Grade 4 (Fraction Foundations Level 4, then Fraction Addition & Subtraction Level 1): past one whole, breaking
 * a fraction apart, deciding if two fractions are equivalent, then adding and subtracting fractions (five lessons) and mixed numbers
 * (four). Her strategies run through all of them: a fraction is a sum of unit fractions; decompose to add and subtract ("5/4 is the same
 * as 4/4 + 1/4 which is 1 1/4"); and the "say why" sentences ("I need same-sized wholes to add fractions because…", "I need same-sized
 * pieces to add fractions because…"), which students finish by tapping, hear in Show Me, and meet again in the mastery check.
 * Each lesson is written out here, not made from a number range: the numbers are chosen so each problem shows one idea.
 */
export const FRACTION_RECIPES = ['fUnit', 'fSum', 'fWholes', 'fEquiv', 'fPast', 'fBreak', 'fDecide', 'fAdd', 'fAddPast', 'fSub', 'fSubWhole', 'fBench', 'mAdd', 'mAddWhole', 'mSub', 'mSubWhole',
  // Different-sized pieces (plan agreed with Kennady, November 30, 2026): comparing (Grade 4), then Grade 5 adding and subtracting. Every
  // lesson starts by cutting until the pieces match; students never hear "common denominator". Piece sizes stay within twelfths.
  'fCompare', 'uAdd1', 'uSub1', 'uAdd2', 'uSub2', 'uAddPast', 'uMixAdd', 'uMixSub',
  // One Fractions climb (plan agreed with Kennady, December 1, 2026, from her list): gParts = more parts, smaller parts, in words (Grade 2) ·
  // fSize = bigger denominator, smaller pieces · fGroup = fraction of a group, on counters · fShapes = the same whole split a different
  // way, on fraction squares · cDen, cNum = comparing with the same denominator, then the same numerator · mName = mixed numbers ·
  // mToFrac = a mixed number as a fraction · nAdd, nMix (Grade 4) and nUnlike, nUnlikeMix (Grade 5) = adding and subtracting without
  // models: the bars come back only after a miss.
  'gParts', 'fSize', 'fGroup', 'fShapes', 'cDen', 'cNum', 'mName', 'mToFrac', 'nAdd', 'nMix', 'nUnlike', 'nUnlikeMix',
  // Equivalent fractions has its own section (Kennady, December 1, 2026), one lesson to a model: fEquiv on fraction strips, fEquivC on
  // fraction circles, fEquivN on a double number line. Circles are also the Build it yourself tool of the lessons that name, compare and add.
  'fEquivC', 'fEquivN',
  // Multiplying and dividing (plan agreed with Kennady, December 1, 2026, from her list). Level 5: xUnit = a fraction is a multiple of a
  // unit fraction · xUnitStep = use that to multiply a fraction by a whole number · xWhole = multiply a fraction by a whole number ·
  // xGroup = a fraction of a group · dHowMany, dShare, dWhich = dividing with unit fractions · nMult, nDiv = without models.
  // Level 6 ("It's okay to build up to 6th grade"): xScale = multiplying as scaling · xUnitUnit, xFrac = a fraction times a fraction on
  // the area model · nFrac = without models.
  'xUnit', 'xUnitStep', 'xWhole', 'xGroup', 'dHowMany', 'dShare', 'dWhich', 'nMult', 'nDiv', 'xScale', 'xUnitUnit', 'xFrac', 'nFrac',
  // Levels 1 and 2 (plan agreed with Kennady, December 1, 2026), all in words: e1Equal = equal parts or not · e1Halves, e1Fourths = fair
  // shares · e1NonEx, e2NonEx = examples and non-examples · e2Parts = halves, fourths and eighths · e2Whole = how many parts make one
  // whole · e2Past = counting parts past one whole. And the last three Grade 3 lessons: g3Strip, g3Share, g3Line.
  'e1Equal', 'e1Halves', 'e1Fourths', 'e1NonEx', 'e2Parts', 'e2NonEx', 'e2Whole', 'e2Past', 'g3Strip', 'g3Share', 'g3Line'] as const
/** The lessons that name fractions in words only (Texas grades 1 and 2: "using words"). Their pieces carry no number labels, and every question can be heard. */
export const WORDS_RECIPES: readonly FractionRecipe[] = ['gParts', 'e1Equal', 'e1Halves', 'e1Fourths', 'e1NonEx', 'e2Parts', 'e2NonEx', 'e2Whole', 'e2Past']
const plainScene = <T extends Scene | null | undefined>(sc: T): T => (sc && (sc.tool === 'FB' || sc.tool === 'FC') ? { ...sc, plain: true } : sc)
export type FractionRecipe = typeof FRACTION_RECIPES[number]
const isFractionRecipe = (r: Recipe): r is FractionRecipe => (FRACTION_RECIPES as readonly string[]).includes(r)
/** The two sentences she asked for, and the endings students choose between. */
const WHY_WHOLES = 'Finish the sentence. I need same-sized wholes to add fractions because…', WHY_PIECES = 'Finish the sentence. I need same-sized pieces to add fractions because…'
const WHOLES_END: [string, string, string] = ['1/4 of a small whole and 1/4 of a big whole are not the same amount', 'big wholes cannot be cut into pieces', 'fractions can never be added']
const PIECES_END: [string, string, string] = ['I can only count pieces together when they are the same size', 'the bottom numbers have to be added too', 'small pieces do not count']
/** A question with three written choices. The right one is listed first here and moved to place `pos`. */
function fq(pos: number, prompt: string, right: string, wrongA: string, wrongB: string, whyWrong: string, scene: Scene | null = null): Item {
  const choices = [wrongA, wrongB]; choices.splice(pos % 3, 0, right)
  return { id: nid('q'), prompt, scene, choices: choices as [string, string, string], answer: (pos % 3) as 0 | 1 | 2, whyWrong, source: 'draft' }
}
/** Squares and circles for the early lessons: n parts shaded; U = cut into parts that are NOT equal; `first` = a first shape beside it. */
const sqE = (n: number, den: number, way: FSWay = 'cols', first?: FSRef): Scene => fsScene(n, den, way, first ? { ref: first } : {})
const sqU = (n: number, den: number, way: FSWay = 'cols', first?: FSRef): Scene => ({ ...fsScene(n, den, way, first ? { ref: first } : {}), uneven: true })
const sqFirst = (den: number, way: FSWay, uneven: boolean, n = 0): FSRef => ({ ...fsRef(n, den, way), ...(uneven ? { uneven: true } : {}) })
const ciE = (n: number, den: number, first?: FCRef): Scene => fcScene(n, den, first ? { ref: first } : {})
const ciU = (n: number, den: number, first?: FCRef): Scene => ({ ...fcScene(n, den, first ? { ref: first } : {}), uneven: true })
/** A number line from 0 to 1 cut into `den` pieces, with the marker on `at` pieces and only the ends labelled. */
const fLine = (den: number, at: number | null): Scene => ({ tool: 'NL', min: 0, max: den, step: 1, at, orient: 'h', den, labels: 'ends' })
/** A double number line for equivalent fractions: the top line is cut into `den` pieces, the bottom into `d2` with a dot on n/d2. */
const dLine = (den: number, d2: number, n: number, at: number | null, labelled = false): Scene => ({ tool: 'NL', min: 0, max: den, step: 1, at, orient: 'h', den, labels: labelled ? 'all' : 'ends', second: { min: 0, max: d2, den: d2, own: true, at: n } })
/** Two bars to compare: the top one is `ref`. */
const twoBars = (n: number, den: number, ref: FBRef, size?: number) => fbScene(n, den, { ref, ...(size ? { size } : {}) })
/** Fractions on bars of their own, with no answer bar: two fractions to compare. */
const twoRows = (rows: FBRow[], more: FBMore = {}) => fbScene(0, 1, { bare: true, rows, ...more })
/** Six questions on each fraction skill: its own mastery check takes the first four, and the next lesson's warm-up draws from all six. */
function fractionBank(recipe: FractionRecipe): Item[] {
  const bank = bankOf(recipe)
  return WORDS_RECIPES.includes(recipe) ? bank.map(it => ({ ...it, scene: plainScene(it.scene) })) : bank
}
function bankOf(recipe: FractionRecipe): Item[] {
  const count = 'Count the equal pieces in one whole for the bottom number. Count the shaded pieces for the top number.'
  const same = 'Fractions are only the same amount when the wholes are the same size.', keep = 'The pieces stay the same size, so the bottom number does not change. Count the pieces.'
  const whole = 'A full bar of pieces is 1 whole. Trade it, then name what is left.', wp = 'Work with the wholes first. Then work with the pieces.'
  const unlike = 'The pieces are not the same size. Cut until they match. Then count the pieces.'
  const moreParts = 'More equal parts means smaller parts. Fewer equal parts means bigger parts.', size = 'A bigger bottom number means the whole is cut into more pieces, so each piece is smaller.'
  const group = 'The bottom number is how many are in the whole group. The top number is how many are red.', grp = (count: number, red: number): Scene => ({ tool: 'CTR', count, red })
  const shape = 'Each square is the same-sized whole, cut into the same number of equal parts. So each part is the same amount.'
  const sameDen = 'The pieces are the same size, so count the pieces. More pieces is more.', sameNum = 'The top numbers are the same, so look at the size of the pieces. A smaller bottom number means bigger pieces.'
  const samePoint = 'Fractions at the same point on the number line are the same amount.'
  const eqParts = 'Equal parts are the same size. Fair shares are equal parts.', halfIs = 'Halves are 2 equal parts of one whole. One of them is one half.', fourthIs = 'Fourths are 4 equal parts of one whole. One of them is one fourth.'
  const mustEq = 'Count the parts, and check that they are the same size.', names3 = '2 equal parts are halves. 4 equal parts are fourths. 8 equal parts are eighths.'
  const makeWhole = 'It takes 2 halves, 4 fourths or 8 eighths to make one whole.', pastWhole = 'Count every part. When a whole is full, keep counting on the next one.'
  const shareOut = 'Cut each one into a piece for every person. Each person gets one piece from each.', onLine = 'Count the equal pieces from 0 to 1 for the bottom number. Count the jumps from 0 for the top number.'
  const mulKeep = 'Multiply the whole number by the top number. The pieces stay the same size.', ofG = 'The bottom number tells how many equal groups. The top number tells how many groups to take.'
  const howMany = 'Each whole has that many pieces. Count the pieces in all the wholes.', share = 'Sharing a piece cuts it into smaller pieces. Count how many of the new pieces fill the whole.'
  const scale = 'Less than 1 makes it smaller. Exactly 1 keeps it the same. More than 1 makes it bigger.', area = 'Cut the square one way for one fraction and the other way for the other. Count the parts shaded twice, and all the parts.'
  const topsBottoms = 'Multiply the top numbers for the parts you have. Multiply the bottom numbers for the parts in the whole.', grpC = (count: number, red: number, groups: number): Scene => ({ tool: 'CTR', count, red, groups })
  const mix = 'Count the whole bars first. Then name the pieces that are left.', rename = 'The pieces are not the same size. Write both fractions with the same bottom number first.'
  switch (recipe) {
    case 'fUnit': return [
      fq(0, 'What fraction of the bar is shaded?', '1/3', '1/2', '3/3', count, fbScene(1, 3)),
      fq(1, 'A bar is cut into 8 equal pieces. One piece is shaded. What fraction is shaded?', '1/8', '8/8', '1/7', count),
      fq(2, 'In 1/6, what does the 6 tell you?', 'The whole is cut into 6 equal pieces', '6 pieces are shaded', 'There are 6 wholes', 'The bottom number tells how many equal pieces make the whole.'),
      fq(0, 'What fraction of the bar is shaded?', '1/4', '1/3', '4/4', count, fbScene(1, 4)),
      fq(1, 'Which is one of 2 equal pieces?', '1/2', '1/4', '2/2', 'One of 2 equal pieces is one half.'),
      fq(2, 'What fraction of the bar is shaded?', '1/6', '1/5', '6/6', count, fbScene(1, 6))]
    case 'fSum': return [
      fq(1, '3/8 = 1/8 + 1/8 + __', '1/8', '3/8', '1/3', 'Each piece is 1/8. Three pieces make 3/8.', fbScene(3, 8)),
      fq(2, 'How many 1/6 pieces make this fraction?', '5', '6', '1', 'Count the shaded pieces. Each one is 1/6.', fbScene(5, 6)),
      fq(0, 'Which shows 4/6 as a sum of unit fractions?', '1/6 + 1/6 + 1/6 + 1/6', '4/6 + 4/6', '1/4 + 1/4 + 1/4 + 1/4', 'The top number counts the pieces. Four pieces of 1/6 make 4/6.'),
      fq(1, 'What fraction of the bar is shaded?', '2/3', '1/3', '3/2', count, fbScene(2, 3)),
      fq(2, '1/4 + 1/4 + 1/4 = __', '3/4', '3/12', '1/4', 'Three pieces of 1/4 are 3/4. The pieces are still fourths.'),
      fq(0, 'How many 1/8 pieces make 7/8?', '7', '8', '1', 'The top number counts the pieces.')]
    case 'fWholes': return [
      fq(0, 'Both bars show 1/2. Are the shaded parts the same amount?', 'No. The wholes are not the same size.', 'Yes. 1/2 is always the same amount.', 'No. One of them is not 1/2.', same, twoBars(1, 2, { den: 2, n: 1, size: 55 })),
      fq(1, WHY_WHOLES, WHOLES_END[0], WHOLES_END[1], WHOLES_END[2], same),
      fq(2, 'Ana ate 1/2 of a small pizza. Ben ate 1/2 of a large pizza. Who ate more?', 'Ben', 'Ana', 'They ate the same amount', 'Half of a bigger whole is more.'),
      fq(0, 'These two wholes are the same size. Are the shaded parts the same amount?', 'Yes. Both are 1/4 of the same-sized whole.', 'No. The top one is more.', 'No. The bottom one is more.', same, twoBars(1, 4, { den: 4, n: 1 })),
      fq(1, 'Both bars show 1/4. Which shaded part is more?', 'The bottom one. Its whole is bigger.', 'The top one', 'They are the same amount', same, twoBars(1, 4, { den: 4, n: 1, size: 60 })),
      fq(2, 'When can you compare two fractions by looking at their numbers?', 'When they are parts of same-sized wholes', 'Always', 'Only when both are 1/2', same)]
    case 'fEquiv': return [
      fq(0, 'The top bar shows 1/2. Which fraction of the bottom bar is the same amount?', '3/6', '1/6', '2/6', 'Shade sixths until the bars line up.', twoBars(0, 6, { den: 2, n: 1 })),
      fq(1, 'The top bar shows 2/4. Which fraction of the bottom bar is the same amount?', '1/2', '2/2', '1/4', 'Shade halves until the bars line up.', twoBars(0, 2, { den: 4, n: 2 })),
      fq(2, 'Which fraction is equivalent to 3/4?', '6/8', '3/8', '4/3', 'Cut each fourth in two. 3 pieces become 6, and 4 pieces become 8.'),
      fq(0, 'Two fractions are equivalent when…', 'they are the same amount of the same-sized whole', 'they have the same top number', 'they have the same bottom number', same),
      fq(1, 'The top bar shows 1/3. Which fraction of the bottom bar is the same amount?', '2/6', '1/6', '3/6', 'Shade sixths until the bars line up.', twoBars(0, 6, { den: 3, n: 1 })),
      fq(2, 'Which fraction is equivalent to 1/2?', '4/8', '1/8', '2/8', 'Half of 8 pieces is 4 pieces.')]
    case 'fPast': return [
      fq(1, '5/4 is the same as 4/4 + 1/4, which is…', '1 1/4', '5 1/4', '1 4/5', whole),
      fq(2, 'What mixed number do the bars show?', '1 3/4', '3/4', '7 1/4', 'Count the whole bars first. Then name the pieces.', fbScene(7, 4, { joined: 1 })),
      fq(0, 'Which is the same as 1 2/3?', '5/3', '3/3', '2/3', '1 whole is 3/3. Then 2/3 more makes 5/3.'),
      fq(1, '8/8 is the same as…', '1 whole', '8 wholes', '1/8', 'When every piece of the bar is shaded, it is 1 whole.'),
      fq(2, '7/6 = 6/6 + __', '1/6', '7/6', '1/7', '6/6 make 1 whole. One more piece is 1/6.'),
      fq(0, 'How many 1/3 pieces make 1 1/3?', '4', '3', '2', '1 whole is 3 pieces of 1/3. Then 1 more.')]
    case 'fBreak': return [
      fq(0, 'Which is another way to break apart 5/8?', '1/8 + 4/8', '5/8 + 5/8', '2/8 + 2/8', 'The parts must add back to 5/8.'),
      fq(1, '3/6 + __ = 5/6', '2/6', '8/6', '2/12', 'Count on from 3 pieces to 5 pieces. The pieces are still sixths.'),
      fq(2, '4/5 = 1/5 + __', '3/5', '4/5', '5/5', 'The parts must add back to 4/5.'),
      fq(0, 'Which sum do the two colors show?', '2/8 + 4/8', '2/8 + 6/8', '2/6 + 4/6', 'Each color is one part. Count the pieces of each color.', fbScene(2, 8, { b: 4 })),
      fq(1, 'Which two parts make 7/10?', '3/10 + 4/10', '3/10 + 3/10', '7/10 + 1/10', 'The parts must add back to 7/10.'),
      fq(2, '6/5 = 5/5 + __', '1/5', '6/5', '1/6', '5/5 make 1 whole. One more piece is 1/5.')]
    case 'fDecide': return [
      fq(0, 'Are 2/4 and 4/8 equivalent?', 'Yes. They are the same amount.', 'No. 4/8 is more.', 'No. 2/4 is more.', 'Line up the ends on same-sized wholes.', twoBars(4, 8, { den: 4, n: 2 })),
      fq(1, 'Which fraction is equivalent to 2/3?', '4/6', '2/6', '3/2', 'Cut each third in two. 2 pieces become 4, and 3 pieces become 6.'),
      fq(2, 'Are 3/4 and 5/8 equivalent?', 'No. 3/4 is more.', 'Yes. They are the same amount.', 'No. 5/8 is more.', '3/4 is the same as 6/8. 6/8 is more than 5/8.', twoBars(5, 8, { den: 4, n: 3 })),
      fq(0, 'Which pair is equivalent?', '1/2 and 5/10', '1/2 and 1/4', '2/3 and 2/6', 'Equivalent fractions are the same amount of the same-sized whole.'),
      fq(1, 'Are 1/3 and 2/6 equivalent?', 'Yes. They are the same amount.', 'No. 2/6 is more.', 'No. 1/3 is more.', 'Line up the ends on same-sized wholes.', twoBars(2, 6, { den: 3, n: 1 })),
      fq(2, 'Which fraction is equivalent to 2/5?', '4/10', '2/10', '5/2', 'Cut each fifth in two. 2 pieces become 4, and 5 pieces become 10.')]
    case 'fAdd': return [
      fq(1, '2/6 + 3/6 = ?', '5/6', '5/12', '6/6', keep),
      fq(2, 'Which sum do the two colors show?', '3/8 + 2/8 = 5/8', '3/8 + 2/8 = 5/16', '3/5 + 2/5 = 5/5', keep, fbScene(3, 8, { b: 2 })),
      fq(0, '1/4 + 2/4 = ?', '3/4', '3/8', '2/4', keep),
      fq(1, 'When you add 3/10 + 4/10, why does the 10 stay the same?', 'The pieces are still tenths.', '10 is too big to add.', 'You always keep the bigger number.', keep),
      fq(2, WHY_PIECES, PIECES_END[0], PIECES_END[1], PIECES_END[2], keep),
      fq(0, '2/5 + 2/5 = ?', '4/5', '4/10', '2/5', keep)]
    case 'fAddPast': return [
      fq(0, '3/4 + 2/4 = ?', '1 1/4', '5/8', '1 3/4', whole),
      fq(1, '5/6 + 4/6 = 9/6. What is 9/6 as a mixed number?', '1 3/6', '9 1/6', '3 1/6', whole),
      fq(2, '2/3 + 2/3 = ?', '1 1/3', '4/6', '2 2/3', whole),
      fq(0, '7/8 + 3/8 = ?', '1 2/8', '10/16', '1 3/8', whole),
      fq(1, '5/4 is the same as…', '4/4 + 1/4', '5/4 + 1/4', '1/4 + 1/4', whole),
      fq(2, '4/5 + 3/5 = ?', '1 2/5', '7/10', '1 3/5', whole)]
    case 'fSub': return [
      fq(1, '5/8 − 2/8 = ?', '3/8', '7/8', '3/16', keep),
      fq(2, 'Which subtraction do the bars show?', '5/6 − 2/6 = 3/6', '5/6 + 2/6 = 7/6', '3/6 − 2/6 = 1/6', 'The crossed-out pieces were taken away. Count the pieces that are left.', fbScene(5, 6, { out: 2 })),
      fq(0, '7/10 − 3/10 = ?', '4/10', '10/10', '4/20', keep),
      fq(1, 'When you subtract 5/8 − 2/8, why does the 8 stay the same?', 'The pieces are still eighths.', '8 is too big to subtract.', 'The 8 is taken away too.', keep),
      fq(2, '3/4 − 1/4 = ?', '2/4', '4/4', '2/8', keep),
      fq(0, '4/5 − 3/5 = ?', '1/5', '7/5', '1/10', keep)]
    case 'fSubWhole': return [
      fq(0, '1 − 3/8 = ?', '5/8', '3/8', '4/8', 'Cut the whole into eighths: 1 is 8/8. Then take 3/8 away.'),
      fq(1, 'To subtract 2/5 from 1, change 1 to…', '5/5', '1/5', '2/5', '1 whole is the same as 5/5.'),
      fq(2, '1 − 1/6 = ?', '5/6', '1/6', '6/6', '1 is 6/6. Take 1/6 away.'),
      fq(0, '2 − 1/4 = ?', '1 3/4', '1 1/4', '3/4', 'Cut one whole into fourths: 2 is 1 whole and 4/4. Take 1/4 away.'),
      fq(1, '1 is the same as…', '4/4', '1/4', '4/1', 'When every piece of the bar is shaded, it is 1 whole.'),
      fq(2, '1 − 2/3 = ?', '1/3', '2/3', '3/3', '1 is 3/3. Take 2/3 away.')]
    case 'fBench': return [
      fq(1, 'Which benchmark is 3/8 closest to?', '1/2', '0', '1', '4/8 is 1/2. 3/8 is right beside it.', fLine(8, 3)),
      fq(2, '5/8 + 2/8. Is the sum closest to 0, 1/2 or 1?', '1', '1/2', '0', '5/8 is a little more than 1/2. Adding 2/8 takes it close to 1.', fLine(8, 7)),
      fq(0, 'Mia says 1/4 + 2/4 = 3/8. Is that reasonable?', 'No. 2/4 is already 1/2, so the sum is more than 1/2.', 'Yes. 1 + 2 = 3 and 4 + 4 = 8.', 'No. The sum must be less than 1/4.', '3/8 is less than 1/2. A sum cannot be less than one of its parts.'),
      fq(1, 'Which benchmark is 5/6 closest to?', '1', '1/2', '0', '6/6 is 1. 5/6 is right beside it.', fLine(6, 5)),
      fq(2, 'Which benchmark is 1/8 closest to?', '0', '1/2', '1', '1/8 is one small jump from 0.', fLine(8, 1)),
      fq(0, 'Sam says 7/8 − 4/8 = 3/8. Is that reasonable?', 'Yes. 7/8 is close to 1, and 1 − 1/2 is about 1/2.', 'No. The answer must be more than 1.', 'No. The answer must be 0.', '4/8 is 1/2. Taking 1/2 from almost 1 leaves about 1/2.')]
    case 'mAdd': return [
      fq(0, '1 2/4 + 1 1/4 = ?', '2 3/4', '2 3/8', '3 3/4', wp),
      fq(1, '2 1/5 + 1 3/5 = ?', '3 4/5', '3 4/10', '2 4/5', wp),
      fq(2, 'To add mixed numbers, add the wholes together. Then add…', 'the pieces together', 'the wholes again', 'the top and bottom numbers', wp),
      fq(0, 'Which sum do the bars show?', '1 1/3 + 1 1/3 = 2 2/3', '1 1/3 + 1 1/3 = 2 2/6', '1/3 + 1/3 = 2/3', wp, fbGrouped(4, 4, 3)),
      fq(1, '1 2/6 + 1 3/6 = ?', '2 5/6', '2 5/12', '1 5/6', wp),
      fq(2, '2 3/8 + 1 4/8 = ?', '3 7/8', '3 7/16', '2 7/8', wp)]
    case 'mAddWhole': return [
      fq(1, '1 3/4 + 1 2/4 = ?', '3 1/4', '2 1/4', '3 3/4', 'The pieces make 5/4. 5/4 is the same as 4/4 + 1/4, which is 1 1/4.'),
      fq(2, '2 2/3 + 1 2/3 = ?', '4 1/3', '3 1/3', '3 2/3', 'The pieces make 4/3, which is 1 1/3. That is 1 more whole.'),
      fq(0, 'The pieces add up to 11/8. 11/8 is the same as…', '1 3/8', '11 1/8', '1 1/8', '8/8 make 1 whole. 3/8 are left.'),
      fq(1, '1 4/5 + 1 4/5 = ?', '3 3/5', '2 3/5', '2 8/10', 'The pieces make 8/5, which is 1 3/5. That is 1 more whole.'),
      fq(2, 'When the pieces add up to 5/4, I…', 'trade 4/4 for 1 more whole and keep 1/4', 'leave it as 5/4', 'throw the extra piece away', whole),
      fq(0, '1 5/6 + 1 5/6 = ?', '3 4/6', '2 4/6', '2 10/12', 'The pieces make 10/6, which is 1 4/6. That is 1 more whole.')]
    case 'mSub': return [
      fq(0, '2 3/4 − 1 1/4 = ?', '1 2/4', '1 4/4', '3 2/4', wp),
      fq(1, '3 4/5 − 2 1/5 = ?', '1 3/5', '1 5/5', '5 3/5', wp),
      fq(2, 'To subtract 2 3/4 − 1 1/4, I take away…', 'wholes from the wholes and pieces from the pieces', 'only the wholes', 'the bottom numbers', wp),
      fq(0, 'Which subtraction do the bars show?', '2 3/4 − 1 1/4 = 1 2/4', '2 3/4 + 1 1/4 = 4', '1 3/4 − 1/4 = 1 2/4', 'The crossed-out whole and piece were taken away.', fbScene(11, 4, { joined: 2, out: 1, outW: 1 })),
      fq(1, '2 2/3 − 2/3 = ?', '2', '2 4/3', '1 2/3', wp),
      fq(2, '2 7/8 − 1 2/8 = ?', '1 5/8', '1 9/8', '3 5/8', wp)]
    case 'mSubWhole': return [
      fq(1, '2 1/4 − 3/4 = ?', '1 2/4', '2 2/4', '1 1/4', 'There are not enough fourths. Cut 1 whole into 4/4: now there are 1 whole and 5/4.'),
      fq(2, 'To subtract 2 1/4 − 3/4, first change 2 1/4 to…', '1 whole and 5/4', '2 wholes and 5/4', '1 whole and 1/4', 'Cut 1 whole into 4/4 and put them with the 1/4.'),
      fq(0, '2 1/3 − 2/3 = ?', '1 2/3', '2 1/3', '1 1/3', 'Cut 1 whole into 3/3: now there are 1 whole and 4/3.'),
      fq(1, '2 − 1 1/4 = ?', '3/4', '1 1/4', '1 3/4', 'Take away 1 whole. Then cut the other whole into 4/4 and take 1/4 away.'),
      fq(2, 'I cut a whole into pieces when…', 'there are not enough pieces to take away', 'I am adding', 'there are no wholes left', 'Cutting a whole gives more pieces of the same size.'),
      fq(0, '3 1/5 − 1 3/5 = ?', '1 3/5', '2 3/5', '2 2/5', 'Cut 1 whole into 5/5: now there are 2 wholes and 6/5.')]
    case 'fCompare': return [
      fq(0, 'Which symbol makes this true? 2/3 __ 3/4', '<', '>', '=', 'Cut both into twelfths: 8/12 and 9/12.', twoRows([{ n: 2, den: 3 }, { n: 3, den: 4 }])),
      fq(1, 'Which is more, 1/2 or 3/8?', '1/2', '3/8', 'They are equal', 'Cut the half into eighths: 4/8 is more than 3/8.'),
      fq(2, 'To compare 2/3 and 5/6, cut the thirds into…', 'sixths', 'halves', 'fifths', 'Thirds can be cut into sixths. Then both fractions are sixths.'),
      fq(0, 'Which symbol makes this true? 3/4 __ 6/8', '=', '>', '<', 'Cut the fourths into eighths: 6/8 and 6/8.'),
      fq(1, 'Which is less, 2/5 or 1/2?', '2/5', '1/2', 'They are equal', 'Cut both into tenths: 4/10 is less than 5/10.'),
      fq(2, 'Which is more, 5/6 or 3/4?', '5/6', '3/4', 'They are equal', 'Cut both into twelfths: 10/12 is more than 9/12.')]
    case 'uAdd1': return [
      fq(1, '1/2 + 1/4 = ?', '3/4', '2/6', '2/4', unlike),
      fq(2, 'To add 1/3 + 1/6, first cut the third into…', 'sixths', 'halves', 'ninths', 'A third can be cut into 2 sixths. Then both fractions are sixths.'),
      fq(0, '1/2 + 3/8 = ?', '7/8', '4/10', '4/8', unlike),
      fq(1, '1/2 is the same as how many fourths?', '2/4', '1/4', '4/2', 'Cut the half in two. It becomes 2 pieces, and each piece is 1/4.'),
      fq(2, WHY_PIECES, PIECES_END[0], PIECES_END[1], PIECES_END[2], unlike),
      fq(0, '2/5 + 3/10 = ?', '7/10', '5/15', '5/10', unlike)]
    case 'uSub1': return [
      fq(0, '5/6 − 1/3 = ?', '3/6', '4/3', '4/6', unlike),
      fq(1, '3/4 − 1/2 = ?', '1/4', '2/2', '2/4', unlike),
      fq(2, 'To subtract 7/8 − 1/4, first change 1/4 to…', '2/8', '1/8', '4/8', 'Cut the fourth in two. It becomes 2 pieces, and each piece is 1/8.'),
      fq(0, '1/2 − 1/6 = ?', '2/6', '1/4', '1/6', unlike),
      fq(1, '9/10 − 2/5 = ?', '5/10', '7/5', '7/10', unlike),
      fq(2, 'Why is 3/4 − 1/2 not 2/2?', 'The pieces are not the same size, so the top numbers cannot be subtracted yet.', 'The answer should be 2/4.', 'Fourths cannot be subtracted.', unlike)]
    case 'uAdd2': return [
      fq(1, '1/2 + 1/3 = ?', '5/6', '2/5', '2/6', unlike),
      fq(2, 'Halves and thirds can both be cut into…', 'sixths', 'fifths', 'fourths', 'A half is 3 sixths. A third is 2 sixths.'),
      fq(0, '1/4 + 1/6 = ?', '5/12', '2/10', '2/12', unlike),
      fq(1, 'Fourths and sixths can both be cut into…', 'twelfths', 'tenths', 'eighths', 'A fourth is 3 twelfths. A sixth is 2 twelfths.'),
      fq(2, '1/3 + 1/4 = ?', '7/12', '2/7', '2/12', unlike),
      fq(0, 'Why is 1/2 + 1/3 not 2/5?', 'The pieces are not the same size, so they cannot be counted together yet.', 'The answer should be 2/6.', 'Halves cannot be added to thirds.', unlike)]
    case 'uSub2': return [
      fq(0, '1/2 − 1/3 = ?', '1/6', '1/1', '2/6', unlike),
      fq(1, '3/4 − 2/3 = ?', '1/12', '1/1', '1/7', unlike),
      fq(2, 'To subtract 3/4 − 1/6, cut both into…', 'twelfths', 'tenths', 'eighths', 'A fourth is 3 twelfths. A sixth is 2 twelfths.'),
      fq(0, '2/3 − 1/2 = ?', '1/6', '1/1', '1/5', unlike),
      fq(1, '4/5 − 1/2 = ?', '3/10', '3/3', '3/7', unlike),
      fq(2, 'Thirds and fourths can both be cut into…', 'twelfths', 'sevenths', 'eighths', 'A third is 4 twelfths. A fourth is 3 twelfths.')]
    case 'uAddPast': return [
      fq(1, '3/4 + 1/2 = ?', '1 1/4', '4/6', '1 3/4', '3/4 + 2/4 = 5/4. 5/4 is the same as 4/4 + 1/4, which is 1 1/4.'),
      fq(2, '5/6 + 1/2 = ?', '1 2/6', '6/8', '1 1/6', '5/6 + 3/6 = 8/6. 6/6 make 1 whole, and 2/6 are left.'),
      fq(0, '1/2 + 2/3 = 7/6. What is 7/6 as a mixed number?', '1 1/6', '7 1/6', '1 6/7', whole),
      fq(1, '3/4 + 5/8 = ?', '1 3/8', '8/12', '1 5/8', '6/8 + 5/8 = 11/8. 8/8 make 1 whole, and 3/8 are left.'),
      fq(2, 'To add 3/4 + 1/2, change 1/2 to…', '2/4', '1/4', '3/4', 'Cut the half in two. It becomes 2 pieces, and each piece is 1/4.'),
      fq(0, '2/3 + 5/6 = ?', '1 3/6', '7/9', '1 1/6', '4/6 + 5/6 = 9/6. 6/6 make 1 whole, and 3/6 are left.')]
    case 'uMixAdd': return [
      fq(0, '1 1/2 + 1 1/4 = ?', '2 3/4', '2 2/6', '2 1/4', '1 1/2 is 1 2/4. Then add wholes with wholes and pieces with pieces.'),
      fq(1, '2 1/4 + 1 1/2 = ?', '3 3/4', '3 2/6', '3 1/4', '1 1/2 is 1 2/4. Then add wholes with wholes and pieces with pieces.'),
      fq(2, 'To add 1 1/3 + 1 1/6, change 1 1/3 to…', '1 2/6', '1 1/6', '2 1/6', 'Cut the third in two. The whole stays a whole.'),
      fq(0, '1 1/2 + 1 2/3 = ?', '3 1/6', '2 3/5', '2 1/6', '1 3/6 + 1 4/6 is 2 wholes and 7/6. 7/6 is 1 more whole and 1/6.'),
      fq(1, '1 3/4 + 1 1/2 = ?', '3 1/4', '2 4/6', '2 1/4', '1 3/4 + 1 2/4 is 2 wholes and 5/4. 5/4 is 1 more whole and 1/4.'),
      fq(2, 'When I add mixed numbers with different-sized pieces, I…', 'make the pieces the same size, then add wholes and pieces', 'add the top numbers and the bottom numbers', 'only add the wholes', wp)]
    case 'uMixSub': return [
      fq(1, '2 1/4 − 1/2 = ?', '1 3/4', '2 1/2', '1 1/4', '1/2 is 2/4. There is only 1/4, so cut 1 whole into 4/4 first.'),
      fq(2, '2 1/2 − 1 1/4 = ?', '1 1/4', '1 1/2', '1 3/4', '2 1/2 is 2 2/4. Then take wholes from wholes and pieces from pieces.'),
      fq(0, 'To subtract 2 1/4 − 1/2, change 1/2 to…', '2/4', '1/4', '4/2', 'Cut the half in two. It becomes 2 pieces, and each piece is 1/4.'),
      fq(1, '3 1/3 − 1 1/6 = ?', '2 1/6', '2 1/3', '1 1/6', '3 1/3 is 3 2/6. Then take wholes from wholes and pieces from pieces.'),
      fq(2, '2 1/6 − 1/2 = ?', '1 4/6', '2 1/4', '1 2/6', '1/2 is 3/6. There is only 1/6, so cut 1 whole into 6/6 first.'),
      fq(0, '2 1/4 − 2/4: there are not enough fourths. So I…', 'cut 1 whole into 4/4', 'take away only 1/4', 'add 2/4 instead', 'Cutting a whole gives more pieces of the same size.')]
    case 'e1Equal': return [
      fq(0, 'Are these equal parts?', 'No. The parts are not the same size.', 'Yes. The parts are equal.', 'There is only one part.', eqParts, sqU(0, 2, 'cols')),
      fq(1, 'Are these equal parts?', 'Yes. The parts are the same size.', 'No. One part is bigger.', 'There is only one part.', eqParts, sqE(0, 4, 'grid')),
      fq(2, 'Fair shares are parts that are…', 'the same size', 'the same color', 'small', eqParts),
      fq(0, 'Which square is cut into equal parts?', 'The second square', 'The first square', 'Both squares', eqParts, sqE(0, 2, 'cols', sqFirst(2, 'cols', true))),
      fq(1, 'Are these equal parts?', 'No. The parts are not the same size.', 'Yes. The parts are equal.', 'There are no parts.', eqParts, ciU(0, 4)),
      fq(2, '2 friends share a cookie fairly. The 2 parts must be…', 'the same size', 'different sizes', 'round', eqParts)]
    case 'e1Halves': return [
      fq(0, 'What is the shaded part called?', 'one half', 'one fourth', 'one whole', halfIs, sqE(1, 2, 'cols')),
      fq(1, 'How many halves make one whole?', '2', '1', '4', halfIs),
      fq(2, 'Halves are…', '2 equal parts of one whole', '2 parts of any size', '4 equal parts', halfIs),
      fq(0, 'What is the shaded part called?', 'one half', 'one fourth', 'two halves', halfIs, ciE(1, 2)),
      fq(1, 'A sandwich is cut into 2 equal parts. Each part is…', 'one half', 'one fourth', 'one whole', halfIs),
      fq(2, 'How many equal parts are in a whole cut into halves?', '2', '3', '4', halfIs)]
    case 'e1Fourths': return [
      fq(0, 'What is the shaded part called?', 'one fourth', 'one half', 'one whole', fourthIs, ciE(1, 4)),
      fq(1, 'How many fourths make one whole?', '4', '2', '1', fourthIs),
      fq(2, 'Fourths are…', '4 equal parts of one whole', '4 parts of any size', '2 equal parts', fourthIs),
      fq(0, 'What is the shaded part called?', 'one fourth', 'one half', 'four fourths', fourthIs, sqE(1, 4, 'grid')),
      fq(1, 'A pizza is cut into 4 equal parts. Each part is…', 'one fourth', 'one half', 'one whole', fourthIs),
      fq(2, 'How many parts are shaded?', 'two fourths', 'two halves', 'one fourth', fourthIs, sqE(2, 4, 'cols'))]
    case 'e1NonEx': return [
      fq(0, 'Does this show fourths?', 'No. The 4 parts are not equal.', 'Yes. There are 4 parts.', 'No. There are 2 parts.', mustEq, sqU(0, 4, 'cols')),
      fq(1, 'Does this show halves?', 'Yes. The 2 parts are equal.', 'No. They are triangles.', 'No. There are 4 parts.', mustEq, sqE(0, 2, 'diag')),
      fq(2, 'To be halves, the 2 parts must be…', 'equal', 'colored', 'squares', mustEq),
      fq(0, 'Does this show halves?', 'No. The 2 parts are not equal.', 'Yes. There are 2 parts.', 'No. There are 4 parts.', mustEq, ciU(0, 2)),
      fq(1, 'Does this show fourths?', 'Yes. The 4 parts are equal.', 'No. They are not squares.', 'No. There are 2 parts.', mustEq, ciE(0, 4)),
      fq(2, 'Which square shows fourths?', 'The second square', 'The first square', 'Neither square', mustEq, sqE(0, 4, 'grid', sqFirst(4, 'cols', true)))]
    case 'e2Parts': return [
      fq(0, 'What are 8 equal parts called?', 'eighths', 'fourths', 'halves', names3, sqE(0, 8, 'grid')),
      fq(1, 'What is the shaded part called?', 'one eighth', 'one fourth', 'one half', names3, ciE(1, 8)),
      fq(2, 'What are 4 equal parts called?', 'fourths', 'eighths', 'halves', names3),
      fq(0, 'How many parts are shaded?', 'three fourths', 'three eighths', 'one fourth', names3, sqE(3, 4, 'cols')),
      fq(1, 'What is the shaded part called?', 'one half', 'one fourth', 'one eighth', names3, fbScene(1, 2)),
      fq(2, 'A pie is cut into 8 equal parts. Each part is…', 'one eighth', 'one fourth', 'one half', names3)]
    case 'e2NonEx': return [
      fq(0, 'Does this show eighths?', 'No. The 8 parts are not equal.', 'Yes. There are 8 parts.', 'No. There are 4 parts.', mustEq, ciU(0, 8)),
      fq(1, 'Does this show eighths?', 'Yes. The 8 parts are equal.', 'No. They are too small.', 'No. There are 4 parts.', mustEq, sqE(0, 8, 'grid')),
      fq(2, 'To be eighths, the 8 parts must be…', 'equal', 'colored', 'triangles', mustEq),
      fq(0, 'Does this show fourths?', 'No. The 4 parts are not equal.', 'Yes. There are 4 parts.', 'No. There are 8 parts.', mustEq, sqU(0, 4, 'rows')),
      fq(1, 'Does this show halves?', 'Yes. The 2 parts are equal.', 'No. They are not circles.', 'No. There are 8 parts.', mustEq, sqE(0, 2, 'rows')),
      fq(2, 'Which circle shows eighths?', 'The second circle', 'The first circle', 'Neither circle', mustEq, ciE(0, 8, { den: 8, n: 0, uneven: true }))]
    case 'e2Whole': return [
      fq(0, 'How many fourths make one whole?', '4', '2', '8', makeWhole, fbScene(4, 4)),
      fq(1, 'How many eighths make one whole?', '8', '4', '2', makeWhole),
      fq(2, 'Two halves is the same as…', 'one whole', 'one half', 'two wholes', makeWhole, ciE(2, 2)),
      fq(0, '3 fourths are shaded. How many more fourths make one whole?', '1', '3', '4', makeWhole, ciE(3, 4)),
      fq(1, 'How many halves make one whole?', '2', '4', '8', makeWhole),
      fq(2, 'Eight eighths is the same as…', 'one whole', 'one eighth', 'eight wholes', makeWhole)]
    case 'e2Past': return [
      fq(0, 'How many fourths are shaded?', 'five fourths', 'four fourths', 'one fourth', pastWhole, fbScene(5, 4)),
      fq(1, 'Five fourths is…', 'one whole and one fourth', 'five wholes', 'less than one whole', pastWhole),
      fq(2, 'How many halves are shaded?', 'three halves', 'two halves', 'one half', pastWhole, ciE(3, 2)),
      fq(0, 'Four fourths and one more fourth is…', 'five fourths', 'four fourths', 'one fourth', pastWhole),
      fq(1, 'Three halves is one whole and…', 'one half', 'three halves', 'two halves', pastWhole),
      fq(2, 'How many fourths are shaded?', 'six fourths', 'four fourths', 'two fourths', pastWhole, ciE(6, 4))]
    case 'g3Strip': return [
      fq(0, 'What fraction of the strip is shaded?', '4/6', '2/6', '6/4', count, fbScene(4, 6)),
      fq(1, 'What fraction of the group is red?', '3/4', '1/4', '4/3', group, grp(4, 3)),
      fq(2, 'A strip is cut into 8 equal parts. 5 are shaded. What fraction is shaded?', '5/8', '3/8', '8/5', count),
      fq(0, 'What fraction of the strip is shaded?', '2/3', '1/3', '3/2', count, fbScene(2, 3)),
      fq(1, 'What fraction of the group is red?', '2/6', '4/6', '6/2', group, grp(6, 2)),
      fq(2, 'In 3/4, what does the 4 tell you?', 'The whole has 4 equal parts', '4 parts are shaded', 'There are 4 wholes', count)]
    case 'g3Share': return [
      fq(0, '3 brownies are shared equally by 4 friends. How much does each friend get?', '3/4 of a brownie', '4/3 of a brownie', '3 brownies', shareOut),
      fq(1, '2 pizzas are shared equally by 4 friends. How much does each friend get?', '2/4 of a pizza', '4/2 of a pizza', '2 pizzas', shareOut),
      fq(2, '1 apple is shared equally by 2 friends. How much does each friend get?', '1/2 of an apple', '2 apples', '1/4 of an apple', shareOut),
      fq(0, '2 sandwiches are shared equally by 3 friends. How much does each friend get?', '2/3 of a sandwich', '3/2 of a sandwich', '2 sandwiches', shareOut),
      fq(1, '4 friends share 1 pizza equally. Each friend gets…', '1/4 of the pizza', '4 pizzas', '1/2 of the pizza', shareOut),
      fq(2, '5 pies are shared equally by 8 people. How much does each person get?', '5/8 of a pie', '8/5 of a pie', '5 pies', shareOut)]
    case 'g3Line': return [
      fq(0, 'What fraction is the marker on?', '3/4', '1/4', '4/3', onLine, fLine(4, 3)),
      fq(1, 'What fraction is the marker on?', '1/2', '2/2', '1/4', onLine, fLine(2, 1)),
      fq(2, 'A number line from 0 to 1 is cut into 8 equal pieces. How big is each jump?', '1/8', '1/2', '8', onLine),
      fq(0, 'What fraction is the marker on?', '5/8', '3/8', '8/5', onLine, fLine(8, 5)),
      fq(1, 'What fraction is the marker on?', '2/6', '4/6', '6/2', onLine, fLine(6, 2)),
      fq(2, 'On a number line, the top number tells…', 'how many jumps from 0', 'how many pieces in all', 'where the line ends', onLine)]
    case 'xUnit': return [
      fq(0, '3/4 = __ × 1/4', '3', '4', '1', 'The top number tells how many pieces of size 1/4.', fbScene(3, 4)),
      fq(1, '5 × 1/8 = ?', '5/8', '5/40', '1/8', '5 pieces of size 1/8 are 5/8.'),
      fq(2, 'Which is the same as 2/3?', '2 × 1/3', '3 × 1/2', '2 × 3', '2/3 is 2 pieces of size 1/3.'),
      fq(0, '5/6 = __ × 1/6', '5', '6', '1', 'The top number tells how many pieces of size 1/6.'),
      fq(1, '4 × 1/5 = ?', '4/5', '4/20', '1/5', '4 pieces of size 1/5 are 4/5.'),
      fq(2, '7/8 is 7 pieces of what size?', '1/8', '1/7', '7/8', 'The bottom number names the size of each piece.')]
    case 'xUnitStep': return [
      fq(0, '3 × 2/5 = __ × 1/5', '6', '5', '3', '3 groups of 2 pieces is 6 pieces of size 1/5.'),
      fq(1, '2 × 3/8 = ?', '6/8', '6/16', '5/8', '2 groups of 3 pieces is 6 pieces. The pieces are still eighths.'),
      fq(2, '3 × 2/5 = 6/5. What is 6/5 as a mixed number?', '1 1/5', '6 1/5', '1 5/6', whole),
      fq(0, '4 × 2/6 = __ × 1/6', '8', '6', '2', '4 groups of 2 pieces is 8 pieces of size 1/6.'),
      fq(1, '2 × 2/3 = ?', '4/3', '4/6', '2/3', '2 groups of 2 pieces is 4 pieces. The pieces are still thirds.'),
      fq(2, '3 × 3/4 is how many pieces of size 1/4?', '9', '7', '12', '3 groups of 3 pieces is 9 pieces.')]
    case 'xWhole': return [
      fq(0, '4 × 2/3 = ?', '8/3', '8/12', '6/3', mulKeep),
      fq(1, '3 × 3/4 = ?', '2 1/4', '3 3/4', '9/12', '3 × 3 = 9 pieces of size 1/4. 9/4 is 2 wholes and 1/4.'),
      fq(2, 'In 5 × 2/3 = 10/3, why does the bottom number stay 3?', 'The pieces are still thirds', '3 cannot be multiplied', '5 is bigger than 3', mulKeep),
      fq(0, '2 × 4/5 = ?', '8/5', '8/10', '6/5', mulKeep),
      fq(1, '5 × 2/3 = ?', '3 1/3', '5 2/3', '10/15', '5 × 2 = 10 pieces of size 1/3. 10/3 is 3 wholes and 1/3.'),
      fq(2, 'Each jump on a number line is 2/5. Where are you after 3 jumps?', '6/5', '5/5', '6/15', '3 jumps of 2/5 is 6/5.')]
    case 'xGroup': return [
      fq(0, 'What is 1/4 of 8?', '2', '4', '32', ofG, grpC(8, 2, 4)),
      fq(1, 'What is 3/4 of 8?', '6', '2', '24', ofG, grpC(8, 6, 4)),
      fq(2, 'To find 2/3 of 6, first split 6 into…', '3 equal groups', '2 equal groups', '6 equal groups', ofG),
      fq(0, 'What is 1/2 of 10?', '5', '2', '20', ofG),
      fq(1, 'What is 2/3 of 6?', '4', '2', '12', ofG, grpC(6, 4, 3)),
      fq(2, 'What is 3/5 of 10?', '6', '2', '30', ofG)]
    case 'dHowMany': return [
      fq(0, 'How many thirds are in 2?', '6', '3', '5', howMany, fbScene(6, 3)),
      fq(1, '3 ÷ 1/2 = ?', '6', '3/2', '1/6', howMany),
      fq(2, '2 ÷ 1/4 asks…', 'how many fourths are in 2', 'what is half of 4', 'how to share 1/4 between 2', 'Dividing by a unit fraction asks how many of those pieces fit.'),
      fq(0, '4 ÷ 1/2 = ?', '8', '2', '1/8', howMany),
      fq(1, '2 ÷ 1/5 = ?', '10', '2/5', '1/10', howMany),
      fq(2, '3 ÷ 1/3 = 9. Which multiplication checks it?', '9 × 1/3 = 3', '3 × 3 = 6', '9 × 3 = 27', 'Multiply the answer by the unit fraction. You get back the whole number.')]
    case 'dShare': return [
      fq(0, '1/3 ÷ 2 = ?', '1/6', '2/3', '1/5', share, fsScene(1, 3, 'cols', { cross: { den: 2, n: 1 } })),
      fq(1, '1/2 ÷ 2 = ?', '1/4', '1', '2/2', share),
      fq(2, '1/4 ÷ 2 means…', 'share one fourth equally between 2', 'how many fourths are in 2', 'add 1/4 two times', 'A unit fraction divided by a whole number is shared into that many equal parts.'),
      fq(0, '1/2 ÷ 3 = ?', '1/6', '3/2', '1/5', share),
      fq(1, '1/4 ÷ 3 = ?', '1/12', '3/4', '1/7', share),
      fq(2, '1/3 ÷ 2 = 1/6. Which multiplication checks it?', '2 × 1/6 = 2/6', '2 × 3 = 6', '1/3 × 1/6 = 1/18', 'Multiply the answer by the whole number. You get back the amount you started with.')]
    case 'dWhich': return [
      fq(0, 'A rope is 4 feet long. It is cut into pieces that are each 1/2 foot. How many pieces?', '8', '2', '1/8', 'How many halves are in 4? Each whole has 2 halves.'),
      fq(1, '1/2 of a cake is shared equally by 4 people. How much of the whole cake does each get?', '1/8', '8', '2', 'Sharing one half 4 ways cuts it into eighths of the whole.'),
      fq(2, 'Which problem asks how many 1/3s are in 5?', '5 ÷ 1/3', '1/3 ÷ 5', '5 × 1/3', 'Counting how many unit pieces fit is a whole number divided by a unit fraction.'),
      fq(0, 'Which answer is less than 1?', '1/4 ÷ 2', '2 ÷ 1/4', 'They are both more than 1', 'Sharing a small piece makes smaller pieces.'),
      fq(1, '6 ÷ 1/2 = ?', '12', '3', '1/12', 'Each whole has 2 halves. 6 wholes have 12 halves.'),
      fq(2, '1/3 ÷ 4 = ?', '1/12', '12', '4/3', 'Sharing one third 4 ways cuts it into twelfths of the whole.')]
    case 'nMult': return [
      fq(0, '3 × 2/5 = ?', '6/5', '6/15', '5/5', mulKeep),
      fq(1, '4 × 3/8 = ?', '12/8', '12/32', '7/8', mulKeep),
      fq(2, '5 × 2/3 = 10/3. What is 10/3 as a mixed number?', '3 1/3', '10 1/3', '1 3/10', whole),
      fq(0, 'What is 3/4 of 12?', '9', '3', '36', ofG),
      fq(1, '2 × 5/6 = ?', '10/6', '10/12', '7/6', mulKeep),
      fq(2, '6 × 1/4 = ?', '6/4', '6/24', '1/24', mulKeep)]
    case 'nDiv': return [
      fq(0, '3 ÷ 1/4 = ?', '12', '3/4', '1/12', howMany),
      fq(1, '1/4 ÷ 3 = ?', '1/12', '12', '3/4', share),
      fq(2, '5 ÷ 1/2 = ?', '10', '5/2', '1/10', howMany),
      fq(0, '1/2 ÷ 5 = ?', '1/10', '10', '5/2', share),
      fq(1, '2 ÷ 1/6 = ?', '12', '2/6', '1/12', howMany),
      fq(2, '1/3 ÷ 4 = ?', '1/12', '12', '4/3', share)]
    case 'xScale': return [
      fq(0, 'Without working it out: 8 × 3/4 is…', 'less than 8', 'more than 8', 'equal to 8', scale),
      fq(1, 'Without working it out: 8 × 1 1/2 is…', 'more than 8', 'less than 8', 'equal to 8', scale),
      fq(2, 'Without working it out: 8 × 4/4 is…', 'equal to 8', 'less than 8', 'more than 8', scale),
      fq(0, 'Multiplying a number by 2/3 makes it smaller because…', '2/3 is less than 1, so I take only part of it', 'multiplying always makes numbers smaller', '2 and 3 are small numbers', scale),
      fq(1, 'Which is less than 15?', '15 × 2/5', '15 × 5/5', '15 × 1 2/5', scale),
      fq(2, 'Which is more than 15?', '15 × 1 1/3', '15 × 1/3', '15 × 3/3', scale)]
    case 'xUnitUnit': return [
      fq(0, '1/2 × 1/3 = ?', '1/6', '2/5', '1/5', area, fsScene(1, 3, 'cols', { cross: { den: 2, n: 1 } })),
      fq(1, '1/2 × 1/4 = ?', '1/8', '2/6', '1/6', area),
      fq(2, '1/2 of 1/3 is…', 'smaller than 1/3', 'bigger than 1/3', 'the same as 1/3', 'A part of a part is smaller than what you started with.'),
      fq(0, '1/3 × 1/4 = ?', '1/12', '2/7', '1/7', area),
      fq(1, '1/2 × 1/5 = ?', '1/10', '2/7', '1/7', area),
      fq(2, 'A square is cut into 3 columns and then 2 rows. How many equal parts?', '6', '5', '3', 'Rows times columns: 2 × 3 = 6.')]
    case 'xFrac': return [
      fq(0, '2/3 × 3/4 = ?', '6/12', '5/7', '6/7', area, fsScene(3, 4, 'cols', { cross: { den: 3, n: 2 } })),
      fq(1, '1/2 × 3/4 = ?', '3/8', '4/6', '3/6', area),
      fq(2, 'In 2/3 × 3/4, what does 3 × 4 = 12 tell you?', 'How many equal parts the whole has', 'How many parts are shaded twice', 'How many wholes there are', area),
      fq(0, '2/3 × 1/2 = ?', '2/6', '3/5', '2/5', area),
      fq(1, '3/4 × 1/2 = ?', '3/8', '4/6', '3/6', area),
      fq(2, '1/3 × 3/4 = ?', '3/12', '4/7', '3/7', area)]
    case 'nFrac': return [
      fq(0, '1/2 × 3/5 = ?', '3/10', '4/7', '3/7', topsBottoms),
      fq(1, '2/3 × 1/4 = ?', '2/12', '3/7', '2/7', topsBottoms),
      fq(2, '1/2 × 3/5 is…', 'less than 3/5', 'more than 3/5', 'equal to 3/5', 'Taking half of an amount gives less than the amount.'),
      fq(0, '1/2 × 5/6 = ?', '5/12', '6/8', '5/8', topsBottoms),
      fq(1, '3/4 × 1/3 = ?', '3/12', '4/7', '3/7', topsBottoms),
      fq(2, '1/3 × 1/4 = ?', '1/12', '2/7', '1/7', topsBottoms)]
    case 'fEquivC': return [
      fq(0, 'The first circle shows 1/2. Which fraction of the second circle is the same amount?', '3/6', '1/6', '2/6', 'Shade sixths until the same part of the circle is covered.', fcScene(0, 6, { ref: { den: 2, n: 1 } })),
      fq(1, 'Are 1/3 and 2/6 equivalent?', 'Yes. They cover the same amount of the circle.', 'No. 2/6 is more, because 2 is more than 1.', 'No. 1/3 is more, because thirds are bigger.', same, fcScene(2, 6, { ref: { den: 3, n: 1 } })),
      fq(2, 'Which fraction is equivalent to 3/4?', '6/8', '3/8', '4/3', 'Cut each fourth in two. 3 pieces become 6, and 4 pieces become 8.'),
      fq(0, 'Two fractions are equivalent when…', 'they are the same amount of the same-sized whole', 'they have the same top number', 'they have the same bottom number', same),
      fq(1, 'The first circle shows 1/4. Which fraction of the second circle is the same amount?', '2/8', '1/8', '4/8', 'Shade eighths until the same part of the circle is covered.', fcScene(0, 8, { ref: { den: 4, n: 1 } })),
      fq(2, 'Which fraction is equivalent to 1/2?', '4/8', '1/8', '2/8', 'Half of 8 pieces is 4 pieces.')]
    case 'fEquivN': return [
      fq(0, 'The dot on the bottom line is on 1/2. Which fraction on the top line is the same point?', '2/4', '1/4', '3/4', samePoint, dLine(4, 2, 1, null, true)),
      fq(1, 'The marker is on 2/4. Which fraction names the same point?', '1/2', '1/4', '2/2', samePoint, fLine(4, 2)),
      fq(2, 'The dot on the bottom line is on 1/3. Which fraction on the top line is the same point?', '2/6', '1/6', '3/6', samePoint, dLine(6, 3, 1, null, true)),
      fq(0, 'Two fractions are equivalent when…', 'they are the same point on the number line', 'they have the same top number', 'they have the same bottom number', samePoint),
      fq(1, 'The dot on the bottom line is on 3/4. Which fraction on the top line is the same point?', '6/8', '3/8', '4/8', samePoint, dLine(8, 4, 3, null, true)),
      fq(2, 'On a line cut into eighths, which mark is the same point as 1/2?', '4/8', '2/8', '1/8', 'Half of 8 jumps is 4 jumps.')]
    case 'gParts': return [
      fq(0, 'One bar is cut into 2 equal parts. A same-sized bar is cut into 4 equal parts. Which parts are bigger?', 'The parts of the bar cut into 2', 'The parts of the bar cut into 4', 'They are the same size', moreParts),
      fq(1, 'Which is bigger: one fourth or one eighth of the same bar?', 'One fourth', 'One eighth', 'They are the same size', moreParts, twoBars(1, 8, { den: 4, n: 1 })),
      fq(2, 'A bar is cut into more equal parts. What happens to each part?', 'It gets smaller', 'It gets bigger', 'It stays the same size', moreParts),
      fq(0, 'How many equal parts is this bar cut into?', '8', '4', '2', 'Count the equal parts in the whole bar.', fbScene(0, 8)),
      fq(1, 'Which is smaller: one half or one fourth of the same bar?', 'One fourth', 'One half', 'They are the same size', moreParts, twoBars(1, 4, { den: 2, n: 1 })),
      fq(2, 'Two pizzas are the same size. One is cut into 4 equal slices and one into 8. Which has bigger slices?', 'The pizza cut into 4', 'The pizza cut into 8', 'The slices are the same size', moreParts)]
    case 'fSize': return [
      fq(0, 'Which is more, 1/3 or 1/6 of the same whole?', '1/3', '1/6', 'They are equal', size, twoBars(1, 6, { den: 3, n: 1 })),
      fq(1, 'For 1/8 the whole is cut into 8 equal pieces. For 1/4 it is cut into 4. Which piece is smaller?', '1/8', '1/4', 'They are the same size', size),
      fq(2, 'Which list goes from the smallest piece to the biggest?', '1/8, 1/4, 1/2', '1/2, 1/4, 1/8', '1/4, 1/8, 1/2', size),
      fq(0, 'Which is less, 1/2 or 1/4 of the same whole?', '1/4', '1/2', 'They are equal', size, twoBars(1, 4, { den: 2, n: 1 })),
      fq(1, '1/6 is smaller than 1/3 because…', 'the whole is cut into more pieces, so each piece is smaller', '6 is smaller than 3', 'sixths are bigger pieces than thirds', size),
      fq(2, 'Which is the biggest piece of the same whole?', '1/2', '1/6', '1/8', size)]
    case 'fGroup': return [
      fq(0, 'What fraction of the group is red?', '3/4', '1/4', '3/7', group, grp(4, 3)),
      fq(1, 'What fraction of the group is red?', '2/6', '4/6', '2/4', group, grp(6, 2)),
      fq(2, 'There are 8 counters. 5 are red. What fraction of the group is red?', '5/8', '8/5', '5/3', group),
      fq(0, 'What fraction of the group is yellow?', '1/3', '2/3', '1/2', 'Count the whole group for the bottom number. Count the yellow counters for the top number.', grp(3, 2)),
      fq(1, 'In 3/5 of a group, what does the 5 tell you?', 'There are 5 in the whole group', '5 are red', 'There are 5 groups', group),
      fq(2, 'What fraction of the group is red?', '1/2', '1/1', '2/1', group, grp(2, 1))]
    case 'fShapes': return [
      fq(0, 'Both squares are the same size. Are the shaded parts the same amount?', 'Yes. Each is 1/4 of the same-sized whole.', 'No. The long part is more.', 'No. The square part is more.', shape, fsScene(1, 4, 'grid', { ref: fsRef(1, 4, 'cols') })),
      fq(1, 'What fraction of the square is shaded?', '1/4', '1/2', '1/3', 'Count the equal parts in the whole square. One of them is shaded.', fsScene(1, 4, 'diag')),
      fq(2, 'A third is still a third when the whole is split another way because…', 'it is 1 of 3 equal parts of the same-sized whole', 'the parts have the same shape', 'thirds are always long pieces', shape),
      fq(0, 'Both squares are the same size. Which shaded part is more?', 'They are the same amount', 'The part in the first square', 'The part in the second square', shape, fsScene(1, 2, 'diag', { ref: fsRef(1, 2, 'cols') })),
      fq(1, 'What fraction of the square is shaded?', '2/8', '2/6', '2/4', 'Count the equal parts in the whole square for the bottom number.', fsScene(2, 8, 'grid')),
      fq(2, 'One square is split into 3 equal parts side by side. A same-sized square is split into 3 equal parts top to bottom. Each part is…', '1/3', '1/2', '1/6', shape)]
    case 'cDen': return [
      fq(0, 'Which symbol makes this true? 3/8 __ 5/8', '<', '>', '=', sameDen),
      fq(1, 'Which is more, 4/6 or 2/6?', '4/6', '2/6', 'They are equal', sameDen, twoRows([{ n: 4, den: 6 }, { n: 2, den: 6 }])),
      fq(2, '5/8 is more than 3/8 because…', 'the pieces are the same size, and 5 pieces is more than 3', '8 is more than 5', 'eighths are bigger than thirds', sameDen),
      fq(0, 'Which symbol makes this true? 3/4 __ 1/4', '>', '<', '=', sameDen),
      fq(1, 'Which is less, 2/3 or 1/3?', '1/3', '2/3', 'They are equal', sameDen),
      fq(2, 'Which fraction is the most?', '7/8', '5/8', '2/8', sameDen)]
    case 'cNum': return [
      fq(0, 'Which is more, 2/3 or 2/6?', '2/3', '2/6', 'They are equal', sameNum, twoRows([{ n: 2, den: 3 }, { n: 2, den: 6 }])),
      fq(1, 'Which symbol makes this true? 3/8 __ 3/4', '<', '>', '=', sameNum),
      fq(2, '2/3 is more than 2/6 because…', 'both have 2 pieces, and thirds are bigger than sixths', '3 is less than 6', 'sixths are bigger than thirds', sameNum),
      fq(0, 'Which symbol makes this true? 5/6 __ 5/8', '>', '<', '=', sameNum),
      fq(1, 'Which is less, 3/4 or 3/8?', '3/8', '3/4', 'They are equal', sameNum),
      fq(2, 'Which fraction is the most?', '2/3', '2/4', '2/8', sameNum)]
    case 'mName': return [
      fq(0, 'What mixed number do the bars show?', '1 3/4', '3/4', '4 1/3', mix, fbScene(7, 4, { joined: 1 })),
      fq(1, 'In 2 1/3, what does the 2 tell you?', 'There are 2 wholes', 'There are 2 pieces', 'The whole is cut into 2 pieces', 'A mixed number is wholes and pieces. The whole number comes first.'),
      fq(2, 'What mixed number do the bars show?', '2 1/3', '1 2/3', '3 1/2', mix, fbScene(7, 3, { joined: 2 })),
      fq(0, '2 3/4 is between which two whole numbers?', '2 and 3', '3 and 4', '1 and 2', '2 3/4 is 2 wholes and some more, but not yet 3 wholes.'),
      fq(1, 'Which is more: 1 3/4 or 2 1/4?', '2 1/4', '1 3/4', 'They are equal', 'Compare the wholes first. 2 wholes is more than 1 whole.'),
      fq(2, '3 wholes and 1/2 is written…', '3 1/2', '1 3/2', '3/2', 'Write the whole number first. Then write the fraction.')]
    case 'mToFrac': return [
      fq(0, '1 1/4 = ?', '5/4', '2/4', '11/4', '1 whole is 4/4. 4/4 + 1/4 = 5/4.', fbScene(5, 4, { joined: 1 })),
      fq(1, 'How many thirds make 1 whole?', '3', '1', '4', 'A whole cut into thirds has 3 equal pieces: 3/3.'),
      fq(2, '1 2/3 = ?', '5/3', '3/3', '12/3', '1 whole is 3/3. 3/3 + 2/3 = 5/3.'),
      fq(0, '2 1/4 = ?', '9/4', '3/4', '21/4', '2 wholes are 8/4. 8/4 + 1/4 = 9/4.', fbScene(9, 4, { joined: 2 })),
      fq(1, '1 3/4 is the same as 7/4 because…', '1 whole is 4/4, and 4/4 + 3/4 = 7/4', '1 + 3 + 4 = 8', 'the 1 and the 3 make 13', 'Cut each whole into pieces. Then count every piece.'),
      fq(2, '1 5/6 = ?', '11/6', '6/6', '15/6', '1 whole is 6/6. 6/6 + 5/6 = 11/6.')]
    case 'nAdd': return [
      fq(0, '2/8 + 3/8 = ?', '5/8', '5/16', '6/8', keep),
      fq(1, '5/6 − 2/6 = ?', '3/6', '7/6', '2/6', keep),
      fq(2, 'In 3/8 + 2/8, the bottom number stays 8 because…', 'the pieces are still eighths', '8 is the biggest number', 'the bottom number is never used', keep),
      fq(0, '3/4 + 3/4 = ?', '6/4', '6/8', '3/4', keep),
      fq(1, '7/10 − 4/10 = ?', '3/10', '11/10', '4/10', keep),
      fq(2, '4/5 + 3/5 = ?', '7/5', '7/10', '1/5', keep)]
    case 'nMix': return [
      fq(0, '1 1/4 + 1 2/4 = ?', '2 3/4', '2 3/8', '1 3/4', wp),
      fq(1, '2 3/4 − 1 1/4 = ?', '1 2/4', '3 2/4', '1 1/4', wp),
      fq(2, 'To add 1 2/5 + 2 1/5, I add…', 'wholes with wholes and pieces with pieces', 'only the wholes', 'the top and bottom numbers', wp),
      fq(0, '1 3/4 + 1 3/4 = ?', '3 2/4', '2 6/8', '2 2/4', '3/4 + 3/4 = 6/4. 6/4 is 1 more whole and 2/4.'),
      fq(1, '2 1/4 − 3/4 = ?', '1 2/4', '2 2/4', '1 1/4', 'There is only 1/4, so cut 1 whole into 4/4 first. Then 5/4 − 3/4 = 2/4.'),
      fq(2, '1 4/6 + 1 1/6 = ?', '2 5/6', '2 5/12', '1 5/6', wp)]
    case 'nUnlike': return [
      fq(0, '1/2 + 1/4 = ?', '3/4', '2/6', '2/4', rename),
      fq(1, '5/6 − 1/3 = ?', '3/6', '4/3', '4/6', rename),
      fq(2, 'To add 1/2 + 1/3 with numbers only, first I write…', '3/6 + 2/6', '1/5 + 1/5', '2/3 + 2/3', 'Halves and thirds can both be cut into sixths: 1/2 = 3/6 and 1/3 = 2/6.'),
      fq(0, '1/3 + 1/4 = ?', '7/12', '2/7', '2/12', rename),
      fq(1, '3/4 − 1/2 = ?', '1/4', '2/2', '2/4', rename),
      fq(2, '1/2 is the same as how many eighths?', '4/8', '1/8', '2/8', 'Cut each half into 4 pieces: 1/2 = 4/8.')]
    case 'nUnlikeMix': return [
      fq(0, '1 1/2 + 1 1/4 = ?', '2 3/4', '2 2/6', '2 1/4', '1 1/2 is 1 2/4. Then add wholes with wholes and pieces with pieces.'),
      fq(1, '2 1/2 − 1 1/4 = ?', '1 1/4', '1 1/2', '1 3/4', '2 1/2 is 2 2/4. Then take wholes from wholes and pieces from pieces.'),
      fq(2, 'To add 1 1/3 + 1 1/6 with numbers only, first I write 1 1/3 as…', '1 2/6', '1 1/6', '2 1/6', 'Cut the third in two. The whole stays a whole.'),
      fq(0, '2 1/4 − 1/2 = ?', '1 3/4', '2 1/2', '1 1/4', '1/2 is 2/4. There is only 1/4, so cut 1 whole into 4/4 first.'),
      fq(1, '1 3/4 + 1 1/2 = ?', '3 1/4', '2 4/6', '2 1/4', '1 3/4 + 1 2/4 is 2 wholes and 5/4. 5/4 is 1 more whole and 1/4.'),
      fq(2, '1 1/3 + 1 1/2 = ?', '2 5/6', '2 2/5', '2 1/6', '1 2/6 + 1 3/6 is 2 wholes and 5/6.')]
  }
}
/** The warm-up before the first fraction lesson: counting the parts a shape is cut into (no fractions yet). */
function countPartsItems(): Item[] {
  const why = 'Count each part once.'
  return [fq(0, 'How many parts is this square cut into?', '2', '1', '4', why, fsScene(0, 2, 'cols')), fq(1, 'How many parts is this circle cut into?', '4', '2', '3', why, { ...fcScene(0, 4), plain: true }),
    fq(2, 'How many parts is this square cut into?', '4', '2', '8', why, fsScene(0, 4, 'grid'))].map(it => ({ ...it, source: 'draft' as const }))
}
/** Questions on equal parts, the idea every fraction lesson starts from. */
function equalPartsItems(): Item[] {
  const why = 'Count the equal pieces in the whole bar.'
  return [fq(0, 'How many equal pieces is this bar cut into?', '4', '3', '5', why, fbScene(0, 4)), fq(1, 'A bar is cut into 2 equal pieces. What is one piece called?', 'one half', 'one fourth', 'one whole', 'Two equal pieces are halves.'),
    fq(2, 'How many equal pieces is this bar cut into?', '3', '2', '4', why, fbScene(0, 3)), fq(0, 'The same bar is cut two ways. Which piece is bigger?', 'One of 2 equal pieces', 'One of 4 equal pieces', 'They are the same size', 'More pieces means smaller pieces.')]
}
/** Show Me, the two practice steps and the mastery check for a fraction skill. */
function fractionLesson(recipe: FractionRecipe): Pick<LessonSteps, 'showMe' | 'together' | 'yourself' | 'mastery'> {
  const l = lessonOf(recipe)
  if (!WORDS_RECIPES.includes(recipe)) return l
  const pics = (list: Problem[]) => list.map(p => (p.pic ? { ...p, pic: plainScene(p.pic) } : p))
  return { ...l, showMe: { ...l.showMe, start: plainScene(l.showMe.start) }, together: { ...l.together, problems: pics(l.together.problems) }, yourself: { ...l.yourself, problems: pics(l.yourself.problems) } }
}
function lessonOf(recipe: FractionRecipe): Pick<LessonSteps, 'showMe' | 'together' | 'yourself' | 'mastery'> {
  const m = (act: MoveAct, value: number, caption: string): Move => ({ id: nid('m'), act, value, caption }), say = (caption: string) => m('say', 0, caption)
  const P = (x: Omit<Problem, 'id'>): Problem => ({ id: nid('p'), ...x })
  const build = (target: number, den: number, more: Partial<Problem> = {}) => P({ kind: 'build', target, den, ...more }), read = (target: number, den: number, mixed = false, stem?: string) => P({ kind: 'read', target, den, ...(mixed ? { mixed: true } : {}), ...(stem ? { stem } : {}) })
  // A build in words (Levels 1 and 2). `cut`: the student cuts the circle or bar first; on a fraction square the student always splits it.
  const bw = (target: number, den: number, cut = false, bar = false) => build(target, den, { words: true, ...(cut || bar ? { pick: true } : {}) })
  const same = (other: number, den2: number, target: number, den: number) => build(target, den, { other, den2 })
  const fact = (start: number, op: '+' | '-', other: number, den: number, mixed = false) => P({ kind: 'fact', start, other, op, den, target: op === '-' ? start - other : start + other, ...(mixed ? { mixed: true } : {}) })
  const parts = (den: number, nums: number[], gaps: number[], more: Partial<Problem> = {}) => P({ kind: 'parts', target: nums.reduce((a, b) => a + b, 0), den, nums, gaps, ...more })
  const cmp = (target: number, den: number, other: number, den2: number, ask: 'more' | 'less' = 'more', sizes?: [number, number]) => P({ kind: 'compare', target, den, other, den2, ask, ...(sizes ? { sizes } : {}) })
  // A fact with two different cuts, and a comparison answered with a symbol on bars the student can cut.
  type U = { mixed?: boolean; rename?: boolean }; const R: U = { rename: true }, M: U = { mixed: true }, MR: U = { mixed: true, rename: true }
  const u = (a: number, da: number, op: '+' | '-', b: number, db: number, more: U = {}) => { const c = lcm(da, db), A = a * c / da, B = b * c / db; return P({ kind: 'fact', start: a, other: b, op, den: da, den2: db, target: op === '-' ? A - B : A + B, ...(more.mixed ? { mixed: true } : {}), ...(more.rename ? { rename: true } : {}) }) }
  const cs = (a: number, da: number, b: number, db: number) => P({ kind: 'compare', target: a, den: da, other: b, den2: db, ask: 'more', pick: true, sign: true })
  const why = (stem: string, right: string, wrongA: string, wrongB: string, pos: number, pic?: Scene) => { const choices = [wrongA, wrongB]; choices.splice(pos % 3, 0, right); return P({ kind: 'why', target: 0, stem, choices: choices as [string, string, string], answer: (pos % 3) as 0 | 1 | 2, ...(pic ? { pic } : {}) }) }
  // Symbols on two bars that are already cut; words for Grade 2; facts without a model; a mixed number written as a fraction.
  const sg = (a: number, da: number, b: number, db: number) => P({ kind: 'compare', target: a, den: da, other: b, den2: db, ask: 'more', sign: true })
  const cw = (a: number, da: number, b: number, db: number, ask: 'more' | 'less' = 'more') => P({ kind: 'compare', target: a, den: da, other: b, den2: db, ask, words: true })
  const nf = (start: number, op: '+' | '-', other: number, den: number, mixed = false): Problem => ({ ...fact(start, op, other, den, mixed), noModel: true })
  const nu = (a: number, da: number, op: '+' | '-', b: number, db: number, more: U = {}): Problem => ({ ...u(a, da, op, b, db, more), noModel: true })
  const imp = (target: number, den: number) => P({ kind: 'read', target, den, improper: true }), grp = (count: number, red: number): Scene => ({ tool: 'CTR', count, red })
  const sq = (kind: 'build' | 'read', target: number, den: number, shape: FSWay) => P({ kind, target, den, shape })
  const dn = (other: number, den2: number, target: number, den: number) => build(target, den, { other, den2, double: true })
  const wl = (other: number, den2: number, target: number, den: number) => build(target, den, { other, den2, wall: true })
  // Multiplying and dividing: a whole number times a fraction, a fraction of a group, a fraction times a fraction, and the two divisions.
  const mx = (x: Omit<Problem, 'id' | 'kind' | 'target'>): Problem => { const q = P({ kind: 'mult', target: 0, ...x }); return { ...q, target: multAnswer(q).n } }
  type X = Pick<Problem, 'mixed' | 'unit' | 'count' | 'noModel'>; const NM: X = { noModel: true }, MX: X = { mixed: true }, NMX: X = { noModel: true, mixed: true }
  const wf = (w: number, n: number, d: number, more: X = {}) => mx({ op: 'x', start: w, den: 1, other: n, den2: d, ...more }), og = (n: number, d: number, w: number, more: X = {}) => mx({ op: 'x', start: n, den: d, other: w, den2: 1, ...more })
  const ff = (a: number, b: number, c: number, d: number, more: X = {}) => mx({ op: 'x', start: a, den: b, other: c, den2: d, ...more })
  const wu = (w: number, d: number, more: X = {}) => mx({ op: '/', start: w, den: 1, other: 1, den2: d, ...more }), uw = (d: number, w: number, more: X = {}) => mx({ op: '/', start: 1, den: d, other: w, den2: 1, ...more })
  const grpC = (count: number, red: number, groups: number): Scene => ({ tool: 'CTR', count, red, groups }), ask = (stem: string, right: string, wrongA: string, wrongB: string, pos: number, pic?: Scene) => why(stem, right, wrongA, wrongB, pos, pic)
  const out = (tool: ToolCode, start: Scene, moves: Move[], together: Problem[], yourself: Problem[], second: ToolCode = 'FB', first?: ToolCode) => ({ showMe: { tool, start, moves, readAloud: true }, together: { tool: first ?? (second === 'NL' && tool === 'NL' ? 'NL' as ToolCode : 'FB' as ToolCode), prompts: 'guided' as const, problems: together },
    yourself: { tool: second, problems: yourself }, mastery: { items: fractionBank(recipe).slice(0, 4), passMark: DEFAULT_PASS_MARK } })
  switch (recipe) {
    case 'fUnit': return out('FB', fbScene(0, 1), [say('This bar is one whole.'), m('cut', 4, 'Cut it into 4 equal pieces. Every piece is the same size.'), m('add', 1, 'Shade one piece. It is one of 4 equal pieces.'), say('We write 1/4. We say one fourth.'),
      say('The bottom number, 4, tells how many equal pieces make the whole. The top number, 1, tells how many pieces we have.'), say('A fraction with 1 on top is a unit fraction. It is one piece of the whole.')],
      [build(1, 3, { pick: true }), read(1, 6), build(1, 8, { pick: true }), why('Finish the sentence. 1/4 means the whole is cut into…', '4 equal pieces, and I have one of them', 'one piece, and I have 4 of them', '4 pieces of any size', 1, fbScene(1, 4))],
      [read(1, 2), build(1, 6, { pick: true }), cmp(1, 3, 1, 6), read(1, 8)], 'FC')
    case 'fSum': return out('FB', fbScene(0, 4), [say('Let’s build 3/4 from unit fractions. Each piece is 1/4.'), m('add', 1, 'One piece: 1/4.'), m('add', 1, 'Two pieces: 1/4 + 1/4 = 2/4.'), m('add', 1, 'Three pieces: 1/4 + 1/4 + 1/4 = 3/4.'),
      say('3/4 is three pieces of size 1/4. The top number counts the pieces.'), say('A fraction is a sum of unit fractions: 3/4 = 1/4 + 1/4 + 1/4.')],
      [build(2, 3), parts(8, [1, 1, 1], [2]), why('Finish the sentence. 3/4 is the same as 1/4 + 1/4 + 1/4 because…', '3/4 is three pieces, and each piece is 1/4', 'the 3 and the 4 are added together', 'fourths are bigger than thirds', 2, fbScene(3, 4)), parts(6, [1, 1, 1, 1], [2, 3])],
      [build(5, 8), parts(4, [1, 1], [0, 1]), read(5, 6), parts(3, [1, 1, 1], [2])])
    case 'fWholes': return out('FB', twoBars(0, 2, { den: 2, n: 1, size: 55 }), [say('The top bar is a small whole. Half of it is shaded.'), m('add', 1, 'The bottom bar is a bigger whole. Half of it is shaded too.'), say('Both are 1/2. But they are not the same amount. Half of a bigger whole is more.'),
      say('A fraction only tells how much when we know the whole.'), say('I need same-sized wholes to compare fractions because the size of a piece depends on its whole.'), say('I need same-sized wholes to add fractions because 1/4 of a small whole and 1/4 of a big whole are not the same amount.')],
      [cmp(1, 2, 1, 2, 'more', [100, 55]), why('Finish the sentence. These two halves are not the same amount because…', 'the wholes are not the same size', 'one of them is not really 1/2', 'halves are never the same', 0, twoBars(1, 2, { den: 2, n: 1, size: 55 })),
        cmp(1, 4, 1, 4, 'less', [60, 100]), why(WHY_WHOLES, WHOLES_END[0], WHOLES_END[1], WHOLES_END[2], 2)],
      [cmp(1, 3, 1, 3), cmp(3, 4, 3, 4, 'more', [55, 100]), why('Finish the sentence. I can compare 2/6 and 4/6 of the same bar because…', 'they are parts of the same-sized whole', 'they are both less than 6', 'the bar is long', 1, fbScene(2, 6, { b: 2 })), cmp(1, 2, 1, 4)])
    case 'fEquiv': return out('FB', twoBars(0, 4, { den: 2, n: 1 }), [say('The top bar shows 1/2. The bottom bar is the same whole, cut into fourths.'), m('add', 1, '1/4 is not as long as 1/2.'), m('add', 1, '2/4 lines up with 1/2.'),
      say('1/2 and 2/4 are the same amount of the same-sized whole. They are equivalent fractions: 1/2 = 2/4.'), m('cut', 8, 'Cut each fourth in two. Now 4/8 are shaded, and it still lines up.'), say('1/2 = 2/4 = 4/8. The pieces got smaller, so it takes more of them to make the same amount.')],
      [same(1, 2, 3, 6), same(1, 3, 2, 6), cmp(2, 4, 4, 8), why('Finish the sentence. 1/2 and 2/4 are equivalent because…', 'they are the same amount of the same-sized whole', 'they have the same bottom number', '2 and 4 are both even numbers', 2, twoBars(2, 4, { den: 2, n: 1 }))],
      // Build it together is on two stacked bars; Build it yourself is on the fraction wall (her "I want both options").
      [wl(1, 2, 2, 4), wl(3, 4, 6, 8), wl(1, 3, 2, 6), cmp(2, 3, 3, 6)])
    case 'fPast': return out('FB', fbScene(0, 4, { wholes: 2 }), [say('Let’s count fourths past one whole.'), m('add', 1, '1/4'), m('add', 1, '2/4'), m('add', 1, '3/4'), m('add', 1, '4/4. The bar is full. 4/4 is 1 whole.'), m('add', 1, 'One more piece: 5/4.'),
      m('trade', 0, 'Trade the 4/4 for 1 whole.'), say('5/4 is the same as 4/4 + 1/4, which is 1 1/4.')],
      [build(5, 3), parts(4, [4, 3], [1], { mixed: true }), read(8, 6, true), why('Finish the sentence. 5/4 is more than 1 whole because…', '4/4 make 1 whole, and there is 1/4 more', '5 is more than 4, so it is 5 wholes', 'fourths are bigger than wholes', 0, fbScene(5, 4))],
      [parts(5, [5, 1], [1], { mixed: true }), build(7, 6), read(11, 8, true), parts(4, [4, 4, 1], [2], { mixed: true })])
    case 'fBreak': return out('FB', fbScene(0, 8), [m('add', 5, 'Here is 5/8.'), m('mark', 2, 'Split it into two parts: 2/8 + 3/8.'), m('mark', 1, 'Another way: 1/8 + 4/8.'), m('mark', 4, 'Another way: 4/8 + 1/8.'),
      say('5/8 can be broken apart in more than one way. The parts always add back to 5/8.'), say('The pieces stay the same size. Only how we group them changes.')],
      [parts(6, [2, 3], [1]), parts(6, [1, 3], [0, 1]), parts(6, [2, 2], [0, 1], { way: [1, 3] }), why('Finish the sentence. 2/8 + 3/8 and 1/8 + 4/8 are both 5/8 because…', 'each pair of parts adds back to the same 5 pieces', 'the bottom numbers are added together', 'every fraction is equal to 5/8', 0, fbScene(2, 8, { b: 3 }))],
      [parts(4, [1, 2], [0, 1]), parts(8, [3, 2, 2], [1]), parts(8, [1, 4], [0, 1], { way: [2, 3] }), parts(5, [5, 1], [1], { mixed: true })])
    case 'fDecide': return out('FB', twoBars(0, 6, { den: 3, n: 2 }), [say('Are 2/3 and 4/6 equivalent? Line them up on same-sized wholes.'), m('add', 4, 'Shade 4/6 on the bottom bar.'), say('The ends line up. 2/3 and 4/6 are the same amount, so they are equivalent.'),
      say('Each third was cut into 2 equal pieces. 2 pieces became 4, and 3 pieces became 6.'), m('add', 1, '5/6 is longer than 2/3. So 2/3 and 5/6 are not equivalent.')],
      [cmp(2, 4, 3, 6), cmp(3, 4, 5, 8), same(3, 4, 6, 8), why('Finish the sentence. 2/3 and 4/6 are equivalent because…', 'they are the same amount of the same-sized whole', '4 and 6 are bigger than 2 and 3', 'they are both less than 1', 1, twoBars(4, 6, { den: 3, n: 2 }))],
      [cmp(1, 3, 2, 6), cmp(2, 5, 3, 10), same(2, 5, 4, 10), cmp(4, 6, 6, 8, 'less')], 'FC')
    case 'fAdd': return out('FB', fbScene(0, 8), [say('Let’s add 2/8 + 3/8.'), m('add', 2, 'Here is 2/8.'), m('flip', 3, 'Add 3/8 more, in another color.'), say('The pieces are all eighths, so I can count them together: 5 pieces.'),
      say('2/8 + 3/8 = 5/8. The 8 stays the same, because the pieces are still eighths.'), say('I need same-sized pieces to add fractions because I can only count pieces together when they are the same size.')],
      [fact(1, '+', 2, 4), fact(3, '+', 2, 6), why(WHY_PIECES, PIECES_END[0], PIECES_END[1], PIECES_END[2], 1, fbScene(2, 8, { b: 3 })), fact(2, '+', 2, 5)],
      [fact(3, '+', 4, 8), fact(1, '+', 1, 3), fact(4, '+', 5, 10), fact(5, '+', 6, 12)], 'FC')
    case 'fAddPast': return out('FB', fbScene(0, 4, { wholes: 2 }), [say('Let’s add 3/4 + 2/4.'), m('add', 3, 'Here is 3/4.'), m('flip', 2, 'Add 2/4 more. The first bar fills up, and one piece goes on the next bar.'), say('3/4 + 2/4 = 5/4. That is more than one whole.'),
      m('trade', 0, '4/4 make 1 whole. Trade them.'), say('5/4 is the same as 4/4 + 1/4, which is 1 1/4. So 3/4 + 2/4 = 1 1/4.')],
      [fact(2, '+', 2, 3, true), parts(6, [6, 1], [1], { mixed: true }), fact(5, '+', 6, 8, true), why('Finish the sentence. 5/4 is the same as 1 1/4 because…', '4/4 make 1 whole, and 1/4 is left', '5 and 4 make 1', 'the 5 becomes a 1', 2, fbScene(5, 4, { joined: 1 }))],
      [fact(4, '+', 3, 5, true), fact(5, '+', 5, 6, true), fact(3, '+', 3, 4, true), fact(7, '+', 6, 10, true)])
    case 'fSub': return out('FB', fbScene(0, 8), [say('Let’s subtract 5/8 − 2/8.'), m('add', 5, 'Here is 5/8.'), m('remove', 2, 'Take away 2/8. Cross out 2 pieces.'), say('3 pieces are left. 5/8 − 2/8 = 3/8.'), say('The pieces are still eighths, so the 8 stays the same.')],
      [fact(3, '-', 1, 4), fact(5, '-', 2, 6), why('Finish the sentence. When I subtract 5/8 − 2/8, the 8 stays the same because…', 'the pieces are still eighths', '8 is too big to subtract', 'the 8 is taken away too', 0, fbScene(5, 8, { out: 2 })), fact(4, '-', 3, 5)],
      [fact(7, '-', 4, 8), fact(2, '-', 1, 3), fact(9, '-', 4, 10), fact(5, '-', 4, 6)])
    case 'fSubWhole': return out('FB', fbScene(8, 8, { joined: 1 }), [say('Let’s work out 1 − 3/8. The bar is 1 whole.'), m('cut', 0, 'Cut the whole into eighths. 1 is the same as 8/8.'), m('remove', 3, 'Now take away 3/8.'), say('5 pieces are left. 1 − 3/8 = 8/8 − 3/8 = 5/8.')],
      [fact(4, '-', 1, 4, true), fact(6, '-', 2, 6, true), why('Finish the sentence. To work out 1 − 3/8, I change 1 to 8/8 because…', 'I need eighths to take eighths away', '8/8 is more than 1', '1 cannot be subtracted from', 1, fbScene(8, 8)), fact(8, '-', 5, 8, true)],
      [fact(3, '-', 2, 3, true), fact(10, '-', 3, 10, true), fact(5, '-', 4, 5, true), fact(8, '-', 3, 4, true)])
    case 'fBench': return out('NL', { ...(fLine(8, null) as NLScene), trail: [] }, [say('Sam says 3/8 + 4/8 = 7/16. Is that reasonable? Use benchmarks to check.'), m('jump', 3, '3/8 is a little less than 1/2.'), m('jump', 7, 'Add 4/8, which is 1/2. Now we are at 7/8.'), say('7/8 is close to 1. So the sum should be close to 1.'),
      say('7/16 is less than 1/2, so it cannot be right. The sum is 7/8.')],
      [same(1, 2, 4, 8), why('Which benchmark is 3/8 closest to?', '1/2', '0', '1', 1, fLine(8, 3)), why('5/8 + 2/8. Is the sum closest to 0, 1/2 or 1?', '1', '1/2', '0', 2, fLine(8, 7)),
        why('Mia says 1/4 + 2/4 = 3/8. Is that reasonable?', 'No. 2/4 is already 1/2, so the sum is more than 1/2.', 'Yes. 1 + 2 = 3 and 4 + 4 = 8.', 'No. The sum must be less than 1/4.', 0)],
      [same(3, 4, 6, 8), why('Which benchmark is 5/6 closest to?', '1', '1/2', '0', 0, fLine(6, 5)), why('2/6 + 1/6. Is the sum closest to 0, 1/2 or 1?', '1/2', '0', '1', 1, fLine(6, 3)),
        why('Sam says 7/8 − 4/8 = 3/8. Is that reasonable?', 'Yes. 7/8 is close to 1, and 1 − 1/2 is about 1/2.', 'No. The answer must be more than 1.', 'No. The answer must be 0.', 2)], 'NL')
    case 'mAdd': return out('FB', { ...fbGrouped(4, 4, 4), wholes: 3 }, [say('Let’s add 1 2/4 + 1 1/4. Each number has 1 whole. Here are the two wholes.'), say('Add the wholes first: 1 + 1 = 2 wholes.'), m('add', 2, 'Now the pieces. The first number has 2/4.'), m('flip', 1, 'The second number has 1/4.'),
      say('2/4 + 1/4 = 3/4. The pieces are the same size, so I count them together.'), say('2 wholes and 3/4. So 1 2/4 + 1 1/4 = 2 3/4.')],
      [fact(4, '+', 4, 3, true), fact(9, '+', 6, 4, true), why('Finish the sentence. To add 1 2/4 + 1 1/4, I add…', 'the wholes together and the pieces together', 'only the wholes', 'the top and bottom numbers', 1, fbGrouped(6, 5, 4)), fact(8, '+', 9, 6, true)],
      [fact(6, '+', 12, 5, true), fact(19, '+', 12, 8, true), fact(5, '+', 5, 4, true), fact(14, '+', 8, 6, true)])
    case 'mAddWhole': return out('FB', { ...fbGrouped(4, 4, 4), wholes: 4 }, [say('Let’s add 1 3/4 + 1 2/4. Add the wholes first: 1 + 1 = 2 wholes.'), m('add', 3, 'Now the pieces. The first number has 3/4.'), m('flip', 2, 'The second number has 2/4. That fills a bar and starts another.'),
      say('3/4 + 2/4 = 5/4. That is more than one whole.'), m('trade', 0, '5/4 is the same as 4/4 + 1/4, which is 1 1/4. Trade the 4/4 for 1 whole.'), say('2 wholes and 1 1/4 make 3 1/4. So 1 3/4 + 1 2/4 = 3 1/4.')],
      [fact(5, '+', 5, 3, true), fact(7, '+', 7, 4, true), why('Finish the sentence. When the pieces add up to 5/4, I…', 'trade 4/4 for 1 more whole and keep 1/4', 'leave it as 5/4 and stop', 'throw the extra piece away', 0, fbScene(5, 4)), fact(13, '+', 14, 8, true)],
      [fact(9, '+', 8, 5, true), fact(8, '+', 2, 3, true), fact(11, '+', 11, 6, true), fact(17, '+', 16, 10, true)])
    case 'mSub': return out('FB', fbScene(11, 4, { joined: 2 }), [say('Let’s subtract 2 3/4 − 1 1/4. Take the wholes from the wholes and the pieces from the pieces.'), m('drop', 1, 'Take away 1 whole. 1 whole is left.'), m('remove', 1, 'Take away 1/4. 2/4 are left.'), say('1 whole and 2/4 are left. So 2 3/4 − 1 1/4 = 1 2/4.')],
      [fact(8, '-', 4, 3, true), fact(15, '-', 6, 4, true), why('Finish the sentence. To subtract 2 3/4 − 1 1/4, I take away…', 'wholes from the wholes and pieces from the pieces', 'only the wholes', 'the bottom numbers', 2, fbScene(11, 4, { joined: 2 })), fact(17, '-', 10, 6, true)],
      [fact(19, '-', 11, 5, true), fact(23, '-', 10, 8, true), fact(14, '-', 5, 4, true), fact(8, '-', 2, 3, true)])
    case 'mSubWhole': return out('FB', fbScene(9, 4, { joined: 2 }), [say('Let’s subtract 2 1/4 − 3/4. There is only 1/4, and I need to take away 3/4.'), m('cut', 0, 'Cut 1 whole into fourths. 1 whole is the same as 4/4.'), say('Now 2 1/4 is 1 whole and 5/4. It is still the same amount.'), m('remove', 3, 'Take away 3/4.'),
      say('1 whole and 2/4 are left. So 2 1/4 − 3/4 = 1 2/4.')],
      [fact(7, '-', 2, 3, true), fact(13, '-', 6, 4, true), why('Finish the sentence. To subtract 2 1/4 − 3/4, I cut a whole into fourths because…', 'there are not enough fourths to take 3/4 away', 'wholes cannot be subtracted', 'fourths are bigger than wholes', 1, fbScene(9, 4, { joined: 2 })), fact(14, '-', 5, 6, true)],
      [fact(16, '-', 8, 5, true), fact(19, '-', 6, 8, true), fact(8, '-', 5, 4, true), fact(20, '-', 11, 6, true)])
    // ---- Different-sized pieces. Both fractions are on bars of their own in both practice steps; Build it together adds the coaching
    // line, and the first problems ask for the renaming step in writing (1/2 + 1/4 = __ + 1/4 = __).
    case 'fCompare': return out('FB', twoRows([{ n: 2, den: 3 }, { n: 3, den: 4 }]), [say('Which is more, 2/3 or 3/4? The pieces are not the same size, so I cannot compare the top numbers yet.'), m('cut', 112, 'Cut the thirds into twelfths. 2/3 is the same as 8/12.'), m('cut', 212, 'Cut the fourths into twelfths. 3/4 is the same as 9/12.'),
      say('Now the pieces are the same size. 9 pieces are more than 8 pieces.'), say('9/12 is more than 8/12, so 3/4 is more than 2/3. We write 2/3 < 3/4.')],
      [cs(1, 2, 3, 8), cs(2, 3, 5, 6), why('Finish the sentence. I can compare 8/12 and 9/12 by their top numbers because…', 'the pieces are the same size', '12 is a big number', 'the top number is all that ever matters', 1, twoRows([{ n: 2, den: 3, cut: 12 }, { n: 3, den: 4, cut: 12 }])), cs(3, 4, 4, 6)],
      [cs(2, 5, 1, 2), cs(3, 4, 6, 8), cs(5, 6, 3, 4), cs(1, 4, 1, 6)])
    case 'uAdd1': return out('FB', fbScene(0, 1, { rows: [{ n: 1, den: 2 }, { n: 1, den: 4 }] }), [say('Let’s add 1/2 + 1/4. The pieces are not the same size, so I cannot count them together yet.'), m('cut', 104, 'Cut the half into fourths. 1/2 is the same as 2/4.'),
      say('Now both fractions are fourths. I need same-sized pieces to add fractions because I can only count pieces together when they are the same size.'), m('join', 0, 'Put them together: 2/4 + 1/4.'), say('3 pieces of the same size. 1/2 + 1/4 = 2/4 + 1/4 = 3/4.')],
      [u(1, 2, '+', 1, 8, R), u(1, 3, '+', 1, 6, R), why('Finish the sentence. 1/2 + 1/4 is not 2/6 because…', 'the pieces are not the same size, so they cannot be counted together yet', 'the answer should be 2/8', 'halves can never be added to fourths', 0, fbScene(0, 1, { rows: [{ n: 1, den: 2 }, { n: 1, den: 4 }] })), u(2, 5, '+', 3, 10, R)],
      [u(1, 4, '+', 3, 8, R), u(1, 2, '+', 3, 10, R), u(1, 6, '+', 5, 12), u(1, 3, '+', 5, 12)])
    case 'uSub1': return out('FB', fbScene(5, 6, { base: 6, rows: [{ n: 1, den: 3 }] }), [say('Let’s subtract 5/6 − 1/3. The pieces are not the same size, so I cannot take thirds away from sixths yet.'), m('cut', 106, 'Cut the third into sixths. 1/3 is the same as 2/6.'), m('remove', 2, 'Now take away 2/6.'),
      say('3 pieces are left. 5/6 − 1/3 = 5/6 − 2/6 = 3/6.')],
      [u(3, 4, '-', 1, 2, R), u(1, 2, '-', 1, 6, R), why('Finish the sentence. To subtract 5/6 − 1/3, I cut the third into sixths because…', 'I can only take away pieces that are the same size', 'sixths are bigger than thirds', '5 take away 1 is 4', 2, fbScene(5, 6, { base: 6, rows: [{ n: 1, den: 3 }] })), u(7, 8, '-', 1, 4, R)],
      [u(2, 3, '-', 1, 6, R), u(9, 10, '-', 2, 5, R), u(1, 2, '-', 3, 8), u(11, 12, '-', 2, 3)])
    case 'uAdd2': return out('FB', fbScene(0, 1, { rows: [{ n: 1, den: 2 }, { n: 1, den: 3 }] }), [say('Let’s add 1/2 + 1/3. Halves cannot be cut into thirds, and thirds cannot be cut into halves.'), say('Find a piece that both can be cut into. Halves and thirds can both be cut into sixths.'),
      m('cut', 106, 'Cut the half into sixths. 1/2 is the same as 3/6.'), m('cut', 206, 'Cut the third into sixths. 1/3 is the same as 2/6.'), m('join', 0, 'Now the pieces are the same size. Put them together.'), say('1/2 + 1/3 = 3/6 + 2/6 = 5/6.')],
      [u(1, 4, '+', 1, 6, R), u(1, 3, '+', 1, 4, R), why('Finish the sentence. To add 1/2 + 1/3, I cut both into sixths because…', 'halves and thirds can both be cut into sixths', '6 is the biggest number', '2 and 3 and 1 make 6', 1, fbScene(0, 1, { rows: [{ n: 1, den: 2 }, { n: 1, den: 3 }] })), u(1, 2, '+', 1, 5, R)],
      [u(2, 3, '+', 1, 4, R), u(3, 4, '+', 1, 6, R), u(1, 2, '+', 2, 5), u(1, 3, '+', 1, 2)])
    case 'uSub2': return out('FB', fbScene(1, 2, { base: 2, rows: [{ n: 1, den: 3 }] }), [say('Let’s subtract 1/2 − 1/3. Halves and thirds can both be cut into sixths.'), m('cut', 906, 'Cut the half into sixths. 1/2 is the same as 3/6.'), m('cut', 106, 'Cut the third into sixths. 1/3 is the same as 2/6.'),
      m('remove', 2, 'Now the pieces are the same size. Take away 2/6.'), say('1 piece is left. 1/2 − 1/3 = 3/6 − 2/6 = 1/6.')],
      [u(3, 4, '-', 1, 6, R), u(2, 3, '-', 1, 4, R), why('Finish the sentence. To subtract 1/2 − 1/3, I cut both into sixths because…', 'then the pieces are the same size and I can take some away', 'sixths are the smallest pieces there are', '3 take away 2 is 1', 0, fbScene(1, 2, { base: 2, rows: [{ n: 1, den: 3 }] })), u(1, 2, '-', 1, 5, R)],
      [u(4, 5, '-', 1, 2, R), u(5, 6, '-', 1, 4, R), u(3, 4, '-', 2, 3), u(2, 3, '-', 1, 2)])
    case 'uAddPast': return out('FB', fbScene(0, 1, { wholes: 2, rows: [{ n: 3, den: 4 }, { n: 1, den: 2 }] }), [say('Let’s add 3/4 + 1/2.'), m('cut', 204, 'Cut the half into fourths. 1/2 is the same as 2/4.'), m('join', 0, 'Put them together: 3/4 + 2/4 = 5/4. That is more than one whole.'), m('trade', 0, 'Trade 4/4 for 1 whole.'),
      say('5/4 is the same as 4/4 + 1/4, which is 1 1/4. So 3/4 + 1/2 = 1 1/4.')],
      [u(2, 3, '+', 5, 6, MR), u(1, 2, '+', 2, 3, MR), why('Finish the sentence. 3/4 + 1/2 is more than 1 whole because…', '3/4 + 2/4 = 5/4, and 4/4 make 1 whole', '3 and 1 make 4', 'halves are bigger than wholes', 2, fbScene(3, 4, { b: 2, wholes: 2 })), u(3, 4, '+', 5, 8, MR)],
      [u(5, 6, '+', 1, 2, MR), u(3, 4, '+', 2, 3, MR), u(7, 10, '+', 1, 2, M), u(3, 4, '+', 5, 6, M)])
    case 'uMixAdd': return out('FB', fbScene(0, 1, { wholes: 3, rows: [{ n: 3, den: 2 }, { n: 5, den: 4 }] }), [say('Let’s add 1 1/2 + 1 1/4. The wholes are ready. The pieces are not the same size.'), m('cut', 104, 'Cut the half into fourths. 1 1/2 is the same as 1 2/4.'),
      m('join', 0, 'Put them together. Wholes with wholes: 1 + 1 = 2. Pieces with pieces: 2/4 + 1/4 = 3/4.'), say('1 1/2 + 1 1/4 = 1 2/4 + 1 1/4 = 2 3/4.')],
      [u(4, 3, '+', 7, 6, MR), u(9, 4, '+', 3, 2, MR), why('Finish the sentence. To add 1 1/2 + 1 1/4, first I…', 'cut the half into fourths so the pieces are the same size', 'add 1 + 1 + 1 + 1', 'change the wholes into halves', 1, fbScene(0, 1, { wholes: 3, rows: [{ n: 3, den: 2 }, { n: 5, den: 4 }] })), u(3, 2, '+', 5, 3, MR)],
      [u(3, 2, '+', 9, 8, MR), u(7, 4, '+', 3, 2, MR), u(7, 3, '+', 5, 4, M), u(7, 5, '+', 3, 2, M)])
    case 'uMixSub': return out('FB', fbScene(9, 4, { joined: 2, base: 4, rows: [{ n: 1, den: 2 }] }), [say('Let’s subtract 2 1/4 − 1/2. First make the pieces the same size.'), m('cut', 104, 'Cut the half into fourths. 1/2 is the same as 2/4.'), say('I need to take away 2/4, but there is only 1/4.'),
      m('cut', 0, 'Cut 1 whole into fourths. Now there are 1 whole and 5/4.'), m('remove', 2, 'Take away 2/4.'), say('1 whole and 3/4 are left. 2 1/4 − 1/2 = 2 1/4 − 2/4 = 1 3/4.')],
      [u(5, 2, '-', 5, 4, MR), u(10, 3, '-', 7, 6, MR), why('Finish the sentence. To subtract 2 1/4 − 1/2, first I…', 'cut the half into fourths so the pieces are the same size', 'take 1 away from 2', 'cut every whole into halves', 0, fbScene(9, 4, { joined: 2, base: 4, rows: [{ n: 1, den: 2 }] })), u(13, 6, '-', 1, 2, MR)],
      [u(11, 4, '-', 3, 2, MR), u(9, 4, '-', 3, 2, MR), u(7, 2, '-', 5, 3, M), u(7, 3, '-', 1, 2, M)])
    // ---- Levels 1 and 2 (plan agreed with Kennady, December 1, 2026). Words only: one half, one fourth, one eighth. No fraction is
    // written with numbers, the pieces carry no labels, and every question has a Hear it button. Circles, squares and bars all appear.
    case 'e1Equal': return out('FS', sqE(0, 2, 'cols', sqFirst(2, 'cols', true)), [say('Two friends share a sandwich. Each square is one sandwich, cut into 2 parts.'), say('In the first square, one part is big and one part is small. That is not fair.'), m('add', 1, 'In the second square, the two parts are the same size.'),
      say('Parts that are the same size are equal parts. Equal parts are fair shares.'), m('mark', 4, 'Check with the small squares. Each part of the second square covers the same number.'), say('When the parts are not the same size, they are not equal parts.')],
      [ask('Which square is cut into equal parts?', 'The second square', 'The first square', 'Both squares', 0, sqE(0, 4, 'grid', sqFirst(4, 'cols', true))), ask('Are these fair shares?', 'No. The parts are not the same size.', 'Yes. The parts are equal.', 'There is only one part.', 1, sqU(0, 4, 'cols')),
        ask('Are these fair shares?', 'Yes. The parts are the same size.', 'No. One part is bigger.', 'There is only one part.', 2, ciE(0, 2)), ask('Finish the sentence. Equal parts are…', 'parts that are the same size', 'parts that are the same color', 'parts that are small', 0)],
      [ask('Which circle is cut into equal parts?', 'The first circle', 'The second circle', 'Neither circle', 1, ciU(0, 2, { den: 2, n: 0 })), ask('Are these fair shares?', 'Yes. The parts are the same size.', 'No. One part is bigger.', 'There is only one part.', 0, sqE(0, 4, 'grid')),
        ask('Are these fair shares?', 'No. The parts are not the same size.', 'Yes. The parts are equal.', 'There is only one part.', 2, ciU(0, 4)), ask('4 friends share a pizza fairly. The parts must be…', 'the same size', 'different sizes', 'very small', 1)], 'FS', 'FS')
    case 'e1Halves': return out('FS', fsScene(0, 1), [say('This square is one whole.'), m('cut', 2, 'Cut it into 2 equal parts.'), say('2 equal parts are called halves.'), m('add', 1, 'One part is one half of the square.'), m('add', 1, 'Two halves make the whole square.'),
      m('cut', 102, 'A square can be cut into halves another way. Each part is still one half.')],
      [bw(1, 2), ask('How many halves make one whole?', '2', '1', '4', 1, sqE(2, 2, 'rows')), ask('What is the shaded part called?', 'one half', 'one fourth', 'one whole', 0, sqE(1, 2, 'diag')), ask('Finish the sentence. Halves are…', '2 equal parts of one whole', '2 parts of any size', '4 equal parts', 2, sqE(1, 2, 'cols'))],
      [bw(1, 2, true), ask('What is the shaded part called?', 'one half', 'one fourth', 'two halves', 1, ciE(1, 2)), bw(2, 2, true), ask('A cookie is cut into 2 equal parts. Each part is…', 'one half of the cookie', 'one fourth of the cookie', 'a whole cookie', 0)], 'FC', 'FS')
    case 'e1Fourths': return out('FC', fcScene(0, 1), [say('This circle is one whole.'), m('cut', 2, 'Cut it into 2 equal parts: halves.'), m('cut', 4, 'Cut each half in two. Now there are 4 equal parts.'), say('4 equal parts are called fourths.'), m('add', 1, 'One part is one fourth of the circle.'),
      m('add', 3, 'Four fourths make the whole circle.')],
      [bw(1, 4, true), ask('How many fourths make one whole?', '4', '2', '1', 0, ciE(4, 4)), ask('What is the shaded part called?', 'one fourth', 'one half', 'four fourths', 2, ciE(1, 4)), ask('Finish the sentence. Fourths are…', '4 equal parts of one whole', '4 parts of any size', '2 equal parts', 1, ciE(1, 4))],
      [bw(1, 4), ask('What is the shaded part called?', 'one fourth', 'one half', 'one whole', 0, sqE(1, 4, 'grid')), bw(2, 4), ask('A pizza is cut into 4 equal parts. Each part is…', 'one fourth of the pizza', 'one half of the pizza', 'four pizzas', 1)], 'FS', 'FC')
    case 'e1NonEx': return out('FS', sqE(1, 4, 'cols', sqFirst(4, 'cols', true, 1)), [say('Both squares are cut into 4 parts, and 1 part is shaded.'), say('In the first square the parts are not the same size. These are not fourths.'), say('In the second square the 4 parts are equal. These are fourths, and one fourth is shaded.'),
      m('jump', 0, 'Fourths can look different. These are fourths too, because the 4 parts are equal.'), say('To be halves or fourths, the parts must be equal.')],
      [ask('Does this show fourths?', 'No. The 4 parts are not equal.', 'Yes. There are 4 parts.', 'No. There are only 2 parts.', 0, sqU(0, 4, 'cols')), ask('Does this show halves?', 'Yes. The 2 parts are equal.', 'No. The parts are triangles.', 'No. There are 4 parts.', 1, sqE(0, 2, 'diag')),
        ask('Which square shows fourths?', 'The second square', 'The first square', 'Neither square', 2, sqE(0, 4, 'grid', sqFirst(4, 'rows', true))), ask('Finish the sentence. This is not one half because…', 'the 2 parts are not the same size', 'it is not a circle', 'it is shaded', 0, sqU(1, 2, 'cols'))],
      [ask('Does this show halves?', 'No. The 2 parts are not equal.', 'Yes. There are 2 parts.', 'No. There are 4 parts.', 1, ciU(0, 2)), ask('Does this show fourths?', 'Yes. The 4 parts are equal.', 'No. They are not squares.', 'No. There are 2 parts.', 0, ciE(0, 4)),
        ask('Which circle shows halves?', 'The first circle', 'The second circle', 'Both circles', 2, ciU(0, 2, { den: 2, n: 0 })), bw(1, 4, true)], 'FC', 'FS')
    case 'e2Parts': return out('FB', fbScene(0, 1), [say('This bar is one whole.'), m('cut', 2, '2 equal parts: halves.'), m('cut', 4, '4 equal parts: fourths.'), m('cut', 8, '8 equal parts: eighths.'), m('add', 1, 'One part is one eighth of the bar.'), say('Halves, fourths and eighths are names for equal parts of one whole.')],
      [bw(1, 8), ask('What are 8 equal parts called?', 'eighths', 'fourths', 'halves', 1, sqE(0, 8, 'grid')), bw(3, 4), ask('What is the shaded part called?', 'one eighth', 'one fourth', 'one half', 0, sqE(1, 8, 'cols'))],
      [bw(1, 8, true), ask('How many parts are shaded?', 'three eighths', 'three fourths', 'one eighth', 2, ciE(3, 8)), bw(1, 2, true), ask('A cake is cut into 8 equal parts. Each part is…', 'one eighth of the cake', 'one fourth of the cake', 'eight cakes', 0)], 'FC', 'FS')
    case 'e2NonEx': return out('FC', ciE(1, 8, { den: 8, n: 1, uneven: true }), [say('Both circles are cut into 8 parts.'), say('In the first circle the parts are not the same size. These are not eighths.'), say('In the second circle the 8 parts are equal. These are eighths.'), m('add', 1, 'Two eighths are shaded now.'),
      say('Count the parts, and check that they are equal. Both must be true.')],
      [ask('Does this show eighths?', 'No. The 8 parts are not equal.', 'Yes. There are 8 parts.', 'No. There are 4 parts.', 0, ciU(0, 8)), ask('Does this show fourths?', 'Yes. The 4 parts are equal.', 'No. They are not squares.', 'No. There are 8 parts.', 1, ciE(0, 4)),
        ask('Which circle shows eighths?', 'The second circle', 'The first circle', 'Neither circle', 2, ciE(0, 8, { den: 8, n: 0, uneven: true })), ask('Finish the sentence. To be eighths, the 8 parts must be…', 'the same size', 'the same color', 'very small', 0)],
      [ask('Does this show halves?', 'No. The 2 parts are not equal.', 'Yes. There are 2 parts.', 'No. There are 8 parts.', 1, sqU(0, 2, 'rows')), ask('Does this show eighths?', 'Yes. The 8 parts are equal.', 'No. They are too small.', 'No. There are 4 parts.', 0, sqE(0, 8, 'grid')),
        ask('Which square shows fourths?', 'The first square', 'The second square', 'Both squares', 2, sqU(0, 4, 'cols', sqFirst(4, 'grid', false))), bw(1, 8)], 'FS', 'FC')
    case 'e2Whole': return out('FB', fbScene(0, 4), [m('add', 1, 'One fourth.'), m('add', 1, 'Two fourths.'), m('add', 1, 'Three fourths.'), m('add', 1, 'Four fourths. The bar is full.'), say('Four fourths make one whole.'), say('It takes 2 halves, 4 fourths or 8 eighths to make one whole.')],
      [bw(4, 4, false, true), ask('How many eighths make one whole?', '8', '4', '2', 0, fbScene(8, 8)), bw(2, 2, false, true), ask('Finish the sentence. Four fourths is the same as…', 'one whole', 'one fourth', 'four wholes', 1, fbScene(4, 4))],
      [bw(8, 8, true), ask('How many halves make one whole?', '2', '4', '8', 2, ciE(2, 2)), ask('3 fourths are shaded. How many more fourths make one whole?', '1', '3', '4', 0, ciE(3, 4)), bw(4, 4, true)], 'FC')
    case 'e2Past': return out('FB', fbScene(0, 4, { wholes: 2 }), [say('Let’s count fourths.'), m('add', 4, 'One fourth, two fourths, three fourths, four fourths. That is one whole.'), m('add', 1, 'Five fourths.'), say('Five fourths is one whole and one fourth more.'), m('add', 1, 'Six fourths.'),
      say('We can keep counting parts past one whole.')],
      [bw(5, 4, false, true), ask('How many fourths are shaded?', 'five fourths', 'four fourths', 'one fourth', 0, fbScene(5, 4)), bw(3, 2, false, true), ask('Finish the sentence. Five fourths is…', 'one whole and one fourth', 'five wholes', 'less than one whole', 2, fbScene(5, 4))],
      [bw(5, 4, true), ask('How many halves are shaded?', 'three halves', 'two halves', 'one half', 1, ciE(3, 2)), bw(9, 8, true), ask('Six fourths is one whole and…', 'two fourths', 'six fourths', 'one fourth', 0, ciE(6, 4))], 'FC')
    // ---- The last three Grade 3 lessons, so the whole Fractions climb is planned.
    case 'g3Strip': return out('FB', fbScene(0, 6), [say('A strip diagram is a bar cut into equal parts. This strip is cut into 6 equal parts.'), m('add', 4, '4 of the 6 parts are shaded.'), say('The strip shows 4/6: 4 parts out of 6 equal parts.'), say('The bottom number, 6, is how many equal parts make the whole. The top number, 4, is how many are shaded.'),
      say('Objects can show a fraction too. If 4 of 6 counters are red, 4/6 of the group is red.')],
      [build(3, 4), read(5, 8), ask('A strip is cut into 8 equal parts. 3 are shaded. What fraction is shaded?', '3/8', '8/3', '3/5', 1, fbScene(3, 8)), read(2, 6)],
      [read(3, 4), build(2, 3), ask('5 of the 8 counters are red. Which fraction shows the red counters?', '5/8', '3/8', '8/5', 0, grp(8, 5)), build(4, 6)], 'CTR')
    case 'g3Share': return out('FB', fbScene(12, 4, { joined: 3 }), [say('3 brownies are shared equally by 4 friends.'), m('cut', 0, 'Cut a brownie into 4 equal pieces, one for each friend.'), m('cut', 0, 'Cut the next brownie the same way.'), m('cut', 0, 'And the last one. Now there are 12 pieces, and each is 1/4 of a brownie.'),
      say('Each friend gets 1 piece from each brownie: 3 pieces. That is 3/4 of a brownie.'), say('3 shared by 4 is 3/4 each.')],
      [ask('2 pizzas are shared equally by 4 friends. How much pizza does each friend get?', '2/4 of a pizza', '4/2 of a pizza', '2 pizzas', 0, fbScene(8, 4, { joined: 2 })), read(3, 4, false, '3 brownies are shared equally by 4 friends. One friend’s share is shaded.'),
        ask('Finish the sentence. When 3 brownies are shared by 4 friends, each friend gets 3/4 because…', 'each friend gets 1/4 of each of the 3 brownies', 'there are 4 brownies', '3 is less than 4', 1), read(2, 3, false, '2 sandwiches are shared equally by 3 friends. One friend’s share is shaded.')],
      [read(1, 2, false, '1 apple is shared equally by 2 friends. One friend’s share is shaded.'), ask('3 cookies are shared equally by 6 friends. How much does each friend get?', '3/6 of a cookie', '6/3 of a cookie', '3 cookies', 2), read(5, 8, false, '5 pies are shared equally by 8 people. One share is shaded.'),
        ask('4 friends share 1 pizza equally. Each friend gets…', '1/4 of the pizza', '4 pizzas', '1/2 of the pizza', 0)])
    case 'g3Line': return out('NL', { tool: 'NL', min: 0, max: 4, step: 1, at: 0, orient: 'h', den: 4, labels: 'ends', trail: [0] }, [say('This number line goes from 0 to 1. It is cut into 4 equal pieces, so each jump is 1/4.'), m('jump', 1, '1 jump from 0: 1/4.'), m('jump', 2, '2 jumps: 2/4.'), m('jump', 3, '3 jumps: 3/4.'),
      say('The bottom number tells how many equal pieces are between 0 and 1. The top number tells how many jumps from 0.'), m('jump', 4, '4 jumps: 4/4, which is 1.')],
      [build(3, 4), read(2, 4), ask('Finish the sentence. On this number line each jump is 1/6 because…', 'the space from 0 to 1 is cut into 6 equal pieces', 'there are 6 numbers', 'the line is long', 2, fLine(6, null)), build(5, 8)],
      [read(1, 2), build(2, 6), read(5, 8), build(3, 8)], 'NL')
    // ---- Multiplying and dividing (plan agreed with Kennady, December 1, 2026, from her list). Language: "3 groups of 2/5", "3/4 of 8",
    // "How many thirds are in 2?". Students never read "invert and multiply". Products stay within twelfths.
    case 'xUnit': return out('FB', fbScene(0, 4), [say('Each piece of this bar is 1/4.'), m('add', 1, '1 piece: 1 × 1/4 = 1/4.'), m('add', 1, '2 pieces: 2 × 1/4 = 2/4.'), m('add', 1, '3 pieces: 3 × 1/4 = 3/4.'), say('3/4 is 3 pieces of size 1/4. So 3/4 = 3 × 1/4.'),
      say('Every fraction is a multiple of a unit fraction. The top number tells how many unit pieces.')],
      [wf(3, 1, 4, { count: true }), wf(2, 1, 3), ask('Finish the sentence. 5/8 = 5 × 1/8 because…', '5/8 is 5 pieces, and each piece is 1/8', '5 and 8 are multiplied together', 'eighths are bigger than fifths', 0, fbScene(5, 8)), wf(5, 1, 6, { count: true })],
      [wf(3, 1, 8), wf(2, 1, 5, { count: true }), wf(4, 1, 6), wf(7, 1, 8, { count: true })], 'FC')
    case 'xUnitStep': return out('FB', fbScene(0, 5, { wholes: 2 }), [say('Let’s multiply 3 × 2/5. That is 3 groups of 2/5.'), m('add', 2, 'One group: 2/5. That is 2 pieces of size 1/5.'), m('flip', 2, 'Two groups: 4 pieces.'), m('add', 2, 'Three groups: 6 pieces.'),
      say('3 groups of 2 pieces is 6 pieces. So 3 × 2/5 = 6 × 1/5 = 6/5.'), m('trade', 0, '6/5 is more than one whole. Trade 5/5 for 1 whole: 1 1/5.')],
      [wf(2, 2, 5, { unit: true }), wf(3, 2, 8, { unit: true }), ask('Finish the sentence. 3 × 2/5 = 6 × 1/5 because…', '3 groups of 2 pieces is 6 pieces, and each piece is 1/5', '3 and 2 and 5 make 10', 'the bottom number is multiplied too', 1, fbScene(2, 5, { b: 2, wholes: 2 })), wf(2, 3, 4, { unit: true, mixed: true })],
      [wf(3, 2, 6, { unit: true }), wf(2, 3, 8, { unit: true }), wf(4, 2, 5, MX), wf(3, 3, 4, MX)])
    case 'xWhole': return out('NL', { tool: 'NL', min: 0, max: 12, step: 1, at: 0, orient: 'h', den: 3, labels: 'all', trail: [0] }, [say('Let’s multiply 4 × 2/3 on a number line. Each jump is 2/3.'), m('jump', 2, '1 jump: 2/3.'), m('jump', 4, '2 jumps: 4/3.'), m('jump', 6, '3 jumps: 6/3.'), m('jump', 8, '4 jumps: 8/3.'),
      say('4 × 2/3 = 8/3. That is 2 wholes and 2/3 more: 2 2/3.'), say('Multiply the whole number by the top number. The pieces stay thirds.')],
      [wf(3, 2, 4, MX), wf(2, 4, 5, MX), ask('Finish the sentence. In 4 × 2/3 = 8/3, the bottom number stays 3 because…', 'the pieces are still thirds, and only how many there are changes', '3 is smaller than 4', 'the bottom number is never used', 2), wf(5, 2, 3, MX)],
      [wf(2, 3, 5, MX), wf(3, 3, 8, MX), wf(4, 3, 8, MX), wf(2, 5, 6, MX)], 'FC')
    case 'xGroup': return out('CTR', grpC(8, 0, 4), [say('What is 3/4 of 8? Here are 8 counters in 4 equal groups.'), say('The bottom number, 4, tells how many equal groups. Each group is 1/4 of the counters: 2 counters.'), m('flip', 2, '1/4 of 8 is 2.'), m('flip', 4, '2/4 of 8 is 4.'), m('flip', 6, '3/4 of 8 is 6.'),
      say('3/4 of 8 = 6. We can write 3/4 × 8 = 6.')],
      [og(1, 4, 8), og(1, 3, 6), og(2, 3, 6), ask('Finish the sentence. To find 3/4 of 8, I split 8 into 4 equal groups because…', 'the bottom number tells how many equal groups make the whole', '4 is half of 8', '3 + 4 = 7', 0, grpC(8, 6, 4))],
      [og(1, 2, 10), og(3, 4, 12), og(2, 5, 10), og(5, 6, 12)], 'CTR', 'CTR')
    case 'dHowMany': return out('FB', fbScene(6, 3, { joined: 2 }), [say('How many thirds are in 2? That is 2 ÷ 1/3.'), m('cut', 0, 'Cut one whole into thirds: 3 pieces.'), m('cut', 0, 'Cut the other whole into thirds: 3 more pieces.'), say('There are 6 pieces of size 1/3 in 2 wholes. So 2 ÷ 1/3 = 6.'),
      say('Check with multiplying: 6 × 1/3 = 6/3, which is 2.'), say('Dividing by a unit fraction asks: how many of those pieces fit?')],
      [wu(2, 4), wu(3, 2), ask('Finish the sentence. 2 ÷ 1/3 = 6 because…', 'each whole has 3 thirds, and 2 wholes have 6 thirds', '2 × 3 = 5', 'thirds are bigger than wholes', 1, fbScene(6, 3)), wu(3, 3)],
      [wu(2, 5), wu(4, 2), wu(2, 6), wu(3, 4)])
    case 'dShare': return out('FS', fsScene(1, 3, 'cols'), [say('Share 1/3 equally between 2. That is 1/3 ÷ 2.'), say('The square is one whole. It is cut into thirds, and 1/3 is shaded.'), m('trade', 2, 'Cut the square the other way into 2 equal rows. Now there are 6 equal parts.'), m('flip', 1, 'Take 1 of the 2 shares of the shaded third.'),
      say('That share is 1 of 6 equal parts of the whole square: 1/6. So 1/3 ÷ 2 = 1/6.'), say('Check with multiplying: 2 × 1/6 = 2/6, which is the same amount as 1/3.')],
      [uw(2, 2), uw(4, 2), ask('Finish the sentence. 1/3 ÷ 2 = 1/6 because…', 'cutting a third into 2 equal parts makes sixths of the whole', '3 × 2 = 5', 'a third is smaller than a sixth', 2, fsScene(1, 3, 'cols', { cross: { den: 2, n: 1 } })), uw(2, 3)],
      [uw(3, 2), uw(2, 4), uw(4, 3), uw(6, 2)], 'FS', 'FS')
    case 'dWhich': return out('FB', fbScene(8, 2, { joined: 4 }), [say('4 ÷ 1/2 asks: how many halves are in 4?'), m('cut', 0, 'Cut a whole into halves. Every whole has 2 halves.'), say('4 wholes have 8 halves. So 4 ÷ 1/2 = 8. The answer is bigger than 4.'), say('1/2 ÷ 4 is a different question: share one half between 4.'),
      say('Each share is a small piece: 1/8 of the whole. So 1/2 ÷ 4 = 1/8. The answer is smaller than 1/2.'), say('Ask yourself: am I counting how many pieces fit, or sharing one piece?')],
      [ask('A ribbon is 3 yards long. It is cut into pieces that are each 1/2 yard. How many pieces? Which problem is it?', '3 ÷ 1/2', '1/2 ÷ 3', '3 × 1/2', 0), wu(3, 2), ask('1/2 of a pizza is shared equally by 3 friends. How much of a whole pizza does each friend get? Which problem is it?', '1/2 ÷ 3', '3 ÷ 1/2', '3 × 1/2', 1), uw(2, 3)],
      [ask('Which is bigger than 4?', '4 ÷ 1/3', '1/3 ÷ 4', 'They are equal', 2), wu(4, 3), ask('1/4 of a pan of brownies is shared equally by 2 people. How much of the whole pan does each get? Which problem is it?', '1/4 ÷ 2', '2 ÷ 1/4', '2 × 1/4', 0), uw(4, 2)])
    case 'nMult': return out('FB', fbScene(0, 5, { wholes: 2 }), [say('Let’s multiply 3 × 2/5. First with the bars.'), m('add', 2, 'One group of 2/5.'), m('flip', 2, 'Two groups.'), m('add', 2, 'Three groups: 6 pieces. 3 × 2/5 = 6/5.'), m('jump', 1, 'Now cover the bars and multiply 4 × 2/3 with numbers only.'),
      say('The pieces are thirds, so the bottom number stays 3.'), say('4 groups of 2 pieces is 8 pieces: 4 × 2 = 8. So 4 × 2/3 = 8/3, which is 2 2/3.')],
      [wf(2, 3, 8, NM), wf(3, 2, 5, NMX), ask('Finish the sentence. In 4 × 2/3 I multiply 4 × 2 and keep the 3 because…', 'I have 4 groups of 2 pieces, and the pieces are still thirds', 'the 3 is too small to multiply', 'bottom numbers are only for adding', 0), wf(4, 3, 4, NMX)],
      [wf(3, 3, 10, NM), wf(2, 5, 6, NMX), og(3, 4, 8, NM), wf(5, 2, 3, NMX)])
    case 'nDiv': return out('FB', fbScene(6, 3, { joined: 2 }), [say('Let’s divide 2 ÷ 1/3. First with the bars.'), m('cut', 0, 'Cut a whole into thirds.'), m('cut', 0, 'Cut the other whole. 6 thirds in all: 2 ÷ 1/3 = 6.'), m('jump', 1, 'Now cover the bars and divide with numbers only.'),
      say('3 ÷ 1/4: each whole has 4 fourths, so 3 wholes have 3 × 4 = 12 fourths. 3 ÷ 1/4 = 12.'), say('1/4 ÷ 3: sharing a fourth 3 ways cuts it into 3 smaller pieces. 4 × 3 = 12 of them fill the whole, so 1/4 ÷ 3 = 1/12.')],
      [wu(3, 4, NM), uw(2, 4, NM), ask('Finish the sentence. 3 ÷ 1/4 = 12 because…', 'each whole has 4 fourths, and 3 × 4 = 12', '3 + 4 + 5 = 12', 'fourths are bigger than wholes', 1), uw(3, 2, NM)],
      [wu(4, 2, NM), uw(5, 2, NM), wu(2, 8, NM), uw(4, 3, NM)])
    // ---- Level 6 (Texas grade 6; her "It's okay to build up to 6th grade").
    case 'xScale': return out('CTR', grpC(8, 0, 4), [say('Start with 8. What happens when we multiply 8 by a fraction?'), m('flip', 6, '8 × 3/4: take 3 of the 4 equal groups. That is 6. It is less than 8.'), say('3/4 is less than 1, so we take only part of 8. The answer is smaller than 8.'),
      m('flip', 8, '8 × 4/4: take all 4 groups. 4/4 is 1, so the answer is still 8.'), say('8 × 1 1/2 is all of 8 and half of 8 more: 12. A number more than 1 makes it bigger.'), say('Less than 1 makes it smaller. Exactly 1 keeps it the same. More than 1 makes it bigger.')],
      [ask('Without working it out: 6 × 2/3 is…', 'less than 6', 'more than 6', 'equal to 6', 0, grpC(6, 4, 3)), og(2, 3, 6), ask('Finish the sentence. Multiplying 8 by 3/4 gives less than 8 because…', '3/4 is less than 1, so I take only part of 8', 'multiplying always makes a number smaller', '3 and 4 are both less than 8', 1), ask('Without working it out: 10 × 1 1/2 is…', 'more than 10', 'less than 10', 'equal to 10', 2)],
      [ask('Without working it out: 12 × 5/6 is…', 'less than 12', 'more than 12', 'equal to 12', 1), og(5, 6, 12), ask('Without working it out: 9 × 3/3 is…', 'equal to 9', 'less than 9', 'more than 9', 0), ask('Which is more than 20?', '20 × 1 1/4', '20 × 3/4', '20 × 4/4', 2)], 'CTR', 'CTR')
    case 'xUnitUnit': return out('FS', fsScene(1, 3, 'cols'), [say('What is 1/2 of 1/3? The square is one whole. 1/3 of it is shaded.'), m('trade', 2, 'Cut the square the other way into 2 equal rows.'), m('flip', 1, 'Take 1/2 of the shaded third: 1 of its 2 parts.'), say('The whole square now has 6 equal parts, and 1 is shaded twice. So 1/2 × 1/3 = 1/6.'),
      say('Multiply the bottom numbers to find how many parts the whole has: 2 × 3 = 6.'), say('A part of a part is smaller than both: 1/6 is smaller than 1/2 and smaller than 1/3.')],
      [ff(1, 2, 1, 4), ff(1, 3, 1, 2), ask('Finish the sentence. 1/2 × 1/3 = 1/6 because…', 'half of a third is 1 of 6 equal parts of the whole', '2 + 3 = 6', 'sixths are bigger than thirds', 0, fsScene(1, 3, 'cols', { cross: { den: 2, n: 1 } })), ff(1, 2, 1, 6)],
      [ff(1, 3, 1, 4), ff(1, 4, 1, 2), ff(1, 2, 1, 5), ff(1, 4, 1, 3)], 'FS', 'FS')
    case 'xFrac': return out('FS', fsScene(3, 4, 'cols'), [say('What is 2/3 of 3/4? The square is one whole. 3/4 of it is shaded.'), m('trade', 3, 'Cut the square the other way into 3 equal rows. Now the whole has 12 equal parts.'), m('flip', 2, 'Take 2/3 of the shaded part: 2 of the 3 rows.'), say('6 parts are shaded twice, out of 12 equal parts. So 2/3 × 3/4 = 6/12.'),
      say('The top numbers give the parts shaded twice: 2 × 3 = 6. The bottom numbers give all the parts: 3 × 4 = 12.')],
      [ff(1, 2, 3, 4), ff(2, 3, 1, 2), ask('Finish the sentence. In 2/3 × 3/4 the whole has 12 parts because…', '3 rows of 4 columns make 12 equal parts', '3 + 4 + 5 = 12', 'the answer must be bigger than 3/4', 2, fsScene(3, 4, 'cols', { cross: { den: 3, n: 2 } })), ff(2, 3, 3, 4)],
      [ff(1, 2, 2, 3), ff(3, 4, 1, 2), ff(2, 3, 2, 4), ff(1, 3, 3, 4)], 'FS', 'FS')
    case 'nFrac': return out('FS', fsScene(3, 4, 'cols'), [say('Let’s multiply 2/3 × 3/4. First with the square.'), m('trade', 3, 'Cut the other way into 3 rows: 12 parts in all.'), m('flip', 2, 'Take 2 of the 3 rows: 6 parts are shaded twice. 2/3 × 3/4 = 6/12.'), say('Now with numbers only: 1/2 × 3/5.'),
      say('Top numbers: 1 × 3 = 3. Bottom numbers: 2 × 5 = 10. So 1/2 × 3/5 = 3/10.'), say('The answer, 3/10, is less than 3/5, because we took only half of it.')],
      [ff(1, 2, 1, 3, NM), ff(1, 2, 3, 4, NM), ask('Finish the sentence. 1/2 × 3/5 is less than 3/5 because…', 'I am taking only half of 3/5', 'multiplying always makes numbers smaller', '2 is less than 5', 1), ff(2, 3, 1, 4, NM)],
      [ff(1, 3, 1, 4, NM), ff(2, 3, 1, 2, NM), ff(1, 2, 5, 6, NM), ff(3, 4, 1, 3, NM)], 'FS', 'FS')
    // ---- Equivalent fractions on the other two models (Kennady, December 1, 2026: "fraction strips, fraction circles, and double number lines").
    case 'fEquivC': return out('FC', fcScene(0, 4, { ref: { den: 2, n: 1 } }), [say('The first circle shows 1/2. The second circle is the same whole, cut into fourths.'), m('add', 1, '1/4 covers less of the circle than 1/2.'), m('add', 1, '2/4 covers the same part of the circle as 1/2.'),
      say('1/2 and 2/4 are the same amount of the same-sized whole. They are equivalent fractions: 1/2 = 2/4.'), m('cut', 8, 'Cut each fourth in two. Now 4/8 are shaded, and it still covers the same part.'), say('1/2 = 2/4 = 4/8. The pieces got smaller, so it takes more of them to cover the same amount.')],
      [same(1, 2, 3, 6), same(1, 3, 2, 6), sg(2, 4, 4, 8), why('Finish the sentence. 1/2 and 2/4 are equivalent because…', 'they cover the same amount of the same-sized circle', 'they have the same bottom number', '2 and 4 are both even numbers', 2, fcScene(2, 4, { ref: { den: 2, n: 1 } }))],
      [same(1, 2, 2, 4), same(3, 4, 6, 8), same(2, 3, 4, 6), sg(2, 3, 3, 6)], 'FC', 'FC')
    case 'fEquivN': return out('NL', dLine(4, 2, 1, null, true), [say('Here are two number lines. They are the same length, from 0 to 1.'), say('The bottom line is cut into halves. The dot is on 1/2.'), m('jump', 1, 'The top line is cut into fourths. 1/4 is not as far as 1/2.'), m('jump', 2, '2/4 is the same point as 1/2.'),
      say('1/2 and 2/4 are the same point on the number line, so they are equivalent: 1/2 = 2/4.'), say('The line with more pieces needs more jumps to reach the same point.')],
      [dn(1, 2, 3, 6), dn(1, 3, 2, 6), dn(3, 4, 6, 8), why('Finish the sentence. 1/2 and 2/4 are equivalent because…', 'they are the same point on the number line', '2/4 has bigger numbers', 'they are both less than 1', 1, dLine(4, 2, 1, 2, true))],
      [dn(1, 2, 2, 4), dn(2, 3, 4, 6), same(1, 2, 4, 8), same(1, 4, 2, 8)], 'NL')
    // ---- One Fractions climb (plan agreed with Kennady, December 1, 2026, from her list).
    case 'gParts': return out('FB', fbScene(0, 1), [say('This bar is one whole.'), m('cut', 2, 'Cut it into 2 equal parts. Each part is one half.'), m('cut', 4, 'Cut it into 4 equal parts. Each part is one fourth. The parts got smaller.'),
      m('cut', 8, 'Cut it into 8 equal parts. Each part is one eighth. They are smaller again.'), say('The whole did not change. More equal parts means smaller parts.'), say('Fewer equal parts means bigger parts. One half is bigger than one fourth. One fourth is bigger than one eighth.')],
      [cw(1, 2, 1, 4), build(1, 4, { pick: true, words: true }), cw(1, 8, 1, 4, 'less'), why('Finish the sentence. One eighth is smaller than one fourth because…', 'the whole is cut into more equal parts, so each part is smaller', '8 is a smaller number than 4', 'eighths are bigger than fourths', 0, twoBars(1, 8, { den: 4, n: 1 }))],
      [build(1, 8, { pick: true, words: true }), cw(1, 2, 1, 8), why('Two pizzas are the same size. One is cut into 4 equal slices and one into 8. Which pizza has bigger slices?', 'The pizza cut into 4 slices', 'The pizza cut into 8 slices', 'The slices are the same size', 1), cw(1, 4, 1, 2, 'less')])
    case 'fSize': return out('FB', twoBars(0, 4, { den: 2, n: 1 }), [say('The top bar is cut into 2 equal pieces. 1/2 is one of them.'), m('add', 1, 'The bottom bar is the same whole, cut into 4 equal pieces. 1/4 is one of them.'),
      say('1/4 is smaller than 1/2. The whole is cut into more pieces, so each piece is smaller.'), say('The bottom number tells how many equal pieces the whole is cut into.'), say('A bigger bottom number means smaller pieces. A smaller bottom number means bigger pieces.'), say('So 1/8 is smaller than 1/4, and 1/4 is smaller than 1/2.')],
      [cmp(1, 3, 1, 6), sg(1, 4, 1, 8), why('Finish the sentence. 1/8 is smaller than 1/4 because…', 'the whole is cut into more pieces, so each piece is smaller', '8 is smaller than 4', 'eighths are bigger pieces than fourths', 2, twoRows([{ n: 1, den: 4 }, { n: 1, den: 8 }])), cmp(1, 6, 1, 2, 'less')],
      [sg(1, 3, 1, 2), cmp(1, 4, 1, 3), why('Which list goes from the smallest piece to the biggest?', '1/8, 1/4, 1/2', '1/2, 1/4, 1/8', '1/4, 1/8, 1/2', 1), sg(1, 6, 1, 8)], 'FC')
    case 'fGroup': return out('CTR', grp(4, 0), [say('Here is a group of 4 counters. The whole group is one whole.'), m('flip', 1, 'Flip 1 counter to red. 1 of the 4 counters is red. That is 1/4 of the group.'), m('flip', 2, 'Now 2 of the 4 are red: 2/4 of the group.'), m('flip', 3, 'Now 3 of the 4 are red: 3/4 of the group.'),
      say('The bottom number, 4, is how many counters are in the whole group. The top number, 3, is how many are red.'), say('3/4 of the group is red. 1/4 of the group is yellow.')],
      [read(3, 4), build(2, 6), read(5, 8), why('Finish the sentence. 3/4 of the group is red because…', 'there are 4 counters in the whole group, and 3 of them are red', 'there are 3 counters in the whole group', '4 of the counters are red', 0, grp(4, 3))],
      [build(1, 3), read(4, 6), why('2 of the 6 counters are red. What fraction of the group is yellow?', '4/6', '2/6', '6/4', 2, grp(6, 2)), build(5, 8)], 'CTR', 'CTR')
    case 'fShapes': return out('FS', fsScene(0, 1, 'cols', { ref: fsRef(1, 4, 'cols') }), [say('Here are two squares. They are the same size, so they are the same whole.'), say('The first square is cut into 4 equal parts, side by side. 1 part is shaded: 1/4.'), m('cut', 204, 'Cut the second square into 4 equal parts a different way.'),
      m('add', 1, 'Shade 1 part of the second square. It is 1 of 4 equal parts too: 1/4.'), m('mark', 4, 'Check with the small squares. Each shaded part covers 4 small squares.'), say('The parts do not look the same. But each is 1/4 of the same-sized whole, so they are the same amount.'),
      say('A fourth is a fourth, and a third is a third, however the whole is split.')],
      [sq('read', 1, 4, 'grid'), sq('build', 1, 4, 'cols'), why('Both squares are the same size. Each has 1 of 2 equal parts shaded. Are the shaded parts the same amount?', 'Yes. Each is 1/2 of the same-sized whole.', 'No. The triangle is more.', 'No. The rectangle is more.', 0, fsScene(1, 2, 'diag', { ref: fsRef(1, 2, 'cols') })), sq('build', 1, 3, 'cols')],
      [sq('build', 1, 2, 'rows'), sq('read', 1, 8, 'diag'), why('Finish the sentence. A third is a third, however the whole is split, because…', 'it is 1 of 3 equal parts of the same-sized whole', 'all thirds have the same shape', 'thirds are always long pieces', 1, fsScene(1, 3, 'rows', { ref: fsRef(1, 3, 'cols') })), sq('build', 2, 4, 'rows')], 'FS', 'FS')
    case 'cDen': return out('FB', twoBars(0, 8, { den: 8, n: 3 }), [say('The top bar shows 3/8.'), m('add', 5, 'The bottom bar shows 5/8. It is the same-sized whole.'), say('Both bars are cut into eighths, so the pieces are the same size.'), say('Count the pieces. 5 pieces is more than 3 pieces.'),
      say('5/8 is more than 3/8. We write 5/8 > 3/8.'), say('When the bottom numbers are the same, the fraction with the bigger top number is more.')],
      [cmp(3, 6, 5, 6), sg(2, 4, 3, 4), why('Finish the sentence. 5/8 is more than 3/8 because…', 'the pieces are the same size, and 5 pieces is more than 3 pieces', '8 is more than 5', 'eighths are bigger than thirds', 1, twoRows([{ n: 5, den: 8 }, { n: 3, den: 8 }])), sg(7, 8, 4, 8)],
      [sg(2, 3, 1, 3), cmp(4, 8, 6, 8, 'less'), sg(5, 6, 5, 6), sg(3, 4, 1, 4)], 'FC')
    case 'cNum': return out('FB', twoBars(0, 6, { den: 3, n: 2 }), [say('The top bar shows 2/3.'), m('add', 2, 'The bottom bar shows 2/6. It is the same-sized whole.'), say('Both fractions have 2 pieces. But the pieces are not the same size.'), say('Thirds are bigger than sixths, because the whole is cut into fewer pieces.'),
      say('2 big pieces are more than 2 small pieces. 2/3 is more than 2/6. We write 2/3 > 2/6.'), say('When the top numbers are the same, the fraction with the bigger pieces is more. Bigger pieces have the smaller bottom number.')],
      [cmp(2, 3, 2, 6), sg(3, 4, 3, 8), why('Finish the sentence. 2/3 is more than 2/6 because…', 'both have 2 pieces, and thirds are bigger than sixths', '3 is less than 6, so 2/3 is less', 'sixths are bigger than thirds', 2, twoRows([{ n: 2, den: 3 }, { n: 2, den: 6 }])), sg(2, 6, 2, 4)],
      [sg(3, 8, 3, 6), cmp(2, 4, 2, 8, 'less'), sg(5, 8, 5, 6), sg(3, 4, 3, 6)], 'FC')
    case 'mName': return out('FB', fbScene(8, 4, { wholes: 3, joined: 2 }), [say('Here are 2 whole bars.'), m('add', 3, 'Here are 3 more pieces. Each piece is 1/4.'), say('2 wholes and 3/4. We write 2 3/4. We say two and three fourths.'), say('A mixed number has a whole number and a fraction. The wholes come first, then the pieces.'),
      say('2 3/4 is more than 2 and less than 3.')],
      [read(7, 4, true), build(5, 3, { mixed: true }), why('Finish the sentence. In 2 1/3, the 2 tells me…', 'there are 2 wholes', 'there are 2 pieces', 'the whole is cut into 2 pieces', 1, fbScene(7, 3, { joined: 2 })), read(13, 6, true)],
      [build(9, 4, { mixed: true }), read(8, 3, true), why('Which is more: 1 3/4 or 2 1/4?', '2 1/4, because 2 wholes is more than 1 whole', '1 3/4, because 3/4 is more than 1/4', 'They are equal', 0), build(11, 8, { mixed: true })])
    case 'mToFrac': return out('FB', fbScene(5, 4, { joined: 1 }), [say('Here is 1 1/4: 1 whole and 1/4.'), m('cut', 0, 'Cut the whole into fourths. 1 whole is the same as 4/4.'), say('Now count every piece: 4/4 and 1/4 more.'), say('1 1/4 is the same as 4/4 + 1/4, which is 5/4.'),
      say('To change a mixed number to a fraction, cut every whole into pieces and count all the pieces.')],
      [imp(5, 3), imp(7, 4), why('Finish the sentence. 1 3/4 is the same as 7/4 because…', '1 whole is 4/4, and 4/4 + 3/4 = 7/4', '1 + 3 + 4 = 8', 'the 1 and the 3 make 13', 2, fbScene(7, 4, { joined: 1 })), imp(9, 4)],
      [imp(7, 6), imp(11, 4), parts(3, [3, 2], [1], { mixed: true }), imp(13, 5)])
    // ---- Without models (her answer, December 1, 2026: "models show back up if they miss the problem"). Show Me works one example on the
    // bars, covers them, and works the next with numbers only. In both practice steps the bars stay away until a miss.
    case 'nAdd': return out('FB', fbScene(0, 8), [say('Let’s add 2/8 + 3/8. First with the bars.'), m('add', 2, 'Here is 2/8.'), m('flip', 3, 'Add 3/8 more. The pieces are all eighths: 5 pieces. 2/8 + 3/8 = 5/8.'), m('jump', 1, 'Now cover the bars and add 3/8 + 4/8 with numbers only.'),
      say('The pieces are all eighths, so the bottom number stays 8.'), say('Add the top numbers: 3 + 4 = 7. So 3/8 + 4/8 = 7/8.'), say('Subtracting works the same way. 7/8 − 2/8: the pieces stay eighths, and 7 − 2 = 5. So 7/8 − 2/8 = 5/8.')],
      [nf(2, '+', 3, 6), nf(5, '-', 2, 8), why('Finish the sentence. In 3/8 + 2/8 the bottom number stays 8 because…', 'the pieces are still eighths, and only how many there are changes', '8 is the biggest number', 'the bottom number is never used', 0), nf(4, '+', 5, 6)],
      [nf(7, '-', 3, 10), nf(3, '+', 3, 4), nf(4, '+', 3, 5), nf(5, '-', 1, 6)])
    case 'nMix': return out('FB', fbGrouped(5, 6, 4), [say('Let’s add 1 1/4 + 1 2/4. First with the bars: wholes with wholes, pieces with pieces.'), say('1 + 1 = 2 wholes. 1/4 + 2/4 = 3/4. So 1 1/4 + 1 2/4 = 2 3/4.'), m('jump', 1, 'Now cover the bars and add 2 1/5 + 1 3/5 with numbers only.'),
      say('Add the wholes: 2 + 1 = 3. Add the pieces: 1/5 + 3/5 = 4/5. So 2 1/5 + 1 3/5 = 3 4/5.'), say('When the pieces make a whole, trade them. 1 3/4 + 1 3/4 is 2 wholes and 6/4. 6/4 is 1 whole and 2/4, so the answer is 3 2/4.'),
      say('To subtract, take wholes from wholes and pieces from pieces. Break a whole into pieces when you need more.')],
      [nf(5, '+', 6, 4, true), nf(11, '-', 5, 4, true), why('Finish the sentence. To add 1 2/5 + 2 1/5 with numbers only, I add…', 'the wholes, then the pieces: 3 wholes and 3/5', 'all four numbers: 1 + 2 + 2 + 1', 'only the wholes', 1), nf(7, '+', 7, 4, true)],
      [nf(8, '+', 4, 3, true), nf(9, '-', 3, 4, true), nf(10, '+', 7, 6, true), nf(13, '-', 5, 8, true)])
    case 'nUnlike': return out('FB', fbScene(0, 1, { rows: [{ n: 1, den: 2 }, { n: 1, den: 4 }] }), [say('Let’s add 1/2 + 1/4. First with the bars.'), m('cut', 104, 'Cut the half into fourths. 1/2 is the same as 2/4.'), m('join', 0, 'Put them together: 2/4 + 1/4 = 3/4.'), m('jump', 1, 'Now cover the bars and add 1/3 + 1/6 with numbers only.'),
      say('The pieces are not the same size. A third can be cut into 2 sixths, so 1/3 is the same as 2/6.'), say('Now both are sixths: 2/6 + 1/6 = 3/6. So 1/3 + 1/6 = 3/6.'), say('I need same-sized pieces to add fractions because I can only count pieces together when they are the same size.')],
      [nu(1, 2, '+', 1, 8, R), nu(5, 6, '-', 1, 3, R), why('Finish the sentence. Before I add 1/2 + 1/3, I write them as 3/6 + 2/6 because…', 'I can only add pieces that are the same size', '6 is the biggest number', 'the top numbers must be different', 2), nu(1, 2, '+', 1, 3, R)],
      [nu(3, 4, '-', 1, 2, R), nu(2, 3, '+', 1, 6, R), nu(1, 2, '-', 1, 3), nu(1, 4, '+', 1, 3)])
    case 'nUnlikeMix': return out('FB', fbScene(0, 1, { wholes: 3, rows: [{ n: 3, den: 2 }, { n: 5, den: 4 }] }), [say('Let’s add 1 1/2 + 1 1/4. First with the bars.'), m('cut', 104, 'Cut the half into fourths. 1 1/2 is the same as 1 2/4.'), m('join', 0, 'Put them together: 2 wholes and 3/4.'),
      m('jump', 1, 'Now cover the bars and subtract 2 1/4 − 1/2 with numbers only.'), say('Make the pieces the same size first: 1/2 is the same as 2/4. So this is 2 1/4 − 2/4.'), say('There is only 1/4, so break 1 whole into 4/4. Now 2 1/4 is 1 whole and 5/4.'), say('5/4 − 2/4 = 3/4. So 2 1/4 − 1/2 = 1 3/4.')],
      [nu(4, 3, '+', 7, 6, MR), nu(5, 2, '-', 5, 4, MR), why('Finish the sentence. To subtract 2 1/4 − 1/2 with numbers only, first I…', 'write 1/2 as 2/4 so the pieces are the same size', 'take 1 away from 2', 'subtract the bottom numbers', 1), nu(7, 4, '+', 3, 2, MR)],
      [nu(9, 4, '-', 3, 2, MR), nu(3, 2, '+', 9, 8, MR), nu(7, 3, '-', 5, 6, M), nu(5, 4, '+', 4, 3, M)])
  }
}
/** Questions on a Kinder counting skill, in its own kind (the warm-up of the next lesson, and its own mastery check). */
function recipeItems(skill: DraftSkill, recipe: Recipe, k: number, seed: number): Item[] {
  if (isFractionRecipe(recipe)) { const bank = fractionBank(recipe); return Array.from({ length: Math.min(k, bank.length) }, (_, i) => bank[(seed + i) % bank.length]) }
  const r = skillRange(skill), lo = r.lo <= 1 ? 0 : r.lo
  return Array.from({ length: k }, (_, i): Item => {
    const x = seed + i
    if (recipe === 'sequence' && r.hi > 100) { const up = i % 2 === 0, d = crossing(x); return gapItem(up ? d - 2 : d + 2, up ? 1 : -1, 2 + (i % 2), i) }   // the missing number is at the decade
    if (recipe === 'skip') {
      if (i % 2 === 0) return i % 4 === 0 ? gapItem(5 * (1 + (x % 8)), 5, 2 + (x % 2), i) : gapItem(2 * (1 + (x % 10)), 2, 2 + (x % 2), i)
      const look = GROUP_LOOKS[x % GROUP_LOOKS.length], g = GROUP_WORDS[look]!, each = pileEach(look), k = 3 + (x % 5), total = k * each
      // The wrong choices are counting the groups as ones, and one jump too many or too few.
      return choiceItem(`How many ${g.unit}? ${g.fact}`, total, [k, i % 4 === 1 ? total + each : total - each], `Count by ${g.by}. ${g.fact}`, { scene: pileScene(k, { look, layout: k > 5 ? 'rows' : 'line' }) })
    }
    if (recipe === 'lookParts') { const kind = i % 3, n = kind === 0 ? 11 + (x % 9) : kind === 1 ? 5 + (x % 7) : 6 + (x % 5), shown: LookShown = kind === 1 ? 'domino' : 'frame'; return { ...lookItem(n, shown, i), scene: lookScene(n, shown, undefined, lookParts(n, shown) ?? undefined) } }
    if (recipe === 'numeral120') { const n = i % 4 === 3 ? BIG[x % BIG.length] : TWO_DIGIT[(x * 3) % TWO_DIGIT.length]; if (i % 2) return sayItem(n); const it = draftItem('B10', n, i + seed, 'draft'); return i % 4 === 2 ? { ...it, scene: { ...shownScene('B10', n), sticks: true } as Scene } : it }
    if (recipe === 'numeral1200') {
      const n = TO_1200[(x * 5) % TO_1200.length], c = hearChoices(n)
      if (i % 4 === 0) return { id: nid('q'), prompt: 'What number does the chart show?', scene: shownScene('PVC', n), choices: c.map(written) as [string, string, string], answer: c.indexOf(n) as 0 | 1 | 2, whyWrong: 'Read each place: thousands, hundreds, tens, ones. A zero means none of that place.', source: 'draft' }
      return i % 4 === 1 ? sayItem(n) : wordItem(n, i % 4 === 3)
    }
    const pool = POOLS[recipe]
    if (pool) {
      // The same four questions at every size: a picture to read, a number said aloud, words to a number, a number to its words.
      const n = pool[(x * 5) % pool.length], c = hearChoices(n), grid = recipe === 'decimals100'
      if (i % 4 === 0) return { id: nid('q'), prompt: grid ? 'What decimal is shaded?' : 'What number do the disks show?', scene: grid ? shownScene('US', n) : { ...pvcScene(n), disks: true }, choices: c.map(written) as [string, string, string], answer: c.indexOf(n) as 0 | 1 | 2,
        whyWrong: grid ? 'One whole grid is 1. One strip is one tenth. One small square is one hundredth.' : decimalsOf(n) > 0 ? 'Count the disks in each place. After the point come tenths, hundredths, then thousandths. An empty place gets a zero.' : 'Count the disks in each place. An empty place gets a zero.', source: 'draft' }
      return i % 4 === 1 ? sayItem(n) : wordItem(n, i % 4 === 3)
    }
    if (recipe === 'countOnK') {
      // Runs that cross 10,000, 20,000 or 30,000 by thousands, forward and back, and runs by ten thousands inside 100,000.
      const rest = 100 * (1 + (x % 9)) + 10 * (1 + (x % 8)), kind = i % 4
      return kind === 0 ? gapItem(7000 + rest, 1000, 2 + (i % 2), i) : kind === 1 ? gapItem(10000 * (1 + (x % 5)) + 4000 + rest, 10000, 3, i) : kind === 2 ? gapItem(32000 + rest, -1000, 2, i) : gapItem(10000 * (1 + (x % 8)) + 7000 + rest, 1000, 3, i)
    }
    if (recipe === 'countOn') {
      // Runs that cross a hundred or 1,000: by tens, by hundreds, back by tens, and by tens across 1,000.
      const ones = 1 + (x % 9), h = 100 * (2 + (x % 7)), kind = i % 4
      return kind === 0 ? gapItem(h + 70 + ones, 10, 2 + (i % 2), i) : kind === 1 ? gapItem(700 + 10 * (x % 9) + ones, 100, 3, i) : kind === 2 ? gapItem(h + 20 + ones, -10, 2, i) : gapItem(970 + ones, 10, 3, i)
    }
    if (recipe === 'sequence') { const up = i % 2 === 0, a = lo + ((x * 3) % Math.max(1, r.hi - lo - 3)); return gapItem(up ? a : a + 4, up ? 1 : -1, 2 + (i % 2), i) }
    if (recipe === 'tens') return i % 2 === 0 ? gapItem(10 * (1 + (x % 5)), 10, 2 + (i % 2), i) : gapItem(10 * (2 + (x % 7)) - 3, 1, 3, i)
    if (recipe === 'sets') { const n = spread(r.lo, r.hi, k, seed)[i], st = setFor(i, seed); return pileItem(n, i + seed, r.hi > 10 && i % 2 === 0 ? 'stick' : st.look, st.layout, 'draft') }
    if (recipe === 'look') { const frame = i % 3 === 2; return lookItem(frame ? 6 + (x % 4) : 2 + (x % 4), frame ? 'frame' : i % 2 ? 'scatter' : 'dice', i) }
    if (recipe === 'teenNames') return sayItem(TEENS[x % TEENS.length])
    if (recipe === 'tenAndMore') { const more = 1 + ((x * 2) % 9), n = 10 + more; return i % 2 === 0 ? choiceItem(`10 and ${more} more make __`, n, [i % 4 === 0 ? n + 1 : n - 1, more], 'Fill one ten frame. Then count on from 10.') : draftItem('TF', n, i + seed, 'draft') }
    const n = spread(r.lo <= 1 ? 0 : r.lo, r.hi, k, seed)[i]                    // numeral: the amount, or the number said aloud
    return i % 2 === 0 ? draftItem('TF', n, i + seed, 'draft') : sayItem(Math.max(1, n))
  })
}
/** Show Me, the two practice steps and the mastery check for a Kinder counting skill. */
function recipeLesson(skill: DraftSkill, recipe: Recipe, tool: ToolCode, seed: number): Pick<LessonSteps, 'showMe' | 'together' | 'yourself' | 'mastery'> {
  if (isFractionRecipe(recipe)) return fractionLesson(recipe)
  const r = skillRange(skill), lo = r.lo <= 1 ? 0 : r.lo, P = (x: Omit<Problem, 'id'>): Problem => ({ id: nid('p'), ...x })
  const m = (act: MoveAct, value: number, caption: string): Move => ({ id: nid('m'), act, value, caption })
  const at = (i: number, room: number) => lo + ((seed * 3 + i * 4) % Math.max(1, r.hi - lo - room + 1))
  const steps = (tl: ToolCode, show: { start: Scene; moves: Move[] }, together: Problem[], yourself: Problem[]) => ({ showMe: { tool: tl, ...show, readAloud: true }, together: { tool: tl, prompts: 'guided' as const, problems: together },
    yourself: { tool: tl, problems: yourself }, mastery: { items: recipeItems(skill, recipe, 4, seed + 5), passMark: DEFAULT_PASS_MARK } })
  if (recipe === 'numeral1200') {
    // Both tools: the place value chart with prompts, base-ten blocks without. Each step builds one, reads one, matches words and hears one.
    const n = (i: number) => TO_1200[(seed + i) % TO_1200.length], W = (a: number, b: number) => P({ kind: 'match', target: a, nums: [...new Set([a, mixUp(a), b])].length === 3 ? [a, mixUp(a), b] : [a, mixUp(a), like1200(b, 1)], words: true })
    const ex = n(0), chart = pvcScene(ex), moves = [m('say', 0, `Let's write ${written(ex)} in the place value chart. Say it: ${numberName(ex)}.`)]
    chart.digits.forEach((d, i) => { const place = chart.top - i; moves.push(d > 0 ? m('add', d * 10 ** place, `${d} ${PLACE_NAMES[place][d === 1 ? 0 : 1]}`) : m('say', 0, `No ${PLACE_NAMES[place][1]}, so the ${PLACE_NAMES[place][1]} place gets a zero.`)) })
    moves.push(m('say', 0, `We write ${written(ex)}. Every place has a digit.`))
    const B = (kind: 'build' | 'read', target: number) => P({ kind, target })
    return { showMe: { tool: 'PVC', start: { ...chart, digits: chart.digits.map(() => 0) }, moves, readAloud: true },
      together: { tool: 'PVC', prompts: 'guided', problems: [B('build', n(1)), B('read', n(2)), W(n(3), n(4)), P({ kind: 'hear', target: n(5) })] },
      yourself: { tool: 'B10', problems: [B('read', n(6)), B('build', n(7)), W(n(8), n(9)), P({ kind: 'hear', target: n(10) })] },
      mastery: { items: recipeItems(skill, recipe, 4, seed + 5), passMark: DEFAULT_PASS_MARK } }
  }
  const pool = POOLS[recipe]
  if (pool) {
    // Grades 3 to 5 keep the Grade 2 shape: each practice step builds one, reads one, matches three and hears one. The example is never practised.
    const rot = pool.map((_, i) => pool[(seed + i) % pool.length]), tenths = (x: number) => Math.floor(x * 10) % 10
    // The example shows what is new: a five-digit number, a number with an empty period and two full ones, a decimal with tenths and hundredths, a decimal in thousandths.
    const periods = (x: number) => [1e6, 1e3, 1].filter(size => size <= x).map(size => Math.floor(x / size) % 1000)
    const ex = rot.find(x => (recipe === 'numeral100k' ? x >= 10000 && x < 100000 : recipe === 'decimals100' ? x < 0.5 && decimalsOf(x) === 2 && tenths(x) > 1 : recipe === 'decimals1000' ? decimalsOf(x) === 3 : periods(x).filter(Boolean).length > 1 && periods(x).includes(0))) ?? rot[0]
    const rest = rot.filter(x => x !== ex), n = (i: number) => rest[i % rest.length], B = (kind: 'build' | 'read', target: number, disks = false) => P({ kind, target, ...(disks ? { disks: true } : {}) })
    const W = (a: number, b: number, words = true) => { const mix = mixUpAny(a); let c = b; for (let k = 1; c === a || c === mix; k++) c = likeNumber(b, k); return P({ kind: 'match', target: a, nums: [a, mix, c], ...(words ? { words: true } : {}) }) }
    // The match starts from whichever of its two numbers is not mixed up with a number the step has just used.
    const M = (i: number, words = true) => { const [a, b] = [n(i - 2), n(i - 1)].includes(mixUpAny(n(i))) ? [n(i + 1), n(i)] : [n(i), n(i + 1)]; return W(a, b, words) }
    const mastery = { items: recipeItems(skill, recipe, 4, seed + 5), passMark: DEFAULT_PASS_MARK }
    if (recipe === 'decimals100') {
      // On decimal grids first (a strip is a tenth, a small square a hundredth), then on the place value chart without prompts.
      const t = tenths(ex), h = Math.round(ex * 100) % 10
      const moves = [m('say', 0, 'This grid is one whole. It is cut into 100 small squares. Each small square is one hundredth.'),
        ...Array.from({ length: t }, (_, i) => m('add', 10, i === 0 ? 'Ten hundredths fill one strip. One strip is one tenth: 0.1' : `${i + 1} tenths: 0.${i + 1}`)),
        m('add', h, `${h} more hundredth${h === 1 ? '' : 's'}.`), m('say', 0, `${t} tenth${t === 1 ? '' : 's'} and ${h} hundredth${h === 1 ? '' : 's'} are ${Math.round(ex * 100)} hundredths. We write ${written(ex)}. We say ${numberWords(ex)}.`)]
      return { showMe: { tool: 'US', start: usScene(0, 100), moves, readAloud: true },
        together: { tool: 'US', prompts: 'guided', problems: [B('build', n(0)), B('read', n(1)), M(2, false), P({ kind: 'hear', target: n(4) })] },
        yourself: { tool: 'PVC', problems: [B('read', n(5)), B('build', n(6)), M(7), P({ kind: 'hear', target: n(9) })] }, mastery }
    }
    const chart = pvcScene(ex), moves: Move[] = []
    if (recipe === 'numeralBillion') {
      // One period at a time, the way the number is said: millions, thousands, then the ones.
      moves.push(m('say', 0, `Let's write ${written(ex)}. Big numbers are read in groups of three places: millions, thousands, ones.`))
      for (const [size, name] of [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand'], [1, '']] as Array<[number, string]>) {
        if (size > ex) continue
        const part = Math.floor(ex / size) % 1000
        moves.push(part > 0 ? m('add', part * size, `${wholeWords(part).replace(/^./, c => c.toUpperCase())}${name ? ` ${name}` : ''}.`) : m('say', 0, name ? `No ${name}s, so those three places get zeros.` : 'No hundreds, tens or ones, so the last three places get zeros.'))
      }
      moves.push(m('say', 0, `We write ${written(ex)}, with a comma between the groups. We say ${numberWords(ex)}.`))
    } else {
      const dec = recipe === 'decimals1000'
      moves.push(m('say', 0, dec ? `Let's write ${written(ex)} in the place value chart. After the point come tenths, hundredths and thousandths.` : `Let's write ${written(ex)} in the place value chart. Say it: ${numberName(ex)}.`))
      chart.digits.forEach((d, i) => { const place = chart.top - i; moves.push(d > 0 ? m('add', d * 10 ** (place - chart.low), `${d} ${PLACE_NAMES[place][d === 1 ? 0 : 1]}`) : m('say', 0, `No ${PLACE_NAMES[place][1]}, so the ${PLACE_NAMES[place][1]} place gets a zero.`)) })
      moves.push(m('say', 0, dec ? `We write ${written(ex)}. The last digit is in the thousandths place, so we say ${numberWords(ex)}.` : `We write ${written(ex)}, with a comma after the thousands. Every place has a digit.`))
    }
    // With prompts the chart holds digits; without, place value disks (to read at every size, and to build to 100,000).
    return { showMe: { tool: 'PVC', start: { ...chart, digits: chart.digits.map(() => 0) }, moves, readAloud: true },
      together: { tool: 'PVC', prompts: 'guided', problems: [B('build', n(0)), B('read', n(1)), M(2), P({ kind: 'hear', target: n(4) })] },
      yourself: { tool: 'PVC', problems: [B('read', n(5), true), B('build', n(6), recipe === 'numeral100k'), M(7), P({ kind: 'hear', target: n(9) })] }, mastery }
  }
  if (recipe === 'countOnK') {
    // By thousands across 10,000, 20,000 and 30,000, and by ten thousands inside 100,000. Mostly forward; one run back.
    const rest = 100 * (2 + (seed % 7)) + 40, C = (by: number, from: number) => P({ kind: 'count', start: from, target: from + (by === 10000 ? 4 : 5) * by, other: by }), F = (step: number, from: number, gaps: number[]) => P({ kind: 'fill', start: from, other: step, gaps, target: from + 4 * step })
    const from = 7000 + rest, show = { start: { ...pvcScene(from, 4), disks: true },
      moves: [m('say', 0, `Let's count on by thousands from ${written(from)}. Watch the thousands place.`), m('add', 1000, written(from + 1000)), m('add', 1000, written(from + 2000)), m('add', 1000, 'That makes 10 thousands. Trade them for 1 ten thousand.'), m('trade', 0, written(from + 3000)), m('add', 1000, written(from + 4000)),
        m('say', 0, `${numberRun([from, from + 1000, from + 2000, from + 3000, from + 4000])}. One thousand more each time. The hundreds, tens and ones never change.`)] }
    return { showMe: { tool: 'PVC', ...show, readAloud: true },
      together: { tool: 'NL', prompts: 'guided', problems: [C(1000, 6000 + rest), F(1000, 17000 + rest, [2, 3]), C(10000, 20000 + 3000 + rest), F(10000, 50000 + 6000 + rest, [2, 3])] },
      yourself: { tool: 'NL', problems: [F(1000, 27000 + rest, [1, 3]), C(10000, 40000 + 5000 + rest), F(-1000, 42000 + rest, [2, 3]), C(1000, 8000 + rest)] },
      mastery: { items: recipeItems(skill, recipe, 4, seed + 5), passMark: DEFAULT_PASS_MARK } }
  }
  if (recipe === 'countOn') {
    // By tens from any number and by hundreds, always across a hundred or 1,000. Mostly forward; one run back.
    const ones = 1 + (seed % 9), h = (i: number) => 100 * (2 + ((seed + i) % 6))
    const C = (by: number, from: number) => P({ kind: 'count', start: from, target: from + (by === 100 ? 4 : 5) * by, other: by }), F = (step: number, from: number, gaps: number[]) => P({ kind: 'fill', start: from, other: step, gaps, target: from + 4 * step })
    const from = 370 + ones, show = { start: { tool: 'PVC' as const, top: 2, low: 0, digits: String(from).split('').map(Number), disks: true },
      moves: [m('say', 0, `Let's count on by tens from ${from}. Watch the tens place.`), m('add', 10, String(from + 10)), m('add', 10, String(from + 20)), m('add', 10, 'Ten tens! Trade them for one hundred.'), m('trade', 0, String(from + 30)), m('add', 10, String(from + 40)),
        m('say', 0, `${numberRun([from, from + 10, from + 20, from + 30, from + 40])}. Ten more each time. The ones never change.`)] }
    return { showMe: { tool: 'PVC', ...show, readAloud: true },
      together: { tool: 'NL', prompts: 'guided', problems: [C(10, h(0) + 60 + ones), F(10, h(1) + 80 + ones, [2, 3]), C(100, h(2) - 100 + 80 + ones), F(100, 750 + ones, [2, 3])] },
      yourself: { tool: 'NL', problems: [F(10, h(3) + 60 + ones, [1, 3]), C(100, 780 + ones), F(-10, h(4) + 20 + ones, [2, 3]), C(10, 970 + ones)] },
      mastery: { items: recipeItems(skill, recipe, 4, seed + 5), passMark: DEFAULT_PASS_MARK } }
  }
  if (recipe === 'sequence' && r.hi > 100) {
    // To 120 from any number: every count and every run of blanks crosses a decade or 100, forward or back.
    const c = (i: number, up: boolean) => { const d = crossing(seed + i); return P({ kind: 'count', start: up ? d - 2 - (i % 2) : d + 2, target: up ? d + 2 : d - 3 }) }
    const f = (i: number, up: boolean, gaps: number[]) => { const d = crossing(seed + i + 1); return P({ kind: 'fill', start: up ? d - 2 : d + 2, other: up ? 1 : -1, gaps, target: up ? d + 2 : d - 2 }) }
    return steps(tool, activityShowMe(tool, P({ kind: 'count', start: 98, target: 102 })), [c(0, true), f(0, true, [2, 3]), c(1, false), f(1, false, [2, 3])], [f(2, true, [1, 3]), c(3, false), f(3, false, [1, 2]), c(4, true)])
  }
  if (recipe === 'skip') {
    // On the board, with no tool, and with real things that come in groups: pairs of shoes, hands, tally marks, nickels, dimes, bundles.
    const board: ToolCode = 'HB', k = (i: number) => 3 + ((seed + i * 2) % 5)
    const G = (i: number, look: PileLook, way: PileWay) => P({ kind: 'read', target: k(i) * pileEach(look), set: { way, look, layout: k(i) > 5 ? 'rows' : 'line' } })
    const C = (by: number, from: number) => P({ kind: 'count', start: from, target: from + 5 * by, other: by }), F = (by: number, from: number, gaps: number[]) => P({ kind: 'fill', start: from, other: by, gaps, target: from + 4 * by })
    const hands = 6, show = { start: pileScene(hands, { way: 'tag', look: 'hand', layout: 'rows', tally: true }), moves: [m('say', 0, 'How many fingers? Each hand has 5 fingers. Count by fives.'), ...Array.from({ length: hands }, (_, i) => m('add', 1, String((i + 1) * 5))), m('say', 0, `5, 10, 15, 20, 25, 30. ${hands} hands have 30 fingers.`)] }
    return { showMe: { tool: 'CTR', ...show, readAloud: true },
      together: { tool: board, prompts: 'guided', problems: [C(2, 2 * (1 + (seed % 4))), G(0, 'shoes', 'tag'), C(5, 5 * (1 + (seed % 3))), G(1, 'tally', 'line')] },
      yourself: { tool: board, problems: [F(2, 2 * (2 + (seed % 5)), [2, 3]), G(2, 'nickel', 'cup'), F(5, 5 * (2 + (seed % 6)), [1, 3]), G(3, 'dime', 'tag')] },
      mastery: { items: recipeItems(skill, recipe, 4, seed + 5), passMark: DEFAULT_PASS_MARK } }
  }
  if (recipe === 'lookParts') {
    const L = (target: number, shown: LookShown) => { const parts = lookParts(target, shown); return P({ kind: 'look', target, shown, ...(parts ? { parts } : {}) }) }, s2 = seed % 2
    const show = { start: blankScene('TF', 14), moves: [m('say', 0, 'Don’t count one by one. Look for parts you know.'), m('add', 10, 'A full ten frame is 10.'), m('add', 4, 'Here are 4 more.'), m('say', 0, '10 and 4 make 14. You can see 14 quickly.')] }
    return steps('TF', show, [L(8, 'frame'), L(7, 'domino'), L(14 - s2, 'frame'), L(9, 'dice')], [L(16 + s2, 'frame'), L(9 + s2, 'domino'), L(6 + s2, 'frame'), L(19 - 3 * s2, 'frame')])
  }
  if (recipe === 'numeral120') {
    // The same number on blocks, on sticks and bundles, as a numeral and said aloud. Matches pair a number with its tens and ones swapped.
    const a = seed % TWO_DIGIT.length, two = (i: number) => TWO_DIGIT[(a + i) % TWO_DIGIT.length], big = (i: number) => BIG[(seed + i) % BIG.length]
    const B = (kind: 'build' | 'read', target: number, sticks = false) => P({ kind, target, ...(sticks ? { sticks: true } : {}) }), M = (x: number, y: number) => P({ kind: 'match', target: x, nums: [x, x < 100 ? swapDigits(x) : x - 100 + 10, y] })
    return steps('B10', { start: blankScene('B10', two(0)), moves: draftMoves('B10', two(0)) }, [B('build', two(1)), B('read', two(2), true), M(two(3), two(5)), P({ kind: 'hear', target: two(4) })],
      [B('read', big(0)), B('build', two(6), true), M(two(7), big(1)), P({ kind: 'hear', target: big(2) })])
  }
  if (recipe === 'sequence') {
    // On the tool, then with no tool: count along, and the same count with numbers missing, forward and back.
    const c = (i: number, up: boolean) => { const len = Math.min(3 + ((seed + i) % 3), r.hi - lo), a = at(i, len); return P({ kind: 'count', start: up ? a : a + len, target: up ? a + len : a }) }
    const f = (i: number, up: boolean, gaps: number[]) => { const a = at(i + 2, 4); return P({ kind: 'fill', start: up ? a : a + 4, other: up ? 1 : -1, gaps, target: up ? a + 4 : a }) }
    const first = c(0, true)
    return steps(tool, activityShowMe(tool, first), [c(1, true), f(1, true, [2, 3]), c(2, false), f(2, false, [2, 3])], [f(3, true, [1, 3]), c(4, false), f(4, false, [1, 2]), c(5, true)])
  }
  if (recipe === 'tens') {
    const dec = (i: number) => 20 + 10 * ((seed + i * 2) % 7), ones = (i: number, up: boolean) => { const d = dec(i); return P({ kind: 'count', start: up ? d - 3 : d + 2, target: up ? d + 2 : d - 3 }) }
    const tens = (i: number) => { const a = 10 * (1 + ((seed + i) % 4)); return P({ kind: 'count', start: a, target: a + 40, other: 10 }) }
    const fOnes = (i: number, up: boolean, gaps: number[]) => { const d = dec(i + 1); return P({ kind: 'fill', start: up ? d - 2 : d + 2, other: up ? 1 : -1, gaps, target: up ? d + 2 : d - 2 }) }
    const fTens = (i: number, gaps: number[]) => { const a = 10 * (1 + ((seed + i * 3) % 5)); return P({ kind: 'fill', start: a, other: 10, gaps, target: a + 40 }) }
    const show = { start: blankScene(tool, 100), moves: [m('say', 0, 'Let’s count by tens to 50.'), ...[10, 20, 30, 40, 50].map(n => (tool === 'HB' ? m('mark', n, String(n)) : m('jump', n, String(n)))), m('say', 0, 'Each one is ten more: 10, 20, 30, 40, 50. On the board, ten more is one row down.')] }
    return steps(tool, show, [ones(0, true), fOnes(0, true, [2, 3]), tens(1), fTens(1, [2, 3])], [fTens(2, [1, 3]), ones(3, true), fOnes(3, false, [2, 3]), tens(4)])
  }
  if (recipe === 'sets') {
    // A different way to count each time. To 10: the cup, touching, lining up. 11 to 20 adds ten frames, and sticks that bundle into a ten.
    const teens = r.hi > 10, nums = spread(r.lo, r.hi, 9, seed), looks: PileLook[] = ['bear', 'star', 'button', 'cube', 'counter'], layouts: PileLayout[] = ['scatter', 'line', 'circle', 'rows']
    const st = (i: number, way: PileWay, again = false): ProblemSet => ({ way, look: way === 'bundle' ? 'stick' : looks[(i + seed) % looks.length], layout: layouts[(i * 3 + seed) % layouts.length], ...(again ? { again: true } : {}) })
    const read = (i: number, way: PileWay, again = false) => P({ kind: 'read', target: nums[i + 1], set: st(i, way, again) }), out = (i: number) => P({ kind: 'build', target: nums[i + 1], set: st(i, 'cup') })
    const ex = Math.max(nums[0], Math.min(r.hi, r.lo + 4))
    const show = teens
      ? { start: pileScene(ex, { way: 'bundle', look: 'stick', layout: 'scatter', tally: true }), moves: [m('say', 0, `How many sticks? Move each one over and count. Ten make a bundle.`), ...Array.from({ length: ex }, (_, i) => m('add', 1, i === 9 ? '10. Ten sticks make one bundle.' : String(i + 1))), m('say', 0, `One bundle of ten and ${ex - 10} more. There are ${ex} sticks.`)] }
      : draftShowMe('CTR', ex, true)
    return teens
      ? steps('CTR', show, [read(0, 'frames'), read(1, 'bundle'), out(2), read(3, 'line', true)], [read(4, 'bundle'), read(5, 'frames'), out(6), read(7, 'tag', true)])
      : steps('CTR', show, [read(0, 'cup'), read(1, 'tag', true), out(2), read(3, 'line')], [read(4, 'line'), read(5, 'cup', true), out(6), read(7, 'tag')])
  }
  if (recipe === 'look') {
    const L = (target: number, shown: LookShown) => P({ kind: 'look', target, shown }), s2 = seed % 2
    const show = { start: blankScene('TF', 5), moves: [m('say', 0, 'Don’t count. Just look.'), m('add', 3, '3. You can see 3 without counting.'), m('add', 2, 'Here are 2 more.'), m('say', 0, '3 and 2 make 5. You can see 5 all at once.')] }
    return steps('TF', show, [L(3, 'dice'), L(5, 'dice'), L(4 - s2, 'scatter'), L(6, 'frame')], [L(3 + s2, 'scatter'), L(4, 'dice'), L(7, 'frame'), L(5, 'scatter')])
  }
  if (recipe === 'teenNames') {
    const t = (i: number) => TEENS[(seed + i) % TEENS.length], three = (i: number) => [t(i), t(i + 3), t(i + 6)]
    return steps('TF', { start: blankScene('TF', t(0)), moves: draftMoves('TF', t(0)) }, [P({ kind: 'hear', target: t(1) }), P({ kind: 'read', target: t(2) }), P({ kind: 'hear', target: t(3) }), P({ kind: 'match', target: three(4)[0], nums: three(4) })],
      [P({ kind: 'hear', target: t(5) }), P({ kind: 'hear', target: t(6) }), P({ kind: 'read', target: t(7) }), P({ kind: 'match', target: three(8)[0], nums: three(8) })])
  }
  if (recipe === 'tenAndMore') {
    const t = (i: number) => TEENS[(seed + i * 2) % TEENS.length], fact = (i: number) => P({ kind: 'fact', start: 10, other: t(i) - 10, op: '+', target: t(i) })
    return steps('TF', { start: blankScene('TF', t(0)), moves: draftMoves('TF', t(0)) }, [P({ kind: 'build', target: t(1) }), fact(2), P({ kind: 'read', target: t(3) }), fact(4)], [fact(5), P({ kind: 'build', target: t(6) }), P({ kind: 'read', target: t(7) }), fact(8)])
  }
  // numeral: the number and the amount, both ways. To 10 includes zero.
  const zero = r.hi <= 10, first = zero ? 1 : Math.max(11, r.hi - 9), nums = Array.from({ length: 9 }, (_, i) => first + ((seed + i * 3) % 10)), three = (a: number, b: number, c: number) => [nums[a], nums[b], nums[c]]   // nine different numbers
  return steps('TF', { start: blankScene('TF', nums[0]), moves: draftMoves('TF', nums[0]) }, [P({ kind: 'build', target: nums[1] }), P({ kind: 'read', target: nums[2] }), P({ kind: 'match', target: nums[3], nums: three(3, 4, 5) }), P({ kind: 'hear', target: nums[6] })],
    [P({ kind: 'read', target: zero ? 0 : nums[7] }), P({ kind: 'build', target: nums[8] }), P({ kind: 'match', target: nums[0], nums: three(0, 2, 6) }), P({ kind: 'hear', target: nums[4] })])
}
/** The whole draft lesson for a skill. `prereq` is the skill the warm-up practices (or the skill itself when it has none). */
/** A lesson's draft, with a game stop on the lessons a game makes sense for (gameFor). */
export function draftLesson(skill: DraftSkill, prereq: DraftSkill | null): LessonSteps {
  const steps = draftSteps(skill, prereq), game = gameFor(skill)
  return game ? { ...steps, game } : steps
}
function draftSteps(skill: DraftSkill, prereq: DraftSkill | null): LessonSteps {
  const r = skillRange(skill), tool = toolFor(skill.tools, r.hi), seed = seedOf(skill.code), act = skillActivity(skill)
  const pr = prereq ?? skill
  const warm = skillItems(pr, 3, seed + 1).map((it, i) => ({ ...it, source: (i < 2 ? 'bank' : 'draft') as Item['source'] }))
  const base = { v: 1 as const, warmup: { items: warm }, rules: { ...DEFAULT_RULES }, hints: { ...DEFAULT_HINTS } }
  const recipe = skillRecipe(skill)
  if (recipe) {
    // The very first fraction lesson warms up by counting parts; the words-only lessons give every question a Hear it button.
    const first = recipe === 'e1Equal' ? { warmup: { items: countPartsItems() } } : {}, hear = isFractionRecipe(recipe) && WORDS_RECIPES.includes(recipe) ? { hear: true as const } : {}
    return { ...base, ...first, ...hear, ...recipeLesson(skill, recipe, recipe === 'sequence' && r.hi > 100 ? 'HB' : tool, seed) }
  }
  if (act && act.kind !== 'show') {
    const set = activitySet(skill, act, 9, seed), [show, ...rest] = set.problems
    return { ...base, showMe: { tool, ...activityShowMe(tool, show), readAloud: true },
      together: { tool, prompts: 'guided', problems: rest.slice(0, 4) }, yourself: { tool, problems: rest.slice(4, 8) },
      mastery: { items: activitySet(skill, act, 4, seed + 5).items, passMark: DEFAULT_PASS_MARK } }
  }
  const [show, ...rest] = spread(r.lo, r.hi, 9, seed)
  // Counting a set: three of every four problems show a set to count, one asks the student to make one. Other counting skills are the reverse.
  const sets = countsSets(skill), kind = (i: number): ProblemKind => ((i === 2) !== sets ? 'read' : 'build')
  const piles = sets && tool === 'CTR', withSet = (i: number) => (piles ? { set: setFor(i, seed) } : {})
  const together: Problem[] = [rest[0], rest[1], rest[2], rest[3]].map((n, i) => ({ id: nid('p'), kind: kind(i), target: n, ...withSet(i) }))
  const yourself: Problem[] = [rest[4], rest[5], rest[6], rest[7]].map((n, i) => ({ id: nid('p'), kind: kind(i), target: n, ...withSet(i + 4) }))
  const mastery = spread(r.lo, r.hi, 4, seed + 5).map((n, i) => piles ? pileItem(n, i + seed + 2, setFor(i, seed + 1).look, setFor(i, seed + 1).layout, 'draft') : draftItem(tool, n, i + seed + 2, 'draft'))
  // A set worth counting: the example has at least five (when the skill's numbers go that high), so there is something to count.
  const example = sets ? Math.max(show, Math.min(r.hi, r.lo + 4)) : show
  return { ...base, showMe: { tool, ...draftShowMe(tool, example, sets), readAloud: true },
    together: { tool, prompts: 'guided', problems: together }, yourself: { tool, problems: yourself }, mastery: { items: mastery, passMark: DEFAULT_PASS_MARK } }
}
/** Another problem with the same tricky part (a teen stays a teen; a decade number stays a decade number). Used for "2 more like it". */
/** How far a run of numbers may go, from how big it already is: Grade 1 to 120, Grade 2 to 1,200, Grade 3 to 100,000, then a billion. */
const capFor = (hi: number): number => (hi <= 120 ? 120 : hi <= 1200 ? 1200 : hi <= 100000 ? 100000 : 1_000_000_000)
export function likeProblem(p: Problem, k: number): Problem {
  if (p.kind === 'work') return { ...p, id: nid('p') }                        // a worked picture is written by hand: the same one comes back
  if (isFraction(p)) return likeFraction(p, k)
  if (p.kind === 'order') { const nums = (p.nums ?? []).map(n => likeNumber(n, k)), ask = p.ask === 'more' ? 'more' as const : 'less' as const; return new Set(nums).size === 3 ? { id: nid('p'), kind: 'order', nums, ask, target: orderAnswer({ nums, ask })[0] } : { ...p, id: nid('p') } }
  if (p.kind === 'compare' && (p.sign || Math.max(p.target, p.other ?? 0) > 120)) { const a = likeNumber(p.target, k), b = p.other === p.target ? a : likeNumber(p.other ?? 0, k); return { id: nid('p'), kind: 'compare', target: a, other: b, ask: p.ask ?? 'more', ...(p.sign ? { sign: true } : {}) } }
  if (p.kind === 'fill') { const step = p.other ?? 1, by = Math.abs(step), s0 = p.start ?? 0, lo0 = Math.min(s0, s0 + 4 * step)
    // A run that crosses a decade keeps crossing one: it moves by whole tens.
    // Past 120 (Grade 2) a run keeps its last digits and moves by whole hundreds, or by tens when it counts by hundreds, so it still crosses a hundred or 1,000.
    const top0 = Math.max(s0, s0 + 4 * step), big = top0 > 120, cap = capFor(top0)
    const jump = big ? (by >= 100 ? by / 10 : 100) : by === 1 && lo0 >= 20 && Math.floor(lo0 / 10) !== Math.floor((lo0 + 4) / 10) ? 10 : by
    let a = s0 + k * jump; if (Math.max(a, a + 4 * step) > cap) a = s0 - k * jump; if (Math.min(a, a + 4 * step) < 0) a = (step < 0 ? 4 * by : 0) + k * by; return { id: nid('p'), kind: 'fill', start: a, other: step, gaps: [...(p.gaps ?? [2])], target: a + 4 * step } }
  if (p.kind === 'look') { const shown = p.shown ?? 'dice', t = p.target
    // The picture keeps its kind: a teen number on two ten frames stays a teen, a domino stays a domino.
    const [base, span] = t > 10 ? [11, 9] : shown === 'domino' ? [4, 8] : shown === 'dice' && t > 6 ? [7, 5] : shown === 'frame' ? [6, 5] : [1, 5]
    let n = base + ((t - base + k) % span + span) % span; if (n === t) n = base + ((n - base + 1) % span)
    const parts = p.parts ? lookParts(n, shown) : null; return { id: nid('p'), kind: 'look', target: n, shown, ...(parts ? { parts } : {}) } }
  // A match of words, of decimals or of big numbers keeps its pair: a number beside the one it is mixed up with.
  if (p.kind === 'match' && (p.words || (p.nums ?? [p.target]).some(n => decimalsOf(n) > 0 || n > 1200))) { const nums = p.nums ?? [p.target], a = likeNumber(nums[0], k), next = [a, mixUpAny(a), ...nums.slice(2).map(n => likeNumber(n, k))], ok = new Set(next).size === next.length; return { id: nid('p'), kind: 'match', target: a, nums: ok ? next : [a, mixUpAny(a), likeNumber(a, k + 2)], ...(p.words ? { words: true } : {}) } }
  if (p.kind === 'match' && Math.max(...(p.nums ?? [p.target])) > 20) {
    // Numbers on blocks: adding 11 keeps a swapped pair swapped (47 and 74 become 58 and 85).
    const nums = p.nums ?? [p.target], shift = (j: number) => nums.map(n => (n >= 100 ? 100 + ((n - 100 + j) % 21 + 21) % 21 : n + 11 * j)), ok = (list: number[]) => new Set(list).size === list.length && list.every((n, i) => n >= 21 && n <= 120 && (nums[i] >= 100 || n <= 98) && (n >= 100 || n % 11 !== 0 || nums.some(o => o % 11 === 0)))
    const next = [k, -k, k + 1, -(k + 1), 1, -1].map(shift).find(ok) ?? nums.map((n, i) => 21 + ((n + 7 * k + i) % 79))
    return { id: nid('p'), kind: 'match', target: next[0], nums: next }
  }
  if (p.kind === 'match') { const nums = p.nums ?? [p.target], base = Math.min(...nums) > 10 ? 11 : p.set ? 1 : 0, span = 10, next = nums.map(n => base + ((n - base + k) % span + span) % span); return { id: nid('p'), kind: 'match', target: next[0], nums: next, ...(p.set ? { set: p.set } : {}) } }
  if (p.kind === 'hear' && (p.target > 120 || decimalsOf(p.target) > 0)) return { id: nid('p'), kind: 'hear', target: likeNumber(p.target, k) }
  if (p.kind === 'hear') { const t = p.target, n = t >= 11 && t <= 19 ? 11 + ((t - 11 + 2 * k + 1) % 9) : t <= 10 ? (t + 2 * k + 1) % 11 : Math.min(120, t + k); return { id: nid('p'), kind: 'hear', target: n === t ? (t >= 11 && t <= 19 ? 11 + ((t - 10) % 9) : t + 1) : n } }
  if (p.kind === 'count') {
    const a = p.start ?? 0, len = Math.abs(p.target - a), lo = Math.min(a, p.target), base = Math.floor(lo / 10) * 10, room = Math.max(1, 11 - len)
    let lo2 = base + ((lo - base + 2 * k + 1) % room); if (lo2 === lo) lo2 = room > 1 ? base + ((lo2 - base + 1) % room) : lo + 1
    // Skip counts move by whole jumps; a count that crosses a decade moves by whole tens, so it still crosses one.
    const by = p.other ?? 1, crosses = by === 1 && lo >= 20 && (lo + len) % 10 !== 0 && Math.floor(lo / 10) !== Math.floor((lo + len) / 10)
    // Past 120 (Grade 2) the count keeps its last digits: by tens it moves a whole hundred, by hundreds it moves a ten.
    const big = lo + len > 120, cap = capFor(lo + len)
    if (big && by >= 10) {
      const jump = by === 10 ? 100 : by / 10, near = Array.from({ length: 24 }, (_, i) => lo + jump * (i % 2 ? -1 : 1) * (Math.floor(i / 2) + 1)).filter(x => x > 120 && x + len <= cap), lo5 = near.length ? near[(Math.max(1, k) - 1) % near.length] : lo
      return p.target > a ? { id: nid('p'), kind: 'count', start: lo5, target: lo5 + len, other: by } : { id: nid('p'), kind: 'count', start: lo5 + len, target: lo5, other: by }
    }
    if (by > 1 || crosses) { const jump = big ? (by === 100 ? 10 : 100) : crosses ? 10 : by, lo3 = Math.max(big ? lo % jump : crosses ? lo % 10 + 20 : 0, Math.min(cap - len, lo + jump * (k % 2 ? 1 : -1) * Math.ceil(k / 2))), lo4 = lo3 === lo ? (lo + jump + len <= cap ? lo + jump : lo - jump) : lo3, more = by > 1 ? { other: by } : {}
      return p.target > a ? { id: nid('p'), kind: 'count', start: lo4, target: lo4 + len, ...more } : { id: nid('p'), kind: 'count', start: lo4 + len, target: lo4, ...more } }
    return p.target > a ? { id: nid('p'), kind: 'count', start: lo2, target: lo2 + len } : { id: nid('p'), kind: 'count', start: lo2 + len, target: lo2 }
  }
  if (p.kind === 'change') {
    const a = p.start ?? 0, d = p.target - a
    if (p.target === 10 && d > 0) { let s2 = 1 + ((a + 2 * k) % 9); if (s2 === a) s2 = a === 9 ? 8 : a + 1; return { id: nid('p'), kind: 'change', start: s2, target: 10 } }
    const s2 = Math.max(Math.max(0, -d), likeProblem({ id: 'x', kind: 'build', target: a }, k).target)
    return { id: nid('p'), kind: 'change', start: s2, target: s2 + d }
  }
  if (p.kind === 'compare') {
    const a2 = Math.max(1, likeProblem({ id: 'x', kind: 'build', target: p.target }, k).target), b2 = Math.max(0, a2 + ((p.other ?? p.target) - p.target))
    return { id: nid('p'), kind: 'compare', target: a2, other: b2, ask: p.ask ?? 'more' }
  }
  if (p.kind === 'fact') {
    const a = p.start ?? 0, b = p.other ?? 0, minus = p.op === '-', bound = [5, 10, 20, 100].find(x => x >= Math.max(a, minus ? a : a + b)) ?? 100
    let a2: number, b2: number
    if (bound >= 20 && !minus) { a2 = 2 + ((a + 2 * k) % 8); b2 = 2 + ((b + k) % 8) }                 // keep single-digit addends
    else if (bound >= 20) { b2 = 2 + ((b + k) % 8); a2 = b2 + 1 + ((a + 2 * k) % 9) }
    else { a2 = (minus ? 2 : 1) + ((a + 2 * k) % (bound - 1)); if (minus) a2 = Math.min(bound, a2); b2 = minus ? 1 + ((b + k) % Math.max(1, a2 - 1)) : 1 + ((b + k) % Math.max(1, bound - a2)) }
    const cross = bound >= 20 && (minus ? a > 10 && a - b < 10 : a <= 9 && b <= 9 && a + b > 10)   // the tricky part: it goes through 10
    if (cross && !minus && a2 + b2 <= 10) b2 = 11 - a2
    if (cross && minus && a2 <= 10) a2 = 11
    if (a2 === a && b2 === b) { if (cross) { if (minus) a2 = a2 < b2 + 9 ? a2 + 1 : a2 - 1; else b2 = b2 < 9 ? b2 + 1 : b2 - 1 } else if (minus) a2 = a2 < bound ? a2 + 1 : a2 - 1; else b2 = a2 + b2 < bound ? b2 + 1 : Math.max(1, b2 - 1) }
    if (minus && b2 > a2) b2 = a2
    return { id: nid('p'), kind: 'fact', start: a2, other: b2, op: minus ? '-' : '+', target: minus ? a2 - b2 : a2 + b2 }
  }
  const t = p.target, ten = t % 10 === 0, teen = t > 10 && t < 20, each = pileEach(p.set?.look)
  if (each > 1) { const g = t / each; let g2 = Math.max(2, Math.min(12, g + (k % 2 ? 1 : -1) * Math.ceil(k / 2))); if (g2 === g) g2 = g < 12 ? g + 1 : g - 1; return { id: nid('p'), kind: p.kind, target: g2 * each, set: p.set } }
  if ((t > 120 || decimalsOf(t) > 0) && each === 1) return { id: nid('p'), kind: p.kind, target: likeNumber(t, k), ...(p.sticks ? { sticks: true } : {}), ...(p.disks ? { disks: true } : {}) }
  let n = teen ? 11 + ((t - 11 + 3 * k + 2) % 9) : ten ? Math.max(10, ((t / 10 + k) % 12) * 10 || 10) : t > 100 && t <= 120 ? 101 + ((t - 101 + 3 * k) % 20) : t <= 10 ? 1 + ((t + 2 * k) % 10) : Math.max(1, t + (k % 2 ? 1 : -1) * (k + 1))
  if (n === t) n = t === 1 ? 2 : t - 1
  return { id: nid('p'), kind: p.kind, target: n, ...(p.set ? { set: p.set } : {}), ...(p.sticks ? { sticks: true } : {}) }
}

// ---- Validation: the shape the CMS saves and the student app reads. ----
export class KhiValidation extends Error {}
const bad = (m: string): never => { throw new KhiValidation(m) }
const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const int = (v: unknown, lo: number, hi: number, what: string) => (Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi ? (v as number) : bad(`${what} must be a whole number from ${lo} to ${hi}.`))
/** A number a lesson can name: whole or with up to three decimal places. */
const amount = (v: unknown, lo: number, hi: number, what: string) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi && Math.abs(v * 1000 - Math.round(v * 1000)) < 1e-6 ? Math.round(v * 1000) / 1000 : bad(`${what} must be a number from ${lo} to ${hi.toLocaleString('en-US')}, with up to 3 decimal places.`))
const text = (v: unknown, max: number, what: string, allowEmpty = false) => (typeof v === 'string' && v.trim().length <= max && (allowEmpty || v.trim().length > 0) ? v.trim() : bad(`${what} needs text up to ${max} characters.`))
const idOf = (v: unknown) => (typeof v === 'string' && /^[a-z0-9]{1,24}$/i.test(v) ? v : bad('Reload: an item is missing its id.'))
const list = <T>(v: unknown, max: number, what: string, each: (x: unknown, i: number) => T, min = 0): T[] => (Array.isArray(v) && v.length >= min && v.length <= max ? v.map(each) : bad(`${what}: ${min ? `${min} to ` : 'up to '}${max}.`))
export function validateScene(v: unknown): Scene {
  if (!obj(v)) return bad('Reload: a tool picture is missing.')
  switch (v.tool) {
    case 'CTR': { const count = int(v.count, 0, 30, 'Counters'), out: PileScene = { tool: 'CTR', count, red: int(v.red, 0, count, 'Second-color counters') }
      if (v.groups !== undefined) { const g = int(v.groups, 2, 12, 'Equal groups'); if (count % g !== 0) bad('The counters must share equally into the groups.'); out.groups = g }
      if (v.pile !== undefined) { const pile = int(v.pile, 1, 30, 'Objects in the collection'), moved = list(v.moved ?? [], pile, 'Objects counted', x => int(x, 0, pile - 1, 'An object in the collection')); if (new Set(moved).size !== moved.length) bad('An object is counted twice.'); if (moved.length !== count) bad('The count must match the objects counted.'); out.pile = pile; out.moved = moved }
      if (v.way !== undefined) out.way = PILE_WAYS.find(k => k === v.way) ?? bad('Choose a way to count.')
      if (v.look !== undefined) out.look = PILE_LOOKS.find(k => k === v.look) ?? bad('Choose the objects.')
      if (v.layout !== undefined) out.layout = PILE_LAYOUTS.find(k => k === v.layout) ?? bad('Choose how the pile sits.')
      if (v.tally !== undefined) out.tally = v.tally === true
      if (v.split !== undefined) out.split = int(v.split, 1, 6, 'Dots on the left of the domino')
      if (out.layout === 'domino') { const n = out.pile ?? 0, left = out.split ?? 0; if (!left || n - left < 1 || n - left > 6) bad('A domino has 1 to 6 dots on each half.') }
      return out }
    case 'LC': return { tool: 'LC', count: int(v.count, 0, 30, 'Cubes') }
    case 'TF': { const frames = int(v.frames, 1, 2, 'Ten frames') as 1 | 2, cells = list(v.cells, frames * 10, 'Ten frame squares', x => int(x, 0, frames * 10 - 1, 'A ten frame square')); if (new Set(cells).size !== cells.length) bad('A ten frame square is listed twice.'); return { tool: 'TF', frames, cells } }
    case 'NL': { const min = int(v.min, 0, 10000, 'Number line start'), max = int(v.max, min + 1, 10000, 'Number line end'), step = int(v.step, 1, 1000, 'Number line step'); if ((max - min) / step > 40) bad('A number line can show up to 40 marks.'); const at = v.at === null ? null : int(v.at, min, max, 'The marker')
      const out: NLScene = { tool: 'NL', min, max, step, at, orient: v.orient === 'v' ? 'v' : 'h' }, show = (x: unknown): NLShow => (x === 'decimal' ? 'decimal' : x === 'fraction' ? 'fraction' : bad('A number line shows fractions or decimals.'))
      if (v.den !== undefined) out.den = int(v.den, 1, 1000, 'Pieces in one whole')
      if (v.show !== undefined) out.show = show(v.show)
      if (v.labels !== undefined) out.labels = (['all', 'ends', 'none', 'typed'] as const).find(k => k === v.labels) ?? bad('Choose which marks have labels.')
      if (v.typed !== undefined) { if (!obj(v.typed) || Object.keys(v.typed).length > 41) bad('A number line has up to 41 labels.'); out.typed = Object.fromEntries(Object.entries(v.typed as Record<string, unknown>).map(([k, t]) => [/^(?:[0-9]|[1-3][0-9]|40)$/.test(k) ? k : bad('A label must sit on a mark.'), text(t, 8, 'A number line label', true)])) }
      if (v.second !== undefined) { const b = obj(v.second) ? v.second : bad('The second scale is missing.'), smin = int(b.min, 0, 10000, 'Second scale start'), sec: NonNullable<NLMore['second']> = { min: smin, max: int(b.max, smin + 1, 10000, 'Second scale end') }
        if (b.den !== undefined) sec.den = int(b.den, 1, 1000, 'Pieces in one whole'); if (b.show !== undefined) sec.show = show(b.show); if (b.unit !== undefined) sec.unit = text(b.unit, 14, 'A scale name', true); if (b.own === true) sec.own = true; if (b.at !== undefined) sec.at = int(b.at, sec.min, sec.max, 'The dot on the second line'); out.second = sec }
      if (v.unit !== undefined) out.unit = text(v.unit, 14, 'A scale name', true)
      if (v.clock === true) { if (out.den && out.den > 1) bad('A time number line counts minutes.'); if (max > 1440) bad('A time number line ends by midnight.'); out.clock = true }
      if (v.build !== undefined) out.build = v.build === true
      if (v.trail !== undefined) out.trail = list(v.trail, 41, 'Stops on the number line', x => int(x, min, max, 'A stop on the number line'))
      return out }
    case 'HB': { const max = (v.max === 120 ? 120 : v.max === 100 ? 100 : bad('A hundreds board goes to 100 or 120.')) as 100 | 120, marked = list(v.marked, 60, 'Marked squares', x => int(x, 1, max, 'A marked square'))
      const out: Extract<Scene, { tool: 'HB' }> = { tool: 'HB', max, marked, hidden: list(v.hidden, 20, 'Hidden squares', x => int(x, 1, max, 'A hidden square')) }
      if (v.tint !== undefined) { if (!obj(v.tint)) bad('Highlight colors are missing.'); out.tint = Object.fromEntries(Object.entries(v.tint as Record<string, unknown>).map(([k, c]) => [marked.includes(Number(k)) ? k : bad('Only a marked square has a color.'), c === 2 || c === 3 ? c : bad('A hundreds board has three highlight colors.')])) as Record<string, 2 | 3> }
      return out }
    case 'B10': { const out: Extract<Scene, { tool: 'B10' }> = { tool: 'B10', hundreds: int(v.hundreds, 0, B10_MAX.hundreds, 'Hundreds'), tens: int(v.tens, 0, B10_MAX.tens, 'Tens'), ones: int(v.ones, 0, B10_MAX.ones, 'Ones') }; if (v.sticks !== undefined) out.sticks = v.sticks === true; if (v.cups !== undefined) { out.cups = v.cups === true; if (out.cups && out.sticks) bad('A mat holds sticks or cups, not both.') } if (v.places === 3 || v.places === 4) out.places = v.places; if (v.thousands !== undefined) out.thousands = int(v.thousands, 0, B10_MAX.thousands, 'Thousands'); return out }
    case 'UT': { const cols = int(v.cols, 1, UT_MAX.cols, 'Squares across'), rows = int(v.rows, 1, UT_MAX.rows, 'Squares down'), tiles = list(v.tiles, cols * rows, 'Tiles', x => int(x, 0, cols * rows - 1, 'A tile'))
      if (new Set(tiles).size !== tiles.length) bad('A square has two tiles.')
      const out: Extract<Scene, { tool: 'UT' }> = { tool: 'UT', cols, rows, tiles }
      if (v.tint !== undefined) { if (!obj(v.tint)) bad('Tile colors are missing.'); out.tint = Object.fromEntries(Object.entries(v.tint as Record<string, unknown>).map(([k, c]) => [tiles.includes(Number(k)) ? k : bad('Only a tile has a color.'), c === 2 || c === 3 || c === 4 ? c : bad('Tiles come in four colors.')])) as Record<string, 2 | 3 | 4> }
      if (v.cover !== undefined) { const c = Array.isArray(v.cover) ? v.cover : bad('The rectangle to cover is missing.'); out.cover = [int(c[0], 1, rows, 'Rows to cover'), int(c[1], 1, cols, 'Squares in each row to cover')] }
      return out }
    case 'PVC': { const top = int(v.top, 0, PVC_MAX.top, 'The highest place'), low = int(v.low, PVC_MAX.low, 0, 'The lowest place'), disks = v.disks === true
      const digits = list(v.digits, top - low + 1, 'Place value columns', x => int(x, 0, disks ? PVC_MAX.disks : PVC_MAX.digit, disks ? 'Disks in a column' : 'A digit'), top - low + 1)
      const out: PVCScene = { tool: 'PVC', top, low, digits, ...(disks ? { disks: true } : {}) }
      if (v.rows !== undefined) { if (disks || low < 0) bad('Numbers are compared on a whole-number chart with digits.'); out.rows = list(v.rows, 2, 'Numbers to compare', r => list(r, digits.length, 'A number to compare', x => int(x, 0, 9, 'A digit'), digits.length), 1) }
      if (v.mark !== undefined) out.mark = int(v.mark, 0, digits.length - 1, 'The place to look at')
      if (v.aside !== undefined) { const n = 1 + (out.rows?.length ?? 0), a = list(v.aside, n, 'Numbers set aside', x => int(x, 0, n - 1, 'A number to set aside')); if (a.length) out.aside = [...new Set(a)].sort() }
      return out }
    case 'US': { const wholes = int(v.wholes, 1, US_MAX_WHOLES, 'Decimal grids'), parts = (v.parts === 100 ? 100 : v.parts === 10 ? 10 : bad('A decimal grid is cut into tenths or hundredths.')) as 10 | 100
      const shaded = list(v.shaded, wholes * parts, 'Shaded parts', x => int(x, 0, wholes * parts - 1, 'A shaded part')); if (new Set(shaded).size !== shaded.length) bad('A part is shaded twice.')
      return { tool: 'US', wholes, parts, shaded } }
    case 'FB': {
      const cut = (x: unknown) => FB_DENS.find(d => d === x) ?? bad('A fraction bar is cut into 1, 2, 3, 4, 5, 6, 8, 10 or 12 equal pieces.'), den = cut(v.den), wholes = int(v.wholes, 1, FB_MAX.wholes, 'Fraction bars')
      const fill = list(v.fill, wholes * den, 'Fraction pieces', x => (x === 1 || x === 2 ? x : bad('A fraction piece is in the first or the second color.')))
      const joined = v.joined === undefined ? 0 : int(v.joined, 0, Math.floor(fill.length / den), 'Whole bars'), out = v.out === undefined ? 0 : int(v.out, 0, fill.length - joined * den, 'Crossed-out pieces'), outW = v.outW === undefined ? 0 : int(v.outW, 0, joined, 'Crossed-out wholes')
      const o: FBScene = { tool: 'FB', den, wholes, fill, ...(out ? { out } : {}), ...(joined ? { joined } : {}), ...(outW ? { outW } : {}) }
      if (v.size !== undefined) o.size = int(v.size, 30, 100, 'The length of a whole')
      if (v.ref !== undefined) { const r = obj(v.ref) ? v.ref : bad('The second bar is missing.'), rd = cut(r.den); o.ref = { den: rd, n: int(r.n, 0, rd, 'Pieces shaded on the second bar'), ...(r.size !== undefined ? { size: int(r.size, 30, 100, 'The length of the second whole') } : {}) } }
      if (v.can !== undefined) { const can = list(v.can, FB_CAN.length, 'What the student may do', x => FB_CAN.find(c => c === x) ?? bad('The fraction bars cannot do that.')); if (can.length) o.can = can }
      if (v.rows !== undefined) { const rows = list(v.rows, 3, 'Fractions on their own bars', (x): FBRow => { const r = obj(x) ? x : bad('A fraction bar is missing.'), rd = cut(r.den); if (rd < 2) bad('A fraction on its own bar is cut into pieces.')
        const n = int(r.n, 1, FB_MAX.wholes * rd, 'Pieces on a fraction’s own bar'), c = r.cut === undefined ? rd : cut(r.cut); if (c % rd !== 0) bad('A bar can only be cut into smaller pieces of its own pieces.'); return c === rd ? { n, den: rd } : { n, den: rd, cut: c } }); if (rows.length) o.rows = rows }
      if (v.base !== undefined) { const b = cut(v.base); if (den % b !== 0) bad('The bars are cut into pieces of their first cut.'); o.base = b }
      if (v.bare === true) o.bare = true
      if (v.cover === true) o.cover = true
      if (v.plain === true) o.plain = true
      if (v.wall !== undefined) { const wall = list(v.wall, FB_DENS.length, 'Strips of the fraction wall', (x): FBWallRow => { const r = obj(x) ? x : bad('A strip of the wall is missing.'), rd = cut(r.den); return { den: rd, n: int(r.n, 0, rd, 'Pieces shaded on a strip'), ...(r.lock === true ? { lock: true } : {}) } }, 1)
        if (new Set(wall.map(r => r.den)).size !== wall.length) bad('A fraction wall has one strip for each cut.'); o.wall = wall }
      return o }
    case 'FC': {
      const cut = (x: unknown) => FB_DENS.find(d => d === x) ?? bad('A fraction circle is cut into 1, 2, 3, 4, 5, 6, 8, 10 or 12 equal pieces.'), den = cut(v.den), wholes = int(v.wholes, 1, FC_MAX.wholes, 'Fraction circles')
      const fill = list(v.fill, wholes * den, 'Fraction pieces', x => (x === 0 || x === 1 || x === 2 ? x : bad('A piece is empty, or in the first or the second color.')), wholes * den)
      const o: FCScene = { tool: 'FC', den, wholes, fill }
      if (v.ref !== undefined) { const r = obj(v.ref) ? v.ref : bad('The first circle is missing.'), rd = cut(r.den); o.ref = { den: rd, n: int(r.n, 0, rd, 'Pieces shaded on the first circle'), ...(r.uneven === true ? { uneven: true } : {}) } }
      if (v.uneven === true) o.uneven = true
      if (v.plain === true) o.plain = true
      if (v.can !== undefined) { const can = list(v.can, FC_CAN.length, 'What the student may do', x => FC_CAN.find(c => c === x) ?? bad('The fraction circles cannot do that.')); if (can.length) o.can = can }
      return o }
    case 'GR': case 'AR': case 'PVT': case 'SD': case 'PPW': case 'CG': case 'IO': return validateOrganizer(v, bad)
    case 'RUL': case 'NS': case 'BAL': case 'LV': case 'CLK': case 'CN': case 'GB': case 'PB': case 'TAN': case 'UC': case 'PRO': case 'FT': case 'CR': return validateKit(v, bad)
    case 'SOL': return validateFigures(v, bad)
    case 'ED': return validateDraft(v, bad)
    case 'WD': return validateWords(v, bad)
    case 'PS': return validatePassage(v, bad)
    case 'FS': {
      const den = FB_DENS.find(d => d === v.den) ?? bad('A fraction square is split into 1, 2, 3, 4, 5, 6, 8, 10 or 12 equal parts.'), way = (x: unknown, d: number): FSWay => fsWays(d).find(w => w === x) ?? bad('A square with that many parts cannot be split that way.')
      const shaded = (x: unknown, d: number) => { const f = list(x, d, 'Shaded parts', y => int(y, 0, d - 1, 'A shaded part')); if (new Set(f).size !== f.length) bad('A part is shaded twice.'); return f }
      const o: FSScene = { tool: 'FS', den, way: way(v.way, den), fill: shaded(v.fill, den) }
      if (v.ref !== undefined) { const r = obj(v.ref) ? v.ref : bad('The first square is missing.'), rd = FB_DENS.find(d => d > 1 && d === r.den) ?? bad('The first square is split into equal parts.'); o.ref = { den: rd, way: way(r.way, rd), fill: shaded(r.fill, rd), ...(r.uneven === true ? { uneven: true } : {}) } }
      if (v.uneven === true) o.uneven = true
      if (v.dots !== undefined) o.dots = int(v.dots, 2, 12, 'Small squares across')
      if (v.can !== undefined) { const can = list(v.can, FS_CAN.length, 'What the student may do', x => FS_CAN.find(c => c === x) ?? bad('The fraction squares cannot do that.')); if (can.length) o.can = can }
      if (v.cross !== undefined) { const c = obj(v.cross) ? v.cross : bad('The second cut is missing.'), cd = int(c.den, 2, 6, 'Rows the square is cut into'); if (o.way !== 'cols') bad('Only a square split side by side can be cut the other way.'); o.cross = { den: cd, n: int(c.n, 0, cd, 'Rows taken') } }
      return o }
    default: return bad('Reload: that tool is not available yet.')
  }
}
/** A multiply or divide problem: one of the five forms, with an answer the tools can show (up to twelfths, four wholes, 30 counters). */
function validateMult(v: Record<string, unknown>, id: string): Problem {
  const cut = (x: unknown, what: string) => FB_DENS.find(d => d === x) ?? bad(`${what} is 1 (a whole number) or 2, 3, 4, 5, 6, 8, 10 or 12.`), d1 = cut(v.den, 'The first bottom number'), d2 = cut(v.den2, 'The second bottom number')
  const op = v.op === '/' ? '/' as const : 'x' as const, a = int(v.start, 1, 30, 'The first number'), b = int(v.other, 1, 30, 'The second number'), q: Problem = { id, kind: 'mult', op, start: a, den: d1, other: b, den2: d2, target: 0 }
  const f = multForm(q), within = (d: number) => FB_DENS.some(x => x === d)
  if (op === '/') { if (d1 > 1 && d2 > 1 || d1 === 1 && d2 === 1) bad('Divide a whole number by a unit fraction, or a unit fraction by a whole number.'); if (f === 'WU' && (b !== 1 || a > FB_MAX.wholes)) bad(`Divide a whole number up to ${FB_MAX.wholes} by a unit fraction.`); if (f === 'UW' && (a !== 1 || b < 2 || !within(d1 * b))) bad('Divide a unit fraction by a whole number, with an answer up to twelfths.') }
  else if (d1 === 1 && d2 === 1) bad('One of the two numbers must be a fraction.')
  else if (f === 'WF' && (b >= d2 || a < 2 || a * b > FB_MAX.wholes * d2)) bad(`A whole number of groups (2 or more) times a fraction less than 1, up to ${FB_MAX.wholes} wholes.`)
  else if (f === 'FW' && (a >= d1 || b % d1 !== 0)) bad('A fraction of a group needs a group that shares equally: the group size is a multiple of the bottom number.')
  else if (f === 'FF' && (a >= d1 || b >= d2 || !within(d1 * d2) || d1 > 6)) bad('Two fractions less than 1, with an answer up to twelfths.')
  q.target = multAnswer(q).n
  if (v.mixed === true) q.mixed = true; if (v.noModel === true) q.noModel = true
  if (v.count === true) { if (f !== 'WF' || b !== 1 || a >= d2) bad('Counting unit pieces is for a fraction less than 1 written as a number of unit fractions.'); q.count = true } else if (v.unit === true) { if (f !== 'WF') bad('The unit-fraction step is for a whole number times a fraction.'); q.unit = true }
  return q
}
/** A fraction problem: every number counts pieces of one size. */
function validateFraction(v: Record<string, unknown>, id: string, kind: ProblemKind): Problem {
  const cut = (x: unknown) => FB_DENS.find(d => d > 1 && d === x) ?? bad('A fraction is cut into 2, 3, 4, 5, 6, 8, 10 or 12 equal pieces.'), den = cut(v.den), most = FB_MAX.wholes * den
  const pieces = (x: unknown, what: string) => int(x, 1, most, what), mixed = v.mixed === true ? { mixed: true as const } : {}
  if (kind === 'build' || kind === 'read') {
    const out: Problem = { id, kind, target: pieces(v.target, 'The top number'), den, ...mixed }
    if (v.words === true) out.words = true
    if (v.stem !== undefined) out.stem = text(v.stem, 200, 'The story before the problem')
    if (v.shape !== undefined) out.shape = FS_WAYS.find(w => w === v.shape) ?? bad('Choose how the square is split.')
    if (kind === 'read' && v.improper === true) { if (out.target <= den) bad('Only a mixed number can be changed to a fraction.'); out.improper = true }
    if (kind === 'build' && v.pick === true) out.pick = true
    if (kind === 'build' && v.other !== undefined) { const d2 = cut(v.den2), o = int(v.other, 1, d2, 'The fraction to match'); if (o * den !== out.target * d2) bad('The two fractions must be the same amount.'); out.other = o; out.den2 = d2; if (v.double === true) out.double = true; if (v.wall === true) out.wall = true }
    return out
  }
  if (kind === 'fact') {
    const d2 = v.den2 === undefined ? den : cut(v.den2), c = lcm(den, d2); if (!FB_DENS.some(d => d === c)) bad('Those two fractions have no shared piece size up to twelfths.')
    const a = pieces(v.start, 'The first number'), b = int(v.other, 1, FB_MAX.wholes * d2, 'The second number'), op = v.op === '-' ? '-' : '+', A = a * c / den, B = b * c / d2
    if (op === '-' && B > A) bad('A subtraction cannot go below zero.'); if (op === '+' && A + B > FB_MAX.wholes * c) bad(`The bars hold up to ${FB_MAX.wholes} wholes.`)
    return { id, kind, start: a, other: b, op, den, ...(d2 !== den ? { den2: d2 } : {}), target: op === '-' ? A - B : A + B, ...mixed, ...(v.rename === true && d2 !== den ? { rename: true as const } : {}), ...(v.noModel === true ? { noModel: true as const } : {}) }
  }
  if (kind === 'compare') {
    const d2 = v.den2 === undefined ? den : cut(v.den2), out: Problem = { id, kind, target: int(v.target, 1, den, 'The left fraction'), den, other: int(v.other, 1, d2, 'The right fraction'), den2: d2, ask: v.ask === 'less' ? 'less' : 'more' }
    if (v.sizes !== undefined) { const z = Array.isArray(v.sizes) ? v.sizes : bad('The sizes of the two wholes are missing.'); out.sizes = [int(z[0], 30, 100, 'The left whole'), int(z[1], 30, 100, 'The right whole')] }
    if (v.pick === true) out.pick = true; if (v.sign === true) out.sign = true; if (v.words === true) out.words = true
    // make (December 1, 2026): the student shades both fractions on their own bars first, then places the symbol. Same-sized pieces only.
    if (v.make === true) { if (d2 !== den || out.sizes) bad('Building both fractions first is for two fractions with the same-sized pieces and wholes.'); out.make = true }
    return out
  }
  if (kind === 'parts') {
    const nums = list(v.nums, 6, 'Parts', x => pieces(x, 'A part'), 2), target = nums.reduce((a, b) => a + b, 0)
    if (target > most) bad(`The bars hold up to ${FB_MAX.wholes} wholes.`)
    if (v.way !== undefined) {
      const way = list(v.way, 2, 'The way already shown', x => pieces(x, 'A part'), 2)
      if (nums.length !== 2 || way[0] + way[1] !== target) bad('Both ways must be two parts that make the same fraction.'); if (target < 3) bad('That fraction can only be broken apart one way.')
      return { id, kind, target, den, nums, gaps: [0, 1], way }
    }
    const gaps = list(v.gaps, nums.length, 'Blanks', x => int(x, 0, nums.length - 1, 'A blank'), 1); if (new Set(gaps).size !== gaps.length) bad('A blank is listed twice.')
    if (v.mixed === true && target < den) bad('Only a fraction of one whole or more has a mixed number.')
    return { id, kind, target, den, nums, gaps: [...gaps].sort((a, b) => a - b), ...mixed }
  }
  return bad('That type of problem does not use fractions.')
}
function validateItem(v: unknown): Item {
  if (!obj(v)) return bad('Reload: a question is missing.')
  const choices = list(v.choices, 3, 'Each question has 3 choices', x => text(x, 80, 'A choice'), 3) as [string, string, string]
  if (new Set(choices.map(c => c.toLowerCase())).size !== 3) bad('The 3 choices must all be different.')
  const out: Item = { id: idOf(v.id), prompt: text(v.prompt, 200, 'A question'), scene: v.scene === null ? null : validateScene(v.scene), choices, answer: int(v.answer, 0, 2, 'The right choice') as 0 | 1 | 2, whyWrong: text(v.whyWrong, 200, 'The wrong-choice message', true), source: v.source === 'bank' ? 'bank' : 'draft' }
  if (v.flash !== undefined) out.flash = v.flash === true
  if (v.say !== undefined) out.say = amount(v.say, 0, NUM_MAX, 'The number said aloud')
  return out
}
const setOf = (c: Record<string, unknown>): ProblemSet => ({ way: PILE_WAYS.find(k => k === c.way) ?? bad('Choose a way to count.'), look: PILE_LOOKS.find(k => k === c.look) ?? bad('Choose the objects.'), layout: PILE_LAYOUTS.find(k => k === c.layout) ?? bad('Choose how the pile sits.'), ...(c.again === true ? { again: true } : {}) })
function validateProblem(v: unknown): Problem {
  if (!obj(v)) return bad('Reload: a problem is missing.')
  const id = idOf(v.id), kind = PROBLEM_KINDS.find(([k]) => k === v.kind)?.[0] ?? bad('A problem needs a type.')
  if (kind === 'why') {
    const choices = list(v.choices, 3, 'A Say why problem has 3 choices', x => text(x, 120, 'A choice'), 3) as [string, string, string]
    if (new Set(choices.map(c => c.toLowerCase())).size !== 3) bad('The 3 choices must all be different.')
    const out: Problem = { id, kind, target: 0, stem: text(v.stem, 200, 'The sentence or question'), choices, answer: int(v.answer, 0, 2, 'The right choice') as 0 | 1 | 2 }
    if (v.pic !== undefined && v.pic !== null) out.pic = validateScene(v.pic)
    return out
  }
  if (kind === 'work') {
    const w = obj(v.work) ? v.work : bad('The activity is missing.'), start = validateScene(w.start), goal = validateScene(w.goal)
    if (start.tool !== goal.tool) bad('The finished picture must be on the same tool as the starting picture.')
    const work: Work = { say: text(w.say, 200, 'What the student is asked to do'), start, goal, why: text(w.why, 240, 'Hugo’s explanation') }
    if (w.tip !== undefined && w.tip !== '') work.tip = text(w.tip, 200, 'The hint')
    const answersOf = (x: unknown, n: number) => list(x, n, 'Answers for the number sentence', y => int(y, 0, NUM_MAX, 'An answer'), n)
    if (w.eq !== undefined && w.eq !== '') { const eq = text(w.eq, 90, 'The number sentence'), n = workBlanks(eq); if (n < 1 || n > 5) bad('A number sentence has 1 to 5 blanks. Write each blank as two underscores: __'); work.eq = eq; work.answers = answersOf(w.answers, n) }
    if (w.alt !== undefined) { const a = obj(w.alt) ? w.alt : bad('The second finished picture is missing.'), g = validateScene(a.goal); if (g.tool !== goal.tool) bad('Both finished pictures must be on the same tool.'); work.alt = { goal: g, ...(work.eq ? { answers: answersOf(a.answers ?? work.answers, workBlanks(work.eq)) } : {}), ...(a.why !== undefined && a.why !== '' ? { why: text(a.why, 240, 'Hugo’s explanation of the second way') } : {}) } }
    const out: Problem = { id, kind, target: 0, work }
    if (v.pic !== undefined && v.pic !== null) out.pic = validateScene(v.pic)
    return out
  }
  if (kind === 'mult') return validateMult(v, id)
  if (kind === 'parts' || v.den !== undefined) return validateFraction(v, id, kind)
  if (kind === 'build' || kind === 'read') {
    const out: Problem = { id, kind, target: amount(v.target, 0, NUM_MAX, 'A problem number') }
    if (v.disks === true) out.disks = true
    if (v.set !== undefined) { const c = obj(v.set) ? v.set : bad('The collection is missing.'), st = setOf(c), each = pileEach(st.look)
      if (each > 1) {                                                          // objects that come in groups: counted by 2s, 5s or 10s
        if (kind !== 'read') bad('Objects that come in groups are for counting how many, not counting out.')
        if (out.target % each !== 0 || out.target / each < 1 || out.target / each > 24) bad(`With ${GROUP_WORDS[st.look]!.many}, the number must be 1 to 24 groups of ${each}.`)
        if (st.way === 'frames' || st.way === 'bundle') bad('Objects that come in groups are moved into a cup, touched or lined up.')
        out.set = { way: st.way, look: st.look, layout: st.layout }
      } else { if (!Number.isInteger(out.target) || out.target < 1 || out.target > 30) bad('A collection has 1 to 30 objects.'); out.set = st } }
    if (v.sticks === true) out.sticks = true
    return out
  }
  if (kind === 'change') { const start = int(v.start, 0, 10000, 'The starting number'), target = int(v.target, 0, 10000, 'The number to make'); if (start === target) bad('A Change it problem must end on a different number than it starts on.'); return { id, kind, start, target } }
  if (kind === 'count') { const start = int(v.start, 0, NUM_MAX, 'The number to start on'), target = int(v.target, 0, NUM_MAX, 'The number to count to'), by = COUNT_BYS.find(x => x === v.other) ?? 1
    if (start === target || Math.abs(start - target) % by !== 0 || Math.abs(start - target) / by > 12) bad('A Count along problem counts 1 to 12 numbers.'); return { id, kind, start, target, ...(by > 1 ? { other: by } : {}) } }
  if (kind === 'fill') { const start = int(v.start, 0, NUM_MAX, 'The first number'), step = [1, -1, ...COUNT_BYS.flatMap(x => [x, -x])].find(x => x === v.other) ?? bad('A sequence counts by ones, twos, fives, tens, hundreds, thousands or ten thousands.'), gaps = list(v.gaps, 4, 'Blanks', x => int(x, 0, 4, 'A blank'), 1)
    if (new Set(gaps).size !== gaps.length) bad('A blank is listed twice.'); if (start + 4 * step < 0) bad('A sequence cannot go below zero.'); return { id, kind, start, other: step, gaps: [...gaps].sort((a, b) => a - b), target: start + 4 * step } }
  if (kind === 'look') { const target = int(v.target, 1, 20, 'The number to see'), shown: LookShown = v.shown === 'frame' ? 'frame' : v.shown === 'scatter' ? 'scatter' : v.shown === 'domino' ? 'domino' : 'dice', out: Problem = { id, kind, target, shown }
    if (shown === 'scatter' && target > 10) bad('Scattered dots go up to 10. Use ten frames for bigger numbers.'); if (shown === 'dice' && target > 12) bad('Dice dots go up to 12. Use ten frames for bigger numbers.')
    if (shown === 'domino') { const pr = Array.isArray(v.parts) ? v.parts : lookParts(target, 'domino') ?? bad('A domino shows 2 to 12 dots.'), a = int(pr[0], 1, 6, 'Dots on the left'), b = int(pr[1], 1, 6, 'Dots on the right'); if (a + b !== target) bad('The two halves of the domino must add up to the number.'); out.parts = [a, b] }
    else if (v.parts !== undefined) out.parts = lookParts(target, shown) ?? bad('That picture has no two parts to see. Use a ten frame, a domino, or dice dots past 6.')
    return out }
  if (kind === 'match') { const nums = list(v.nums, 4, 'Numbers to match', x => amount(x, 0, NUM_MAX, 'A number to match'), 2); if (new Set(nums).size !== nums.length) bad('Each number to match must be different.')
    const out: Problem = { id, kind, target: nums[0], nums }; if (v.words === true) { out.words = true; return out } if (v.set !== undefined) { if (!obj(v.set)) bad('The collection is missing.'); if (nums.some(n => n < 1 || n > 30)) bad('A collection has 1 to 30 objects.'); out.set = setOf(v.set as Record<string, unknown>); if (pileEach(out.set.look) > 1) bad('Match uses single objects.') } return out }
  if (kind === 'hear') return { id, kind, target: amount(v.target, 0, NUM_MAX, 'The number said aloud') }
  if (kind === 'compare') { const out: Problem = { id, kind, target: int(v.target, 0, COMPARE_MAX, 'The left number'), other: int(v.other, 0, COMPARE_MAX, 'The right number'), ask: v.ask === 'less' ? 'less' : 'more' }; if (v.sign === true) out.sign = true; if (v.make === true) out.make = true; return out }
  if (kind === 'order') { const nums = list(v.nums, 3, 'Numbers to order', x => int(x, 0, COMPARE_MAX, 'A number to order'), 3); if (new Set(nums).size !== 3) bad('The three numbers to order must all be different.')
    return { id, kind, nums, ask: v.ask === 'more' ? 'more' : 'less', target: orderAnswer({ nums, ask: v.ask === 'more' ? 'more' : 'less' })[0] } }
  const a = int(v.start, 0, 1000, 'The first number'), b = int(v.other, 0, 1000, 'The second number'), op = v.op === '-' ? '-' : '+'
  if (op === '-' && b > a) bad('A subtraction fact cannot go below zero.')
  return { id, kind, start: a, other: b, op, target: op === '-' ? a - b : a + b }
}
const toolOf = (v: unknown) => (typeof v === 'string' && isBuiltTool(v) ? v : bad('Reload: that tool is not available yet.'))
export function validateLesson(v: unknown): LessonSteps {
  if (!obj(v) || v.v !== 1) return bad('Reload: this lesson is not in a form this version can save.')
  const w = obj(v.warmup) ? v.warmup : bad('Reload: the warm-up is missing.'), s = obj(v.showMe) ? v.showMe : bad('Reload: Show Me is missing.')
  const t = obj(v.together) ? v.together : bad('Reload: Build it together is missing.'), y = obj(v.yourself) ? v.yourself : bad('Reload: Build it yourself is missing.')
  const m = obj(v.mastery) ? v.mastery : bad('Reload: Show what you know is missing.'), r = obj(v.rules) ? v.rules : bad('Reload: the practice rules are missing.'), h = obj(v.hints) ? v.hints : bad('Reload: the hints are missing.')
  const showTool = toolOf(s.tool), start = validateScene(s.start)
  if (start.tool !== showTool) bad('Show Me starts with a different tool than it uses.')
  const moves = list(s.moves, 60, 'Show Me moves', x => { if (!obj(x)) return bad('Reload: a move is missing.'); const act = MOVE_ACTS.find(a => a === x.act) ?? bad('A move needs an action.'); if (act !== 'say' && !MOVE_OPTIONS[showTool].some(([a]) => a === act)) bad(`${showTool} cannot ${act}.`); return { id: idOf(x.id), act, value: int(x.value, 0, NUM_MAX, 'A move value'), caption: text(x.caption, 160, 'A caption') } }, 1)
  const hints = Object.fromEntries(HINT_KEYS.map(k => [k, text(h[k] ?? DEFAULT_HINTS[k], 200, `The "${HINT_LABELS[k]}" hint`)])) as Record<HintKey, string>
  return {
    v: 1,
    ...(v.hear === true ? { hear: true as const } : {}),
    warmup: { items: list(w.items, 8, 'Warm-up questions', validateItem, 1) },
    showMe: { tool: showTool, start, moves, readAloud: s.readAloud === true, ...(s.pic !== undefined && s.pic !== null ? { pic: validateScene(s.pic) } : {}) },
    together: { tool: toolOf(t.tool), prompts: t.prompts === 'none' ? 'none' : 'guided', problems: list(t.problems, 12, 'Build it together problems', validateProblem, 1) },
    yourself: { tool: toolOf(y.tool), problems: list(y.problems, 12, 'Build it yourself problems', validateProblem, 1) },
    mastery: { items: list(m.items, 10, 'Mastery questions', validateItem, 1), passMark: int(m.passMark, 50, 100, 'The pass mark') },
    ...(v.game !== undefined && v.game !== null ? { game: validateGame(v.game, bad) } : {}),
    rules: { addPerMiss: int(r.addPerMiss, 0, 5, 'More problems per miss'), finishStreak: int(r.finishStreak, 1, 5, 'Right in a row to finish'), missRow: int(r.missRow, 2, 9, 'Misses in a row'), missTotal: int(r.missTotal, 2, 12, 'Misses in a step'), maxExtra: int(r.maxExtra, 2, 20, 'Extra problems') },
    hints,
  }
}
