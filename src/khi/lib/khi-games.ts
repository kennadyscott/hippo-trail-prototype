/**
 * Hippo Basecamp game stops (Kennady, December 2, 2026: "I want to integrate little game stops into some of these flows"). A game
 * stop is a short game inside a lesson, after Build it yourself and before Show what you know. It is fluency practice on the skill
 * the student just built, it pays coins, and it never blocks the lesson: a student who loses or skips it goes on to the mastery check.
 *
 * Her rules for every game (December 2, 2026): "they get 3 wrong answers before it stops the game. 60 seconds max." and "5 coins per
 * life at the end. 10 bonus if they make it all 60 seconds". Games are chosen for the lessons they make sense for, not added to every
 * lesson.
 *
 * December 3, 2026 ("yes, I love all of them"): five more games joined The Big Thumb: This or That, Which Is More?, Quick Look, Make 10
 * and Fact Run. Every game is a run of rounds: something to look at, a few buttons, one of them right. A game's own rules are only how
 * it makes its next round (nextRound), so the lives, the clock and the coins are the same for all of them.
 *
 * This file imports nothing, like khi-organizers.ts and khi-kit.ts, so khi-steps.ts can use it and the prototype can copy it as it is.
 * The drawing is src/components/khi-games.tsx.
 */
export const GAME_RULES = { lives: 3, seconds: 60, coinsPerLife: 5, bonus: 10, minRight: 5 } as const

/** The games. `how` is the one line a student sees before playing; `fits` says which lessons the game makes sense for. */
export const GAMES = {
  thumb: {
    name: 'The Big Thumb',
    how: 'Thumb up: tap the number that comes next. Thumb down: tap the number that comes before.',
    about: 'The big thumb flips between up and down. The student taps the next number that way, again and again, so each tap carries the count on from the last one.',
    fits: 'Counting forward and back, one more and one less, ten more and ten less, and skip counting.',
  },
  sort: {
    name: 'This or That',
    how: 'Look at it, then tap the side it belongs on.',
    about: 'One thing shows at a time: a number, or a shape cut into parts. The student taps which of two sides it belongs on. The two sides stay put, so the work is deciding, not finding the button.',
    fits: 'Even or odd, prime or composite, equal parts or not, and which ten, hundred or thousand a number rounds to.',
  },
  more: {
    name: 'Which Is More?',
    how: 'Two numbers. Tap the one the question asks for: the greater or the less.',
    about: 'Two numbers show side by side, and the question flips between “greater” and “less”, so the student has to read it every time, not just tap the bigger number.',
    fits: 'Comparing whole numbers, decimals, and fractions with the same denominator or the same numerator.',
  },
  quick: {
    name: 'Quick Look',
    how: 'Dots flash on a ten frame, then hide. Tap how many you saw.',
    about: 'Dots show on a ten frame (two ten frames past 10) for a moment and then hide. The student taps how many there were, so they learn to see an amount at a glance instead of counting one by one.',
    fits: 'Seeing small amounts at a glance, amounts on ten frames, and teen numbers as ten and some more.',
  },
  make: {
    name: 'Make 10',
    how: 'Some boxes are filled. Tap how many more fill the frame.',
    about: 'A frame shows with some boxes filled. The student taps how many more it takes to fill it. The frame holds 10 unless the lesson sets a smaller number, so it can practise the partners of any number from 5 to 10.',
    fits: 'Making 10, and the pairs that make each number to 10.',
  },
  facts: {
    name: 'Fact Run',
    how: 'Tap the answer to each fact, as fast as you can.',
    about: 'One fact at a time. The student taps its answer from four. The wrong answers are near misses (one or two off, or the next fact in the table), so guessing does not work.',
    fits: 'Addition and subtraction facts within 5, 10 or 20, multiplication facts and division facts.',
  },
} as const
export type GameCode = keyof typeof GAMES
export const GAME_CODES = Object.keys(GAMES) as GameCode[]
export const isGameCode = (x: unknown): x is GameCode => typeof x === 'string' && x in GAMES

/* ---------- What each game stop saves ---------- */
export const THUMB_BYS = [1, 2, 5, 10, 100] as const
export const THUMB_MAX = 1200
export type ThumbStop = { game: 'thumb'; lo: number; hi: number; by: number; start: number }
export type SortKind = 'evenodd' | 'prime' | 'round10' | 'round100' | 'round1000' | 'parts'
export type SortStop = { game: 'sort'; kind: SortKind; lo: number; hi: number }
export type MoreKind = 'whole' | 'samedenom' | 'samenum' | 'decimal' | 'decimal3'
export type MoreStop = { game: 'more'; kind: MoreKind; lo: number; hi: number }
export type QuickStop = { game: 'quick'; lo: number; hi: number }
export type MakeStop = { game: 'make'; total: number }
export type FactOp = 'add' | 'sub' | 'addsub' | 'mul' | 'div' | 'muldiv'
export type FactsStop = { game: 'facts'; op: FactOp; hi: number }
/** A game stop saved on a lesson: the game and its settings. */
export type GameStop = ThumbStop | SortStop | MoreStop | QuickStop | MakeStop | FactsStop

/** The Big Thumb counts by `by` between `lo` and `hi`, starting at `start`. */
export const thumbStop = (lo: number, hi: number, by = 1, start = lo + by * Math.floor((hi - lo) / by / 2)): ThumbStop => ({ game: 'thumb', lo, hi, by, start })
export const sortStop = (kind: SortKind, lo: number, hi: number): SortStop => ({ game: 'sort', kind, lo, hi })
export const moreStop = (kind: MoreKind, lo: number, hi: number): MoreStop => ({ game: 'more', kind, lo, hi })
export const quickStop = (lo: number, hi: number): QuickStop => ({ game: 'quick', lo, hi })
export const makeStop = (total = 10): MakeStop => ({ game: 'make', total })
export const factsStop = (op: FactOp, hi: number): FactsStop => ({ game: 'facts', op, hi })

/**
 * The limits of each kind: `lo` and `hi` are the range the game draws from, `span` the least room between them. For This or That's
 * "parts" and Which Is More?'s fractions the range is the number of parts or the denominators, not the numbers shown.
 */
type Kind = { name: string; min: number; max: number; span: number; lo: string; hi: string }
export const SORT_KINDS: Record<SortKind, Kind> = {
  evenodd: { name: 'Even or odd', min: 0, max: 1_000_000, span: 4, lo: 'Lowest number', hi: 'Highest number' },
  prime: { name: 'Prime or composite', min: 2, max: 100, span: 18, lo: 'Lowest number', hi: 'Highest number' },
  round10: { name: 'Round to the nearest ten', min: 0, max: 1_000_000, span: 10, lo: 'Lowest number', hi: 'Highest number' },
  round100: { name: 'Round to the nearest hundred', min: 0, max: 1_000_000, span: 100, lo: 'Lowest number', hi: 'Highest number' },
  round1000: { name: 'Round to the nearest thousand', min: 0, max: 1_000_000, span: 1000, lo: 'Lowest number', hi: 'Highest number' },
  parts: { name: 'Equal parts or not', min: 2, max: 8, span: 0, lo: 'Fewest parts', hi: 'Most parts' },
}
export const MORE_KINDS: Record<MoreKind, Kind> = {
  whole: { name: 'Whole numbers', min: 0, max: 1_000_000_000, span: 4, lo: 'Lowest number', hi: 'Highest number' },
  samedenom: { name: 'Fractions, same denominator', min: 2, max: 12, span: 0, lo: 'Smallest denominator', hi: 'Largest denominator' },
  samenum: { name: 'Fractions, same numerator', min: 2, max: 12, span: 2, lo: 'Smallest denominator', hi: 'Largest denominator' },
  decimal: { name: 'Decimals to hundredths', min: 0, max: 1000, span: 1, lo: 'From', hi: 'Up to' },
  decimal3: { name: 'Decimals to thousandths', min: 0, max: 1000, span: 1, lo: 'From', hi: 'Up to' },
}
const QUICK: Kind = { name: 'Quick Look', min: 1, max: 20, span: 3, lo: 'The fewest dots', hi: 'The most dots' }
export const MAKE = { min: 5, max: 10 } as const
export const FACT_OPS: Record<FactOp, { name: string; min: number; max: number }> = {
  add: { name: 'Addition', min: 5, max: 20 },
  sub: { name: 'Subtraction', min: 5, max: 20 },
  addsub: { name: 'Addition and subtraction', min: 5, max: 20 },
  mul: { name: 'Multiplication', min: 2, max: 12 },
  div: { name: 'Division', min: 2, max: 12 },
  muldiv: { name: 'Multiplication and division', min: 2, max: 12 },
}
const plusFacts = (op: FactOp) => op === 'add' || op === 'sub' || op === 'addsub'
/** This or That's shape pictures are cut into one of these numbers of parts. */
export const PART_COUNTS = [2, 3, 4, 6, 8] as const

/* ---------- The Big Thumb ---------- */
/** One moment of a game: what is on screen and how the student is doing. `over` says why it ended. */
export type ThumbState = { target: number; dir: 1 | -1; choices: number[]; wrong: number[]; lives: number; right: number; run: number; best: number; over: null | 'lives' | 'time' }
type Rnd = () => number
/** Which way the thumb points next: it turns back at either end of the range, and otherwise goes either way. */
export const thumbDir = (target: number, g: ThumbStop, rnd: Rnd = Math.random): 1 | -1 => (target + g.by > g.hi ? -1 : target - g.by < g.lo ? 1 : rnd() < 0.5 ? 1 : -1)
/**
 * The four numbers to tap: one and two steps each side of the target (never below zero), in a mixed-up order. They are mixed up so a
 * student has to read the numbers: in counting order the answer would always be one of the two middle buttons.
 */
export function thumbChoices(target: number, g: ThumbStop, rnd: Rnd = Math.random): number[] {
  const out = [target - 2 * g.by, target - g.by, target + g.by, target + 2 * g.by].filter(n => n >= 0)
  for (let k = 3; out.length < 4; k++) out.push(target + k * g.by)
  return shuffle(out, rnd)
}
const turn = (target: number, g: ThumbStop, rnd: Rnd) => ({ target, dir: thumbDir(target, g, rnd), choices: thumbChoices(target, g, rnd), wrong: [] as number[] })
export const thumbStart = (g: ThumbStop, rnd: Rnd = Math.random): ThumbState => ({ ...turn(g.start, g, rnd), lives: GAME_RULES.lives, right: 0, run: 0, best: 0, over: null })
/** The number the thumb is asking for. */
export const thumbAnswer = (s: ThumbState, g: ThumbStop): number => s.target + s.dir * g.by
/**
 * One tap. Right: that number becomes the new target and the thumb points again. Wrong: a life is lost, the number stays, and the
 * wrong button is marked so it is not tapped twice. The third wrong tap ends the game.
 */
export function thumbTap(s: ThumbState, n: number, g: ThumbStop, rnd: Rnd = Math.random): ThumbState {
  if (s.over || !s.choices.includes(n) || s.wrong.includes(n)) return s
  if (n === thumbAnswer(s, g)) { const run = s.run + 1; return { ...s, ...turn(n, g, rnd), right: s.right + 1, run, best: Math.max(s.best, run) } }
  const lives = s.lives - 1
  return { ...s, lives, run: 0, wrong: [...s.wrong, n], over: lives <= 0 ? 'lives' : null }
}
/** The clock ran out: the student made it the whole way. */
export const thumbTimeUp = (s: ThumbState): ThumbState => (s.over ? s : { ...s, over: 'time' })
const thumbWords = (dir: 1 | -1, by: number) => (by === 1 ? (dir > 0 ? 'Thumb up: one more.' : 'Thumb down: one less.') : dir > 0 ? `Thumb up: ${by} more.` : `Thumb down: ${by} less.`)
/** What the thumb means, in words, for the line under it and for a screen reader. It never says the answer. */
export const thumbSays = (s: ThumbState, g: ThumbStop): string => thumbWords(s.dir, g.by)

/* ---------- Every game: a run of rounds ---------- */
/** A number, a fraction (always drawn stacked), a decimal as written, or words. */
export type Shown = { n: number } | { f: [number, number] } | { d: string } | { t: string }
/** What a round shows above its buttons. `flash` is how long a Quick Look frame stays before it hides, in milliseconds. */
export type Show =
  | { kind: 'thumb'; target: number; dir: 1 | -1 }
  | { kind: 'num'; n: number }
  | { kind: 'frame'; filled: number; cells: number; flash?: number }
  | { kind: 'fact'; text: string }
  | { kind: 'parts'; shape: 'bar' | 'circle'; sizes: number[] }
  | { kind: 'pick' }
export type Choice = { key: string; label: Shown }
/** One round: what shows, the question, the buttons and which one is right. `id` tells two rounds apart so one never repeats at once. */
export type Round = { id: string; show: Show; ask: string; choices: Choice[]; answer: string }
export type GameState = { round: Round; wrong: string[]; lives: number; right: number; run: number; best: number; over: null | 'lives' | 'time' }

export const QUICK_FLASH_MS = 1500
const between = (lo: number, hi: number, rnd: Rnd) => lo + Math.floor(rnd() * (hi - lo + 1))
function shuffle<T>(xs: T[], rnd: Rnd): T[] {
  const out = [...xs]
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]] }
  return out
}
const num = (n: number): Choice => ({ key: String(n), label: { n } })
/**
 * Four buttons, mixed up: the answer and three near misses, never below `min` or above `max`. The near misses come from one and two
 * off and from `near` (a game's own likely mistakes), then from further off when those run out.
 */
function fourWith(answer: number, rnd: Rnd, min = 0, max = Infinity, near: number[] = []): Choice[] {
  const ok = (n: number) => n !== answer && n >= min && n <= max
  const close = [...new Set([...near, answer - 1, answer + 1, answer - 2, answer + 2])].filter(ok)
  const far = [answer + 3, answer - 3, answer + 4, answer - 4, answer + 5, answer + 6, answer + 7].filter(n => ok(n) && !close.includes(n))
  return shuffle([answer, ...[...shuffle(close, rnd), ...far].slice(0, 3)], rnd).map(num)
}
export const isPrime = (n: number) => { if (n < 2) return false; for (let k = 2; k * k <= n; k++) if (n % k === 0) return false; return true }
/** A decimal written the way a student reads it: as many places as it needs, at least one. `per` is 100 for hundredths, 1000 for thousandths. */
export function decimalText(v: number, per: number): string {
  const w = Math.floor(v / per), f = String(v % per).padStart(per === 1000 ? 3 : 2, '0').replace(/0+$/, '')
  return `${w.toLocaleString('en-US')}.${f || '0'}`
}

function sortRound(g: SortStop, rnd: Rnd): Round {
  const either = rnd() < 0.5
  if (g.kind === 'parts') {
    const counts = PART_COUNTS.filter(p => p >= g.lo && p <= g.hi), p = counts[between(0, counts.length - 1, rnd)], sizes = Array<number>(p).fill(1 / p)
    // Not equal: one part takes a good share from another, so the difference is plain to see (the bigger part is at least twice the smaller).
    if (!either) { const i = between(0, p - 1, rnd), j = (i + between(1, p - 1, rnd)) % p, d = (0.35 + rnd() * 0.2) / p; sizes[i] += d; sizes[j] -= d }
    const shape = rnd() < 0.5 ? 'bar' : 'circle'
    return { id: `${shape}${sizes.map(x => x.toFixed(3)).join()}`, show: { kind: 'parts', shape, sizes }, ask: 'Equal parts or not?', choices: [{ key: 'equal', label: { t: 'Equal parts' } }, { key: 'not', label: { t: 'Not equal' } }], answer: either ? 'equal' : 'not' }
  }
  if (g.kind === 'evenodd' || g.kind === 'prime') {
    // The side is picked first and then a number on it, so the two sides come up about as often (only a quarter of the numbers to 100 are prime).
    const yes = (n: number) => (g.kind === 'evenodd' ? n % 2 === 0 : isPrime(n))
    let n = between(g.lo, g.hi, rnd)
    for (let k = 0; k < 400 && yes(n) !== either; k++) n = between(g.lo, g.hi, rnd)
    const [a, b] = g.kind === 'evenodd' ? ['Even', 'Odd'] : ['Prime', 'Composite']
    return { id: String(n), show: { kind: 'num', n }, ask: `${a} or ${b.toLowerCase()}?`, choices: [{ key: 'a', label: { t: a } }, { key: 'b', label: { t: b } }], answer: yes(n) ? 'a' : 'b' }
  }
  // Rounding: the two sides are the ten (hundred, thousand) below and above, in number-line order. A 5 rounds up.
  const p = g.kind === 'round10' ? 10 : g.kind === 'round100' ? 100 : 1000
  let n = between(g.lo, g.hi, rnd)
  for (let k = 0; k < 400 && (n % p === 0 || n % p >= p / 2 !== either); k++) n = between(g.lo, g.hi, rnd)
  if (n % p === 0) n = Math.min(g.hi, n + 1)
  const down = n - (n % p), up = down + p
  return { id: String(n), show: { kind: 'num', n }, ask: `Round to the nearest ${p === 10 ? 'ten' : p === 100 ? 'hundred' : 'thousand'}.`, choices: [num(down), num(up)], answer: String(n % p >= p / 2 ? up : down) }
}

/** Change one digit of `n`, so the two numbers differ in one place: the comparisons that make a student look digit by digit. */
function oneDigitOff(n: number, g: MoreStop, rnd: Rnd): number {
  for (let k = 0; k < 20; k++) {
    const place = 10 ** between(0, String(n).length - 1, rnd), d = Math.floor(n / place) % 10, nd = between(0, 9, rnd), m = n + (nd - d) * place
    if (nd !== d && m >= g.lo && m <= g.hi) return m
  }
  let m = between(g.lo, g.hi, rnd)
  while (m === n) m = between(g.lo, g.hi, rnd)
  return m
}
function moreRound(g: MoreStop, rnd: Rnd): Round {
  let a: Shown, b: Shown, va: number, vb: number
  if (g.kind === 'whole') {
    va = between(g.lo, g.hi, rnd); vb = rnd() < 0.5 ? oneDigitOff(va, g, rnd) : between(g.lo, g.hi, rnd)
    while (vb === va) vb = between(g.lo, g.hi, rnd)
    a = { n: va }; b = { n: vb }
  } else if (g.kind === 'samedenom') {
    const d = between(g.lo, g.hi, rnd), na = between(1, d, rnd)
    let nb = between(1, d, rnd)
    while (nb === na) nb = between(1, d, rnd)
    a = { f: [na, d] }; b = { f: [nb, d] }; va = na / d; vb = nb / d
  } else if (g.kind === 'samenum') {
    const da = between(g.lo, g.hi, rnd)
    let db = between(g.lo, g.hi, rnd)
    while (db === da) db = between(g.lo, g.hi, rnd)
    const n = between(1, Math.min(da, db) - 1, rnd)
    a = { f: [n, da] }; b = { f: [n, db] }; va = n / da; vb = n / db
  } else {
    // Half the pairs share a whole number and are written to different places (0.4 and 0.38): the pair students most often get wrong.
    const per = g.kind === 'decimal' ? 100 : 1000, tenth = per / 10, lo = g.lo * per + 1, hi = g.hi * per - 1
    if (rnd() < 0.5) {
      const w = between(g.lo, g.hi - 1, rnd), short = between(1, 9, rnd) * tenth
      let long = between(1, per - 1, rnd)
      while (long % tenth === 0) long = between(1, per - 1, rnd)
      va = w * per + short; vb = w * per + long
      if (rnd() < 0.5) [va, vb] = [vb, va]
    } else {
      va = between(lo, hi, rnd); vb = between(lo, hi, rnd)
      while (va % per === 0) va = between(lo, hi, rnd)
      while (vb === va || vb % per === 0) vb = between(lo, hi, rnd)
    }
    a = { d: decimalText(va, per) }; b = { d: decimalText(vb, per) }
  }
  const greater = rnd() < 0.5, answer = (va > vb) === greater ? 'a' : 'b'
  return { id: JSON.stringify([a, b]), show: { kind: 'pick' }, ask: greater ? 'Which is greater?' : 'Which is less?', choices: [{ key: 'a', label: a }, { key: 'b', label: b }], answer }
}

function factRound(g: FactsStop, rnd: Rnd): Round {
  const op = g.op === 'addsub' ? (rnd() < 0.5 ? 'add' : 'sub') : g.op === 'muldiv' ? (rnd() < 0.5 ? 'mul' : 'div') : g.op
  let text: string, ans: number, near: number[] = []
  if (op === 'add') { const a = between(1, g.hi - 1, rnd), b = between(1, g.hi - a, rnd); text = `${a} + ${b}`; ans = a + b }
  else if (op === 'sub') { const a = between(2, g.hi, rnd), b = between(1, a - 1, rnd); text = `${a} − ${b}`; ans = a - b }
  else {
    const a = between(1, g.hi, rnd), b = between(1, g.hi, rnd)
    // The near misses in a times table are the next fact up or down: 7 × 6 next to 7 × 5 and 7 × 7.
    if (op === 'mul') { text = `${a} × ${b}`; ans = a * b; near = [a * (b + 1), a * (b - 1), (a + 1) * b, (a - 1) * b] }
    else { text = `${a * b} ÷ ${b}`; ans = a }
  }
  return { id: text, show: { kind: 'fact', text }, ask: `${text} = ?`, choices: fourWith(ans, rnd, 0, Infinity, near), answer: String(ans) }
}

/**
 * The next round of a game. The Big Thumb carries on from the last answer; every other game makes a fresh round, never the same one
 * twice in a row.
 */
export function nextRound(g: GameStop, prev: Round | null, rnd: Rnd = Math.random): Round {
  if (g.game === 'thumb') {
    const target = prev ? Number(prev.answer) : g.start, dir = thumbDir(target, g, rnd)
    return { id: String(target), show: { kind: 'thumb', target, dir }, ask: thumbWords(dir, g.by), choices: thumbChoices(target, g, rnd).map(num), answer: String(target + dir * g.by) }
  }
  const make = (): Round => {
    switch (g.game) {
      case 'sort': return sortRound(g, rnd)
      case 'more': return moreRound(g, rnd)
      case 'facts': return factRound(g, rnd)
      case 'quick': {
        const n = between(g.lo, g.hi, rnd), cells = g.hi > 10 ? 20 : 10
        return { id: String(n), show: { kind: 'frame', filled: n, cells, flash: QUICK_FLASH_MS }, ask: 'How many?', choices: fourWith(n, rnd, 0, cells), answer: String(n) }
      }
      case 'make': {
        const n = between(1, g.total - 1, rnd)
        return { id: String(n), show: { kind: 'frame', filled: n, cells: g.total }, ask: `How many more make ${g.total}?`, choices: fourWith(g.total - n, rnd, 0, g.total), answer: String(g.total - n) }
      }
    }
  }
  let r = make()
  for (let k = 0; k < 8 && prev && r.id === prev.id; k++) r = make()
  return r
}
export const gameStart = (g: GameStop, rnd: Rnd = Math.random): GameState => ({ round: nextRound(g, null, rnd), wrong: [], lives: GAME_RULES.lives, right: 0, run: 0, best: 0, over: null })
/**
 * One tap, in every game. Right: the next round. Wrong: a life is lost, the round stays, and the wrong button is marked so it is not
 * tapped twice. The third wrong tap ends the game.
 */
export function gameTap(s: GameState, key: string, g: GameStop, rnd: Rnd = Math.random): GameState {
  if (s.over || !s.round.choices.some(c => c.key === key) || s.wrong.includes(key)) return s
  if (key === s.round.answer) { const run = s.run + 1; return { ...s, round: nextRound(g, s.round, rnd), wrong: [], right: s.right + 1, run, best: Math.max(s.best, run) } }
  const lives = s.lives - 1
  return { ...s, lives, run: 0, wrong: [...s.wrong, key], over: lives <= 0 ? 'lives' : null }
}
/** The clock ran out: the student made it the whole way. */
export const gameTimeUp = (s: GameState): GameState => (s.over ? s : { ...s, over: 'time' })

/**
 * Coins for a finished game. Her rule: 5 for each life left at the end, and 10 more for lasting the whole 60 seconds. A game that
 * ends because the lives ran out has none left, so it pays nothing. One guard is mine, not hers: a game pays only when the student
 * got at least `minRight` right, so sitting through the clock without playing earns nothing.
 */
export function gameCoins(r: { lives: number; lasted: boolean; right: number }): { coins: number; forLives: number; bonus: number; played: boolean } {
  const played = r.right >= GAME_RULES.minRight, forLives = played ? Math.max(0, r.lives) * GAME_RULES.coinsPerLife : 0, bonus = played && r.lasted ? GAME_RULES.bonus : 0
  return { coins: forLives + bonus, forLives, bonus, played }
}
export const GAME_MAX_COINS = GAME_RULES.lives * GAME_RULES.coinsPerLife + GAME_RULES.bonus

const fmt = (n: number) => n.toLocaleString('en-US')
/** What a game stop is set to, in a few words: "The Big Thumb · count by 1s from 0 to 10". */
export function gameLabel(g: GameStop): string {
  const name = GAMES[g.game].name
  switch (g.game) {
    case 'thumb': return `${name} · count by ${fmt(g.by)}s from ${fmt(g.lo)} to ${fmt(g.hi)}`
    case 'sort': return `${name} · ${SORT_KINDS[g.kind].name.toLowerCase()}, ${fmt(g.lo)} to ${fmt(g.hi)}${g.kind === 'parts' ? ' parts' : ''}`
    case 'more': return `${name} · ${MORE_KINDS[g.kind].name.toLowerCase()}, ${g.kind === 'samedenom' || g.kind === 'samenum' ? 'denominators ' : ''}${fmt(g.lo)} to ${fmt(g.hi)}`
    case 'quick': return `${name} · ${g.lo} to ${g.hi} dots on ${g.hi > 10 ? 'two ten frames' : 'a ten frame'}`
    case 'make': return `${name} · how many more make ${g.total}`
    case 'facts': return `${name} · ${FACT_OPS[g.op].name.toLowerCase()} ${plusFacts(g.op) ? `within ${g.hi}` : `to ${g.hi} × ${g.hi}`}`
  }
}

/**
 * The game a lesson's draft starts with, for the lessons a game makes sense for (Kennady: "I don't think every lesson - I want to
 * build games that make sense for the lesson"). Each lesson is listed by its code, with the settings that fit its numbers. Every
 * other lesson starts with no game. A lesson's author can take the game off, change its numbers, or add one in the lesson builder.
 */
const DRAFT_GAMES: Record<string, GameStop> = {
  // The Big Thumb: saying the next number or the one before (December 2), and counting on by tens, hundreds and skip counts (December 3).
  'CC1.1': thumbStop(0, 10), 'CC1.5': thumbStop(10, 20, 1, 15), 'CC2.1': thumbStop(0, 120, 1, 47), 'NS1.2': thumbStop(0, 20),
  'CC1.10': thumbStop(0, 100, 10), 'CC2.3': thumbStop(0, 120, 5), 'CC3.2': thumbStop(6, 1196, 10, 586), 'NS2.4': thumbStop(4, 114, 10, 34), 'NS3.3': thumbStop(47, 1147, 100, 547),
  // This or That
  'FR1.1': sortStop('parts', 2, 4), 'FR1.4': sortStop('parts', 2, 4), 'FR2.2': sortStop('parts', 2, 8),
  'NS3.4': sortStop('evenodd', 0, 40), 'NS4.3': sortStop('evenodd', 100, 9999), 'NS6.2': sortStop('prime', 2, 100),
  'PV4.3': sortStop('round10', 10, 1000), 'PV5.3': sortStop('round1000', 1000, 999_999),
  // Which Is More?
  'NS1.4': moreStop('whole', 0, 20), 'NS2.2': moreStop('whole', 0, 120), 'NS3.1': moreStop('whole', 0, 1200), 'NS4.1': moreStop('whole', 1000, 100_000),
  'NS5.1': moreStop('whole', 1_000_000, 1_000_000_000), 'NS5.2': moreStop('decimal', 0, 10), 'NS6.1': moreStop('decimal3', 0, 10),
  'FR3.13': moreStop('samedenom', 2, 8), 'FR3.14': moreStop('samenum', 2, 8),
  // Quick Look
  'CC1.3': quickStop(1, 5), 'CC2.2': quickStop(1, 20), 'CC1.8': quickStop(11, 19),
  // Make 10
  'FF2.1': makeStop(10), 'PV1.1': makeStop(10),
  // Fact Run
  'FF1.1': factsStop('addsub', 5), 'FF3.1': factsStop('addsub', 20), 'FF4.1': factsStop('mul', 10), 'FF4.2': factsStop('div', 10),
}
export function gameFor(skill: { code: string; name: string }): GameStop | null {
  const g = DRAFT_GAMES[skill.code]
  return g ? { ...g } : null
}
export const DRAFT_GAME_CODES = Object.keys(DRAFT_GAMES)

/** The game an author gets on picking it in the lesson builder when the lesson has no suggestion of that game. */
export const GAME_DEFAULTS: Record<GameCode, GameStop> = {
  thumb: thumbStop(0, 20), sort: sortStop('evenodd', 0, 40), more: moreStop('whole', 0, 20), quick: quickStop(1, 10), make: makeStop(10), facts: factsStop('addsub', 10),
}
/** The numbers a kind starts from when an author switches to it. */
const KIND_START: Record<SortKind | MoreKind, [number, number]> = {
  evenodd: [0, 40], prime: [2, 100], round10: [10, 1000], round100: [100, 10_000], round1000: [1000, 999_999], parts: [2, 4],
  whole: [0, 120], samedenom: [2, 8], samenum: [2, 8], decimal: [0, 10], decimal3: [0, 10],
}

const whole = (x: number) => (Number.isFinite(x) ? Math.round(x) : 0)
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, whole(x)))
/**
 * A Big Thumb stop pulled inside its limits, for the lesson builder: the range holds at least four steps, and the highest and the
 * starting number are numbers the count lands on. What comes back always passes validateGame.
 */
export function thumbFix(g: { lo: number; hi: number; by: number; start: number }): ThumbStop {
  const by = THUMB_BYS.find(b => b === g.by) ?? 1, lo = Math.max(0, Math.min(THUMB_MAX - 4 * by, whole(g.lo)))
  const steps = Math.max(4, Math.min(Math.floor((THUMB_MAX - lo) / by), Math.round((whole(g.hi) - lo) / by)))
  return { game: 'thumb', lo, hi: lo + steps * by, by, start: lo + by * Math.max(0, Math.min(steps, Math.round((whole(g.start) - lo) / by))) }
}
const spanFix = (k: Kind, lo: number, hi: number): [number, number] => { const l = clamp(lo, k.min, k.max - k.span); return [l, clamp(hi, l + k.span, k.max)] }
/** Any game stop pulled inside its limits. What comes back always passes validateGame. */
export function gameFix(g: GameStop): GameStop {
  switch (g.game) {
    case 'thumb': return thumbFix(g)
    case 'sort': {
      const kind = g.kind in SORT_KINDS ? g.kind : 'evenodd'
      const [lo, top] = spanFix(SORT_KINDS[kind], g.lo, g.hi)
      let hi = top
      if (kind === 'parts' && !PART_COUNTS.some(p => p >= lo && p <= hi)) hi = PART_COUNTS.find(p => p >= lo) ?? 8
      return sortStop(kind, lo, hi)
    }
    case 'more': { const kind = g.kind in MORE_KINDS ? g.kind : 'whole', [lo, hi] = spanFix(MORE_KINDS[kind], g.lo, g.hi); return moreStop(kind, lo, hi) }
    case 'quick': { const [lo, hi] = spanFix(QUICK, g.lo, g.hi); return quickStop(lo, hi) }
    case 'make': return makeStop(clamp(g.total, MAKE.min, MAKE.max))
    case 'facts': { const op = g.op in FACT_OPS ? g.op : 'addsub'; return factsStop(op, clamp(g.hi, FACT_OPS[op].min, FACT_OPS[op].max)) }
  }
}
/** One setting changed in the lesson builder. A new kind starts from its own numbers; any other change is pulled inside the limits. */
export function gameSet(g: GameStop, key: string, value: string | number): GameStop {
  if (key === 'kind' && (g.game === 'sort' || g.game === 'more')) {
    const [lo, hi] = KIND_START[value as SortKind] ?? [0, 20]
    return gameFix({ ...g, kind: value, lo, hi } as GameStop)
  }
  return gameFix({ ...g, [key]: key === 'op' ? value : Number(value) } as GameStop)
}

/** One setting of a game, for the lesson builder and the Games page to draw: a number box, or a list when it has `options`. */
export type GameField = { key: string; label: string; value: number | string; hint?: string; options?: Array<[string | number, string]> }
export function gameFields(g: GameStop): GameField[] {
  switch (g.game) {
    case 'thumb': return [
      { key: 'by', label: 'Count by', value: g.by, options: THUMB_BYS.map(b => [b, b === 1 ? 'Ones (one more, one less)' : `${b}s (${b} more, ${b} less)`]) },
      { key: 'lo', label: 'Lowest number', value: g.lo },
      { key: 'hi', label: 'Highest number', value: g.hi, hint: `Up to ${fmt(THUMB_MAX)}. The thumb turns back at either end.` },
      { key: 'start', label: 'Starting number', value: g.start, hint: 'Where every game begins.' },
    ]
    case 'sort': { const k = SORT_KINDS[g.kind]; return [
      { key: 'kind', label: 'Sort', value: g.kind, options: (Object.keys(SORT_KINDS) as SortKind[]).map(c => [c, SORT_KINDS[c].name]) },
      { key: 'lo', label: k.lo, value: g.lo },
      { key: 'hi', label: k.hi, value: g.hi, hint: g.kind === 'parts' ? 'Shapes are cut into 2, 3, 4, 6 or 8 parts; about half are cut equally.' : `Up to ${fmt(k.max)}.${g.kind.startsWith('round') ? ' A 5 rounds up.' : ''}` },
    ] }
    case 'more': { const k = MORE_KINDS[g.kind]; return [
      { key: 'kind', label: 'Compare', value: g.kind, options: (Object.keys(MORE_KINDS) as MoreKind[]).map(c => [c, MORE_KINDS[c].name]) },
      { key: 'lo', label: k.lo, value: g.lo },
      { key: 'hi', label: k.hi, value: g.hi, hint: g.kind === 'decimal' || g.kind === 'decimal3' ? 'The whole-number part. Half the pairs share it and are written to different places, like 0.4 and 0.38.' : g.kind === 'whole' ? `Up to ${fmt(k.max)}. Half the pairs differ in just one digit.` : `Up to ${k.max}.` },
    ] }
    case 'quick': return [
      { key: 'lo', label: 'Fewest dots', value: g.lo },
      { key: 'hi', label: 'Most dots', value: g.hi, hint: `Up to ${QUICK.max}. Past 10 the dots show on two ten frames. They show for ${QUICK_FLASH_MS / 1000} seconds, then hide.` },
    ]
    case 'make': return [{ key: 'total', label: 'Make', value: g.total, options: Array.from({ length: MAKE.max - MAKE.min + 1 }, (_, i) => [MAKE.min + i, String(MAKE.min + i)]) }]
    case 'facts': { const op = FACT_OPS[g.op], plus = plusFacts(g.op); return [
      { key: 'op', label: 'Facts', value: g.op, options: (Object.keys(FACT_OPS) as FactOp[]).map(c => [c, FACT_OPS[c].name]) },
      { key: 'hi', label: plus ? 'Within' : 'Tables up to', value: g.hi, options: Array.from({ length: op.max - op.min + 1 }, (_, i) => [op.min + i, plus ? String(op.min + i) : `${op.min + i} × ${op.min + i}`]) },
    ] }
  }
}

/** The limits a saved game stop keeps. `bad` throws the caller's validation error, so this file stays free of imports. */
export function validateGame(v: unknown, bad: (message: string) => never): GameStop {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return bad('Reload: the game stop is not in a form this version can save.')
  const g = v as Record<string, unknown>
  if (!isGameCode(g.game)) return bad('Reload: that game is not available yet.')
  const int = (x: unknown, lo: number, hi: number, what: string): number => (Number.isInteger(x) && (x as number) >= lo && (x as number) <= hi ? (x as number) : bad(`${what} must be a whole number from ${fmt(lo)} to ${fmt(hi)}.`))
  const span = (k: Kind): [number, number] => { const lo = int(g.lo, k.min, k.max - k.span, k.lo); return [lo, int(g.hi, lo + k.span, k.max, k.hi)] }
  switch (g.game) {
    case 'thumb': {
      const by = THUMB_BYS.find(b => b === g.by) ?? bad('The Big Thumb counts by 1s, 2s, 5s, 10s or 100s.')
      const lo = int(g.lo, 0, THUMB_MAX - 4 * by, 'The lowest number'), hi = int(g.hi, lo + 4 * by, THUMB_MAX, 'The highest number'), start = int(g.start, lo, hi, 'The starting number')
      if ((hi - lo) % by !== 0) bad(`Counting by ${by}s from ${lo} does not land on ${hi}. Change the highest number.`)
      if ((start - lo) % by !== 0) bad(`Counting by ${by}s from ${lo} does not land on ${start}. Change the starting number.`)
      return { game: 'thumb', lo, hi, by, start }
    }
    case 'sort': {
      const kind = typeof g.kind === 'string' && g.kind in SORT_KINDS ? (g.kind as SortKind) : bad('Reload: This or That does not have that kind of sort.')
      const [lo, hi] = span(SORT_KINDS[kind])
      if (kind === 'parts' && !PART_COUNTS.some(p => p >= lo && p <= hi)) bad('Shapes are cut into 2, 3, 4, 6 or 8 parts. Widen the number of parts.')
      return sortStop(kind, lo, hi)
    }
    case 'more': {
      const kind = typeof g.kind === 'string' && g.kind in MORE_KINDS ? (g.kind as MoreKind) : bad('Reload: Which Is More? does not compare that kind of number.')
      const [lo, hi] = span(MORE_KINDS[kind])
      return moreStop(kind, lo, hi)
    }
    case 'quick': { const [lo, hi] = span(QUICK); return quickStop(lo, hi) }
    case 'make': return makeStop(int(g.total, MAKE.min, MAKE.max, 'The number to make'))
    case 'facts': {
      const op = typeof g.op === 'string' && g.op in FACT_OPS ? (g.op as FactOp) : bad('Reload: Fact Run does not have those facts.')
      return factsStop(op, int(g.hi, FACT_OPS[op].min, FACT_OPS[op].max, plusFacts(op) ? 'Facts within' : 'The tables'))
    }
  }
}
