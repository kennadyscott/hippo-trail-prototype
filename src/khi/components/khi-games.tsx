'use client'
/**
 * Hippo Basecamp game stops (Kennady, December 2, 2026). A game stop is a short game inside a lesson, after Build it yourself and
 * before Show what you know; the rules and each game's logic are in src/lib/khi-games.ts and this file draws them. GameStopView is
 * the whole stop: what the game is, the game, and what it paid. With onDone it is in a lesson (the student can go on, or skip it);
 * without, it is a preview in the CMS and only plays.
 */
import {useEffect, useRef, useState} from 'react'
import {GAMES, GAME_MAX_COINS, GAME_RULES, gameCoins, thumbSays, thumbStart, thumbTap, thumbTimeUp, type GameCode, type GameStop, type ThumbState} from '@/lib/khi-games'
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

export function GameStopView({stop, compact = false, onDone, seconds = GAME_RULES.seconds}: {stop: GameStop; compact?: boolean; onDone?: (r: GameResult) => void; seconds?: number}) {
  const game = GAMES[stop.game], total = seconds * 1000
  const [s, setS] = useState<ThumbState | null>(null), [left, setLeft] = useState(total), [banked, setBanked] = useState(0), [games, setGames] = useState(0), [hit, setHit] = useState(0)
  const end = useRef(0), playing = !!s && !s.over
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => { const ms = end.current - Date.now(); setLeft(Math.max(0, ms)); if (ms <= 0) setS(x => (x ? thumbTimeUp(x) : x)) }, 200)
    return () => clearInterval(id)
  }, [playing])
  const start = () => { end.current = Date.now() + total; setLeft(total); setS(thumbStart(stop)); setGames(n => n + 1) }
  const tap = (n: number) => { if (!s) return; const next = thumbTap(s, n, stop); if (next.lives < s.lives) setHit(h => h + 1); setS(next) }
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
  const says = thumbSays(s, stop), missed = s.wrong.length > 0
  return (
    <div className={wrap}>
      <div className={styles.gsTop}>
        <div key={hit} className={styles.gsHearts} data-hit={hit > 0 || undefined} role="img" aria-label={`${s.lives} ${s.lives === 1 ? 'life' : 'lives'} left`}>{Array.from({length: GAME_RULES.lives}, (_, i) => <Heart key={i} off={i >= s.lives} />)}</div>
        <span className={styles.gsScore}><b>{s.right}</b> right</span>
        <span className={styles.gsClock} aria-label={`${Math.ceil(left / 1000)} seconds left`}>{clock(left)}</span>
      </div>
      <div className={styles.gsBar} aria-hidden="true"><i style={{width: `${Math.round((left / total) * 100)}%`}} data-low={left <= 10000 || undefined} /></div>
      <div className={styles.gsStage}>
        <div className={styles.gsNum}><small>Number</small><b>{s.target.toLocaleString('en-US')}</b></div>
        <Thumb down={s.dir < 0} />
      </div>
      <p className={styles.gsSays} data-miss={missed || undefined} aria-live="assertive">{missed ? `Not that one. ${says}` : says}</p>
      <div className={styles.gsChoices} role="group" aria-label="Tap the number">
        {s.choices.map(n => <button key={n} type="button" className={styles.gsChoice} data-wrong={s.wrong.includes(n) || undefined} disabled={s.wrong.includes(n)} onClick={() => tap(n)}>{n.toLocaleString('en-US')}</button>)}
      </div>
    </div>
  )
}
