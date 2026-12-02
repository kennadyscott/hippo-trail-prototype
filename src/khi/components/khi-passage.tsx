'use client'
/**
 * A passage to mark (tool PS; src/lib/khi-passage.ts). The passage is drawn the way a page would be: a title, headings in bold, captions
 * and bullets. Pieces that can be tapped are marked when a student taps them. A label question, when there is one, sits under it.
 */
import {psTag, psTap, type PSScene} from '@/lib/khi-passage'
import styles from './khi-tools.module.css'

export function PassageView({scene, onChange}: {scene: PSScene; onChange?: (s: PSScene) => void}) {
  let n = 0
  return (
    <div className={styles.ps}>
      <div className={styles.psPage}>
        {scene.title && <h3 className={styles.psTitle}>{scene.title}</h3>}
        {scene.lines.map((l, i) => <p key={i} className={styles.psLine} data-kind={l.kind}>{l.parts.map((p, j) => { if (!p.pick) return p.bold ? <b key={j}>{p.t}</b> : <span key={j}>{p.t}</span>
          const k = ++n, on = scene.picked.includes(k), state = {'data-on': on || undefined, 'data-at': scene.at === k || undefined, 'data-bold': p.bold || undefined}
          return onChange
            ? <button key={j} type="button" className={styles.psPick} {...state} aria-pressed={on} onClick={() => onChange(psTap(scene, k))}>{p.t}</button>
            : <span key={j} className={styles.psPick} {...state}>{p.t}</span> })}</p>)}
      </div>
      {scene.tags && <div className={styles.psAsk} role="group" aria-label={scene.ask ?? 'Choose a label'}>
        {scene.ask && <b>{scene.ask}</b>}
        <div className={styles.wdTags}>{onChange
          ? scene.tags.map(t => <button key={t} type="button" className={styles.wdPick} aria-pressed={scene.tag === t} onClick={() => onChange(psTag(scene, t))}>{t}</button>)
          : scene.tag ? <span className={styles.wdTag}>{scene.tag}</span> : <i className={styles.wdTag} data-empty="true" aria-hidden="true" />}</div>
      </div>}
    </div>
  )
}
