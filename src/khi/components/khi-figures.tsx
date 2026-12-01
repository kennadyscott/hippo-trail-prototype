'use client'
/**
 * Geometric figures (tool SOL; src/lib/khi-figures.ts): a tray of two- and three-dimensional figures. Without onChange it is a picture;
 * with onChange a tap chooses a figure or lets it go. Hidden edges of the solids are dashed, the way a textbook draws them.
 */
import {FIGURES, figMove, type FigCode, type FigScene} from '@/lib/khi-figures'
import styles from './khi-tools.module.css'

const poly = (n: number, r = 38, cx = 50, cy = 47, turn = -90) => Array.from({length: n}, (_, i) => { const a = (turn + (360 / n) * i) * Math.PI / 180; return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}` }).join(' ')
/** One figure, drawn in a 100 by 90 box. */
function Shape({code}: {code: FigCode}) {
  const flat = (points: string) => <polygon points={points} className={styles.solFlat} />
  switch (code) {
    case 'tri': return flat('50,10 90,78 10,78')
    case 'rtri': return <>{flat('22,10 22,78 86,78')}<polyline points="22,66 34,66 34,78" className={styles.solEdge} /></>
    case 'sq': return flat('20,15 80,15 80,75 20,75')
    case 'rect': return flat('8,24 92,24 92,68 8,68')
    case 'rhom': return flat('50,8 88,45 50,82 12,45')
    case 'para': return flat('30,20 92,20 70,70 8,70')
    case 'trap': return flat('32,20 68,20 90,70 10,70')
    case 'pent': return flat(poly(5))
    case 'hex': return flat(poly(6, 38, 50, 45, 0))
    case 'oct': return flat(poly(8, 38, 50, 45, 22.5))
    case 'circ': return <circle cx="50" cy="45" r="36" className={styles.solFlat} />
    case 'cube': return <>
      <polygon points="18,30 68,30 68,80 18,80" className={styles.solFace} /><polygon points="18,30 38,12 88,12 68,30" className={styles.solTop} /><polygon points="68,30 88,12 88,62 68,80" className={styles.solSide} />
      <polyline points="18,80 38,62 88,62" className={styles.solHid} /><line x1="38" y1="62" x2="38" y2="12" className={styles.solHid} /></>
    case 'rprism': return <>
      <polygon points="6,40 70,40 70,80 6,80" className={styles.solFace} /><polygon points="6,40 28,22 92,22 70,40" className={styles.solTop} /><polygon points="70,40 92,22 92,62 70,80" className={styles.solSide} />
      <polyline points="6,80 28,62 92,62" className={styles.solHid} /><line x1="28" y1="62" x2="28" y2="22" className={styles.solHid} /></>
    case 'tprism': return <>
      <polygon points="10,80 50,80 30,42" className={styles.solFace} /><polygon points="30,42 68,20 88,58 50,80" className={styles.solSide} />
      <polyline points="10,80 48,58 88,58" className={styles.solHid} /><line x1="48" y1="58" x2="68" y2="20" className={styles.solHid} /></>
    case 'cone': return <>
      <path d="M18,70 L50,8 L82,70 A32,9 0 0 1 18,70 Z" className={styles.solFace} /><path d="M18,70 A32,9 0 0 1 82,70" className={styles.solHid} /></>
    case 'cyl': return <>
      <path d="M20,20 L20,70 A30,9 0 0 0 80,70 L80,20 Z" className={styles.solFace} /><ellipse cx="50" cy="20" rx="30" ry="9" className={styles.solTop} /><path d="M20,70 A30,9 0 0 1 80,70" className={styles.solHid} /></>
    case 'sph': return <>
      <circle cx="50" cy="45" r="36" className={styles.solFace} /><path d="M14,45 A36,10 0 0 0 86,45" className={styles.solEdge} /><path d="M14,45 A36,10 0 0 1 86,45" className={styles.solHid} /></>
  }
}
export function FiguresView({scene, onChange}: {scene: FigScene; onChange?: (s: FigScene) => void}) {
  return (
    <div className={styles.sol} data-n={scene.figs.length}>
      {scene.figs.map((c, i) => { const on = scene.picked.includes(i), name = FIGURES[c].name
        const inner = <><svg viewBox="0 0 100 90" width="100" height="90" aria-hidden="true"><Shape code={c} /></svg>{scene.names && <b>{name}</b>}{on && <i aria-hidden="true">✓</i>}</>
        return onChange
          ? <button key={i} type="button" className={styles.solFig} aria-pressed={on} aria-label={`${scene.names ? name : `Figure ${i + 1}`}${on ? ', chosen' : ''}`} onClick={() => onChange(figMove(scene, 'mark', i + 1))}>{inner}</button>
          : <span key={i} className={styles.solFig} data-on={on || undefined}>{inner}</span> })}
    </div>
  )
}
