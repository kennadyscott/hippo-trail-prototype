/**
 * Hippo Basecamp game stops (Kennady, December 2, 2026: "I want to integrate little game stops into some of these flows"). A game
 * stop is a short game inside a lesson, after Build it yourself and before Show what you know. It is fluency practice on the skill
 * the student just built, it pays coins, and it never blocks the lesson: a student who loses or skips it goes on to the mastery check.
 *
 * Her rules for every game (December 2, 2026): "they get 3 wrong answers before it stops the game. 60 seconds max." and "5 coins per
 * life at the end. 10 bonus if they make it all 60 seconds". Games are chosen for the lessons they make sense for, not added to every
 * lesson, and more games are coming, so everything a game needs is in one entry of GAMES.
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
} as const
export type GameCode = keyof typeof GAMES
export const GAME_CODES = Object.keys(GAMES) as GameCode[]
export const isGameCode = (x: unknown): x is GameCode => typeof x === 'string' && x in GAMES

/* ---------- The Big Thumb ---------- */
export const THUMB_BYS = [1, 2, 5, 10, 100] as const
export const THUMB_MAX = 1200
/** A game stop saved on a lesson: the game and its settings. The Big Thumb counts by `by` between `lo` and `hi`, starting at `start`. */
export type GameStop = { game: 'thumb'; lo: number; hi: number; by: number; start: number }
export const thumbStop = (lo: number, hi: number, by = 1, start = lo + by * Math.floor((hi - lo) / by / 2)): GameStop => ({ game: 'thumb', lo, hi, by, start })

/** One moment of a game: what is on screen and how the student is doing. `over` says why it ended. */
export type ThumbState = { target: number; dir: 1 | -1; choices: number[]; wrong: number[]; lives: number; right: number; run: number; best: number; over: null | 'lives' | 'time' }
type Rnd = () => number
/** Which way the thumb points next: it turns back at either end of the range, and otherwise goes either way. */
export const thumbDir = (target: number, g: GameStop, rnd: Rnd = Math.random): 1 | -1 => (target + g.by > g.hi ? -1 : target - g.by < g.lo ? 1 : rnd() < 0.5 ? 1 : -1)
/**
 * The four numbers to tap: one and two steps each side of the target (never below zero), in a mixed-up order. They are mixed up so a
 * student has to read the numbers: in counting order the answer would always be one of the two middle buttons.
 */
export function thumbChoices(target: number, g: GameStop, rnd: Rnd = Math.random): number[] {
  const out = [target - 2 * g.by, target - g.by, target + g.by, target + 2 * g.by].filter(n => n >= 0)
  for (let k = 3; out.length < 4; k++) out.push(target + k * g.by)
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]] }
  return out
}
const turn = (target: number, g: GameStop, rnd: Rnd) => ({ target, dir: thumbDir(target, g, rnd), choices: thumbChoices(target, g, rnd), wrong: [] as number[] })
export const thumbStart = (g: GameStop, rnd: Rnd = Math.random): ThumbState => ({ ...turn(g.start, g, rnd), lives: GAME_RULES.lives, right: 0, run: 0, best: 0, over: null })
/** The number the thumb is asking for. */
export const thumbAnswer = (s: ThumbState, g: GameStop): number => s.target + s.dir * g.by
/**
 * One tap. Right: that number becomes the new target and the thumb points again. Wrong: a life is lost, the number stays, and the
 * wrong button is marked so it is not tapped twice. The third wrong tap ends the game.
 */
export function thumbTap(s: ThumbState, n: number, g: GameStop, rnd: Rnd = Math.random): ThumbState {
  if (s.over || !s.choices.includes(n) || s.wrong.includes(n)) return s
  if (n === thumbAnswer(s, g)) { const run = s.run + 1; return { ...s, ...turn(n, g, rnd), right: s.right + 1, run, best: Math.max(s.best, run) } }
  const lives = s.lives - 1
  return { ...s, lives, run: 0, wrong: [...s.wrong, n], over: lives <= 0 ? 'lives' : null }
}
/** The clock ran out: the student made it the whole way. */
export const thumbTimeUp = (s: ThumbState): ThumbState => (s.over ? s : { ...s, over: 'time' })
/** What the thumb means, in words, for the line under it and for a screen reader. It never says the answer. */
export const thumbSays = (s: ThumbState, g: GameStop): string => (g.by === 1 ? (s.dir > 0 ? 'Thumb up: one more.' : 'Thumb down: one less.') : s.dir > 0 ? `Thumb up: ${g.by} more.` : `Thumb down: ${g.by} less.`)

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

/** What a game stop is set to, in a few words: "The Big Thumb · count by 1s from 0 to 10". */
export const gameLabel = (g: GameStop): string => `${GAMES[g.game].name} · count by ${g.by.toLocaleString('en-US')}s from ${g.lo.toLocaleString('en-US')} to ${g.hi.toLocaleString('en-US')}`

/**
 * The game a lesson's draft starts with, for the lessons a game makes sense for (Kennady: "I don't think every lesson - I want to
 * build games that make sense for the lesson"). Today that is The Big Thumb on the lessons that are about saying the next number or
 * the one before: counting forward and back, and one more and one less. Every other lesson starts with no game. A lesson's author
 * can take the game off, change its numbers, or add one in the lesson builder.
 */
export function gameFor(skill: { code: string; name: string }): GameStop | null {
  const n = skill.name.toLowerCase(), cat = skill.code.replace(/\d.*$/, '')
  const top = /to 1,200/.test(n) ? 1200 : /to 120/.test(n) ? 120 : /to 20/.test(n) ? 20 : /to 10\b/.test(n) ? 10 : 0
  if (!top) return null
  if (cat === 'CC' && /count forward|count back|forward and back/.test(n)) return /from 10 to 20/.test(n) ? thumbStop(10, 20, 1, 15) : top === 120 ? thumbStop(0, 120, 1, 47) : thumbStop(0, top, 1)
  if (cat === 'NS' && /one more and one less/.test(n)) return thumbStop(0, top, 1)
  return null
}

/**
 * A game stop pulled inside its limits, for the lesson builder: the range holds at least four steps, and the highest and the starting
 * number are numbers the count lands on. What comes back always passes validateGame.
 */
export function thumbFix(g: { lo: number; hi: number; by: number; start: number }): GameStop {
  const whole = (x: number) => (Number.isFinite(x) ? Math.round(x) : 0)
  const by = THUMB_BYS.find(b => b === g.by) ?? 1, lo = Math.max(0, Math.min(THUMB_MAX - 4 * by, whole(g.lo)))
  const steps = Math.max(4, Math.min(Math.floor((THUMB_MAX - lo) / by), Math.round((whole(g.hi) - lo) / by)))
  return { game: 'thumb', lo, hi: lo + steps * by, by, start: lo + by * Math.max(0, Math.min(steps, Math.round((whole(g.start) - lo) / by))) }
}

/** The limits a saved game stop keeps. `bad` throws the caller's validation error, so this file stays free of imports. */
export function validateGame(v: unknown, bad: (message: string) => never): GameStop {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return bad('Reload: the game stop is not in a form this version can save.')
  const g = v as Record<string, unknown>
  if (g.game !== 'thumb') return bad('Reload: that game is not available yet.')
  const int = (x: unknown, lo: number, hi: number, what: string): number => (Number.isInteger(x) && (x as number) >= lo && (x as number) <= hi ? (x as number) : bad(`${what} must be a whole number from ${lo.toLocaleString('en-US')} to ${hi.toLocaleString('en-US')}.`))
  const by = THUMB_BYS.find(b => b === g.by) ?? bad('The Big Thumb counts by 1s, 2s, 5s, 10s or 100s.')
  const lo = int(g.lo, 0, THUMB_MAX - 4 * by, 'The lowest number'), hi = int(g.hi, lo + 4 * by, THUMB_MAX, 'The highest number'), start = int(g.start, lo, hi, 'The starting number')
  if ((hi - lo) % by !== 0) bad(`Counting by ${by}s from ${lo} does not land on ${hi}. Change the highest number.`)
  if ((start - lo) % by !== 0) bad(`Counting by ${by}s from ${lo} does not land on ${start}. Change the starting number.`)
  return { game: 'thumb', lo, hi, by, start }
}
