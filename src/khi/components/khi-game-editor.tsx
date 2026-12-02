'use client'
/**
 * The lesson builder's Game stop editor (Kennady, December 2, 2026). A lesson has no game unless one makes sense for it: this is
 * where an author adds one, changes its numbers or takes it off. The game is saved with the lesson (LessonSteps.game).
 */
import {useState} from 'react'
import {GAMES, GAME_MAX_COINS, GAME_RULES, THUMB_BYS, THUMB_MAX, gameLabel, thumbFix, thumbStop, type GameStop} from '@/lib/khi-games'
import styles from './khi.module.css'

/** A number box that takes what is typed and hands it on when the box is left, so a half-typed number is never pulled into range. */
function NumField({label, value, hint, disabled, on}: {label: string; value: number; hint?: string; disabled: boolean; on: (n: number) => void}) {
  const [text, setText] = useState<string | null>(null)
  const commit = () => { if (text !== null) { const n = Number(text.replace(/,/g, '')); if (text.trim() !== '' && Number.isFinite(n)) on(n); setText(null) } }
  return (
    <label className={styles.field}>{label}
      <input type="text" inputMode="numeric" disabled={disabled} value={text ?? String(value)} onChange={e => setText(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); commit() } }} />
      {hint && <small>{hint}</small>}
    </label>
  )
}

export function GameEditor({game, suggest, canEdit, onChange}: {game: GameStop | undefined; suggest: GameStop | null; canEdit: boolean; onChange: (g: GameStop | null) => void}) {
  const set = (x: Partial<GameStop>) => game && onChange(thumbFix({...game, ...x}))
  return (
    <>
      <div className={styles.stepHead}><p className={styles.eyebrow}>Game stop · after Build it yourself</p></div>
      <p className={styles.hint}>A game stop is a short game on the skill the student just built. It comes after step 4 and before the mastery check, it pays coins, and it never blocks the lesson: a student who loses or skips it goes straight on. Add one only where it makes sense for the lesson. It is saved with the lesson and is not one of the five steps to approve.</p>
      <label className={styles.field}>Game
        <select disabled={!canEdit} value={game?.game ?? ''} onChange={e => onChange(e.target.value === 'thumb' ? game ?? suggest ?? thumbStop(0, 20) : null)}>
          <option value="">No game in this lesson</option>
          {Object.entries(GAMES).map(([code, g]) => <option key={code} value={code}>{g.name}</option>)}
        </select>
        <small>{game ? GAMES[game.game].about : suggest ? `Suggested for this lesson: ${gameLabel(suggest)}.` : 'No game is suggested for this lesson yet. The Big Thumb fits counting forward and back, one more and one less, ten more and ten less, and skip counting.'}</small>
      </label>
      {game && <>
        <label className={styles.field}>Count by
          <select disabled={!canEdit} value={game.by} onChange={e => set({by: Number(e.target.value)})}>{THUMB_BYS.map(b => <option key={b} value={b}>{b === 1 ? 'Ones (one more, one less)' : `${b}s (${b} more, ${b} less)`}</option>)}</select>
        </label>
        <NumField key={`lo${game.lo}`} label="Lowest number" value={game.lo} disabled={!canEdit} on={n => set({lo: n})} />
        <NumField key={`hi${game.hi}`} label="Highest number" value={game.hi} disabled={!canEdit} hint={`Up to ${THUMB_MAX.toLocaleString('en-US')}. The thumb turns back at either end.`} on={n => set({hi: n})} />
        <NumField key={`st${game.start}`} label="Starting number" value={game.start} disabled={!canEdit} hint="Where every game begins." on={n => set({start: n})} />
        <p className={styles.hint}><b>Rules for every game:</b> {GAME_RULES.lives} lives (a wrong tap takes one), {GAME_RULES.seconds} seconds at most. {GAME_RULES.coinsPerLife} coins for each life left at the end, and {GAME_RULES.bonus} more for lasting the whole {GAME_RULES.seconds} seconds: up to {GAME_MAX_COINS} coins. A game pays only with at least {GAME_RULES.minRight} right.</p>
      </>}
    </>
  )
}
