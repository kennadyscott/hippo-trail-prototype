/**
 * KnowHippo intervention ("Hippo Basecamp") — the lesson contract.
 * docs/knowhippo-intervention.md. Kennady, November 2026: leveled, hands-on math intervention, separate from KnowHippo core. Every skill has
 * one lesson in five steps (Warm-up, Show Me, Build it together, Build it yourself, Show what you know). A lesson is data, not code: the
 * CMS edits it, the student app (later) plays it with the same tools. Pure module: types, defaults, the draft a publisher starts from,
 * validation, and the rules the tools use to check answers and pick hints.
 */

/** The product's name. It was "Hippo Trail" until November 30, 2026, when Kennady renamed it Hippo Basecamp. Every label reads from here. */
export const TRAIL_NAME = 'Hippo Basecamp'

/** Tools with a working editor and preview. Others in the toolkit show an outline until they are built. */
export const BUILT_TOOLS = ['CTR', 'LC', 'TF', 'NL', 'HB', 'B10', 'UT', 'PVC', 'US'] as const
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
  | { tool: 'CTR'; count: number; red: number } & PileMore
  | { tool: 'LC'; count: number }
  | { tool: 'TF'; frames: 1 | 2; cells: number[] }
  | { tool: 'NL'; min: number; max: number; step: number; at: number | null; orient: 'h' | 'v' } & NLMore
  | { tool: 'HB'; max: 100 | 120; marked: number[]; hidden: number[]; tint?: Record<string, 2 | 3> }
  | { tool: 'B10'; hundreds: number; tens: number; ones: number; thousands?: number; sticks?: boolean; cups?: boolean; places?: 3 | 4 }
  | { tool: 'PVC'; top: number; low: number; digits: number[]; disks?: boolean }
  | { tool: 'US'; wholes: number; parts: 10 | 100; shaded: number[] }
  | { tool: 'UT'; cols: number; rows: number; tiles: number[]; tint?: Record<string, 2 | 3 | 4>; cover?: [number, number] }
/**
 * What a number line can carry beyond whole numbers (Kennady, November 28, 2026: "we are also going to need fractions, decimals, and
 * double number lines … and the ability for students to actually BUILD the number lines"). Every field is optional, so a line saved
 * before this reads exactly as it did.
 * - den: each whole is cut into `den` equal pieces, and min, max, step and at count those pieces. With den 4, at 3 is 3/4.
 * - show: how a piece count is written when den is more than 1 (fraction is the default; a whole stays a whole).
 * - labels: which marks carry a label. 'typed' shows only what the student wrote (typed: mark number, from 0, to its label).
 * - second: a double number line. The second scale shares the marks; it runs from second.min to second.max (counted in second.den pieces).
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
export type NLMore = { den?: number; show?: NLShow; labels?: NLLabels; typed?: Record<string, string>; second?: { min: number; max: number; den?: number; show?: NLShow; unit?: string }; unit?: string; build?: boolean; trail?: number[] }
export type NLScene = Extract<Scene, { tool: 'NL' }>

/** flash: the picture shows for a moment and then hides (quick look). say: the lesson says this number aloud instead of showing it. */
export type Item = { id: string; prompt: string; scene: Scene | null; choices: [string, string, string]; answer: 0 | 1 | 2; whyWrong: string; source: 'bank' | 'draft'; flash?: boolean; say?: number }
/** One thing that happens on screen in a Show Me, with the caption students read. */
export type MoveAct = 'say' | 'add' | 'remove' | 'flip' | 'jump' | 'mark' | 'trade'
export type Move = { id: string; act: MoveAct; value: number; caption: string }
/**
 * build: the student makes the number with the tool. read: the tool shows the number and the student types it.
 * change (November 27, 2026): the tool starts at `start` and the student makes `target` (one more, one less, 10 more, make 10).
 * compare: `target` is on the left and `other` on the right; the student picks which is more or less, or that they are the same.
 * fact: `start` `op` `other` = `target`; the student types the answer and can model it on the tool.
 */
export type ProblemKind = 'build' | 'read' | 'change' | 'compare' | 'fact' | 'count' | 'fill' | 'look' | 'match' | 'hear'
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
export type Problem = { id: string; kind: ProblemKind; target: number; start?: number; other?: number; op?: '+' | '-'; ask?: 'more' | 'less'; set?: ProblemSet; gaps?: number[]; nums?: number[]; shown?: LookShown; parts?: [number, number]; sticks?: boolean; words?: boolean; disks?: boolean }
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
export const PROBLEM_KINDS: Array<[ProblemKind, string, string]> = [['build', 'Build it', 'show a number on the tool'], ['read', 'Read it', 'type the number the tool shows'], ['change', 'Change it', 'start at one number and make another (one more, one less, make 10)'], ['compare', 'Compare two', 'pick which is more or less, or the same'], ['fact', 'Fact', 'type the answer to an add or subtract fact'], ['count', 'Count along', 'count forward or back from one number to another, by ones, twos, fives or tens'],
  ['fill', 'Fill the blanks', 'type the missing numbers in a counting sequence, forward or back'], ['look', 'Quick look', 'see a group for a moment and say how many, without counting'],
  ['match', 'Match', 'match each number card to its picture'], ['hear', 'Hear it, tap it', 'listen to a number and tap it']]
export type PracticeRules = { addPerMiss: number; finishStreak: number; missRow: number; missTotal: number; maxExtra: number }
export type LessonSteps = {
  v: 1
  warmup: { items: Item[] }
  showMe: { tool: ToolCode; start: Scene; moves: Move[]; readAloud: boolean }
  together: { tool: ToolCode; prompts: 'guided' | 'none'; problems: Problem[] }
  yourself: { tool: ToolCode; problems: Problem[] }
  mastery: { items: Item[]; passMark: number }
  rules: PracticeRules
  hints: Record<HintKey, string>
}

/** Kennady, November 22, 2026: each missed problem adds 2 more like it; finish with 2 right in a row; move down a level after 3 missed in
 * a row, 4 missed in a step, or 8 extras without finishing. Drafts the team can change per lesson. */
export const DEFAULT_RULES: PracticeRules = { addPerMiss: 2, finishStreak: 2, missRow: 3, missTotal: 4, maxExtra: 8 }
export const DEFAULT_PASS_MARK = 80

/** The mistakes the tools can spot, and the words students read for each. {n} = the number, {have} = what they made. */
export const HINT_KEYS = ['recount', 'offByOne', 'fillFirstFrame', 'countJumps', 'rowsAreTens', 'nextDoor', 'compareAgain', 'factModel', 'changeAgain', 'countSkip', 'fillAgain', 'lookAgain', 'matchAgain', 'hearAgain', 'stillSame', 'skipBy', 'partsAgain', 'tensOnes', 'placeAgain', 'readPlaces'] as const
export type HintKey = typeof HINT_KEYS[number]
export const HINT_LABELS: Record<HintKey, string> = {
  recount: 'Counted wrong', offByOne: 'Off by one', fillFirstFrame: 'Started the second ten frame too soon',
  countJumps: 'Number line: wrong spot', rowsAreTens: 'Hundreds board: wrong row', nextDoor: 'Hundreds board: one square off',
  compareAgain: 'Compare: picked the wrong one', factModel: 'Fact: wrong answer', changeAgain: 'Change it: wrong number', countSkip: 'Count along: skipped a number or went the wrong way',
  fillAgain: 'Fill the blanks: wrong number', lookAgain: 'Quick look: wrong number', matchAgain: 'Match: wrong pair', hearAgain: 'Hear it, tap it: wrong number', stillSame: 'Rearranged set: said a different number',
  skipBy: 'Skip counting: wrong jump', partsAgain: 'Quick look: wrong parts', tensOnes: 'Base-ten blocks: tens and ones mixed up', placeAgain: 'Place value: a digit in the wrong place', readPlaces: 'Chart, blocks or grids: read the wrong number',
}
export const DEFAULT_HINTS: Record<HintKey, string> = {
  recount: 'Count again. Touch each one once as you count.',
  offByOne: 'You have {have}. You need {n}. Add or take away one.',
  fillFirstFrame: 'Fill the first ten frame before you start the second one.',
  countJumps: 'Start at 0 and count each jump to {n}.',
  rowsAreTens: 'Each row is 10 more. Find the row for {n} first.',
  nextDoor: 'So close! {n} is right next door.',
  compareAgain: 'Look again. Count each one. Which has more? Which has less?',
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
}
export const STEP_NAMES = ['Warm-up', 'Show Me', 'Build it together', 'Build it yourself', 'Show what you know'] as const

export const sceneNumber = (s: Scene): number | null =>
  s.tool === 'CTR' || s.tool === 'LC' ? s.count : s.tool === 'TF' ? s.cells.length : s.tool === 'NL' ? (s.at === null ? null : s.at / (s.den ?? 1)) : s.tool === 'B10' ? (s.thousands ?? 0) * 1000 + s.hundreds * 100 + s.tens * 10 + s.ones : s.tool === 'UT' ? s.tiles.length : s.tool === 'PVC' ? pvcValue(s) : s.tool === 'US' ? Number((s.shaded.length / s.parts).toFixed(2)) : s.marked.length === 1 ? s.marked[0] : null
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
    case 'CTR': return { tool, count: 0, red: 0 }
    case 'LC': return { tool, count: 0 }
    case 'TF': return { tool, frames: target > 10 ? 2 : 1, cells: [] }
    case 'NL': { const r = lineRange(target); return { tool, ...r, at: null, orient: 'h' } }
    case 'HB': return { tool, max: target > 100 ? 120 : 100, marked: [], hidden: [] }
    case 'B10': return { tool, hundreds: 0, tens: 0, ones: 0, ...(target > 999 ? { places: 4 as const } : target > 99 ? { places: 3 as const } : {}) }
    case 'UT': return { tool, ...tileGrid(target), tiles: [] }
    case 'PVC': { const p = pvcScene(target); return { ...p, digits: p.digits.map(() => 0) } }
    case 'US': return { tool, wholes: Math.max(1, Math.min(US_MAX_WHOLES, Math.ceil(target))), parts: decimalsOf(target) > 1 ? 100 : 10, shaded: [] }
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
    case 'CTR': return { tool, count: n, red: 0 }
    case 'LC': return { tool, count: n }
    case 'TF': return { tool, frames: n > 10 ? 2 : 1, cells: Array.from({ length: Math.min(n, 20) }, (_, i) => i) }
    case 'NL': { const r = lineRange(n); return { tool, ...r, at: n, orient: 'h' } }
    case 'HB': return { tool, max: n > 100 ? 120 : 100, marked: [], hidden: [n] }
    case 'B10': return { tool, ...b10Of(n) }
    case 'UT': { const g = tileGrid(n); return { tool, ...g, tiles: Array.from({ length: Math.min(n, g.cols * g.rows) }, (_, i) => i) } }
    case 'PVC': return pvcScene(n)
    case 'US': return usScene(n, decimalsOf(n) > 1 ? 100 : 10)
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
    case 'CTR': return { tool, count: Math.min(30, start), red: 0 }
    case 'LC': return { tool, count: Math.min(30, start) }
    case 'TF': return { tool, frames: top > 10 ? 2 : 1, cells: Array.from({ length: Math.min(start, 20) }, (_, i) => i) }
    case 'NL': return { tool, ...lineRange(top), at: start, orient: 'h' }
    case 'HB': return { tool, max: top > 100 ? 120 : 100, marked: [], hidden: [] }
    case 'B10': return { tool, ...b10Of(start), ...(top > 999 ? { places: 4 as const } : top > 99 ? { places: 3 as const } : {}) }
    case 'UT': { const g = tileGrid(top); return { tool, ...g, tiles: Array.from({ length: Math.min(start, g.cols * g.rows) }, (_, i) => i) } }
    case 'PVC': return pvcScene(start, pvcScene(top).top)
    case 'US': return usScene(start, 10, Math.ceil(top))
  }
}
/** Which side a compare problem's right answer is: 0 left, 1 right, 2 the same. */
export function compareAnswer(p: Pick<Problem, 'target' | 'other' | 'ask'>): 0 | 1 | 2 {
  const a = p.target, b = p.other ?? p.target
  return a === b ? 2 : (p.ask === 'less' ? a < b : a > b) ? 0 : 1
}
/** What a problem asks, in the words students read (build and read keep their tool wording in the player). */
export function problemPrompt(p: Problem): string {
  const a = p.start ?? 0, b = p.other ?? 0, d = p.target - a
  if (p.set && p.kind === 'read' && pileEach(p.set.look) > 1) {
    const g = GROUP_WORDS[p.set.look]!, how = p.set.way === 'cup' ? `Move each ${g.one === 'pair of shoes' ? 'pair' : g.one === 'group of tally marks' ? 'group' : g.one} into the cup as you count.` : p.set.way === 'line' ? 'Line them up as you count.' : `Touch each ${g.one === 'pair of shoes' ? 'pair' : g.one === 'group of tally marks' ? 'group' : g.one} as you count.`
    return `How many ${g.unit}? Count by ${g.by}. ${g.fact} ${how}`
  }
  if (p.set && (p.kind === 'read' || p.kind === 'build')) {
    const what = lookWord(p.set.look), how = p.set.way === 'cup' ? `Move each one into the cup as you count.` : p.set.way === 'line' ? 'Line them up as you count.' : p.set.way === 'frames' ? 'Put each one on the ten frames as you count.' : p.set.way === 'bundle' ? 'Move each one over as you count. Ten make a bundle.' : 'Touch each one once as you count.'
    return p.kind === 'read' ? `How many ${what}? ${how}` : p.set.way === 'cup' ? `Count out ${p.target} ${lookWord(p.set.look, p.target)}. Put them in the cup.` : p.set.way === 'line' ? `Count out ${p.target} ${lookWord(p.set.look, p.target)}. Line them up.` : p.set.way === 'frames' ? `Count out ${p.target} ${lookWord(p.set.look, p.target)}. Put them on the ten frames.` : p.set.way === 'bundle' ? `Count out ${p.target} ${lookWord(p.set.look, p.target)}. Bundle ten of them.` : `Count ${p.target} ${lookWord(p.set.look, p.target)}. Touch each one you count.`
  }
  if (p.kind === 'compare') return p.ask === 'less' ? 'Which is less?' : 'Which is more?'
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
/** The most pieces a base-ten mat holds in each place (more than nine, so there is something to trade). */
export const B10_MAX = { thousands: 9, hundreds: 19, tens: 19, ones: 19 } as const
/** Apply one Show Me move to a scene. */
export function applyMove(scene: Scene, m: Move): Scene {
  if (m.act === 'say') return scene
  switch (scene.tool) {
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
    case 'UT': {
      // Adding puts tiles on the next empty squares, the outlined rectangle first, across each row; taking away lifts the last ones put down.
      if (m.act === 'remove') { const tiles = scene.tiles.slice(0, Math.max(0, scene.tiles.length - Math.max(1, m.value))), tint = Object.fromEntries(Object.entries(scene.tint ?? {}).filter(([k]) => tiles.includes(Number(k)))); const { tint: _t, ...rest } = scene; void _t; return { ...rest, tiles, ...(Object.keys(tint).length ? { tint } : {}) } }
      if (m.act !== 'add') return scene
      const all = Array.from({ length: scene.cols * scene.rows }, (_, i) => i), inside = (k: number) => !!scene.cover && Math.floor(k / scene.cols) < scene.cover[0] && k % scene.cols < scene.cover[1]
      const open = [...all.filter(inside), ...all.filter(k => !inside(k))].filter(k => !scene.tiles.includes(k))
      return { ...scene, tiles: [...scene.tiles, ...open.slice(0, Math.max(1, m.value))] }
    }
  }
}
/** The moves a tool offers in the Show Me editor. */
export const MOVE_OPTIONS: Record<ToolCode, Array<[MoveAct, string]>> = {
  CTR: [['say', 'Just the caption'], ['add', 'Add counters'], ['remove', 'Take counters away'], ['flip', 'Flip to the second color (how many)']],
  LC: [['say', 'Just the caption'], ['add', 'Add cubes'], ['remove', 'Take cubes away']],
  TF: [['say', 'Just the caption'], ['add', 'Add counters'], ['remove', 'Take counters away']],
  NL: [['say', 'Just the caption'], ['jump', 'Jump to']],
  HB: [['say', 'Just the caption'], ['mark', 'Mark the square']],
  B10: [['say', 'Just the caption'], ['add', 'Add (10 adds a ten, 1 adds a one, 100 a hundred)'], ['remove', 'Take away (10 is a ten, 1 is a one)'], ['trade', 'Trade ten ones for a ten']],
  UT: [['say', 'Just the caption'], ['add', 'Add tiles'], ['remove', 'Take tiles away']],
  PVC: [['say', 'Just the caption'], ['add', 'Add a number (100 adds one to the hundreds)'], ['remove', 'Take a number away'], ['trade', 'Trade ten for one of the next place']],
  US: [['say', 'Just the caption'], ['add', 'Shade parts'], ['remove', 'Unshade parts']],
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
const PLAN_FIRST_TOOLS = new Set(['B10', 'UT', 'PVC', 'US'])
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
/** The first built tool the skill lists, else ten frames. */
export const skillTool = (tools: string[]): ToolCode => (tools.find(isBuiltTool) as ToolCode | undefined) ?? 'TF'
/** A tool that can show numbers in this range (ten frames stop at 20, counters and cubes at 30). */
export function toolFor(tools: string[], hi: number): ToolCode {
  const ok = tools.filter(isBuiltTool).filter(t => (t === 'TF' ? hi <= 20 : t === 'CTR' || t === 'LC' ? hi <= 30 : t === 'UT' ? hi <= 100 : t !== 'US')) as ToolCode[]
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
  const prompt = tool === 'NL' ? 'What number is the marker on?' : tool === 'HB' ? 'Which number is hidden?' : tool === 'LC' ? 'How many cubes are in the train?' : tool === 'B10' ? 'What number does this show?' : tool === 'UT' ? 'How many tiles?' : tool === 'PVC' ? 'What number does the chart show?' : tool === 'US' ? 'How much is shaded?' : 'How many counters?'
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
export function skillRecipe(s: Pick<DraftSkill, 'name' | 'categoryCode'>): Recipe | null {
  if (s.categoryCode !== 'CC') return null
  const n = s.name.toLowerCase()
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
/** Questions on a Kinder counting skill, in its own kind (the warm-up of the next lesson, and its own mastery check). */
function recipeItems(skill: DraftSkill, recipe: Recipe, k: number, seed: number): Item[] {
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
export function draftLesson(skill: DraftSkill, prereq: DraftSkill | null): LessonSteps {
  const r = skillRange(skill), tool = toolFor(skill.tools, r.hi), seed = seedOf(skill.code), act = skillActivity(skill)
  const pr = prereq ?? skill
  const warm = skillItems(pr, 3, seed + 1).map((it, i) => ({ ...it, source: (i < 2 ? 'bank' : 'draft') as Item['source'] }))
  const base = { v: 1 as const, warmup: { items: warm }, rules: { ...DEFAULT_RULES }, hints: { ...DEFAULT_HINTS } }
  const recipe = skillRecipe(skill)
  if (recipe) return { ...base, ...recipeLesson(skill, recipe, recipe === 'sequence' && r.hi > 100 ? 'HB' : tool, seed) }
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
        if (b.den !== undefined) sec.den = int(b.den, 1, 1000, 'Pieces in one whole'); if (b.show !== undefined) sec.show = show(b.show); if (b.unit !== undefined) sec.unit = text(b.unit, 14, 'A scale name', true); out.second = sec }
      if (v.unit !== undefined) out.unit = text(v.unit, 14, 'A scale name', true)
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
      return { tool: 'PVC', top, low, digits, ...(disks ? { disks: true } : {}) } }
    case 'US': { const wholes = int(v.wholes, 1, US_MAX_WHOLES, 'Decimal grids'), parts = (v.parts === 100 ? 100 : v.parts === 10 ? 10 : bad('A decimal grid is cut into tenths or hundredths.')) as 10 | 100
      const shaded = list(v.shaded, wholes * parts, 'Shaded parts', x => int(x, 0, wholes * parts - 1, 'A shaded part')); if (new Set(shaded).size !== shaded.length) bad('A part is shaded twice.')
      return { tool: 'US', wholes, parts, shaded } }
    default: return bad('Reload: that tool is not available yet.')
  }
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
  if (kind === 'compare') return { id, kind, target: int(v.target, 0, 10000, 'The left number'), other: int(v.other, 0, 10000, 'The right number'), ask: v.ask === 'less' ? 'less' : 'more' }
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
  const moves = list(s.moves, 60, 'Show Me moves', x => { if (!obj(x)) return bad('Reload: a move is missing.'); const act = (['say', 'add', 'remove', 'flip', 'jump', 'mark', 'trade'] as const).find(a => a === x.act) ?? bad('A move needs an action.'); if (act !== 'say' && !MOVE_OPTIONS[showTool].some(([a]) => a === act)) bad(`${showTool} cannot ${act}.`); return { id: idOf(x.id), act, value: int(x.value, 0, NUM_MAX, 'A move value'), caption: text(x.caption, 160, 'A caption') } }, 1)
  const hints = Object.fromEntries(HINT_KEYS.map(k => [k, text(h[k] ?? DEFAULT_HINTS[k], 200, `The "${HINT_LABELS[k]}" hint`)])) as Record<HintKey, string>
  return {
    v: 1,
    warmup: { items: list(w.items, 8, 'Warm-up questions', validateItem, 1) },
    showMe: { tool: showTool, start, moves, readAloud: s.readAloud === true },
    together: { tool: toolOf(t.tool), prompts: t.prompts === 'none' ? 'none' : 'guided', problems: list(t.problems, 12, 'Build it together problems', validateProblem, 1) },
    yourself: { tool: toolOf(y.tool), problems: list(y.problems, 12, 'Build it yourself problems', validateProblem, 1) },
    mastery: { items: list(m.items, 10, 'Mastery questions', validateItem, 1), passMark: int(m.passMark, 50, 100, 'The pass mark') },
    rules: { addPerMiss: int(r.addPerMiss, 0, 5, 'More problems per miss'), finishStreak: int(r.finishStreak, 1, 5, 'Right in a row to finish'), missRow: int(r.missRow, 2, 9, 'Misses in a row'), missTotal: int(r.missTotal, 2, 12, 'Misses in a step'), maxExtra: int(r.maxExtra, 2, 20, 'Extra problems') },
    hints,
  }
}
