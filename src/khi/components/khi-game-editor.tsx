'use client'
/**
 * The lesson builder's Game stop editor (Kennady, December 2, 2026). A lesson has no game unless one makes sense for it: this is
 * where an author adds one, changes its numbers or takes it off. The game is saved with the lesson (LessonSteps.game). GameFields is
 * the settings of any game; the Games page uses it too.
 */
import {useState} from 'react'
import {GAMES, GAME_CODES, GAME_DEFAULTS, GAME_MAX_COINS, GAME_RULES, gameFields, gameLabel, gameSet, isGameCode, type GameStop} from '@/lib/khi-games'
import styles from './khi.module.css'

/** A number box that takes what is typed and hands it on when the box is left, so a half-typed number is never pulled into range. */
function NumField({label, value, hint, disabled, on}: {label: string; value: number; hint?: string; disabled: boolean; on: (n: number) => void}) {
  const [text, setText] = useState<string | null>(null)
  const commit = () => { if (text !== null) { const n = Number(text.replace(/,/g, '')); if (text.trim() !== '' && Number.isFinite(n)) on(n); setText(null) } }
  return (
    <label className={styles.field}>{label}
      <input type="text" inputMode="numeric" disabled={disabled} value={text ?? value.toLocaleString('en-US')} onChange={e => setText(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); commit() } }} />
      {hint && <small>{hint}</small>}
    </label>
  )
}

/** The settings of a game stop: lists and number boxes. Each change is pulled inside the game's limits, so what shows can be saved. */
export function GameFields({stop, disabled = false, onChange}: {stop: GameStop; disabled?: boolean; onChange: (g: GameStop) => void}) {
  return <>{gameFields(stop).map(f => f.options
    ? <label key={f.key} className={styles.field}>{f.label}
        <select disabled={disabled} value={String(f.value)} onChange={e => onChange(gameSet(stop, f.key, e.target.value))}>{f.options.map(([v, t]) => <option key={String(v)} value={String(v)}>{t}</option>)}</select>
        {f.hint && <small>{f.hint}</small>}
      </label>
    : <NumField key={`${f.key}${f.value}`} label={f.label} value={Number(f.value)} hint={f.hint} disabled={disabled} on={n => onChange(gameSet(stop, f.key, n))} />)}</>
}

export function GameEditor({game, suggest, canEdit, onChange}: {game: GameStop | undefined; suggest: GameStop | null; canEdit: boolean; onChange: (g: GameStop | null) => void}) {
  const pick = (code: string) => { if (!isGameCode(code)) return onChange(null); onChange(game?.game === code ? game : suggest?.game === code ? suggest : GAME_DEFAULTS[code]) }
  return (
    <>
      <div className={styles.stepHead}><p className={styles.eyebrow}>Game stop · after Build it yourself</p></div>
      <p className={styles.hint}>A game stop is a short game on the skill the student just built. It comes after step 4 and before the mastery check, it pays coins, and it never blocks the lesson: a student who loses or skips it goes straight on. Add one only where it makes sense for the lesson. It is saved with the lesson and is not one of the five steps to approve.</p>
      <label className={styles.field}>Game
        <select disabled={!canEdit} value={game?.game ?? ''} onChange={e => pick(e.target.value)}>
          <option value="">No game in this lesson</option>
          {GAME_CODES.map(code => <option key={code} value={code}>{GAMES[code].name}{suggest?.game === code ? ' (suggested)' : ''}</option>)}
        </select>
        <small>{game ? GAMES[game.game].about : suggest ? `Suggested for this lesson: ${gameLabel(suggest)}.` : 'No game is suggested for this lesson. Each game says what it fits when you pick it.'}</small>
      </label>
      {game && <>
        <p className={styles.hint}><b>It fits:</b> {GAMES[game.game].fits}</p>
        <GameFields stop={game} disabled={!canEdit} onChange={onChange} />
        <p className={styles.hint}><b>Rules for every game:</b> {GAME_RULES.lives} lives (a wrong tap takes one), {GAME_RULES.seconds} seconds at most. {GAME_RULES.coinsPerLife} coins for each life left at the end, and {GAME_RULES.bonus} more for lasting the whole {GAME_RULES.seconds} seconds: up to {GAME_MAX_COINS} coins. A game pays only with at least {GAME_RULES.minRight} right.</p>
      </>}
    </>
  )
}
