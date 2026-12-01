// The ELA option in the student prototype: a My Learning page with four sample lessons, the lesson page (the same slim bar and card as a
// math lesson), the "skill passed" card, and the prototype bar for ELA. The ELA plan itself (10 climbs, 191 skills) is on paper only, so
// there is no climb map here yet: the four lessons show what a lesson would look like at a low level and at upper levels.
import {useEffect, useRef, type MutableRefObject, type ReactNode} from 'react'
import {Subjects, type Subject} from '../student/Chrome'
import {ELA_CLIMBS, ELA_LESSONS, elaClimb, elaLesson} from './lessons'
import {ELA_STEPS, mountLesson, type Engine} from './engine'
import './ela.css'

export type ElaView = {name: 'home'} | {name: 'lesson'; code: string; step: number} | {name: 'done'; code: string; pct: number; coins: number}

const ART: Record<string, ReactNode> = {
  PH: <div className="ela-art"><i>c</i><i className="v">a</i><i>t</i></div>,
  SB: <div className="ela-art"><span className="s">It rained,</span><span className="j">so</span><span className="s">we ran.</span></div>,
  WP: <div className="ela-art"><i className="pre">trans</i><i className="root">port</i></div>,
  RC: <div className="ela-art ela-art-lines"><span>She zipped her coat.</span><mark>Her breath made clouds.</mark><span>She stamped her feet.</span></div>,
}
const ART_BG: Record<string, string> = {PH: 'ht-art-review', SB: 'ht-art-core', WP: 'ht-art-climb', RC: 'ht-art-tools'}
const ZONES = ['Word reading', 'Sentences', 'Reading']

export function ElaHome({name, onSubject, onPlay}: {name: string; onSubject: (s: Subject) => void; onPlay: (code: string) => void}) {
  return <main className="gw-world ht-home">
    <div className="ht-home-head"><h1>My Learning</h1><Subjects subject="ela" onSubject={onSubject}/></div>
    <div className="gw-guide ht-guide"><div className="gw-hippo-sprite gw-pose-point"/>
      <p>Ready to climb? <strong>Pick a lesson to try!</strong></p></div>
    <div className="ht-cards">
      {ELA_LESSONS.map(l => <article key={l.code} className="ht-hcard">
        <div className={`ht-art ${ART_BG[l.climb]}`}>{ART[l.climb]}</div>
        <span className="ht-tag ht-tag-gold">{name}</span>
        <h3>{elaClimb(l.climb).name} · Level {l.level}</h3>
        <p>{l.short}</p>
        <button type="button" className="ht-gold" onClick={() => onPlay(l.code)}>▶ Start lesson</button>
      </article>)}
    </div>
    <section className="ela-plan" aria-label="Prototype note: the Reading plan">
      <h2>Prototype note · the Reading plan</h2>
      <p>Ten climbs and 191 skills are planned on paper. Only the four lessons above are built, as samples. Students would see levels, never grades.</p>
      <div className="ela-zones">{ZONES.map(z => <div key={z}><h3>{z}</h3><ul>
        {ELA_CLIMBS.filter(c => c.zone === z).map(c => { const sample = ELA_LESSONS.filter(l => l.climb === c.code)
          return <li key={c.code} data-sample={sample.length ? true : undefined}><span>{c.name}{sample.map(l => <small key={l.code}> · sample at Level {l.level}</small>)}</span><small>{c.levels === 1 ? 'Level 1' : `Levels 1 to ${c.levels}`} · grade{c.grades.includes('to') ? 's' : ''} {c.grades} · {c.skills} skills</small></li> })}
      </ul></div>)}</div>
    </section>
    <aside className="ela-note" aria-label="Prototype note: what is real">
      <b>What is real and what is a stand-in</b>
      <ul>
        <li><b>Real:</b> the letter sounds are ClearK12’s own recordings, with the silence trimmed and the volume evened out. The mouth video is the “A” pronunciation video, made smaller.</li>
        <li><b>Stand-in:</b> words, sentences and Show Me captions are read by this browser’s voice, the same as the math lessons. “Say the word” uses the browser’s speech recognition where it has one; where it has none, the lesson checks by listening and tapping.</li>
        <li><b>Simplified:</b> the blending slider plays the recorded sounds one after another; it is not one smooth stretched sound. Tiles are tapped, not dragged. A miss adds one more problem like it.</li>
        <li><b>Drafts for review:</b> every word, sentence, passage, hint and question.</li>
      </ul>
    </aside>
  </main>
}

/** One ELA lesson: the slim bar (Back, where, skill name, five step dots) and the activity card. */
export function ElaLessonPage({name, code, step, onStep, onBack, onPass, engine}: {name: string; code: string; step: number; onStep: (n: number) => void; onBack: () => void; onPass: (pct: number) => void; engine: MutableRefObject<Engine | null>}) {
  const lesson = elaLesson(code), climb = elaClimb(lesson.climb)
  const host = useRef<HTMLDivElement>(null), cb = useRef({onStep, onPass})
  cb.current = {onStep, onPass}
  useEffect(() => {
    const e = mountLesson(host.current!, lesson, {onStep: n => cb.current.onStep(n), onPass: pct => cb.current.onPass(pct)})
    engine.current = e
    return () => { e.destroy(); engine.current = null }
  }, [lesson, engine])
  return <main className="gw-world gw-detail ht-climb ht-lesson ela-lesson">
    <header className="ht-lbar">
      <button type="button" className="ht-lbar-back" onClick={onBack} aria-label="Back to My Learning">‹ Back</button>
      <div className="ht-lbar-title">
        <span>{name} · {climb.name} · Camp {lesson.level}</span>
        <h1>{lesson.name}</h1>
      </div>
      <ol className="ht-lbar-steps" aria-label={`Step ${step + 1} of 5: ${ELA_STEPS[step]}`}>
        {ELA_STEPS.map((n, k) => <li key={n} className={k < step ? 'done' : k === step ? 'current' : undefined} title={n} aria-current={k === step ? 'step' : undefined}><span>{k < step ? '✓' : k + 1}</span><b>{n}</b></li>)}
      </ol>
    </header>
    <section className="ht-card" aria-label={lesson.name}><div className="ela-stage" ref={host}/></section>
  </main>
}

export function ElaDone({name, code, pct, earned, coins, coin, onHome}: {name: string; code: string; pct: number; earned: number; coins: number; coin: ReactNode; onHome: () => void}) {
  return <main className="gw-world gw-detail ht-climb"><section className="ht-card ht-narrow ht-celebrate">
    <span className="ht-eyebrow ht-eyebrow-gold">{name}</span>
    <h2>Skill passed!</h2>
    {earned > 0 && <p className="ht-coins">{coin} +{earned} coins</p>}
    <p className="ht-note">{elaLesson(code).name}</p>
    <p className="ht-prompt">{pct}% on the first try.</p>
    <div className="ht-row ht-row-center"><button type="button" className="ht-gold" onClick={onHome}>Back to My Learning →</button></div>
    <p className="ht-note ht-coin-total">{coin} You have {coins.toLocaleString('en-US')} coins.</p>
  </section></main>
}

/** The prototype bar while ELA is showing: jump to a lesson or a step, or switch back to Math. */
export function ElaScreenBar({view, onHome, onPlay, onStep, onSubject}: {view: ElaView; onHome: () => void; onPlay: (code: string) => void; onStep: (n: number) => void; onSubject: (s: Subject) => void}) {
  const code = view.name === 'lesson' ? view.code : ''
  return <nav className="ht-screenbar" aria-label="Prototype screens">
    <b>Prototype screens</b>
    <div className="ht-sb-screens">
      <button type="button" aria-current={view.name === 'home' ? 'true' : undefined} onClick={onHome}>Home</button>
      <button type="button" aria-current={view.name === 'lesson' ? 'true' : undefined} onClick={() => onPlay(code || ELA_LESSONS[0].code)}>Lesson</button>
    </div>
    <div className="ht-sb-opts">
      <label>Subject <select value="ela" onChange={e => onSubject(e.target.value as Subject)}><option value="math">Math</option><option value="ela">Reading</option></select></label>
      <label>Lesson <select value={code} onChange={e => { if (e.target.value) onPlay(e.target.value) }}><option value="">Pick one…</option>
        {ELA_LESSONS.map(l => <option key={l.code} value={l.code}>{elaClimb(l.climb).name} · Level {l.level} (grade {l.grade}): {l.short}</option>)}</select></label>
      {view.name === 'lesson' && <label>Step <select value={view.step} onChange={e => onStep(Number(e.target.value))}>{ELA_STEPS.map((n, k) => <option key={n} value={k}>{k + 1} · {n}</option>)}</select></label>}
    </div>
  </nav>
}
