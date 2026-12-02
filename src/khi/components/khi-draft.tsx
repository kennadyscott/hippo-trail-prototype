'use client'
/**
 * A draft to edit (tool ED; src/lib/khi-draft.ts). Without onChange it is a picture of the draft. With onChange a student edits it: a tap
 * on a piece that can be changed opens its choices under the draft, and with `caps` a tap on a word switches its first letter. A changed
 * piece shows the edit the way a proofreader marks it: the old words crossed out, the new ones beside them.
 */
import {useState} from 'react'
import {edCap, edChoose, edPieces, type EDScene} from '@/lib/khi-draft'
import styles from './khi-tools.module.css'

export function DraftView({scene, onChange}: {scene: EDScene; onChange?: (s: EDScene) => void}) {
  const [open, setOpen] = useState<number | null>(null), all = edPieces(scene), picked = open !== null ? all[open - 1] : undefined
  let n = 0
  const tap = (k: number) => { const p = all[k - 1]; if (!onChange || !p) return; if (p.opts) setOpen(o => (o === k ? null : k)); else if (scene.caps) { setOpen(null); onChange(edCap(scene, k)) } }
  return (
    <div className={styles.ed}>
      <div className={styles.edPage}>
        {scene.lines.map((line, i) => <p key={i} className={styles.edLine}>{line.map((p, j) => { const k = ++n, can = !!onChange && (!!p.opts || (!!scene.caps && /[A-Za-z]/.test(p.t))), blank = p.t === ''
          const inner = <>{p.was !== undefined && p.was !== '' && <s>{p.was}</s>}{blank ? <i aria-hidden="true" /> : <b>{p.t}</b>}</>
          const state = {'data-glue': p.glue || undefined, 'data-changed': p.was !== undefined || undefined, 'data-at': scene.at === k || undefined, 'data-blank': blank || undefined, 'data-can': (!!p.opts && !!onChange) || undefined}
          return can
            ? <button key={j} type="button" className={styles.edPiece} {...state} aria-expanded={p.opts ? open === k : undefined} aria-label={blank ? `A place for a mark, after “${line[j - 1]?.t ?? ''}”. Nothing is here now.` : `${p.t}${p.was !== undefined ? `, changed from ${p.was || 'nothing'}` : ''}${scene.caps && !p.opts ? '. Tap to change its first letter' : '. Tap to change it'}`} onClick={() => tap(k)}>{inner}</button>
            : <span key={j} className={styles.edPiece} {...state}>{inner}</span> })}</p>)}
      </div>
      {onChange && picked?.opts && open !== null && (
        <div className={styles.edChoices} role="group" aria-label={picked.t ? `Change “${picked.t}” to` : 'Put here'}>
          <span>{picked.t ? <>Change <b>{picked.t}</b> to</> : 'Put here'}</span>
          {picked.opts.map(o => <button key={o || '_'} type="button" className={styles.btn} aria-pressed={o === picked.t} onClick={() => { onChange(edChoose(scene, open, o)); setOpen(null) }}>{o || 'nothing'}</button>)}
        </div>
      )}
    </div>
  )
}
