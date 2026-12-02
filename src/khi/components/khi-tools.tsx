'use client'
/**
 * Hippo Basecamp manipulatives (docs/knowhippo-intervention.md). The tool's state is a Scene from src/lib/khi-steps.ts; this file only draws
 * it. Without onChange a tool is a picture (question images, read-the-tool problems, Show Me playback); with onChange it is the student's
 * hands-on tool, and every change hands back a new Scene within the limits validateScene enforces. size 'sm' is the compact CMS card
 * thumbnail; 'lg' is the student look with kid-sized tap targets.
 */
import {useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent as ReactPointerEvent} from 'react'
import {type FBRow, type FSWay, fcMove, fcPieces, fsCrossCuts, unevenCuts, FS_WAYS, FS_WAY_NAMES, fsMove, fsParts, fsWays, PLACE_NAMES, PVC_MAX, B10_MAX, UT_MAX, FB_DENS, FB_MAX, GROUP_WORDS, fbMove, pieceName, rowCut, rowPieces, nlBuilt, nlParts, nlSecond, nlString, nlTypedParts, pileEach, pileSpot, type PileLook, type Scene} from '@/lib/khi-steps'
import styles from './khi-tools.module.css'
import {OrganizerView, ORGANIZER_NAMES, describeOrganizer} from './khi-organizers'
import {FiguresView} from './khi-figures'
import {figReads} from '@/lib/khi-figures'
import {DraftView} from './khi-draft'
import {edReads} from '@/lib/khi-draft'
import {WordsView} from './khi-words'
import {wdReads} from '@/lib/khi-words'
import {PassageView} from './khi-passage'
import {psReads} from '@/lib/khi-passage'
import {isOrganizer} from '@/lib/khi-organizers'
import {KitView, KIT_NAMES, describeKit} from './khi-kit'
import {isKit} from '@/lib/khi-kit'

type Size = 'sm' | 'lg'
type Of<T extends Scene['tool']> = Extract<Scene, {tool: T}>
type Props<T extends Scene['tool']> = {scene: Of<T>; onChange?: (s: Scene) => void}

/** validateScene's limits: counters and cubes up to 30, marked squares up to 60. */
const MAX_COUNT = 30, MAX_MARKED = 60
const TOOL_NAMES: Record<Scene['tool'], string> = {SOL: 'Geometric figures', ED: 'A draft to edit', WD: 'Words to take apart', PS: 'A passage to mark', CTR: 'Counters', LC: 'Linking cubes', TF: 'Ten frames', NL: 'Number line', HB: 'Hundreds board', B10: 'Base-ten blocks', UT: 'Unit tiles', PVC: 'Place value chart', US: 'Decimal grids', FB: 'Fraction bars', FS: 'Fraction squares', FC: 'Fraction circles', ...ORGANIZER_NAMES, ...KIT_NAMES}
const cx = (...c: Array<string | false | undefined>) => c.filter(Boolean).join(' ')
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
/** Indexes 0..n-1 grouped in tens, so tens are easy to see. */
const tens = (n: number) => Array.from({length: Math.ceil(n / 10)}, (_, t) => Array.from({length: Math.min(10, n - t * 10)}, (_, i) => t * 10 + i))

/** Words for the tool: `full` names a picture for screen readers; the short form is what the live region announces while building. */
function describe(scene: Scene, full: boolean): string {
  if (isOrganizer(scene)) return describeOrganizer(scene, full)
  if (isKit(scene)) return describeKit(scene, full)
  switch (scene.tool) {
    case 'SOL': return full ? `Geometric figures. ${figReads(scene)}` : figReads(scene)
    case 'ED': return full ? `A draft to edit. ${edReads(scene)}` : edReads(scene)
    case 'WD': return full ? `Words to take apart. ${wdReads(scene)}` : wdReads(scene)
    case 'PS': return full ? `A passage to mark. ${psReads(scene)}` : psReads(scene)
    case 'CTR': {
      // A collection being counted never says how many there are: that is the answer. With the tally on, it says how many are counted so far.
      if (scene.groups) { const c = clamp(scene.count, 0, MAX_COUNT), r = clamp(scene.red, 0, c); return `${plural(c, 'counter')} in ${scene.groups} equal groups: ${r} red and ${c - r} yellow` }
      if (scene.pile) { const what = lookMany(scene.look), each = pileEach(scene.look); return full ? `A collection of ${what} to count` : scene.tally ? `${scene.count * each} counted` : scene.count ? 'Keep counting' : 'Nothing counted yet' }
      const count = clamp(scene.count, 0, MAX_COUNT), red = clamp(scene.red, 0, count)
      return red > 0 ? `${plural(count, 'counter')}: ${red} red and ${count - red} yellow` : plural(count, 'counter')
    }
    case 'LC': { const cubes = plural(clamp(scene.count, 0, MAX_COUNT), 'cube'); return full ? `A train of ${cubes}` : cubes }
    case 'TF': {
      const frames = scene.frames === 2 ? 2 : 1, n = new Set(scene.cells.filter(c => c >= 0 && c < frames * 10)).size
      return full ? `${plural(n, 'counter')} in ${frames === 2 ? 'two ten frames' : 'a ten frame'}` : plural(n, 'counter')
    }
    case 'NL': {
      const den = scene.den ?? 1, show = scene.show ?? 'fraction', where = scene.at === null ? 'no marker yet' : `marker on ${nlString(scene.at, den, show)}`
      return full ? `${scene.second ? 'Double number line' : 'Number line'} from ${nlString(scene.min, den, show)} to ${nlString(scene.max, den, show)}, ${where}` : where.charAt(0).toUpperCase() + where.slice(1)
    }
    case 'HB': {
      const hidden = new Set(scene.hidden), face = (k: number) => (hidden.has(k) ? 'a hidden square' : String(k)), all = [...new Set(scene.marked)].sort((a, b) => a - b)
      const groups = ([1, 2, 3] as const).map(c => all.filter(k => (scene.tint?.[k] ?? 1) === c)), colored = groups[1].length + groups[2].length > 0
      const marks = all.length === 0 ? 'no squares marked' : colored ? groups.map((g, i) => (g.length ? `${['teal', 'gold', 'pink'][i]}: ${g.map(face).join(', ')}` : '')).filter(Boolean).join('; ') : `marked: ${all.map(face).join(', ')}`
      return full ? `Hundreds board from 1 to ${scene.max}${hidden.size ? `, ${plural(hidden.size, 'hidden square')}` : ''}, ${marks}` : marks.charAt(0).toUpperCase() + marks.slice(1)
    }
    case 'B10': {
      // Says the pieces, never the number they make: reading the number is the skill.
      const w = b10Words(scene.cups ? 'cups' : scene.sticks ? 'sticks' : 'blocks'), parts = [scene.thousands ? plural(scene.thousands, w.thousand[0], w.thousand[1]) : '', scene.hundreds ? plural(scene.hundreds, w.hundred[0], w.hundred[1]) : '', plural(scene.tens, w.ten[0], w.ten[1]), plural(scene.ones, w.one[0], w.one[1])].filter(Boolean).join(', ')
      return full ? `${scene.cups ? 'Counters and cups' : scene.sticks ? 'Sticks and bundles' : 'Base-ten blocks'}: ${parts}` : parts
    }
    case 'PVC': {
      // Names what is in each place, never the number it makes: reading the number is the skill.
      const parts = scene.digits.map((d, i) => (d > 0 ? `${d} ${PLACE_NAMES[scene.top - i][d === 1 ? 0 : 1]}` : '')).filter(Boolean).join(', ') || 'nothing in it yet'
      return full ? `Place value chart from ${PLACE_NAMES[scene.top][1]} to ${PLACE_NAMES[scene.low][1]}: ${parts}` : parts
    }
    case 'US': { const n = new Set(scene.shaded).size, what = scene.parts === 10 ? plural(n, 'tenth') : plural(n, 'hundredth'); return full ? `${plural(scene.wholes, 'decimal grid')} cut into ${scene.parts === 10 ? 'tenths' : 'hundredths'}, ${what} shaded` : `${what} shaded` }
    case 'UT': { const tiles = plural(new Set(scene.tiles).size, 'tile'); return full ? `${tiles} on a grid${scene.cover ? ', with a rectangle to cover' : ''}` : tiles }
    case 'FC': {
      // Says the pieces, never the fraction they make.
      const cut = (d: number) => (d === 1 ? 'not cut' : `cut into ${d} equal pieces`), now = `${plural(fcPieces(scene), 'piece')} shaded`
      return full ? `${scene.wholes > 1 ? `${scene.wholes} fraction circles, each` : 'A fraction circle,'} ${cut(scene.den)}: ${now}${scene.ref ? `. Before it, a circle ${cut(scene.ref.den)} with ${scene.ref.n} shaded` : ''}` : now
    }
    case 'FS': {
      // Says the parts, never the fraction they make.
      const cut = (d: number) => (d === 1 ? 'not split' : `split into ${d} equal parts`), now = `${plural(scene.fill.length, 'part')} shaded`
      if (scene.cross) return full ? `A square cut into ${scene.den} columns with ${scene.fill.length} shaded, and cut the other way into ${scene.cross.den} rows: ${scene.den * scene.cross.den} equal parts, ${scene.fill.length * scene.cross.n} shaded twice` : `${scene.fill.length * scene.cross.n} of ${scene.den * scene.cross.den} parts shaded twice`
      return full ? `A square ${cut(scene.den)}, ${now}${scene.ref ? `. Before it, a same-sized square ${cut(scene.ref.den)}${scene.ref.way !== scene.way ? ' a different way' : ''}, ${plural(scene.ref.fill.length, 'part')} shaded` : ''}` : now
    }
    case 'FB': {
      if (scene.cover) return 'The fraction bars are covered'
      if (scene.wall) return full ? `A fraction wall. ${scene.wall.map(r => (r.den === 1 ? 'The whole' : `${pieceName(r.den)}: ${r.n} of ${r.den} shaded${r.lock ? ' (given)' : ''}`)).join('. ')}` : scene.wall.filter(r => r.den > 1 && !r.lock).map(r => `${r.n} ${pieceName(r.den, r.n)}`).join(', ')
      // Says the pieces, never the fraction they make: naming the fraction is the skill.
      const joined = scene.joined ?? 0, loose = scene.fill.length - joined * scene.den - (scene.out ?? 0), cut = scene.den === 1 ? 'not cut' : `cut into ${scene.den} equal pieces`
      const now = [joined ? plural(joined - (scene.outW ?? 0), 'whole') : '', `${plural(Math.max(0, loose), 'piece')} shaded`, scene.out || scene.outW ? `${[scene.outW ? plural(scene.outW, 'whole') : '', scene.out ? plural(scene.out, 'piece') : ''].filter(Boolean).join(' and ')} crossed out` : ''].filter(Boolean).join(', ')
      return full ? `${scene.wholes > 1 ? `${scene.wholes} fraction bars, each` : 'A fraction bar,'} ${cut}: ${now}${scene.ref ? `. Above, a ${scene.ref.size && scene.ref.size < (scene.size ?? 100) ? 'shorter ' : scene.ref.size && scene.ref.size > (scene.size ?? 100) ? 'longer ' : ''}bar cut into ${scene.ref.den} equal pieces with ${scene.ref.n} shaded` : ''}${(scene.rows ?? []).map((r, i) => `. Fraction bar ${i + 1}: cut into ${rowCut(r)} equal pieces, ${rowPieces(r)} shaded`).join('')}` : now
    }
  }
}

/** One Hippo Basecamp tool. Interactive only when `onChange` is given; otherwise a picture. */
export function ToolView({scene, onChange, size = 'lg', label}: {scene: Scene; onChange?: (s: Scene) => void; size?: Size; label?: string}) {
  const view = (() => {
    switch (scene.tool) {
      case 'CTR': return <Counters scene={scene} onChange={onChange} />
      case 'LC': return <Cubes scene={scene} onChange={onChange} />
      case 'TF': return <TenFrames scene={scene} onChange={onChange} />
      case 'NL': return <NumberLine scene={scene} onChange={onChange} />
      case 'HB': return <HundredsBoard scene={scene} onChange={onChange} />
      case 'B10': return <BaseTen scene={scene} onChange={onChange} />
      case 'UT': return <UnitTiles scene={scene} onChange={onChange} />
      case 'PVC': return <PlaceValueChart scene={scene} onChange={onChange} />
      case 'US': return <UnitSquares scene={scene} onChange={onChange} />
      case 'FB': return <FractionBars scene={scene} onChange={onChange} />
      case 'FS': return <FractionSquares scene={scene} onChange={onChange} />
      case 'FC': return <FractionCircles scene={scene} onChange={onChange} />
      case 'GR': case 'AR': case 'PVT': case 'SD': case 'PPW': case 'CG': case 'IO': return <OrganizerView scene={scene} onChange={onChange} />
      case 'RUL': case 'NS': case 'BAL': case 'LV': case 'CLK': case 'CN': case 'GB': case 'PB': case 'TAN': case 'UC': case 'PRO': case 'FT': case 'CR': return <KitView scene={scene} onChange={onChange} />
      case 'SOL': return <FiguresView scene={scene} onChange={onChange} />
      case 'ED': return <DraftView scene={scene} onChange={onChange} />
      case 'WD': return <WordsView scene={scene} onChange={onChange} />
      case 'PS': return <PassageView scene={scene} onChange={onChange} />
    }
  })()
  const className = cx(styles.tool, size === 'sm' ? styles.sm : styles.lg)
  if (!onChange) return <div className={className} data-tool={scene.tool} role="img" aria-label={label ? `${label}: ${describe(scene, true)}` : describe(scene, true)}>{view}</div>
  return (
    <div className={className} data-tool={scene.tool} role="group" aria-label={label ?? TOOL_NAMES[scene.tool]}>
      {view}
      <p className={styles.srOnly} role="status" aria-live="polite">{describe(scene, false)}</p>
    </div>
  )
}

const LOOK_NAME: Record<PileLook, string> = {counter: 'counter', bear: 'bear', star: 'star', button: 'button', cube: 'cube', stick: 'stick', shoes: 'pair', hand: 'hand', tally: 'group', nickel: 'nickel', dime: 'dime', bundle: 'bundle'}
const lookMany = (look: PileLook | undefined) => GROUP_WORDS[look ?? 'counter']?.many ?? `${LOOK_NAME[look ?? 'counter']}s`
const PILE_COLORS = ['#f7b733', '#14b8a6', '#f472b6', '#8b5cf6', '#60a5fa']
/** One object in a counting collection, drawn in its own color. A group look (shoes, a hand, tally marks, a coin, a bundle) is one object worth 2, 5 or 10. */
function PileObject({look, i}: {look: PileLook; i: number}) {
  const c = look === 'counter' ? PILE_COLORS[0] : PILE_COLORS[i % PILE_COLORS.length], edge = 'rgb(36 18 79 / .45)', ink = '#24124f'
  const shoe = (x: number) => <g transform={`translate(${x} 0)`}><path d="M3 8 q0 -5 5 -5 h3 q4 0 4 5 v16 q3 4 3 9 q0 4 -4 4 h-8 q-4 0 -4 -5 z" fill={c} stroke={edge} strokeWidth={2} strokeLinejoin="round" /><path d="M5 12 h9 M5 17 h9" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" opacity={0.8} /></g>
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      {look === 'counter' && <><circle cx={20} cy={20} r={17} fill={c} stroke={edge} strokeWidth={2} /><circle cx={14} cy={14} r={5} fill="#fff" opacity={0.45} /></>}
      {look === 'bear' && <><circle cx={10} cy={9} r={6} fill={c} stroke={edge} strokeWidth={2} /><circle cx={30} cy={9} r={6} fill={c} stroke={edge} strokeWidth={2} /><ellipse cx={20} cy={30} rx={12} ry={9} fill={c} stroke={edge} strokeWidth={2} /><circle cx={20} cy={16} r={12} fill={c} stroke={edge} strokeWidth={2} /><circle cx={15.5} cy={14} r={1.8} fill="#24124f" /><circle cx={24.5} cy={14} r={1.8} fill="#24124f" /><ellipse cx={20} cy={19.5} rx={3.2} ry={2.4} fill="#fff" opacity={0.75} /></>}
      {look === 'star' && <polygon points="20,2 25.3,14 38,15.2 28.4,23.8 31.3,36.5 20,29.8 8.7,36.5 11.6,23.8 2,15.2 14.7,14" fill={c} stroke={edge} strokeWidth={2} strokeLinejoin="round" />}
      {look === 'button' && <><circle cx={20} cy={20} r={17} fill={c} stroke={edge} strokeWidth={2} /><circle cx={20} cy={20} r={11} fill="none" stroke="#fff" strokeWidth={2} opacity={0.6} />{[[15, 15], [25, 15], [15, 25], [25, 25]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={2.4} fill="#24124f" opacity={0.7} />)}</>}
      {look === 'stick' && <><rect x={15} y={2} width={10} height={36} rx={5} fill="#e7c08a" stroke={edge} strokeWidth={2} /><rect x={18} y={5} width={3} height={30} rx={1.5} fill="#fff" opacity={0.35} /></>}
      {look === 'cube' && <><rect x={4} y={4} width={32} height={32} rx={6} fill={c} stroke={edge} strokeWidth={2} /><rect x={8} y={8} width={24} height={7} rx={3} fill="#fff" opacity={0.35} /></>}
      {look === 'shoes' && <>{shoe(0)}{shoe(19)}</>}
      {look === 'hand' && <><path d="M11 38 v-9 q-6 -3 -8 -9 q-1 -3 2 -3 q2 0 4 4 v-13 q0 -3 2.5 -3 q2.5 0 2.5 3 v-4 q0 -3 2.5 -3 q2.5 0 2.5 3 v1 q0 -3 2.5 -3 q2.5 0 2.5 3 v3 q0 -3 2.5 -3 q2.5 0 2.5 3 v16 q0 7 -4 10 v5 z" fill="#f6c7a1" stroke={edge} strokeWidth={2} strokeLinejoin="round" /><path d="M14 9 v10 M19 6 v13 M24 8 v11" stroke={edge} strokeWidth={1.4} strokeLinecap="round" opacity={0.6} /></>}
      {look === 'tally' && <><rect x={2} y={3} width={36} height={34} rx={5} fill="#fff" stroke={edge} strokeWidth={1.5} />{[9, 16, 23, 30].map(x => <path key={x} d={`M${x} 9 V31`} stroke={ink} strokeWidth={3} strokeLinecap="round" />)}<path d="M5 29 L35 11" stroke={ink} strokeWidth={3} strokeLinecap="round" /></>}
      {look === 'nickel' && <><circle cx={20} cy={20} r={18} fill="#c9ced6" stroke="#6b7280" strokeWidth={2} /><circle cx={20} cy={20} r={14} fill="none" stroke="#fff" strokeWidth={1.5} opacity={0.7} /><text x={20} y={21} textAnchor="middle" dominantBaseline="central" fontSize={15} fontWeight={900} fill={ink}>5¢</text></>}
      {look === 'dime' && <><circle cx={20} cy={20} r={14} fill="#d7dbe2" stroke="#6b7280" strokeWidth={2} /><circle cx={20} cy={20} r={10.5} fill="none" stroke="#fff" strokeWidth={1.2} opacity={0.7} /><text x={20} y={21} textAnchor="middle" dominantBaseline="central" fontSize={11.5} fontWeight={900} fill={ink}>10¢</text></>}
      {look === 'bundle' && <>{Array.from({length: 10}, (_, k) => <rect key={k} x={5 + k * 3} y={3} width={3} height={34} rx={1.5} fill="#e7c08a" stroke={edge} strokeWidth={0.8} />)}<rect x={3} y={16} width={34} height={8} rx={3} fill="#e5484d" stroke="#c8323a" strokeWidth={1.5} /></>}
    </svg>
  )
}

/**
 * A counting collection (Kennady, November 28, 2026): a pile of objects the student counts by moving each one into a cup, touching each
 * one where it sits, or lining them up. An object can be dragged or tapped; either way it is counted once. With `tally` each counted
 * object shows its number; without it the student keeps the count.
 */
/** Where each group of ten sticks starts on the bundling mat (percent of the stage). */
const BUNDLE_AT = [53, 69]

function Pile({scene, onChange}: Props<'CTR'>) {
  const stage = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<{i: number; x0: number; y0: number; dx: number; dy: number; far: boolean} | null>(null)
  // A picture with no way set (a question, a quick look) is just the collection: no cup or line to move things to.
  const n = clamp(scene.pile ?? 1, 1, MAX_COUNT), wanted = scene.way ?? (onChange ? 'cup' : 'tag'), look = scene.look ?? 'counter', layout = scene.layout ?? 'scatter'
  const moved = (scene.moved ?? []).filter(i => i >= 0 && i < n), where = new Map(moved.map((i, k) => [i, k]))
  // Ten frames and bundles hold up to 20; a bigger collection is lined up instead.
  const way = n > 20 && (wanted === 'frames' || wanted === 'bundle') ? 'line' : wanted
  // Objects that come in groups (a hand, a pair of shoes) are drawn bigger, so what is in each one can be seen.
  const grouped = pileEach(look) > 1, size = grouped ? (way === 'cup' ? 9.5 : n <= 6 ? 13 : n <= 12 ? 10.5 : 8) : way === 'frames' ? Math.min(n <= 10 ? 9 : 7.2, 8) : n <= 10 ? 9 : n <= 20 ? 7.2 : 6, tall = (size * 16) / 9
  // Places are in percent of the stage (16 wide by 9 tall): the pile area, then the cup or the line the counted objects go to.
  const home = (i: number) => { const p = pileSpot(i, n, layout, scene.split); return way === 'cup' ? {x: 5 + p.x * 52, y: 10 + p.y * 80} : way === 'line' ? {x: 5 + p.x * 90, y: 8 + p.y * 48} : way === 'frames' || way === 'bundle' ? {x: 4 + p.x * 42, y: 10 + p.y * 80} : {x: 7 + p.x * 86, y: 10 + p.y * 80} }
  const frames = n > 10 ? 2 : 1, frameTop = (f: number) => (frames === 1 ? 32 : f === 0 ? 8 : 54), bundles = Math.floor(moved.length / 10)
  const cols = n <= 10 ? 3 : n <= 20 ? 4 : 5, per = n <= 15 ? n : Math.ceil(n / 2)
  const spot = (i: number) => {
    const k = where.get(i)
    if (k === undefined || way === 'tag') return home(i)
    if (way === 'cup') return {x: 66 + ((k % cols) + 0.5) * (30 / cols), y: 91 - (Math.floor(k / cols) + 0.5) * tall}
    if (way === 'frames') { const f = Math.floor(k / 10), c = k % 10; return {x: 52 + ((c % 5) + 0.5) * 9, y: frameTop(f) + (Math.floor(c / 5) + 0.5) * 18} }
    // Bundles: ten sticks stand close together with a band; the ones left over stand apart.
    if (way === 'bundle') { const g = Math.floor(k / 10), j = k % 10, tight = g < bundles; return {x: BUNDLE_AT[g] + j * (tight ? 1.3 : 3.4), y: 50} }
    return {x: 4 + ((k % per) + 0.5) * (92 / per), y: n <= 15 ? 81 : 73 + Math.floor(k / per) * 17}
  }
  const set = (list: number[]) => onChange?.({...scene, moved: list, count: list.length})
  const toggle = (i: number) => set(where.has(i) ? moved.filter(x => x !== i) : [...moved, i])
  const down = (i: number) => (e: ReactPointerEvent<HTMLButtonElement>) => { if (!onChange) return; try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* no live pointer to capture (some assistive tech): tapping still works */ } setDrag({i, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, far: false}) }
  const move = (e: ReactPointerEvent<HTMLButtonElement>) => { if (!drag) return; const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0; setDrag({...drag, dx, dy, far: drag.far || Math.hypot(dx, dy) > 8}) }
  const up = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (!drag) return
    const d = drag, box = stage.current?.getBoundingClientRect(); setDrag(null)
    if (!d.far || way === 'tag' || !box) { toggle(d.i); return }                // a tap: count it, or take it back
    const x = (e.clientX - box.left) / box.width, y = (e.clientY - box.top) / box.height, inGoal = way === 'cup' ? x > 0.6 : way === 'frames' || way === 'bundle' ? x > 0.48 : y > 0.6
    if (inGoal !== where.has(d.i)) toggle(d.i)                                  // dropped in the cup (or on the line) counts it; dropped back in the pile takes it back
  }
  const name = LOOK_NAME[look], each = pileEach(look), many = lookMany(look)
  return (
    <>
      <div ref={stage} className={cx(styles.tray, styles.pile)} data-way={way}>
        {way === 'cup' && <div className={styles.pileCup} aria-hidden="true"><span>Cup</span></div>}
        {way === 'line' && <div className={styles.pileLine} aria-hidden="true" />}
        {way === 'frames' && Array.from({length: frames}, (_, f) => <div key={f} className={styles.pileFrame} style={{top: `${frameTop(f)}%`}} aria-hidden="true">{Array.from({length: 10}, (_, c) => <i key={c} />)}</div>)}
        {way === 'bundle' && <div className={styles.pileMat} aria-hidden="true"><span>Bundle ten</span></div>}
        {layout === 'domino' && way === 'tag' && <div className={styles.pileDomino} aria-hidden="true" />}
        {way === 'bundle' && Array.from({length: bundles}, (_, g) => <div key={g} className={styles.pileBand} style={{left: `${BUNDLE_AT[g] - 1.6}%`}} aria-hidden="true"><b>10</b></div>)}
        {Array.from({length: n}, (_, i) => {
          const p = spot(i), k = where.get(i), dragging = drag?.i === i && drag.far
          const style = {left: `${p.x}%`, top: `${p.y}%`, width: `${size}%`, ...(dragging ? {transform: `translate(calc(-50% + ${drag.dx}px), calc(-50% + ${drag.dy}px)) scale(1.12)`, transition: 'none', zIndex: 5} : {})}
          // A banded bundle shows one "10"; its sticks do not each carry a number.
          const badge = scene.tally && k !== undefined && !(way === 'bundle' && Math.floor(k / 10) < bundles) ? <b className={styles.pileNum}>{(k + 1) * each}</b> : null
          return onChange
            ? <button key={i} type="button" className={styles.pileObj} data-counted={k !== undefined} style={style} aria-pressed={k !== undefined}
                aria-label={`${name} ${i + 1}${k !== undefined ? ', counted' : ''}`} onPointerDown={down(i)} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)}
                onClick={e => { if (e.detail === 0) toggle(i) }}><PileObject look={look} i={i} />{badge}</button>
            : <span key={i} className={styles.pileObj} data-counted={k !== undefined} style={style}><PileObject look={look} i={i} />{badge}</span>
        })}
      </div>
      {onChange && (
        <div className={styles.controls}>
          <p className={styles.note}>{each > 1 ? `${way === 'cup' ? `Move each ${name} into the cup.` : way === 'line' ? `Line the ${many} up.` : `Touch each ${name} once.`} Count by ${GROUP_WORDS[look]!.by}.` : way === 'cup' ? `Move each ${name} into the cup. Count as you go.` : way === 'line' ? `Line the ${many} up. Count as you go.` : way === 'frames' ? `Put each ${name} on the ten frames. Count as you go.` : way === 'bundle' ? `Move each ${name} over. Ten make a bundle.` : `Touch each ${name} once. Count as you go.`}</p>
          <button type="button" className={cx(styles.btn, styles.soft)} disabled={moved.length === 0} onClick={() => set([])}>Start over</button>
        </div>
      )}
    </>
  )
}

/** The names of base-ten pieces: blocks (flat, rod, cube) or sticks (a bundle of 100, a bundle of ten, a stick). */
type B10Look = 'blocks' | 'sticks' | 'cups'
/** The names of base-ten pieces: blocks (flat, rod, cube), sticks (a bundle of 100, a bundle of ten, a stick) or counters (a tray of ten cups, a cup of ten, a counter). */
const b10Words = (look: B10Look) => (look === 'sticks'
  ? {thousand: ['bundle of one thousand', 'bundles of one thousand'], hundred: ['bundle of one hundred', 'bundles of one hundred'], ten: ['bundle of ten', 'bundles of ten'], one: ['stick', 'sticks']}
  : look === 'cups' ? {thousand: ['crate of ten trays', 'crates of ten trays'], hundred: ['tray of ten cups', 'trays of ten cups'], ten: ['cup of ten', 'cups of ten'], one: ['counter', 'counters']}
  : {thousand: ['thousand', 'thousands'], hundred: ['hundred', 'hundreds'], ten: ['ten', 'tens'], one: ['one', 'ones']}) as Record<'thousand' | 'hundred' | 'ten' | 'one', [string, string]>
/**
 * Base-ten blocks on a hundreds, tens and ones mat (Kennady, November 28, 2026). Blocks are flats, rods and unit cubes; with `sticks` the
 * same mat holds bundles of ten sticks with a band, and single sticks; with `cups` it holds loose counters, cups of ten counters and
 * trays of ten cups (November 29). Each column has its own add and take-away buttons. Ten ones can be traded for a ten and ten tens
 * for a hundred, and a ten or a hundred can be traded back (a bundle unbanded, a cup tipped out), which is what regrouping needs.
 */
function BaseTen({scene, onChange}: Props<'B10'>) {
  const th = clamp(scene.thousands ?? 0, 0, B10_MAX.thousands), h = clamp(scene.hundreds, 0, B10_MAX.hundreds), t = clamp(scene.tens, 0, B10_MAX.tens), o = clamp(scene.ones, 0, B10_MAX.ones)
  const look: B10Look = scene.cups ? 'cups' : scene.sticks ? 'sticks' : 'blocks', sticks = look === 'sticks', w = b10Words(look)
  // The mat grows a column when it is needed: hundreds past 99 (or ten tens to trade), thousands past 999 (or ten hundreds to trade).
  const four = th > 0 || h >= 10 || scene.places === 4, wide = four || h > 0 || t >= 10 || scene.places === 3
  const set = (hundreds: number, tens: number, ones: number, thousands = th) => { const k = clamp(thousands, 0, B10_MAX.thousands); onChange?.({...scene, hundreds: clamp(hundreds, 0, B10_MAX.hundreds), tens: clamp(tens, 0, B10_MAX.tens), ones: clamp(ones, 0, B10_MAX.ones), ...(k || scene.thousands !== undefined ? {thousands: k} : {})}) }
  const col = (place: 'thousands' | 'hundreds' | 'tens' | 'ones', title: string, n: number, max: number, one: string, change: (d: number) => void) => (
    <div className={styles.b10Col} data-place={place}>
      <b className={styles.b10Head}>{title}</b>
      <div className={styles.b10Pieces}>{Array.from({length: n}, (_, i) => <span key={i} className={styles.b10Piece} data-place={place}>{(look !== 'blocks' || place === 'thousands') && place !== 'ones' && <i>{place === 'tens' ? 10 : place === 'hundreds' ? 100 : '1,000'}</i>}</span>)}</div>
      {onChange && (
        <div className={styles.b10Btns}>
          <button type="button" className={cx(styles.btn, styles.soft)} aria-label={`Take away a ${one}`} disabled={n === 0} onClick={() => change(-1)}>−</button>
          <button type="button" className={styles.btn} aria-label={`Add a ${one}`} disabled={n >= max} onClick={() => change(1)}>+</button>
        </div>
      )}
    </div>
  )
  const say = {
    tenUp: look === 'sticks' ? 'Bundle 10 sticks' : look === 'cups' ? 'Put 10 counters in a cup' : 'Trade 10 ones for a ten',
    hundredUp: look === 'sticks' ? 'Bundle 10 bundles' : look === 'cups' ? 'Put 10 cups on a tray' : 'Trade 10 tens for a hundred',
    tenDown: look === 'sticks' ? 'Take the band off a bundle' : look === 'cups' ? 'Tip out a cup' : 'Trade a ten for 10 ones',
    hundredDown: look === 'sticks' ? 'Untie a bundle of 100' : look === 'cups' ? 'Take the cups off a tray' : 'Trade a hundred for 10 tens',
    thousandUp: look === 'blocks' ? 'Trade 10 hundreds for a thousand' : 'Group 10 hundreds into a thousand', thousandDown: look === 'blocks' ? 'Trade a thousand for 10 hundreds' : 'Break a thousand into 10 hundreds',
  }
  return (
    <>
      <div className={cx(styles.tray, styles.b10)} data-sticks={sticks} data-cups={look === 'cups'} data-wide={wide} data-four={four}>
        {four && col('thousands', 'Thousands', th, B10_MAX.thousands, w.thousand[0], d => set(h, t, o, th + d))}
        {wide && col('hundreds', 'Hundreds', h, B10_MAX.hundreds, w.hundred[0], d => set(h + d, t, o))}
        {col('tens', 'Tens', t, B10_MAX.tens, w.ten[0], d => set(h, t + d, o))}
        {col('ones', 'Ones', o, B10_MAX.ones, w.one[0], d => set(h, t, o + d))}
      </div>
      {onChange && (
        <div className={styles.controls}>
          {o >= 10 && <button type="button" className={styles.btn} onClick={() => set(h, t + 1, o - 10)}>{say.tenUp}</button>}
          {t >= 10 && <button type="button" className={styles.btn} onClick={() => set(h + 1, t - 10, o)}>{say.hundredUp}</button>}
          {h >= 10 && th < B10_MAX.thousands && <button type="button" className={styles.btn} onClick={() => set(h - 10, t, o, th + 1)}>{say.thousandUp}</button>}
          {t > 0 && o + 10 <= B10_MAX.ones && <button type="button" className={cx(styles.btn, styles.soft)} onClick={() => set(h, t - 1, o + 10)}>{say.tenDown}</button>}
          {h > 0 && t + 10 <= B10_MAX.tens && <button type="button" className={cx(styles.btn, styles.soft)} onClick={() => set(h - 1, t + 10, o)}>{say.hundredDown}</button>}
          {th > 0 && h + 10 <= B10_MAX.hundreds && <button type="button" className={cx(styles.btn, styles.soft)} onClick={() => set(h + 10, t, o, th - 1)}>{say.thousandDown}</button>}
          <button type="button" className={cx(styles.btn, styles.soft)} disabled={th + h + t + o === 0} onClick={() => set(0, 0, 0, 0)}>Clear</button>
        </div>
      )}
    </>
  )
}

/** What a place value disk says on its face: 1, 10, 100, 1K … 1B, or 0.1, 0.01, 0.001. */
const diskFace = (place: number) => (place < 0 ? (1 / 10 ** -place).toFixed(-place) : place < 3 ? String(10 ** place) : `${10 ** (place % 3)}${'KMB'[Math.floor(place / 3) - 1]}`)
/**
 * Place value chart (Kennady, November 29, 2026): one column for each place, with the decimal places after a decimal point. A column holds
 * a digit the student steps up and down, or with `disks` a pile of place value disks, where ten disks can be traded for one of the next
 * place and one disk traded back for ten.
 * The look (Kennady, December 1, 2026: "I don't like this place value chart. I want it closer to this style"): one row of boxes, each
 * place's full name in its own colored box (Ten Thousands, Thousands, Hundreds, Tens, Ones) over a white box for its digit, with plain
 * black lines. There is no row of period names above, and no short "Tens" under "Thousands".
 */
const PLACE_COLORS: Record<number, string> = {[-3]: '#bde0fe', [-2]: '#d9c9ff', [-1]: '#ffd3b6', 0: '#fff35c', 1: '#9bf78a', 2: '#ee8ff8', 3: '#7ecbf2', 4: '#a5d97a', 5: '#ffbe76', 6: '#ff9aa2', 7: '#b5ead7', 8: '#c7ceea', 9: '#ffdac1'}
const placeTitle = (p: number) => PLACE_NAMES[p][1].replace(/\b\w/g, c => c.toUpperCase())
function PlaceValueChart({scene, onChange}: Props<'PVC'>) {
  const disks = !!scene.disks, max = disks ? PVC_MAX.disks : PVC_MAX.digit, digits = scene.digits.map(d => clamp(d, 0, max))
  const set = (list: number[]) => onChange?.({...scene, digits: list})
  const step = (i: number, d: number) => set(digits.map((x, k) => (k === i ? clamp(x + d, 0, max) : x)))
  const places = digits.map((_, i) => scene.top - i)
  // Comparing and ordering (December 1, 2026): more numbers sit under the first, place for place, and one place can be looked at.
  // A number's empty places on the left are left blank, the way the number is written. Such a chart is a picture: nothing is stepped.
  const stack = scene.rows?.length ? [digits, ...scene.rows] : null, blank = (row: number[], i: number) => i < row.length - 1 && row.slice(0, i + 1).every(d => d === 0)
  const numberOf = (row: number[]) => Number(row.join('')).toLocaleString('en-US')
  // On a comparing chart the student taps a place to look at it; tapping it again looks at none.
  const look = (i: number) => { const {mark: was, ...rest} = scene; onChange?.(was === i ? rest : {...rest, mark: i}) }
  // The first trade a student can make, from the right: ten of a place for one of the next; and the first trade back, from the left.
  const up = disks ? [...digits.keys()].reverse().find(i => i > 0 && digits[i] >= 10 && digits[i - 1] < max) : undefined
  const down = disks ? [...digits.keys()].find(i => i < digits.length - 1 && digits[i] > 0 && digits[i + 1] + 10 <= max) : undefined
  return (
    <>
      <div className={cx(styles.tray, styles.pvc)} data-disks={disks} data-wide={places.length > 6}>
        {places.map((p, i) => (
          <div key={p} className={styles.pvcCol} data-place={((p % 3) + 3) % 3} data-point={p === -1 && i > 0 ? true : undefined} data-mark={scene.mark === i || undefined} data-dim={scene.mark !== undefined && scene.mark !== i || undefined}
            {...(stack && onChange ? {role: 'button', tabIndex: 0, 'aria-label': `Look at the ${PLACE_NAMES[p][1]}`, 'aria-pressed': scene.mark === i, 'data-tap': true, onClick: () => look(i), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); look(i) } }} : {})}>
            <span className={styles.pvcHead} style={{background: PLACE_COLORS[p]}}>{placeTitle(p)}</span>
            <div className={styles.pvcBody}>
              {disks
                ? <div className={styles.pvcDisks} role="img" aria-label={`${digits[i]} in the ${PLACE_NAMES[p][1]}`}>{Array.from({length: digits[i]}, (_, k) => <span key={k} className={styles.pvcDisk}>{diskFace(p)}</span>)}</div>
                : stack
                  ? <div className={styles.pvcStack} role="img" aria-label={`${PLACE_NAMES[p][1]}: ${stack.map(r => (blank(r, i) ? 'none' : r[i])).join(', ')}`}>{stack.map((r, k) => <span key={k} className={styles.pvcDigit} data-blank={blank(r, i) || undefined} data-aside={scene.aside?.includes(k) || undefined}>{blank(r, i) ? '' : r[i]}</span>)}</div>
                  : <span className={styles.pvcDigit} aria-label={`${digits[i]} in the ${PLACE_NAMES[p][1]}`}>{digits[i]}</span>}
              {onChange && !stack && (
                <div className={styles.pvcBtns}>
                  <button type="button" className={cx(styles.btn, styles.soft)} aria-label={`One less in the ${PLACE_NAMES[p][1]}`} disabled={digits[i] === 0} onClick={() => step(i, -1)}>−</button>
                  <button type="button" className={styles.btn} aria-label={`One more in the ${PLACE_NAMES[p][1]}`} disabled={digits[i] >= max} onClick={() => step(i, 1)}>+</button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      {stack && <p className={styles.pvcRead}>{stack.map(numberOf).join('   ·   ')}</p>}
      {onChange && !stack && (
        <div className={styles.controls}>
          {up !== undefined && <button type="button" className={styles.btn} onClick={() => set(digits.map((x, k) => (k === up ? x - 10 : k === up - 1 ? x + 1 : x)))}>Trade 10 {PLACE_NAMES[places[up]][1]} for 1 {PLACE_NAMES[places[up - 1]][0]}</button>}
          {down !== undefined && <button type="button" className={cx(styles.btn, styles.soft)} onClick={() => set(digits.map((x, k) => (k === down ? x - 1 : k === down + 1 ? x + 10 : x)))}>Trade 1 {PLACE_NAMES[places[down]][0]} for 10 {PLACE_NAMES[places[down + 1]][1]}</button>}
          <button type="button" className={cx(styles.btn, styles.soft)} disabled={digits.every(d => d === 0)} onClick={() => set(digits.map(() => 0))}>Clear</button>
        </div>
      )}
    </>
  )
}

/**
 * Decimal grids (first built as "unit squares"; Kennady renamed them November 29, 2026): each grid is one whole, cut into ten strips or a hundred small squares.
 * Tap a part to shade it or clear it, or shade the next tenth or hundredth with the buttons. Parts run down each strip, so ten
 * hundredths in a row fill one tenth.
 */
function UnitSquares({scene, onChange}: Props<'US'>) {
  const parts = scene.parts === 100 ? 100 : 10, wholes = clamp(scene.wholes, 1, 4), total = wholes * parts
  const list = [...new Set(scene.shaded.filter(k => Number.isInteger(k) && k >= 0 && k < total))], on = new Set(list)
  const set = (next: number[]) => onChange?.({tool: 'US', wholes, parts, shaded: next})
  const more = (n: number) => set([...list, ...Array.from({length: total}, (_, i) => i).filter(i => !on.has(i)).slice(0, n)])
  const less = (n: number) => { const drop = new Set([...list].sort((a, b) => b - a).slice(0, n)); set(list.filter(k => !drop.has(k))) }
  const name = parts === 10 ? 'tenth' : 'hundredth', tenth = parts === 10 ? 1 : 10
  return (
    <>
      <div className={styles.usRow}>
        {Array.from({length: wholes}, (_, w) => (
          <div key={w} className={styles.usSquare} data-parts={parts}>
            {Array.from({length: parts}, (_, c) => {
              const k = w * parts + c, shaded = on.has(k)
              return onChange
                ? <button key={k} type="button" className={styles.usPart} data-on={shaded} aria-pressed={shaded} aria-label={`${wholes > 1 ? `Grid ${w + 1}, ` : ''}${name} ${c + 1}${shaded ? ', shaded' : ''}`} onClick={() => set(shaded ? list.filter(x => x !== k) : [...list, k])} />
                : <span key={k} className={styles.usPart} data-on={shaded} />
            })}
          </div>
        ))}
      </div>
      {onChange && (
        <div className={styles.controls}>
          <button type="button" className={styles.btn} disabled={list.length + tenth > total} onClick={() => more(tenth)}>+ 1 tenth</button>
          <button type="button" className={cx(styles.btn, styles.soft)} disabled={list.length < tenth} onClick={() => less(tenth)}>− 1 tenth</button>
          {parts === 100 && <><button type="button" className={styles.btn} disabled={list.length >= total} onClick={() => more(1)}>+ 1 hundredth</button>
            <button type="button" className={cx(styles.btn, styles.soft)} disabled={list.length === 0} onClick={() => less(1)}>− 1 hundredth</button></>}
          <button type="button" className={cx(styles.btn, styles.soft)} disabled={list.length === 0} onClick={() => set([])}>Clear</button>
        </div>
      )}
    </>
  )
}

const UT_COLORS = ['Blue', 'Red', 'Yellow', 'Green']
/**
 * Unit tiles (Kennady, November 29, 2026): square tiles on a grid. Tap an empty square to put a tile down in the chosen color; tap a
 * tile in that color to pick it up, or in another color to change it. `cover` outlines a rectangle to cover with tiles.
 */
function UnitTiles({scene, onChange}: Props<'UT'>) {
  const cols = clamp(scene.cols, 1, UT_MAX.cols), rows = clamp(scene.rows, 1, UT_MAX.rows), [color, setColor] = useState<1 | 2 | 3 | 4>(1)
  const tiles = [...new Set(scene.tiles.filter(k => Number.isInteger(k) && k >= 0 && k < cols * rows))], down = new Set(tiles)
  const colorOf = (k: number): 0 | 1 | 2 | 3 | 4 => (down.has(k) ? scene.tint?.[k] ?? 1 : 0), cover = scene.cover
  const out = (list: number[], tint: Record<string, 2 | 3 | 4>) => onChange?.({tool: 'UT', cols, rows, tiles: list, ...(Object.keys(tint).length ? {tint} : {}), ...(cover ? {cover} : {})})
  const lesson = !!scene.lesson, paint = !!scene.paint
  const toggle = (k: number) => {
    if (!onChange) return
    // A given shape being split: a tap colors a tile, or clears its color. No tile is added or taken away.
    if (paint) { if (!down.has(k)) return; const t = {...scene.tint}; if (t[k]) delete t[k]; else t[k] = 2; out(tiles, t); return }
    // Covering a rectangle in a lesson: a tap fills that whole row of it, or clears the row when it is full.
    if (lesson && cover) { const r = Math.floor(k / cols); if (r >= cover[0] || k % cols >= cover[1]) return; const row = Array.from({length: cover[1]}, (_, c) => r * cols + c), full = row.every(x => down.has(x)); out(full ? tiles.filter(x => !row.includes(x)) : [...tiles, ...row.filter(x => !down.has(x))], {}); return }
    const tint = {...scene.tint}; delete tint[k]
    if (colorOf(k) === color) { out(tiles.filter(x => x !== k), tint); return }
    if (color !== 1) tint[k] = color
    out(down.has(k) ? tiles : [...tiles, k], tint)
  }
  return (
    <>
      {onChange && !lesson && !paint && (
        <div className={styles.hbColors} role="radiogroup" aria-label="Tile color">
          <span>Tile</span>
          {([1, 2, 3, 4] as const).map(c => <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={`${UT_COLORS[c - 1]} tile`} className={styles.utSwatch} data-color={c} onClick={() => setColor(c)} />)}
        </div>
      )}
      <div className={styles.tray}>
        <div className={styles.utGrid} data-size={cols <= 6 ? 'l' : cols <= 10 ? 'm' : 's'} style={{gridTemplateColumns: `repeat(${cols}, var(--kt-tile))`}}>
          {Array.from({length: cols * rows}, (_, k) => {
            const r = Math.floor(k / cols), c = k % cols, tile = colorOf(k), inside = !!cover && r < cover[0] && c < cover[1]
            // The outlined rectangle's outer edge is drawn on the squares along it.
            const edge = inside ? [r === 0 && 't', c === 0 && 'l', r === cover![0] - 1 && 'b', c === cover![1] - 1 && 'r'].filter(Boolean).join('') : undefined
            return onChange
              ? <button key={k} type="button" className={styles.utCell} data-tile={tile || undefined} data-cover={inside || undefined} data-edge={edge || undefined} aria-pressed={tile > 0}
                  aria-label={`Row ${r + 1}, square ${c + 1}, ${tile ? `${UT_COLORS[tile - 1].toLowerCase()} tile` : 'empty'}${inside ? ', inside the rectangle' : ''}`} onClick={() => toggle(k)} />
              : <span key={k} className={styles.utCell} data-tile={tile || undefined} data-cover={inside || undefined} data-edge={edge || undefined} />
          })}
        </div>
      </div>
      {onChange && !lesson && !paint && (
        <div className={styles.controls}>
          <button type="button" className={cx(styles.btn, styles.soft)} disabled={tiles.length === 0} onClick={() => out([], {})}>Clear</button>
        </div>
      )}
    </>
  )
}

function Counters({scene, onChange}: Props<'CTR'>) {
  const count = clamp(scene.count, 0, MAX_COUNT), red = clamp(scene.red, 0, count)
  if (scene.pile) return <Pile scene={scene} onChange={onChange} />
  const set = (c: number, r: number) => onChange?.({tool: 'CTR', count: c, red: clamp(r, 0, c)})
  // Equal groups (a fraction of a group): the counters sit in `groups` rings, and tapping flips them a group at a time from the first.
  const groups = scene.groups && count % scene.groups === 0 ? scene.groups : 0, per = groups ? count / groups : 0
  if (groups) return (
    <div className={cx(styles.tray, styles.ctrField, styles.ctrGroups)}>
      {Array.from({length: groups}, (_, g) => (
        <div key={g} className={styles.ctrGroup} style={{gridTemplateColumns: `repeat(${Math.min(per, 3)}, var(--kt-counter))`}} role="group" aria-label={`Group ${g + 1} of ${groups}`}>
          {Array.from({length: per}, (_, k) => {
            const i = g * per + k, color = i < red ? 'red' : 'yellow'
            return onChange
              ? <button key={i} type="button" className={styles.counter} data-color={color} aria-label={`Counter ${i + 1}, ${color}`} onClick={() => onChange({...scene, red: clamp(i < red ? red - 1 : red + 1, 0, count)})} />
              : <span key={i} className={styles.counter} data-color={color} />
          })}
        </div>
      ))}
    </div>
  )
  return (
    <>
      <div className={cx(styles.tray, styles.ctrField)}>
        {tens(count).map((ten, t) => (
          <div key={t} className={styles.ctrTen}>
            {ten.map(i => {
              const color = i < red ? 'red' : 'yellow'
              return onChange
                ? <button key={i} type="button" className={styles.counter} data-color={color} aria-label={`Counter ${i + 1}, ${color}`} onClick={() => set(count, i < red ? red - 1 : red + 1)} />
                : <span key={i} className={styles.counter} data-color={color} />
            })}
          </div>
        ))}
      </div>
      {onChange && (
        <div className={styles.controls}>
          <button type="button" className={styles.btn} aria-label="Add a counter" disabled={count >= MAX_COUNT} onClick={() => set(count + 1, red)}>+ Counter</button>
          <button type="button" className={styles.btn} aria-label="Take away a counter" disabled={count === 0} onClick={() => set(count - 1, red)}>− Counter</button>
          <button type="button" className={cx(styles.btn, styles.soft)} disabled={count === 0} onClick={() => set(0, 0)}>Clear</button>
        </div>
      )}
    </>
  )
}

function Cubes({scene, onChange}: Props<'LC'>) {
  const count = clamp(scene.count, 0, MAX_COUNT)
  const set = (c: number) => onChange?.({tool: 'LC', count: c})
  return (
    <>
      <div className={cx(styles.tray, styles.lcTrain)} role={onChange ? 'img' : undefined} aria-label={onChange ? `Cube train, ${plural(count, 'cube')}` : undefined}>
        {tens(count).map((ten, t) => (
          <div key={t} className={styles.lcTen}>
            {ten.map(i => <span key={i} className={styles.cube} data-ten={t} />)}
          </div>
        ))}
      </div>
      {onChange && (
        <div className={styles.controls}>
          <button type="button" className={styles.btn} aria-label="Add a cube" disabled={count >= MAX_COUNT} onClick={() => set(count + 1)}>+ Cube</button>
          <button type="button" className={styles.btn} aria-label="Take away a cube" disabled={count === 0} onClick={() => set(count - 1)}>− Cube</button>
          <button type="button" className={cx(styles.btn, styles.soft)} disabled={count === 0} onClick={() => set(0)}>Clear</button>
        </div>
      )}
    </>
  )
}

function TenFrames({scene, onChange}: Props<'TF'>) {
  const frames = scene.frames === 2 ? 2 : 1
  const cells = [...new Set(scene.cells.filter(c => Number.isInteger(c) && c >= 0 && c < frames * 10))].sort((a, b) => a - b)
  const filled = new Set(cells)
  const toggle = (k: number) => onChange?.({tool: 'TF', frames, cells: filled.has(k) ? cells.filter(c => c !== k) : [...cells, k].sort((a, b) => a - b)})
  return (
    <>
      <div className={styles.tfFrames}>
        {Array.from({length: frames}, (_, f) => (
          <div key={f} className={styles.frame}>
            {Array.from({length: 10}, (_, c) => {
              const k = f * 10 + c, on = filled.has(k)
              const dot = on ? <span className={styles.dot} /> : null
              return onChange
                ? <button key={k} type="button" className={styles.cell} aria-label={`${frames === 2 ? `Frame ${f + 1}, square` : 'Square'} ${c + 1}, ${on ? 'counter' : 'empty'}`} onClick={() => toggle(k)}>{dot}</button>
                : <span key={k} className={styles.cell}>{dot}</span>
            })}
          </div>
        ))}
      </div>
      {onChange && (
        <div className={styles.controls}>
          <button type="button" className={cx(styles.btn, styles.soft)} disabled={cells.length === 0} onClick={() => onChange({tool: 'TF', frames, cells: []})}>Clear</button>
        </div>
      )}
    </>
  )
}

/** The line's length in the drawing, the space before the first tick, and the size across the line. */
const NL_LENGTH = 640, NL_PAD = 44, NL_ACROSS_V = 190
type Parts = {whole: string; num?: string; den?: string}
/** An amount in running text, with a fraction written one number over the other (Kennady, November 28, 2026: "stack both of those too"). */
export function Stacked({p}: {p: Parts}) {
  if (!p.num) return <>{p.whole}</>
  return <span className={styles.frac} role="img" aria-label={`${p.whole ? p.whole + ' and ' : ''}${p.num} over ${p.den}`}>{p.whole && <span aria-hidden="true">{p.whole}</span>}<span className={styles.fracStack} aria-hidden="true"><span>{p.num}</span><span>{p.den}</span></span></span>
}
/** Width of a label in "characters": a fraction is as wide as its longer part, plus its whole number. */
const partsWidth = (p: Parts) => (p.num ? Math.max(p.num.length, p.den!.length) + (p.whole ? p.whole.length + 0.5 : 0) : p.whole.length)

/** One label in the drawing: a number, or a fraction written one number over the other. `x`,`y` is its center. */
function NLText({p, x, y, size, start, tone}: {p: Parts; x: number; y: number; size: number; start?: boolean; tone?: 'mark'}) {
  const cw = size * 0.6, cls = cx(styles.nlLabel, tone === 'mark' && styles.nlLabelMark)
  if (!p.num) return <text x={x} y={y} textAnchor={start ? 'start' : 'middle'} dominantBaseline="central" fontSize={size} className={cls}>{p.whole}</text>
  const fs = size * 0.82, fw = Math.max(p.num.length, p.den!.length) * fs * 0.62 + 4, ww = p.whole ? p.whole.length * cw + 4 : 0, left = start ? x : x - (ww + fw) / 2
  return (
    <g className={cls}>
      {p.whole && <text x={left} y={y} dominantBaseline="central" fontSize={size}>{p.whole}</text>}
      <text x={left + ww + fw / 2} y={y - fs * 0.62} textAnchor="middle" dominantBaseline="central" fontSize={fs}>{p.num}</text>
      <line x1={left + ww} x2={left + ww + fw} y1={y} y2={y} className={styles.nlBar} />
      <text x={left + ww + fw / 2} y={y + fs * 0.68} textAnchor="middle" dominantBaseline="central" fontSize={fs}>{p.den}</text>
    </g>
  )
}

function NumberLine({scene, onChange}: Props<'NL'>) {
  const ref = useRef<SVGSVGElement>(null)
  const {min} = scene, max = Math.max(scene.max, min + 1), span = max - min, den = Math.max(1, scene.den ?? 1), show = scene.show ?? 'fraction'
  const step = Math.max(1, scene.step, Math.ceil(span / 40)), n = Math.max(1, Math.floor(span / step)), last = min + n * step
  const second = scene.second, vertical = scene.orient === 'v' && !second, at = scene.at === null ? null : clamp(scene.at, min, max)
  const labels = scene.labels ?? 'all', typing = labels === 'typed' && !!onChange
  const usable = NL_LENGTH - 2 * NL_PAD
  /** Distance along the line from its start (left, or bottom when vertical). */
  const along = (x: number) => NL_PAD + ((x - min) / span) * usable
  const place = (x: number) => (vertical ? NL_LENGTH - along(x) : along(x))
  const set = (x: number) => onChange?.({...scene, at: clamp(x, min, max)})

  // Labels: every mark when they fit, else every 5th or 10th (every 2nd on lines that do not count by ones), so they never run together.
  // A time number line (scene.clock): the marks are minutes after midnight, written as times of day.
  const clock = !!scene.clock, time = (x: number) => `${Math.floor(x / 60) % 12 || 12}:${String(x % 60).padStart(2, '0')}`
  const parts = Array.from({length: n + 1}, (_, k) => (clock ? {whole: time(min + k * step)} : nlParts(min + k * step, den, show)))
  // A second line with its own cut (equivalent fractions) is marked only where its own pieces fall, and labelled in those pieces.
  const own = !!second?.own, ownAt = (k: number) => { const num = k * (second!.max - second!.min); return num % n === 0 ? second!.min + num / n : null }
  const secParts = second ? Array.from({length: n + 1}, (_, k) => { if (own) { const v = ownAt(k); return v === null ? {whole: ''} : nlParts(v, second.den ?? 1, second.show ?? 'fraction') } const v = nlSecond(second, k, n); return nlParts(v.num, v.den, second.show ?? 'fraction', true) }) : []
  const fraction = parts.some(p => p.num), widest = Math.max(...parts.map(partsWidth), ...secParts.map(partsWidth)), gap = usable / n
  const fits = (e: number) => (vertical ? gap * e >= (fraction ? 46 : 20) : gap * e >= widest * 14 * 0.62 + 10)
  const every = (clock ? [1, 3, 6, 12] : step === 1 && den === 1 ? [1, 5, 10] : [1, 2, 5, 10]).find(fits) ?? (clock ? 12 : 10)
  // Labels of six characters or more (10,740) get a little more room each, so neighbours never touch.
  const fontSize = Math.round(clamp(vertical ? (gap * every) / 1.3 : (gap * every) / (widest * (widest >= 6 ? 0.7 : 0.62) + 0.5), 13, 22))
  const labelled = (k: number) => labels === 'all' ? (k % every === 0 || (k === n && fits(n % every || every))) : labels === 'ends' ? k === 0 || k === n : false

  const pick = (e: MouseEvent<SVGSVGElement>) => {
    const m = ref.current?.getScreenCTM()
    if (!onChange || !m) return
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
    const d = vertical ? NL_LENGTH - p.y : p.x
    set(min + clamp(Math.round(((d - NL_PAD) / usable) * (span / step)), 0, n) * step)
  }
  const key = (e: KeyboardEvent<SVGSVGElement>) => {
    if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); set(e.key === 'Home' ? min : last); return }
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0
    if (!dir) return
    e.preventDefault()
    if (at === null) { set(min); return }
    // The next tick in that direction (a marker between ticks snaps onto one).
    const k = (at - min) / step, next = min + clamp(dir > 0 ? Math.floor(k) + 1 : Math.ceil(k) - 1, 0, n) * step
    set(dir > 0 ? Math.max(at, next) : Math.min(at, next))
  }

  const lineAt = vertical ? 64 : second ? 92 : 80, labelDrop = fraction ? 46 : 34, line2 = lineAt + labelDrop + (fraction ? 66 : 58)
  const across = vertical ? NL_ACROSS_V : (second ? line2 : lineAt) + labelDrop + (fraction || secParts.some(p => p.num) ? 28 : labels === 'typed' ? 32 : 16)
  const name = (x: number) => (clock ? time(x) : nlString(x, den, show))
  const ticks = Array.from({length: n + 1}, (_, k) => {
    const x = min + k * step, p = place(x), major = labelled(k) || labels !== 'all', len = major ? 16 : 10
    return (
      <g key={k}>
        {vertical
          ? <line x1={lineAt - len} x2={lineAt + len} y1={p} y2={p} className={styles.nlTick} />
          : <line x1={p} x2={p} y1={lineAt - len} y2={lineAt + len} className={styles.nlTick} />}
        {labelled(k) && (vertical ? <NLText p={parts[k]} x={lineAt + 28} y={p} size={fontSize} start /> : <NLText p={parts[k]} x={p} y={lineAt + labelDrop} size={fontSize} />)}
        {second && (!own || ownAt(k) !== null) && <line x1={p} x2={p} y1={line2 - (own ? 16 : len)} y2={line2 + (own ? 16 : len)} className={styles.nlTick} />}
        {second && (own ? ownAt(k) !== null : labelled(k)) && <NLText p={secParts[k]} x={p} y={line2 + labelDrop} size={fontSize} />}
      </g>
    )
  })
  const lo = 10, hi = NL_LENGTH - 10, k0 = at === null ? -1 : Math.round((at - min) / step)
  // A trail draws each jump the marker has made as an arc with its size (+10, −100), so skip counting from any number can be seen.
  const trail = !vertical && !second ? (scene.trail ?? []).filter(x => x >= min && x <= max) : []
  const hops = trail.slice(1).map((b, i) => {
    const a = trail[i], x1 = place(a), x2 = place(b), mid = (x1 + x2) / 2, d = (b - a) / den
    return (
      <g key={i}>
        <path d={`M${x1},${lineAt - 12} Q${mid},${lineAt - 66} ${x2},${lineAt - 12}`} className={styles.nlHop} />
        <text x={mid} y={lineAt - 46} textAnchor="middle" fontSize={15} className={styles.nlHopText}>{d > 0 ? '+' : '−'}{den > 1 && show === 'fraction' ? nlString(Math.abs(b - a), den, show) : Math.abs(d).toLocaleString('en-US')}{clock && Math.abs(d) >= 15 ? ' min' : ''}</text>
      </g>
    )
  })
  const rail = (y: number) => (
    <>
      <line x1={lo + 8} x2={hi - 8} y1={y} y2={y} className={styles.nlLine} />
      <polygon points={`${lo},${y} ${lo + 14},${y - 8} ${lo + 14},${y + 8}`} className={styles.nlArrow} />
      <polygon points={`${hi},${y} ${hi - 14},${y - 8} ${hi - 14},${y + 8}`} className={styles.nlArrow} />
    </>
  )
  const reads = at === null ? 'No marker yet' : `Marker on ${name(at)}${second && !own && k0 >= 0 ? ` ${scene.unit ?? ''}, ${nlString(nlSecond(second, k0, n).num, nlSecond(second, k0, n).den, second.show ?? 'fraction', true)} ${second.unit ?? ''}`.trimEnd() : ''}`
  const live = onChange
    ? {role: 'slider', tabIndex: 0, onClick: pick, onKeyDown: key, 'aria-label': `Number line from ${name(min)} to ${name(max)}`, 'aria-orientation': vertical ? 'vertical' as const : 'horizontal' as const,
      'aria-valuemin': min, 'aria-valuemax': max, 'aria-valuenow': at ?? min, 'aria-valuetext': reads}
    : {'aria-hidden': true}
  // A student-built line: start, end and pieces are theirs to set (positions count pieces, so the marker is cleared when the cut changes).
  const from = min / den, to = max / den, whole = Number.isInteger(from) && Number.isInteger(to)
  // The labels a student wrote on the two ends stay with the ends when the cut changes; the ones between are cleared (those marks moved).
  const ends = (pieces: number) => { const t: Record<string, string> = {}; if (scene.typed?.[0]) t[0] = scene.typed[0]; if (scene.typed?.[n]) t[pieces] = scene.typed[n]; return Object.keys(t).length ? {typed: t} : {typed: undefined} }
  const rebuild = (a: number, b: number, pieces: number) => onChange?.({...scene, ...nlBuilt(a, b, pieces), orient: scene.orient, ...ends(Math.max(1, Math.min(20, pieces))), ...(scene.labels ? {labels: scene.labels} : {}), ...(scene.show ? {show: scene.show} : {}), ...(scene.second ? {second: scene.second} : {}), ...(scene.unit ? {unit: scene.unit} : {})})
  const stepper = (label: string, value: number, lo2: number, hi2: number, on: (v: number) => void) => (
    <span className={styles.nlStep}><b>{label}</b>
      <button type="button" className={cx(styles.btn, styles.soft)} aria-label={`${label}: one fewer`} disabled={value <= lo2} onClick={() => on(value - 1)}>−</button>
      <output aria-live="polite">{value}</output>
      <button type="button" className={cx(styles.btn, styles.soft)} aria-label={`${label}: one more`} disabled={value >= hi2} onClick={() => on(value + 1)}>+</button></span>
  )
  return (
    <>
      <div className={cx(styles.tray, styles.nlWrap)}>
        <svg ref={ref} className={cx(styles.nl, vertical ? styles.nlV : styles.nlH)} data-live={!!onChange} viewBox={vertical ? `0 0 ${across} ${NL_LENGTH}` : `0 0 ${NL_LENGTH} ${across}`} {...live}>
          <rect x={0} y={0} width={vertical ? across : NL_LENGTH} height={vertical ? NL_LENGTH : across} fill="transparent" />
          {vertical ? (
            <>
              <line x1={lineAt} x2={lineAt} y1={lo + 8} y2={hi - 8} className={styles.nlLine} />
              <polygon points={`${lineAt},${lo} ${lineAt - 8},${lo + 14} ${lineAt + 8},${lo + 14}`} className={styles.nlArrow} />
              <polygon points={`${lineAt},${hi} ${lineAt - 8},${hi - 14} ${lineAt + 8},${hi - 14}`} className={styles.nlArrow} />
            </>
          ) : rail(lineAt)}
          {second && rail(line2)}
          {second && scene.unit && <text x={lo} y={lineAt - 30} fontSize={15} className={styles.nlUnit}>{scene.unit}</text>}
          {second?.unit && <text x={lo} y={line2 - 24} fontSize={15} className={styles.nlUnit}>{second.unit}</text>}
          {ticks}
          {hops}
          {second && own && second.at !== undefined && <circle cx={place(min + ((second.at - second.min) / Math.max(1, second.max - second.min)) * span)} cy={line2} r={10} className={styles.nlFixed} />}
          {at !== null && (
            <g className={styles.marker} style={{transform: vertical ? `translate(0px, ${place(at)}px)` : `translate(${place(at)}px, 0px)`}}>
              {second && <line x1={0} x2={0} y1={lineAt} y2={line2} className={styles.nlGuide} />}
              {vertical
                ? <polygon points={`${lineAt - 48},-14 ${lineAt - 48},14 ${lineAt - 18},0`} className={styles.nlPointer} />
                : <polygon points={`-14,${lineAt - 48} 14,${lineAt - 48} 0,${lineAt - 18}`} className={styles.nlPointer} />}
              <circle cx={vertical ? lineAt : 0} cy={vertical ? 0 : lineAt} r={8} className={styles.nlDot} />
              {second && !own && <circle cx={0} cy={line2} r={8} className={styles.nlDot} />}
              {/* When its mark has no label of its own, the marker carries its number (hands-on only, so a read-the-line question never gives the answer). */}
              {onChange && labels === 'all' && k0 >= 0 && !labelled(k0) && (vertical
                ? <NLText p={nlParts(at, den, show)} x={lineAt - 56 - partsWidth(nlParts(at, den, show)) * 10} y={0} size={17} start tone="mark" />
                : <NLText p={nlParts(at, den, show)} x={0} y={lineAt - 62} size={17} tone="mark" />)}
            </g>
          )}
        </svg>
        {typing && !vertical && Array.from({length: n + 1}, (_, k) => {
          // The box shows what was typed while it is being typed; once the student leaves it, a fraction is drawn stacked.
          const value = scene.typed?.[k] ?? '', shown = nlTypedParts(value)
          return (
            <span key={k} className={styles.nlTypeSlot} style={{left: `${(along(min + k * step) / NL_LENGTH) * 100}%`, top: `${((lineAt + labelDrop) / across) * 100}%`}}>
              <input className={styles.nlType} value={value} maxLength={8} inputMode="text" aria-label={`Label for mark ${k + 1} of ${n + 1}`}
                onChange={e => onChange?.({...scene, typed: {...scene.typed, [k]: e.target.value}})} onClick={e => e.stopPropagation()} />
              {shown.num && <span className={styles.nlTypeShow} aria-hidden="true"><Stacked p={shown} /></span>}
            </span>
          )
        })}
        {labels === 'typed' && !typing && !vertical && Array.from({length: n + 1}, (_, k) => scene.typed?.[k] ? <span key={k} className={styles.nlTyped} style={{left: `${(along(min + k * step) / NL_LENGTH) * 100}%`, top: `${((lineAt + labelDrop) / across) * 100}%`}}><Stacked p={nlTypedParts(scene.typed[k])} /></span> : null)}
      </div>
      {onChange && scene.build && whole && (
        <div className={styles.controls}>
          {stepper('Starts at', from, 0, to - 1, v => rebuild(v, to, n))}
          {stepper('Ends at', to, from + 1, 100, v => rebuild(from, v, n))}
          {stepper('Pieces', n, 1, 20, v => rebuild(from, to, v))}
          <span className={styles.nlStep}><b>Labels</b>
            {([['all', 'Numbers'], ['typed', 'I’ll write them'], ['none', 'None']] as const).map(([k, t]) => <button key={k} type="button" className={cx(styles.btn, styles.soft)} aria-pressed={labels === k} onClick={() => onChange({...scene, labels: k})}>{t}</button>)}
            {labels === 'all' && den > 1 && <button type="button" className={cx(styles.btn, styles.soft)} aria-pressed={show === 'decimal'} onClick={() => onChange({...scene, show: show === 'decimal' ? 'fraction' : 'decimal'})}>{show === 'decimal' ? 'As decimals' : 'As fractions'}</button>}
          </span>
        </div>
      )}
    </>
  )
}

const HB_COLORS = ['Teal', 'Gold', 'Pink'] as const
function HundredsBoard({scene, onChange}: Props<'HB'>) {
  const max = scene.max === 120 ? 120 : 100
  const [color, setColor] = useState<1 | 2 | 3>(1)
  const marked = new Set(scene.marked), hidden = new Set(scene.hidden), full = scene.marked.length >= MAX_MARKED
  const colorOf = (k: number): 0 | 1 | 2 | 3 => (marked.has(k) ? scene.tint?.[k] ?? 1 : 0)
  const out = (list: number[], tint: Record<string, 2 | 3>) => onChange?.({tool: 'HB', max, marked: list, hidden: [...scene.hidden], ...(Object.keys(tint).length ? {tint} : {})})
  /** Tap with a color: a square in that color loses its mark; any other square takes that color. */
  const toggle = (k: number) => {
    if (!onChange) return
    const tint = {...scene.tint}; delete tint[k]
    if (colorOf(k) === color) { out(scene.marked.filter(m => m !== k), tint); return }
    if (!marked.has(k) && full) return
    if (color !== 1) tint[k] = color
    out(marked.has(k) ? [...scene.marked] : [...scene.marked, k], tint)
  }
  return (
    <>
      {onChange && (
        <div className={styles.hbColors} role="radiogroup" aria-label="Highlight color">
          <span>Color</span>
          {([1, 2, 3] as const).map(c => <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={`${HB_COLORS[c - 1]} highlight`} className={styles.hbColor} data-color={c} onClick={() => setColor(c)} />)}
        </div>
      )}
      <div className={styles.tray}>
        <div className={styles.board}>
          {Array.from({length: max}, (_, i) => {
            const k = i + 1, isHidden = hidden.has(k), c = colorOf(k)
            const face = isHidden ? <span aria-hidden="true">?</span> : k
            return onChange
              ? <button key={k} type="button" className={styles.sq} data-marked={c > 0} data-color={c || undefined} data-hidden={isHidden} aria-pressed={c > 0}
                  aria-label={`${isHidden ? `Hidden square, row ${Math.ceil(k / 10)}, column ${((k - 1) % 10) + 1}` : `Square ${k}`}${c ? `, ${HB_COLORS[c - 1].toLowerCase()}` : ''}`} onClick={() => toggle(k)}>{face}</button>
              : <span key={k} className={styles.sq} data-marked={c > 0} data-color={c || undefined} data-hidden={isHidden}>{face}</span>
          })}
        </div>
      </div>
      {onChange && (
        <div className={styles.controls}>
          {full && <p className={styles.note}>You can mark up to {MAX_MARKED} squares. Tap a marked square to take its mark off.</p>}
          <button type="button" className={cx(styles.btn, styles.soft)} disabled={scene.marked.length === 0} onClick={() => out([], {})}>Clear</button>
        </div>
      )}
    </>
  )
}

/** A piece's own label: 1 over how many pieces make the whole. */
function UnitLabel({den}: {den: number}) { return <span className={styles.fbUnit} aria-hidden="true">{den === 1 ? '1' : <><span>1</span><span>{den}</span></>}</span> }
/**
 * Fraction bars (plan agreed with Kennady, November 30, 2026). Each bar is one whole, cut into equal pieces; each piece on it is one
 * unit fraction and says so. Tap an empty space to put a piece down, or the last piece to pick it up. What else a student can do depends
 * on the lesson (scene.can): cut the whole into pieces, use a second color for a second addend, split the pieces into two parts, cross
 * pieces or wholes out to take them away, trade a full bar for 1 whole, and cut a whole back into pieces when more pieces are needed.
 * A second bar above (scene.ref) is for comparing: the same whole cut another way, or a whole of another size.
 */
function FractionBars({scene, onChange}: Props<'FB'>) {
  const den = scene.den, wholes = clamp(scene.wholes, 1, FB_MAX.wholes), fill = scene.fill.slice(0, wholes * den)
  const joined = clamp(scene.joined ?? 0, 0, Math.floor(fill.length / den)), out = clamp(scene.out ?? 0, 0, fill.length - joined * den), outW = clamp(scene.outW ?? 0, 0, joined)
  const can = new Set(scene.can ?? []), [second, setSecond] = useState(() => (scene.can ?? []).includes('color') && scene.fill.length > 0)
  const go = (act: Parameters<typeof fbMove>[1], value = 1) => onChange?.(fbMove(scene, act, value))
  const names = pieceName(den), one = pieceName(den, 1), loose = fill.length - joined * den, full = den > 1 && fill.length - out >= (joined + 1) * den
  const tight = den > 8 || (wholes > 1 && den > 5), width = (size?: number) => ({width: `calc(var(--fb-w) * ${(size ?? 100) / 100})`})
  const recut = (d: number) => { if (!onChange || d === den) return; if (fill.length && d % den === 0) { go('cut', d); return } onChange({tool: 'FB', den: d, wholes, fill: [], ...(scene.size ? {size: scene.size} : {}), ...(scene.ref ? {ref: scene.ref} : {}), ...(scene.can ? {can: scene.can} : {}), ...(scene.plain ? {plain: true} : {}), ...(scene.tap ? {tap: true} : {})}) }
  // Fractions on bars of their own (unlike denominators): each can be cut into smaller pieces, and once the pieces match they go together.
  const rows = scene.rows ?? [], canRecut = can.has('recut') && !!onChange, together = rows.length > 0 && !scene.bare && !scene.base && fill.length > 0
  const [note, setNote] = useState(''), cutsFor = (d: number) => FB_DENS.filter(x => x > 1 && x % d === 0)
  const many = wholes > 1 || rows.some(r => r.n > r.den)
  const rowBar = (r: FBRow, i: number) => {
    const c = rowCut(r), n = rowPieces(r), whole = Math.floor(n / c), rest = n % c, color = scene.base !== undefined ? 2 : i % 2 + 1, thin = c > 8 || (many && c > 5)
    return (
      <div key={i} className={styles.fbRow} data-moved={together || undefined}>
        {scene.base !== undefined && <span className={styles.fbCap}>Take away</span>}
        <div className={styles.fbRowBars}>
          {Array.from({length: whole}, (_, k) => <div key={k} className={styles.fbBar} style={width(scene.size)} data-whole="true" data-color={color}><span>1</span></div>)}
          {(rest > 0 || whole === 0) && <div className={styles.fbBar} style={width(scene.size)}>{Array.from({length: c}, (_, k) => <span key={k} className={styles.fbPiece} data-color={k < rest ? color : undefined}>{k < rest && !thin && !scene.plain && <UnitLabel den={c} />}</span>)}</div>}
        </div>
        {canRecut && !together && (
          <div className={styles.fbCut} role="group" aria-label={`Cut fraction bar ${i + 1} into smaller pieces`}>
            <span>Cut into</span>
            {cutsFor(r.den).map(d => <button key={d} type="button" className={cx(styles.btn, styles.soft)} aria-pressed={c === d} onClick={() => { setNote(''); go('cut', (i + 1) * 100 + d) }}>{pieceName(d)}</button>)}
          </div>
        )}
      </div>
    )
  }
  const join = () => { if (rows.some(r => rowCut(r) !== rowCut(rows[0]))) setNote('The pieces are not the same size yet. Cut the bars until the pieces match.'); else { setNote(''); go('join') } }
  const tap = (s: number) => {
    if (can.has('given') && !can.has('split')) return
    // Tap to shade (Hippo Know Hows): a tap shades up to that piece; a tap on a shaded piece clears the ones after it, or itself when it is the last.
    if (s >= fill.length) { if (!out) go(second && can.has('color') ? 'flip' : 'add', scene.tap ? s - fill.length + 1 : 1); return }
    if (can.has('split')) go('mark', s + 1 >= fill.length ? fill.length : s + 1)
    else if (scene.tap && !out && s >= joined * den) go('take', Math.max(1, fill.length - 1 - s))
    else if (s === fill.length - 1 && !out && s >= joined * den) go('take')
  }
  if (scene.cover) return <div className={styles.fbCover}>The bars are covered. Picture them in your head.</div>
  // A fraction wall: the same whole on every row, cut its own way. Tap a piece to shade up to it; tap the last shaded piece to step back.
  if (scene.wall) return (
    <div className={styles.fbWall}>
      {scene.wall.map(r => (
        <div key={r.den} className={styles.fbBar} data-wall="true" data-lock={r.lock || undefined}>
          {r.den === 1
            ? <span className={styles.fbPiece} data-one="true">1</span>
            : Array.from({length: r.den}, (_, i) => {
                const on = i < r.n, inner = r.den <= 8 ? <UnitLabel den={r.den} /> : null
                return onChange && !r.lock
                  ? <button key={i} type="button" className={styles.fbPiece} data-color={on ? 1 : undefined} data-faint={!on || undefined} onClick={() => go('wall', r.den * 100 + i + 1)} aria-label={`${pieceName(r.den)} strip, piece ${i + 1} of ${r.den}: ${on ? 'shaded' : 'empty'}`}>{inner}</button>
                  : <span key={i} className={styles.fbPiece} data-color={on ? (r.lock ? 3 : 1) : undefined} data-faint={!on || undefined}>{inner}</span>
              })}
        </div>
      ))}
    </div>
  )
  return (
    <div className={styles.fb} data-many={many || undefined} data-tight={tight || undefined}>
      {rows.map(rowBar)}
      {rows.length > 0 && !scene.bare && !scene.base && onChange && (
        <div className={styles.controls}>
          {together ? <button type="button" className={cx(styles.btn, styles.soft)} onClick={() => go('apart')}>Take them apart</button> : <button type="button" className={styles.btn} onClick={join}>Put the pieces together</button>}
          {note && <span className={styles.fbNote} role="status">{note}</span>}
        </div>
      )}
      {scene.ref && (
        <div className={styles.fbBar} style={width(scene.ref.size)}>
          {Array.from({length: scene.ref.den}, (_, i) => <span key={i} className={styles.fbPiece} data-color={i < scene.ref!.n ? 3 : undefined}>{i < scene.ref!.n && (scene.ref!.den <= 8) && !scene.plain && <UnitLabel den={scene.ref!.den} />}</span>)}
        </div>
      )}
      {rows.length > 0 && scene.base !== undefined && <span className={styles.fbCap}>Start with</span>}
      {!scene.bare && <div className={styles.fbBars} data-empty={(rows.length > 0 && !scene.base && fill.length === 0) || undefined} style={{gridTemplateColumns: `repeat(${wholes > 2 ? 2 : wholes}, auto)`}}>
        {Array.from({length: wholes}, (_, b) => b < joined
          ? <div key={b} className={styles.fbBar} style={width(scene.size)} data-whole="true" data-out={b < outW || undefined} data-color={fill[b * den]}><span>1</span></div>
          : (
            <div key={b} className={styles.fbBar} style={width(scene.size)}>
              {Array.from({length: den}, (_, i) => {
                const s = b * den + i, on = s < fill.length, crossed = on && s >= fill.length - out
                const inner = on && !tight && !scene.plain ? <UnitLabel den={den} /> : null
                return onChange
                  ? <button key={s} type="button" className={styles.fbPiece} data-color={on ? fill[s] : undefined} data-out={crossed || undefined} onClick={() => tap(s)}
                      aria-label={`${wholes > 1 ? `Bar ${b + 1}, ` : ''}piece ${i + 1} of ${den}: ${on ? `${crossed ? 'crossed out' : fill[s] === 2 ? 'second color' : 'shaded'}` : 'empty'}`}>{inner}</button>
                  : <span key={s} className={styles.fbPiece} data-color={on ? fill[s] : undefined} data-out={crossed || undefined}>{inner}</span>
              })}
            </div>
          ))}
      </div>}
      {onChange && !scene.bare && (
        <div className={styles.fbControls}>
          {canRecut && scene.base !== undefined && (
            <div className={styles.fbCut} role="group" aria-label="Cut the bars into smaller pieces">
              <span>Cut into</span>
              {cutsFor(scene.base).map(d => <button key={d} type="button" className={cx(styles.btn, styles.soft)} aria-pressed={den === d} onClick={() => go('cut', 900 + d)}>{pieceName(d)}</button>)}
            </div>
          )}
          {can.has('cut') && (
            <div className={styles.fbCut} role="group" aria-label="Cut each whole into equal pieces">
              <span>Cut into</span>
              {FB_DENS.filter(d => d > 1).map(d => <button key={d} type="button" className={cx(styles.btn, styles.soft)} aria-pressed={den === d} onClick={() => recut(d)}>{d}</button>)}
            </div>
          )}
          {!can.has('given') && <div className={styles.controls}>
            {can.has('color') && (
              <div className={styles.hbColors} role="radiogroup" aria-label="Piece color">
                <span>Color</span>
                <button type="button" role="radio" aria-checked={!second} aria-label="First color" className={styles.fbSwatch} data-color={1} onClick={() => setSecond(false)} />
                <button type="button" role="radio" aria-checked={second} aria-label="Second color" className={styles.fbSwatch} data-color={2} onClick={() => setSecond(true)} />
              </div>
            )}
            {/* Kennady, December 1, 2026: "We don't need the +1/6 and -1/6. It's intuitive to click on the fraction bar to color it in". */}
            {!scene.tap && <><button type="button" className={styles.btn} disabled={fill.length >= wholes * den || out > 0} onClick={() => go(second && can.has('color') ? 'flip' : 'add')}>+ 1 {one}</button>
            <button type="button" className={cx(styles.btn, styles.soft)} disabled={loose <= 0 || out > 0} onClick={() => go('take')}>− 1 {one}</button></>}
          </div>}
          {can.has('take') && (
            <div className={styles.controls}>
              <button type="button" className={styles.btn} disabled={out >= loose} onClick={() => go('remove')}>Cross out 1 {one}</button>
              <button type="button" className={cx(styles.btn, styles.soft)} disabled={out === 0} onClick={() => go('unremove')}>Put 1 {one} back</button>
              {joined > 0 && <>
                <button type="button" className={styles.btn} disabled={outW >= joined} onClick={() => go('drop')}>Cross out 1 whole</button>
                <button type="button" className={cx(styles.btn, styles.soft)} disabled={outW === 0} onClick={() => go('undrop')}>Put 1 whole back</button>
              </>}
            </div>
          )}
          {can.has('trade') && den > 1 && (
            <div className={styles.controls}>
              {!(can.has('take') && can.has('given')) && <button type="button" className={styles.btn} disabled={!full} onClick={() => go('trade')}>Trade {den} {names} for 1 whole</button>}
              <button type="button" className={cx(styles.btn, styles.soft)} disabled={joined <= outW} onClick={() => go('cut', 0)}>Cut 1 whole into {names}</button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** One square of a fraction square: its equal parts as shapes, shaded or not, with an optional grid of small squares laid over it. */
function Square({den, way, fill, dots, first, uneven, onTap, label}: {den: number; way: FSWay; fill: number[]; dots?: number; first?: boolean; uneven?: boolean; onTap?: (i: number) => void; label: string}) {
  const pts = (p: Array<[number, number]>) => p.map(([x, y]) => `${x * 100},${y * 100}`).join(' ')
  return (
    <svg className={styles.fsSquare} viewBox="-2 -2 104 104" role={onTap ? 'group' : undefined} aria-label={onTap ? label : undefined} aria-hidden={onTap ? undefined : true}>
      {fsParts(den, way, uneven).map((p, i) => {
        const on = fill.includes(i)
        return onTap
          ? <polygon key={i} points={pts(p)} className={styles.fsPart} data-on={on || undefined} data-tap="true" role="button" tabIndex={0} aria-label={`Part ${i + 1} of ${den}: ${on ? 'shaded' : 'empty'}`}
              onClick={() => onTap(i)} onKeyDown={(e: KeyboardEvent<SVGPolygonElement>) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(i) } }} />
          : <polygon key={i} points={pts(p)} className={styles.fsPart} data-on={on || undefined} data-first={first || undefined} />
      })}
      {dots ? Array.from({length: dots - 1}, (_, k) => (k + 1) * 100 / dots).flatMap(v => [<line key={`v${v}`} x1={v} y1={0} x2={v} y2={100} className={styles.fsDot} />, <line key={`h${v}`} x1={0} y1={v} x2={100} y2={v} className={styles.fsDot} />]) : null}
      <rect x={0} y={0} width={100} height={100} className={styles.fsEdge} />
    </svg>
  )
}
/**
 * Fraction squares (Kennady, December 1, 2026: "a same size whole could be split differently, but a third is a third"). One square is one
 * whole. The student chooses how many equal parts and which way they are cut (scene.can has split), and taps a part to shade it. A first
 * square beside it (scene.ref) is the same whole split its own way, for seeing that equal parts need not look the same.
 */
function FractionSquares({scene, onChange}: Props<'FS'>) {
  const can = new Set(scene.can ?? []), live = !!onChange && !can.has('given'), ways = fsWays(scene.den)
  const go = (act: Parameters<typeof fsMove>[1], value = 0) => onChange?.(fsMove(scene, act, value))
  // The area model: the square is cut side by side and then the other way. Parts shaded once are light; parts shaded twice are the answer.
  if (scene.cross || can.has('cross')) {
    const cols = scene.den, rows = scene.cross?.den ?? 1, taken = scene.cross?.n ?? 0, shaded = new Set(scene.fill)
    return (
      <div className={styles.fs}>
        <svg className={styles.fsSquare} viewBox="-2 -2 104 104" role={onChange ? 'group' : undefined} aria-label={onChange ? 'The square, cut both ways' : undefined} aria-hidden={onChange ? undefined : true}>
          {Array.from({length: rows}, (_, r) => Array.from({length: cols}, (_, c) => {
            const on = shaded.has(c), twice = on && r < taken, box = {x: c * 100 / cols, y: r * 100 / rows, width: 100 / cols, height: 100 / rows}
            return onChange && scene.cross
              ? <rect key={`${r}-${c}`} {...box} className={styles.fsPart} data-on={on || undefined} data-twice={twice || undefined} data-tap="true" role="button" tabIndex={c === 0 ? 0 : -1} aria-label={`Row ${r + 1} of ${rows}${r < taken ? ', taken' : ''}`}
                  onClick={() => go('row', r)} onKeyDown={(e: KeyboardEvent<SVGRectElement>) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go('row', r) } }} />
              : <rect key={`${r}-${c}`} {...box} className={styles.fsPart} data-on={on || undefined} data-twice={twice || undefined} />
          }))}
          <rect x={0} y={0} width={100} height={100} className={styles.fsEdge} />
        </svg>
        {onChange && can.has('cross') && (
          <div className={styles.fbCut} role="group" aria-label="Cut the square the other way">
            <span>Cut the other way into</span>
            {fsCrossCuts(cols).map(d => <button key={d} type="button" className={cx(styles.btn, styles.soft)} aria-pressed={rows === d && !!scene.cross} onClick={() => go('trade', d)}>{d}</button>)}
          </div>
        )}
        {onChange && scene.cross && <span className={styles.fbNote}>Tap a row to take it. The darkest parts are shaded twice.</span>}
      </div>
    )
  }
  return (
    <div className={styles.fs}>
      <div className={styles.fsRow}>
        {scene.ref && <figure className={styles.fsFig}><Square den={scene.ref.den} way={scene.ref.way} fill={scene.ref.fill} dots={scene.dots} uneven={scene.ref.uneven} first label="The first square" /><figcaption>First square</figcaption></figure>}
        <figure className={styles.fsFig}><Square den={scene.den} way={scene.way} fill={scene.fill} dots={scene.dots} uneven={scene.uneven} onTap={live ? i => go('toggle', i) : undefined} label={scene.ref ? 'The second square' : 'The square'} />{scene.ref && <figcaption>Second square</figcaption>}</figure>
      </div>
      {onChange && can.has('split') && (
        <div className={styles.fbControls}>
          <div className={styles.fbCut} role="group" aria-label="Split the square into equal parts">
            <span>Split into</span>
            {[2, 3, 4, 6, 8].map(d => <button key={d} type="button" className={cx(styles.btn, styles.soft)} aria-pressed={scene.den === d} onClick={() => go('cut', FS_WAYS.indexOf(fsWays(d).includes(scene.way) ? scene.way : 'cols') * 100 + d)}>{d}</button>)}
          </div>
          {scene.den > 1 && (
            <div className={styles.fbCut} role="group" aria-label="Which way the parts are cut">
              <span>Cut</span>
              {ways.map(w => <button key={w} type="button" className={cx(styles.btn, styles.soft)} aria-pressed={scene.way === w} onClick={() => onChange({...scene, way: w})}>{FS_WAY_NAMES[w]}</button>)}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** One fraction circle: a whole cut into equal pieces from the top, clockwise. `fill` is the color of each piece (0 is empty). */
function Circle({den, fill, first, big, uneven, onTap, label}: {den: number; fill: number[]; first?: boolean; big: boolean; uneven?: boolean; onTap?: (i: number) => void; label: string}) {
  // Pieces that are not equal (a non-example) are cut at uneven angles; such a circle never carries labels.
  const cuts = uneven && den > 1 ? unevenCuts(den) : null
  const R = 46, at = (k: number): [number, number] => { const a = (cuts ? cuts[k] : k / den) * Math.PI * 2 - Math.PI / 2; return [50 + R * Math.cos(a), 50 + R * Math.sin(a)] }
  const wedge = (i: number) => { const [x0, y0] = at(i), [x1, y1] = at(i + 1); return `M50,50 L${x0},${y0} A${R},${R} 0 ${(cuts ? cuts[i + 1] - cuts[i] : 1 / den) > 0.5 ? 1 : 0} 1 ${x1},${y1} Z` }
  const mid = (i: number): [number, number] => { const a = ((i + 0.5) / den) * Math.PI * 2 - Math.PI / 2, r = den === 2 ? R * 0.5 : R * 0.64; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)] }
  const tap = (i: number) => (onTap ? {role: 'button', tabIndex: 0, 'data-tap': 'true', 'aria-label': `Piece ${i + 1} of ${den}: ${fill[i] === 2 ? 'second color' : fill[i] ? 'shaded' : 'empty'}`, onClick: () => onTap(i),
    onKeyDown: (e: KeyboardEvent<SVGElement>) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(i) } }} : {})
  return (
    <svg className={styles.fcCircle} viewBox="0 0 100 100" role={onTap ? 'group' : undefined} aria-label={onTap ? label : undefined} aria-hidden={onTap ? undefined : true}>
      {den === 1
        ? <circle cx={50} cy={50} r={R} className={styles.fcPiece} data-color={fill[0] ? (first ? 3 : fill[0]) : undefined} {...tap(0)} />
        : Array.from({length: den}, (_, i) => <path key={i} d={wedge(i)} className={styles.fcPiece} data-color={fill[i] ? (first ? 3 : fill[i]) : undefined} {...tap(i)} />)}
      {big && !cuts && den > 1 && den <= 8 && Array.from({length: den}, (_, i) => { const [x, y] = mid(i); return fill[i] ? <g key={i} className={styles.fcUnit} aria-hidden="true"><text x={x} y={y - 1.2} textAnchor="middle">1</text><line x1={x - 3} x2={x + 3} y1={y + 0.2} y2={y + 0.2} /><text x={x} y={y + 6.6} textAnchor="middle">{den}</text></g> : null })}
      <circle cx={50} cy={50} r={R} className={styles.fcEdge} />
    </svg>
  )
}
/**
 * Fraction circles (Kennady, December 1, 2026: "Students should be able to click pieces to fill in the colors to compose fractions, find
 * equivalent fractions, compare"). Each circle is one whole. Tap any piece to shade it, tap it again to clear it. With a second color
 * (scene.can has color) the two addends, or the two parts of a fraction, can be told apart. A first circle beside it (scene.ref) is the
 * same whole cut another way: shade the same amount to find an equivalent fraction, or look at both to compare.
 */
function FractionCircles({scene, onChange}: Props<'FC'>) {
  const den = scene.den, wholes = clamp(scene.wholes, 1, 2), can = new Set(scene.can ?? []), live = !!onChange && !can.has('given')
  const [second, setSecond] = useState(() => (scene.can ?? []).includes('color') && fcPieces(scene) > 0)
  const color: 1 | 2 = second && can.has('color') ? 2 : 1, one = pieceName(den, 1), full = fcPieces(scene) >= wholes * den
  const recut = (d: number) => { if (onChange && d !== den) onChange(fcMove(scene, 'cut', d)) }
  return (
    <div className={styles.fc}>
      <div className={styles.fsRow}>
        {scene.ref && <figure className={styles.fsFig}><Circle den={scene.ref.den} fill={Array.from({length: scene.ref.den}, (_, i) => (i < scene.ref!.n ? 1 : 0))} first big={!scene.plain} uneven={scene.ref.uneven} label="The first circle" /><figcaption>First circle</figcaption></figure>}
        {Array.from({length: wholes}, (_, w) => (
          <figure key={w} className={styles.fsFig}>
            <Circle den={den} fill={scene.fill.slice(w * den, (w + 1) * den)} big={!scene.plain} uneven={scene.uneven} onTap={live ? i => onChange!(fcMove(scene, 'toggle', w * den + i, color)) : undefined} label={wholes > 1 ? `Circle ${w + 1}` : scene.ref ? 'The second circle' : 'The circle'} />
            {scene.ref && wholes === 1 && <figcaption>Second circle</figcaption>}
          </figure>
        ))}
      </div>
      {live && (
        <div className={styles.fbControls}>
          {can.has('cut') && (
            <div className={styles.fbCut} role="group" aria-label="Cut each circle into equal pieces">
              <span>Cut into</span>
              {FB_DENS.filter(d => d > 1).map(d => <button key={d} type="button" className={cx(styles.btn, styles.soft)} aria-pressed={den === d} onClick={() => recut(d)}>{d}</button>)}
            </div>
          )}
          <div className={styles.controls}>
            {can.has('color') && (
              <div className={styles.hbColors} role="radiogroup" aria-label="Piece color">
                <span>Color</span>
                <button type="button" role="radio" aria-checked={!second} aria-label="First color" className={styles.fbSwatch} data-color={1} onClick={() => setSecond(false)} />
                <button type="button" role="radio" aria-checked={second} aria-label="Second color" className={styles.fbSwatch} data-color={2} onClick={() => setSecond(true)} />
              </div>
            )}
            {!scene.tap && <><button type="button" className={styles.btn} disabled={full} onClick={() => onChange!(fcMove(scene, color === 2 ? 'flip' : 'add', 1))}>+ 1 {one}</button>
            <button type="button" className={cx(styles.btn, styles.soft)} disabled={fcPieces(scene) === 0} onClick={() => onChange!(fcMove(scene, 'remove', 1))}>− 1 {one}</button></>}
          </div>
        </div>
      )}
    </div>
  )
}
