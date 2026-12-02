// One Hippo Basecamp lesson in five steps. The steps themselves are the CMS's own lesson player (src/khi, copied from the CMS), so every
// lesson here plays exactly as it is drafted there: the same tools, problems, checking, hints, practice rules and Show Me audio. This file
// adds what only the student app has: the help ladder (a hint, a closer look, a Building blocks stop), moving down a level, and passing.
import {useMemo, useRef, useState} from 'react'
import {StepView, type StepNo, type StudentHooks} from '@/components/khi-player'
import styles from '@/components/khi.module.css'
import {STEP_NAMES, fbPieces, fracText, pieceName, sceneNumber, type Problem, type Scene} from '@/lib/khi-steps'
import {Rich} from '@/components/khi-player'
import type {KhiSkill} from '@/lib/khi-contract'
import {byCode, stepsFor} from '../shared/trail'
import hugo from './art/hugo-hippo.png'

export const STEPS = STEP_NAMES
export type Outcome = {kind: 'passed'; pct: number} | {kind: 'stepBack'; reason: string}

function Help({title, children}: {title: string; children: React.ReactNode}) {
  return <div className="ht-help"><img src={hugo} alt=""/><div><b>{title}</b><div>{children}</div></div></div>
}

/** The lesson card. `step` counts from 0 (Warm-up) to 4 (Show what you know); the bar above shows where the student is. */
export function Lesson({skill, step, setStep, onDone, onGame}: {skill: KhiSkill; step: number; setStep: (n: number) => void; onDone: (o: Outcome) => void; onGame?: (coins: number) => void}) {
  const L = useMemo(() => stepsFor(skill), [skill])
  const detours = useRef(0)
  const student: StudentHooks = {
    onPass: pct => onDone({kind: 'passed', pct}),
    onRetry: () => setStep(1),
    onStepBack: reason => onDone({kind: 'stepBack', reason}),
    // A game stop (December 2, 2026) was finished or skipped: its coins go into the student's total.
    onGame: r => onGame?.(r.coins),
    // The help ladder: 1 a hint for the exact mistake, 2 a closer look, 3 a Building blocks stop on the skill this one builds on (once a
    // lesson), and after that the student moves down a level.
    help: ({misses, text, p, tool, scene}) => {
      if (misses === 1) return {show: <Help title="Not quite."><Rich t={text}/></Help>}
      if (misses === 2) return {show: <Help title="Let’s look closer."><Closer p={p} tool={tool} scene={scene} text={text}/></Help>}
      if (detours.current > 0) { onDone({kind: 'stepBack', reason: 'still stuck after the Building blocks stop'}); return }
      detours.current += 1
      return {stop: back => <BuildingBlocks skill={skill} onBack={back}/>}
    },
  }
  return <section className="ht-card" aria-label={skill.name}>
    <StepView steps={L} step={(step + 1) as StepNo} onNext={step < 4 ? () => setStep(step + 1) : undefined} student={student}/>
  </section>
}

/** "Let's look closer": what the student made beside what the number needs, when the problem is a plain build; otherwise the hint again. */
function Closer({p, tool, scene, text}: {p: Problem; tool: string; scene: Scene | null; text: string}) {
  const n = p.target, plain = p.kind === 'build' && !p.set && Number.isInteger(n) && n <= 120
  // A fraction built on the bars: the pieces the student has, and how the whole is cut, beside what the fraction needs.
  if (p.den !== undefined && p.kind === 'build' && p.other === undefined && scene?.tool === 'FB') {
    const have = fbPieces(scene), cut = (d: number) => (d === 1 ? 'not cut yet' : `${d} ${pieceName(d)}`)
    return <><table className="ht-cmp"><thead><tr><th/><th>Pieces shaded</th><th>Each whole is cut into</th></tr></thead><tbody>
      <tr><th>You have</th><td data-ok={have === n && scene.den === p.den}>{have}</td><td data-ok={scene.den === p.den}>{cut(scene.den)}</td></tr>
      <tr><th><Rich t={`${fracText(n, p.den)} needs`}/></th><td>{n}</td><td>{cut(p.den)}</td></tr></tbody></table>
      <p className="ht-expl"><Rich t={text}/></p></>
  }
  if (!plain || !scene || p.den !== undefined) return <p className="ht-expl"><Rich t={text}/></p>
  const have = sceneNumber(scene)
  if (tool === 'TF' && scene.tool === 'TF') {
    const first = scene.cells.filter(c => c < 10).length, second = scene.cells.filter(c => c >= 10).length, needFirst = Math.min(n, 10), needSecond = Math.max(0, n - 10)
    return <><table className="ht-cmp"><thead><tr><th/><th>First ten frame</th><th>Second ten frame</th></tr></thead><tbody>
      <tr><th>You have</th><td data-ok={first === needFirst}>{first}</td><td data-ok={second === needSecond}>{second}</td></tr>
      <tr><th>{n} needs</th><td>{needFirst}</td><td>{needSecond}</td></tr></tbody></table>
      <p className="ht-expl">{n > 10 ? `${n} is 10 and ${n - 10} more: one full ten frame and ${n - 10} more.` : 'Fill the top row of 5 first, then the bottom row.'}</p></>
  }
  if (tool === 'HB') return <p className="ht-expl">Each row is 10 more than the row above. Go down to the row that starts at {Math.floor((n - 1) / 10) * 10 + 1}, then count across to {n}.</p>
  if (tool === 'NL') return <p className="ht-expl">{scene.tool === 'NL' && scene.at != null ? `Your marker is on ${scene.at}. ` : ''}Start at the first number and count each jump out loud until you reach {n}.</p>
  if (tool === 'B10' || tool === 'PVC') return <><table className="ht-cmp"><tbody>{have != null && <tr><th>You have</th><td data-ok={have === n}>{have.toLocaleString('en-US')}</td></tr>}<tr><th>You need</th><td>{n.toLocaleString('en-US')}</td></tr></tbody></table><p className="ht-expl">{text}</p></>
  return <><table className="ht-cmp"><tbody>
    {have != null && <tr><th>You have</th><td data-ok={have === n}>{have}</td></tr>}
    <tr><th>You need</th><td>{n}</td></tr></tbody></table>
    <p className="ht-expl">{n > 10 ? `Make a group of 10 first, then ${n - 10} more.` : 'Touch each one as you count. Say one number for each.'}</p></>
}

/** Building blocks stop: the worked example and three questions from the skill this one builds on, then back to the problem. */
function BuildingBlocks({skill, onBack}: {skill: KhiSkill; onBack: () => void}) {
  const pre = skill.prereqs[0] ? byCode.get(skill.prereqs[0]) : undefined
  const [part, setPart] = useState<'watch' | 'ask'>('watch')
  if (!pre) return <><h2 className={styles.kTitle}>Let’s slow down</h2><p className={styles.kPrompt}>Let’s build it one step at a time.</p><div className={styles.kRow}><span/><button type="button" className={styles.kGo} onClick={onBack}>Back to building →</button></div></>
  const L = stepsFor(pre)
  return <><span className="ht-eyebrow">Quick stop · Building blocks</span>
    {part === 'watch'
      ? <StepView key="watch" steps={L} step={2} onNext={() => setPart('ask')} student={{showTitle: pre.name, showNext: 'Got it'}}/>
      : <StepView key="ask" steps={{...L, warmup: {items: L.mastery.items.slice(0, 3)}}} step={1} onNext={onBack} student={{itemsTitle: pre.name, itemsNext: 'Back to building'}}/>}</>
}
