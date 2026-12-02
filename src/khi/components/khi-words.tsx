'use client'
/**
 * Words to take apart (tool WD; src/lib/khi-words.ts). Each word is drawn letter by letter. Its syllables take turns in two colors, the
 * syllable or letters to look at are bright, and a label sits under it. With onChange a student taps between two letters to divide a
 * word (when the picture lets them) and taps a label to choose it.
 */
import {Fragment} from 'react'
import {wdChoices, wdCut, wdTag, type WDScene} from '@/lib/khi-words'
import styles from './khi-tools.module.css'

export function WordsView({scene, onChange}: {scene: WDScene; onChange?: (s: WDScene) => void}) {
  const cutting = !!scene.cut && !!onChange
  return (
    <div className={styles.wd} data-n={scene.words.length}>
      {scene.words.map((x, i) => { const cuts = new Set(x.cuts), choices = wdChoices(scene, x); let syl = 0
        return (
          <div key={i} className={styles.wdWord} data-at={scene.at === i + 1 || undefined}>
            <div className={styles.wdLetters} role="group" aria-label={`${x.w}${x.cuts.length ? `, divided into ${x.cuts.length + 1} parts` : ''}`}>
              {[...x.w].map((ch, k) => { if (k > 0 && cuts.has(k)) syl++
                const hot = !!x.hot && k >= x.hot[0] && k < x.hot[1], lit = x.lit === syl
                return <Fragment key={k}>
                  {k > 0 && (cutting
                    ? <button type="button" className={styles.wdGap} data-cut={cuts.has(k) || undefined} aria-pressed={cuts.has(k)} aria-label={`${x.w}: divide between ${x.w[k - 1]} and ${ch}`} onClick={() => onChange!(wdCut(scene, i + 1, k))} />
                    : cuts.has(k) ? <span className={styles.wdGap} data-cut="true" aria-hidden="true" /> : null)}
                  <span className={styles.wdLetter} data-syl={syl % 2} data-lit={lit || undefined} data-hot={hot || undefined}>{ch}</span>
                </Fragment> })}
            </div>
            {choices.length > 0 && <div className={styles.wdTags} role="group" aria-label={`A label for ${x.w}`}>
              {onChange
                ? choices.map(c => <button key={c} type="button" className={styles.wdPick} aria-pressed={x.tag === c} onClick={() => onChange(wdTag(scene, i + 1, c))}>{c}</button>)
                : x.tag ? <b className={styles.wdTag}>{x.tag}</b> : <i className={styles.wdTag} data-empty="true" aria-hidden="true" />}
            </div>}
          </div>) })}
    </div>
  )
}
