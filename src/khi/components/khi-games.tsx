'use client'
/**
 * Hippo Basecamp game stops (Kennady, December 2, 2026). A game stop is a short game inside a lesson, after Build it yourself and
 * before Show what you know; the rules and each game's logic are in src/lib/khi-games.ts and this file draws them. GameStopView is
 * the whole stop: what the game is, the game, and what it paid. With onDone it is in a lesson (the student can go on, or skip it);
 * without, it is a preview in the CMS and only plays. Every game shares the hearts, the clock and the coins; only the round in the
 * middle (RoundView) differs from game to game.
 */
import {useEffect, useRef, useState, type CSSProperties} from 'react'
import {GAMES, GAME_MAX_COINS, GAME_RULES, gameCoins, gameStart, gameTap, gameTimeUp, type GameCode, type GameState, type GameStop, type Round, type Show, type Shown} from '@/lib/khi-games'
import {Stacked} from './khi-tools'
import k from './khi.module.css'
import styles from './khi-games.module.css'

/** What a finished (or skipped) game stop hands back to a student app: the coins to bank are the best of the games played. */
export type GameResult = {game: GameCode; coins: number; right: number; lives: number; lasted: boolean; played: boolean}
const cx = (...c: Array<string | false | undefined>) => c.filter(Boolean).join(' ')
const clock = (ms: number) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
const Heart = ({off}: {off: boolean}) => <svg viewBox="0 0 24 24" data-off={off || undefined} aria-hidden="true"><path d="M12 20.5s-7.2-4.5-9.3-9C1 7.900 3.200 4.500 6.800 4.500c2 0 3.700 1 5.200 3 1.500-2 3.200-3 5.200-3 3.600 0 5.800 3.400 4.100 7-2.100 4.500-9.300 9-9.300 9z" /></svg>
/** The big thumb. It is drawn pointing up and turns over to point down. */
const Thumb = ({down}: {down: boolean}) => (
  <div className={styles.gsThumb} data-dir={down ? 'down' : 'up'} role="img" aria-label={down ? 'Thumb down' : 'Thumb up'}>
    <svg viewBox="0 0 120 120"><rect x="12" y="56" width="24" height="52" rx="7" /><path d="M44 60 C52 52 58 38 60 24 C61 12 77 12 79 25 C80 35 77 45 74 54 H96 C107 54 109 64 104 70 C109 76 107 85 100 88 C103 94 100 102 93 104 C94 109 89 112 83 112 H57 C50 112 46 109 44 105 Z" /></svg>
  </div>
)

/** A number, a fraction (stacked, never with a slash), a decimal as written, or words. */
function Label({v}: {v: Shown}) {
  if ('n' in v) return <>{v.n.toLocaleString('en-US')}</>
  if ('f' in v) return <Stacked p={{whole: '', num: String(v.f[0]), den: String(v.f[1])}} />
  if ('d' in v) return <>{v.d}</>
  return <>{v.t}</>
}
/** How many characters a label is across, so long numbers (up to 1,000,000,000) can shrink to fit their button. */
const labelChars = (v: Shown) => ('n' in v ? v.n.toLocaleString('en-US').length : 'f' in v ? Math.max(String(v.f[0]).length, String(v.f[1]).length) : 'd' in v ? v.d.length : v.t.length)
/** A size that fits `chars` characters into `share` of the box's width (CSS container units), for --gsFit. */
const fit = (chars: number, share: number): CSSProperties => ({['--gsFit' as string]: `${(share / Math.max(1, chars)).toFixed(2)}cqw`})
const labelWords = (v: Shown) => ('n' in v ? v.n.toLocaleString('en-US') : 'f' in v ? `${v.f[0]} over ${v.f[1]}` : 'd' in v ? v.d : v.t)

/**
 * Boxes in rows of five, filled from the top left: a ten frame, two ten frames past 10, or a shorter frame for Make 10 with a smaller
 * number. `hide` empties it (Quick Look, once the look is over).
 */
function Frames({filled, cells, hide, label}: {filled: number; cells: number; hide: boolean; label: string}) {
  const frames = Array.from({length: Math.ceil(cells / 10)}, (_, f) => Math.min(10, cells - f * 10))
  return (
    <div className={styles.gsFrames} role="img" aria-label={label}>
      {frames.map((size, f) => (
        <div key={f} className={styles.gsFrame}>
          {Array.from({length: size}, (_, i) => <span key={i}>{!hide && f * 10 + i < filled && <i />}</span>)}
        </div>
      ))}
    </div>
  )
}

/** A bar or a circle cut into parts of the given sizes (they add up to 1). */
function Parts({shape, sizes}: {shape: 'bar' | 'circle'; sizes: number[]}) {
  const label = `A ${shape} cut into ${sizes.length} parts`, starts = sizes.map((_, i) => sizes.slice(0, i).reduce((a, b) => a + b, 0))
  if (shape === 'bar') return <svg className={styles.gsParts} viewBox="0 0 328 108" role="img" aria-label={label}>{sizes.map((s, i) => <rect key={i} x={4 + starts[i] * 320} y={4} width={s * 320} height={100} />)}</svg>
  const at = (t: number) => { const a = -Math.PI / 2 + t * 2 * Math.PI; return `${(60 + 56 * Math.cos(a)).toFixed(2)} ${(60 + 56 * Math.sin(a)).toFixed(2)}` }
  return (
    <svg className={styles.gsParts} data-shape="circle" viewBox="0 0 120 120" role="img" aria-label={label}>
      {sizes.map((s, i) => <path key={i} d={`M60 60 L${at(starts[i])} A56 56 0 ${s > 0.5 ? 1 : 0} 1 ${at(starts[i] + s)} Z`} />)}
    </svg>
  )
}

/** What a round shows above its buttons. */
function RoundShow({show, hidden}: {show: Show; hidden: boolean}) {
  switch (show.kind) {
    case 'thumb': return <div className={styles.gsStage}><div className={styles.gsNum}><small>Number</small><b>{show.target.toLocaleString('en-US')}</b></div><Thumb down={show.dir < 0} /></div>
    case 'num': { const t = show.n.toLocaleString('en-US'); return <div className={styles.gsStage}><div className={styles.gsNum}><b style={fit(t.length, 150)}>{t}</b></div></div> }
    case 'fact': { const t = `${show.text} = ?`; return <div className={styles.gsStage}><div className={styles.gsNum}><b className={styles.gsFact} style={fit(t.length, 150)}>{t}</b></div></div> }
    case 'parts': return <div className={styles.gsStage}><Parts shape={show.shape} sizes={show.sizes} /></div>
    case 'frame': return <div className={styles.gsStage}><Frames filled={show.filled} cells={show.cells} hide={hidden} label={show.flash ? (hidden ? 'The dots are hidden' : 'Dots on a ten frame') : `${show.filled} of ${show.cells} boxes filled`} /></div>
    case 'pick': return null
  }
}

/** One round: what shows, the question (and "Not that one" after a miss), and the buttons. */
function RoundView({r, wrong, onTap}: {r: Round; wrong: string[]; onTap: (key: string) => void}) {
  // Quick Look: the dots show for `flash` milliseconds, then hide. A student may answer while they show.
  const [hidden, setHidden] = useState(false)
  useEffect(() => {
    if (r.show.kind !== 'frame' || !r.show.flash) return
    const id = setTimeout(() => setHidden(true), r.show.flash)
    return () => clearTimeout(id)
  }, [r])
  const missed = wrong.length > 0, two = r.choices.length === 2, words = r.choices.some(c => 't' in c.label)
  const says = r.show.kind === 'fact' ? (missed ? 'Not that one. Try again.' : '') : missed ? `Not that one. ${r.ask}` : r.ask
  return (
    <>
      <RoundShow show={r.show} hidden={hidden} />
      <p className={styles.gsSays} data-miss={missed || undefined} data-ask={r.show.kind === 'pick' || undefined} aria-live="assertive">{says}</p>
      <div className={styles.gsChoices} data-two={two || undefined} data-words={words || undefined} style={fit(Math.max(...r.choices.map(c => labelChars(c.label))), two ? 75 : 36)} role="group" aria-label={r.ask}>
        {r.choices.map(c => <button key={c.key} type="button" className={styles.gsChoice} aria-label={labelWords(c.label)} data-wrong={wrong.includes(c.key) || undefined} disabled={wrong.includes(c.key)} onClick={() => onTap(c.key)}><Label v={c.label} /></button>)}
      </div>
    </>
  )
}

export function GameStopView({stop, compact = false, onDone, seconds = GAME_RULES.seconds}: {stop: GameStop; compact?: boolean; onDone?: (r: GameResult) => void; seconds?: number}) {
  const game = GAMES[stop.game], total = seconds * 1000
  const [s, setS] = useState<GameState | null>(null), [left, setLeft] = useState(total), [banked, setBanked] = useState(0), [games, setGames] = useState(0), [hit, setHit] = useState(0)
  const end = useRef(0), playing = !!s && !s.over
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => { const ms = end.current - Date.now(); setLeft(Math.max(0, ms)); if (ms <= 0) setS(x => (x ? gameTimeUp(x) : x)) }, 200)
    return () => clearInterval(id)
  }, [playing])
  const start = () => { end.current = Date.now() + total; setLeft(total); setS(gameStart(stop)); setGames(n => n + 1) }
  const tap = (key: string) => { if (!s) return; const next = gameTap(s, key, stop); if (next.lives < s.lives) setHit(h => h + 1); setS(next) }
  const wrap = cx(styles.gs, compact && styles.gsCompact)
  const result = s?.over ? gameCoins({lives: s.lives, lasted: s.over === 'time', right: s.right}) : null
  // Playing again never pays twice: a student banks the best game, so a replay adds only what it beat the last one by.
  const best = Math.max(banked, result?.coins ?? 0)
  const done = () => onDone?.({game: stop.game, coins: best, right: s?.right ?? 0, lives: s?.lives ?? GAME_RULES.lives, lasted: s?.over === 'time', played: games > 0})

  if (!s) return (
    <div className={wrap}>
      <p className={styles.gsEyebrow}>Game stop</p>
      <h2 className={k.kTitle}>{game.name}</h2>
      <p className={styles.gsHow}>{game.how}</p>
      <ul className={styles.gsChips} aria-label="Rules"><li>{GAME_RULES.lives} lives</li><li>{seconds} seconds</li><li>Up to {GAME_MAX_COINS} coins</li></ul>
      <div className={styles.gsRow}>{onDone ? <button type="button" className={styles.gsSoft} onClick={done}>Skip the game</button> : <span />}<button type="button" className={k.kGo} onClick={start}>Play →</button></div>
    </div>
  )
  if (s.over && result) return (
    <div className={wrap}>
      <p className={styles.gsEyebrow}>Game stop · {game.name}</p>
      <h2 className={k.kTitle}>{s.over === 'time' ? `You made it all ${seconds} seconds!` : 'Out of lives'}</h2>
      <p className={styles.gsBig}>{s.right} right{s.best > 1 ? ` · best run ${s.best} in a row` : ''}.</p>
      {result.coins > 0
        ? <p className={styles.gsCoins}><b>+{result.coins} coins</b>{result.forLives > 0 && <span>{s.lives} {s.lives === 1 ? 'life' : 'lives'} left: {result.forLives} coins</span>}{result.bonus > 0 && <span>All {seconds} seconds: {result.bonus} bonus coins</span>}</p>
        : <p className={styles.gsCoins} data-none>{!result.played ? `Get ${GAME_RULES.minRight} right to earn coins.` : 'Keep a life to the end to earn coins.'}{banked > 0 && <span>Your best game still counts: {banked} coins.</span>}</p>}
      {banked > 0 && result.coins > 0 && <p className={styles.gsNote}>{result.coins > banked ? `That beats your best game by ${result.coins - banked} coins.` : `Your best game is ${banked} coins, so that one stays.`}</p>}
      {!onDone && <p className={styles.gsNote}>In the student app the coins go into the student’s total. Playing again pays only what a game beats the best one by.</p>}
      <div className={styles.gsRow}><button type="button" className={styles.gsSoft} onClick={() => { setBanked(best); start() }}>Play again</button>{onDone ? <button type="button" className={k.kGo} onClick={done}>Keep going →</button> : <span />}</div>
    </div>
  )
  return (
    <div className={wrap}>
      <div className={styles.gsTop}>
        <div key={hit} className={styles.gsHearts} data-hit={hit > 0 || undefined} role="img" aria-label={`${s.lives} ${s.lives === 1 ? 'life' : 'lives'} left`}>{Array.from({length: GAME_RULES.lives}, (_, i) => <Heart key={i} off={i >= s.lives} />)}</div>
        <span className={styles.gsScore}><b>{s.right}</b> right</span>
        <span className={styles.gsClock} aria-label={`${Math.ceil(left / 1000)} seconds left`}>{clock(left)}</span>
      </div>
      <div className={styles.gsBar} aria-hidden="true"><i style={{width: `${Math.round((left / total) * 100)}%`}} data-low={left <= 10000 || undefined} /></div>
      <RoundView key={`${games}:${s.right}`} r={s.round} wrong={s.wrong} onTap={tap} />
    </div>
  )
}
