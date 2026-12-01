'use client'
/**
 * Hippo Basecamp graphic organizers (Kennady, December 1, 2026: "Finish building all the graphic organizers"): graph builder, arrays
 * and area models, place value tables, strip diagrams, part-part-whole charts, coordinate grids and input-output tables. The state of
 * each is an OrganizerScene from src/lib/khi-organizers.ts; this file only draws it. Without onChange an organizer is a picture; with
 * onChange it is hands-on, and every change hands back a new scene inside the limits validateOrganizer keeps.
 */
import {AR_MAX, CG_MAX, GR_EACH, GR_KINDS, GR_MAX, PPW_MAX, PVT_MAX, PVT_PLACES, SD_LOOKS, SD_MAX, ioAnswer, ioInputs, ioRule, organizerMove, organizerReads, sdTotal, type OrganizerScene, type SDLook} from '@/lib/khi-organizers'
import {useState, type KeyboardEvent} from 'react'
import styles from './khi-tools.module.css'

type Of<T extends OrganizerScene['tool']> = Extract<OrganizerScene, {tool: T}>
type Props<T extends OrganizerScene['tool']> = {scene: Of<T>; onChange?: (s: OrganizerScene) => void}
export const cx = (...c: Array<string | false | undefined>) => c.filter(Boolean).join(' ')
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(x)))
export const ORGANIZER_NAMES: Record<OrganizerScene['tool'], string> = {GR: 'Graph builder', AR: 'Arrays and area models', PVT: 'Place value table', SD: 'Strip diagram', PPW: 'Part-part-whole chart', CG: 'Coordinate grid', IO: 'Input-output table'}
/** Words for an organizer: the full form names the picture for screen readers; the short form is announced while it is being used. */
export const describeOrganizer = (scene: OrganizerScene, full: boolean): string => (full ? `${ORGANIZER_NAMES[scene.tool]}. ${organizerReads(scene)}` : organizerReads(scene))

export function OrganizerView({scene, onChange}: {scene: OrganizerScene; onChange?: (s: OrganizerScene) => void}) {
  switch (scene.tool) {
    case 'GR': return <GraphBuilder scene={scene} onChange={onChange} />
    case 'AR': return <ArrayModel scene={scene} onChange={onChange} />
    case 'PVT': return <PlaceTable scene={scene} onChange={onChange} />
    case 'SD': return <StripDiagram scene={scene} onChange={onChange} />
    case 'PPW': return <PartWhole scene={scene} onChange={onChange} />
    case 'CG': return <CoordGrid scene={scene} onChange={onChange} />
    case 'IO': return <InOut scene={scene} onChange={onChange} />
  }
}

/** A − value + stepper, the same one the number line builder uses. */
export function Stepper({label, value, lo, hi, on, by = 1, text}: {label: string; value: number; lo: number; hi: number; on: (v: number) => void; by?: number; text?: string}) {
  return (
    <span className={styles.nlStep}><b>{label}</b>
      <button type="button" className={cx(styles.btn, styles.soft)} aria-label={`${label}: fewer`} disabled={value <= lo} onClick={() => on(Math.max(lo, value - by))}>−</button>
      <output aria-live="polite">{text ?? value}</output>
      <button type="button" className={cx(styles.btn, styles.soft)} aria-label={`${label}: more`} disabled={value >= hi} onClick={() => on(Math.min(hi, value + by))}>+</button>
    </span>
  )
}
/** A row of choices, one pressed. */
export function Chips<T extends string | number>({label, value, options, on}: {label: string; value: T | undefined; options: Array<[T, string]>; on: (v: T) => void}) {
  return (
    <div className={styles.fbCut} role="group" aria-label={label}>
      <span>{label}</span>
      {options.map(([v, text]) => <button key={String(v)} type="button" className={cx(styles.btn, styles.soft)} aria-pressed={value === v} onClick={() => on(v)}>{text}</button>)}
    </div>
  )
}

const GR_NAMES = {bar: 'Bar graph', picture: 'Picture graph', dot: 'Dot plot', table: 'Frequency table'} as const
/** Tally marks for a count: bundles of five (four lines and one across) and the lines left over. */
function Tally({n}: {n: number}) {
  const fives = Math.floor(n / 5), rest = n % 5, group = (k: number, lines: number, cross: boolean) => (
    <svg key={k} className={styles.grTally} viewBox="0 0 30 24" width="30" height="24" aria-hidden="true">
      {Array.from({length: lines}, (_, i) => <line key={i} x1={4 + i * 6} y1="3" x2={4 + i * 6} y2="21" />)}
      {cross && <line x1="1" y1="19" x2="27" y2="5" />}
    </svg>)
  return <span className={styles.grTallies}>{Array.from({length: fives}, (_, k) => group(k, 4, true))}{rest > 0 && group(fives, rest, false)}</span>
}
/**
 * Graph builder: a bar graph, a picture graph, a dot plot or a frequency table of the same counts. In a lesson problem (scene.lesson) a
 * bar, dot or picture is set by tapping the graph itself, and the set-up choices are hidden; with scene.pick a tap chooses a category.
 */
function GraphBuilder({scene, onChange}: Props<'GR'>) {
  const {kind, cats, vals, each} = scene, top = GR_MAX.marks * each, sel = new Set(scene.sel ?? [])
  const lesson = !!scene.lesson && !!onChange, pick = !!scene.pick && !!onChange
  const set = (x: Partial<Of<'GR'>>) => onChange?.({...scene, ...x})
  const bump = (i: number, d: number) => set({vals: vals.map((v, k) => (k === i ? clamp(v + d * each, 0, top) : v))})
  // A tap on the graph: the mark tapped becomes the top one; tapping the top mark takes it off.
  const tapTo = (i: number, marks: number) => set({vals: vals.map((v, k) => (k === i ? (v === marks * each ? (marks - 1) * each : marks * each) : v))})
  const choose = (i: number) => { const next = sel.has(i) ? [...sel].filter(k => k !== i) : [...sel, i].sort((a, b) => a - b), {sel: _s, ...flat} = scene; void _s; onChange?.(next.length ? {...flat, sel: next} : flat) }
  // Changing what one mark stands for keeps the picture: the same number of marks, counted the new way.
  const toEach = (e: number) => set({each: e, vals: vals.map(v => clamp(Math.round(v / each) * e, 0, GR_MAX.marks * e))})
  const toKind = (k: typeof GR_KINDS[number]) => (k === 'dot' ? set({kind: k, each: 1, vals: vals.map(v => clamp(Math.round(v / each), 0, GR_MAX.marks))}) : set({kind: k}))
  // The squares a lesson taps to set a category's marks, top mark first.
  const slots = (i: number, c: string) => <div className={styles.grTaps}>{Array.from({length: GR_MAX.marks}, (_, k) => { const m = GR_MAX.marks - k; return <button key={m} type="button" aria-label={`${c}: ${m * each}`} aria-pressed={vals[i] >= m * each} onClick={() => tapTo(i, m)} /> })}</div>
  const label = (i: number, c: string) => (pick
    ? <button type="button" className={styles.grLabel} data-pick="true" aria-pressed={sel.has(i)} onClick={() => choose(i)}>{c}</button>
    : <span className={styles.grLabel} data-on={sel.has(i) || undefined}>{c}</span>)
  return (
    <div className={styles.gr}>
      {scene.title && <b className={styles.grTitle}>{scene.title}</b>}
      {kind === 'bar' && (
        <div className={styles.grBars}>
          <div className={styles.grAxis} aria-hidden="true">{Array.from({length: GR_MAX.marks + 1}, (_, k) => <span key={k}>{(GR_MAX.marks - k) * each}</span>)}</div>
          {cats.map((c, i) => <div key={i} className={styles.grCol} data-on={sel.has(i) || undefined}><div className={styles.grArea} onClick={pick ? () => choose(i) : undefined}><div className={styles.grBar} data-c={i % 6} style={{height: `${(vals[i] / top) * 100}%`}} />{lesson && !pick && slots(i, c)}</div>{label(i, c)}</div>)}
        </div>
      )}
      {kind === 'picture' && (
        <div className={styles.grPics}>
          {cats.map((c, i) => { const n = vals[i] / each, whole = Math.floor(n), half = n - whole >= 0.5
            return <div key={i} className={styles.grPicRow} data-on={sel.has(i) || undefined}>{label(i, c)}<div className={styles.grPicCells}>{lesson && !pick
              ? Array.from({length: GR_MAX.marks}, (_, k) => <button key={k} type="button" className={styles.grPic} data-c={i % 6} data-off={k >= whole || undefined} aria-label={`${c}: ${(k + 1) * each}`} aria-pressed={k < whole} onClick={() => tapTo(i, k + 1)} />)
              : <>{Array.from({length: whole}, (_, k) => <i key={k} className={styles.grPic} data-c={i % 6} />)}{half && <i className={styles.grPic} data-c={i % 6} data-half="true" />}</>}</div></div> })}
          <p className={styles.grKey}>Key: <i className={styles.grPic} data-c={0} /> = {each}</p>
        </div>
      )}
      {kind === 'dot' && (
        <div className={styles.grDots}>
          {cats.map((c, i) => <div key={i} className={styles.grDotCol} data-on={sel.has(i) || undefined}><div className={styles.grDotStack} data-tap={(lesson && !pick) || undefined} onClick={pick ? () => choose(i) : undefined}>{Array.from({length: vals[i]}, (_, k) => <i key={k} className={styles.grDot} />)}{lesson && !pick && slots(i, c)}</div>{label(i, c)}</div>)}
        </div>
      )}
      {kind === 'table' && (
        <table className={styles.grTable}>
          <thead><tr><th scope="col">{scene.title ?? 'Category'}</th><th scope="col">Tally</th><th scope="col">Number</th></tr></thead>
          <tbody>{cats.map((c, i) => <tr key={i} data-on={sel.has(i) || undefined}>
            <th scope="row">{pick ? <button type="button" className={styles.grLabel} data-pick="true" aria-pressed={sel.has(i)} onClick={() => choose(i)}>{c}</button> : c}</th>
            <td>{vals[i] <= 25 ? <Tally n={vals[i]} /> : null}</td>
            <td>{onChange && !pick
              ? <span className={styles.nlStep}><button type="button" className={cx(styles.btn, styles.soft)} aria-label={`${c}: fewer`} disabled={vals[i] <= 0} onClick={() => bump(i, -1)}>−</button><output aria-live="polite">{vals[i]}</output><button type="button" className={cx(styles.btn, styles.soft)} aria-label={`${c}: more`} disabled={vals[i] >= top} onClick={() => bump(i, 1)}>+</button></span>
              : <b>{vals[i]}</b>}</td>
          </tr>)}</tbody>
        </table>
      )}
      {onChange && !lesson && !pick && (
        <div className={styles.fbControls}>
          {kind !== 'table' && <div className={styles.orgRow}>{cats.map((c, i) => <Stepper key={i} label={c} value={vals[i]} lo={0} hi={top} by={each} on={v => bump(i, v > vals[i] ? 1 : -1)} />)}</div>}
          <Chips label="Graph" value={kind} options={GR_KINDS.map(k => [k, GR_NAMES[k]])} on={toKind} />
          {kind !== 'dot' && <Chips label="Counts by" value={each} options={GR_EACH.map(e => [e, String(e)])} on={toEach} />}
        </div>
      )}
    </div>
  )
}

/**
 * Arrays and area models: rows of counters, or a rectangle of unit squares that can be broken into two smaller rectangles. A broken
 * area model labels each part with its own multiplication (Bailey's note on the 2-digit by 1-digit Know-How: "The area model should
 * label all parts and include each place value"). bare draws only the rectangle and its side lengths.
 */
function ArrayModel({scene, onChange}: Props<'AR'>) {
  const {rows, cols, look} = scene, split = look === 'area' && scene.split && scene.split < cols ? scene.split : undefined, most = look === 'dots' ? AR_MAX.dots : AR_MAX.cols
  const bare = look === 'area' && !!scene.bare, unit = scene.unit && scene.unit !== 'units' ? ` ${scene.unit}` : '', lesson = !!scene.lesson, fixed = !!scene.fixed
  const put = (x: Partial<Of<'AR'>>) => { const {split: s, ...n} = {...scene, ...x}; onChange?.(n.look === 'area' && s && s >= 1 && s < n.cols ? {...n, split: s} : n) }
  // The cell size comes from the stylesheet (--ar), so the small card size can shrink it.
  const fit = cols > 20 ? 's' : cols > 12 ? 'm' : 'l', grid = {gridTemplateColumns: `repeat(${cols}, var(--ar))`}, breaks = !!onChange && look === 'area' && !bare
  return (
    <div className={styles.ar}>
      <div className={styles.arFrame} data-fit={fit}>
        <span />
        <div className={styles.arTop} style={grid}>
          {split ? <><span style={{gridColumn: `span ${split}`}} data-part={1}>{split}{unit}</span><span style={{gridColumn: `span ${cols - split}`}} data-part={2}>{cols - split}{unit}</span></> : <span style={{gridColumn: `span ${cols}`}}>{cols}{unit}</span>}
        </div>
        <span className={styles.arSide}>{rows}{unit}</span>
        <div className={styles.arGrid} data-look={look} data-bare={bare || undefined} style={{...grid, gridAutoRows: 'var(--ar)'}}>
          {Array.from({length: rows * cols}, (_, k) => { const c = k % cols, part = split !== undefined && c >= split ? 2 : 1
            return breaks
              ? <button key={k} type="button" className={styles.arCell} data-part={part} aria-label={`Row ${Math.floor(k / cols) + 1}, column ${c + 1}. Break the rectangle here`} onClick={() => put({split: c === 0 || c === split ? undefined : c})} />
              : <span key={k} className={styles.arCell} data-part={part} /> })}
        </div>
        {split !== undefined && <><span /><div className={styles.arParts} style={grid}><span style={{gridColumn: `span ${split}`}} data-part={1}>{rows} × {split}</span><span style={{gridColumn: `span ${cols - split}`}} data-part={2}>{rows} × {cols - split}</span></div></>}
      </div>
      {onChange && (
        <div className={styles.fbControls}>
          {!fixed && <div className={styles.orgRow}>
            <Stepper label={bare ? 'Width' : 'Rows'} value={rows} lo={1} hi={AR_MAX.rows} on={v => put({rows: v})} />
            <Stepper label={bare ? 'Length' : look === 'dots' ? 'In each row' : 'Columns'} value={cols} lo={1} hi={most} on={v => put({cols: v})} />
          </div>}
          {!lesson && <Chips label="Show as" value={look} options={[['dots', 'Array of counters'], ['area', 'Area model']]} on={v => put({look: v, cols: Math.min(cols, v === 'dots' ? AR_MAX.dots : AR_MAX.cols)})} />}
          {breaks && <span className={styles.fbNote}>{split ? 'Tap the first column of the second part to put the rectangle back together.' : 'Tap a column to break the rectangle into two parts there.'}</span>}
        </div>
      )}
    </div>
  )
}

/** Place value table: several numbers under the same place value columns. Tap a digit to change it. */
function PlaceTable({scene, onChange}: Props<'PVT'>) {
  const places = Array.from({length: scene.top - scene.low + 1}, (_, i) => scene.top - i), blank = places.map(() => 0)
  const set = (rows: number[][]) => onChange?.({...scene, rows})
  return (
    <div className={styles.fs}>
      <div className={styles.pvt} style={{gridTemplateColumns: `auto repeat(${places.length}, auto)`}}>
        <span className={styles.pvtCorner} />
        {places.map(p => <span key={p} className={styles.pvtHead} style={{background: PVT_PLACES[p].color}} data-point={p === -1 || undefined}>{PVT_PLACES[p].name}</span>)}
        {scene.rows.flatMap((r, ri) => [
          <b key={`row-${ri}`} className={styles.pvtRow}>{String.fromCharCode(65 + ri)}</b>,
          ...r.map((d, ci) => (onChange
            ? <button key={`${ri}-${ci}`} type="button" className={styles.pvtCell} data-point={places[ci] === -1 || undefined} aria-label={`Number ${String.fromCharCode(65 + ri)}, ${PVT_PLACES[places[ci]].name}: ${d}. Tap for one more`} onClick={() => set(scene.rows.map((x, k) => (k === ri ? x.map((y, j) => (j === ci ? (y + 1) % 10 : y)) : x)))}>{d}</button>
            : <span key={`${ri}-${ci}`} className={styles.pvtCell} data-point={places[ci] === -1 || undefined}>{d}</span>)),
        ])}
      </div>
      {onChange && (
        <div className={styles.controls}>
          <button type="button" className={styles.btn} disabled={scene.rows.length >= PVT_MAX.rows} onClick={() => set([...scene.rows, [...blank]])}>+ Number</button>
          <button type="button" className={cx(styles.btn, styles.soft)} disabled={scene.rows.length <= 1} onClick={() => set(scene.rows.slice(0, -1))}>− Number</button>
          <button type="button" className={cx(styles.btn, styles.soft)} onClick={() => set(scene.rows.map(() => [...blank]))}>Clear</button>
        </div>
      )}
    </div>
  )
}

const SD_NAMES: Record<SDLook, string> = {parts: 'Parts and a total', compare: 'Compare two amounts', groups: 'Equal groups'}
/** Strip diagram (bar model, tape diagram): parts that make a total, two amounts compared, or equal groups. One quantity can be the unknown. */
function StripDiagram({scene, onChange}: Props<'SD'>) {
  const {look, parts} = scene, hide = scene.hide, total = sdTotal(scene), L = 20, W = 460
  const show = (i: number, n: number) => (hide === i ? '?' : n.toLocaleString('en-US'))
  const put = (x: Partial<Of<'SD'>>, keepHide = true) => { const {hide: h, ...n} = {...scene, ...x}; const most = n.look === 'compare' ? 2 : n.parts.length - 1; onChange?.(keepHide && h !== undefined && h <= most && !(n.look === 'compare' && h === -1) ? {...n, hide: h} : n) }
  const setPart = (i: number, v: number) => put({parts: parts.map((p, k) => (k === i ? clamp(v, look === 'groups' && i === 0 ? 1 : 0, look === 'groups' && i === 0 ? SD_MAX.groups : SD_MAX.value) : p))})
  const toLook = (k: SDLook) => put({look: k, parts: k === 'groups' ? [clamp(parts[0] || 3, 1, SD_MAX.groups), parts[1] ?? 0] : [parts[0] ?? 0, parts[1] ?? 0]}, false)
  const bracket = (x0: number, x1: number, y: number, label: string) => <g className={styles.sdBracket}><path d={`M${x0},${y + 10} V${y} H${x1} V${y + 10}`} /><text x={(x0 + x1) / 2} y={y - 6} textAnchor="middle">{label}</text></g>
  let body: React.ReactNode, height = 120
  if (look === 'compare') {
    const [a, b] = [parts[0] ?? 0, parts[1] ?? 0], top = Math.max(a, b, 1), wa = Math.max(24, (a / top) * W), wb = Math.max(24, (b / top) * W), lo = Math.min(wa, wb), hi = Math.max(wa, wb)
    height = 170
    body = <>
      <rect x={L} y={16} width={wa} height={52} className={styles.sdPart} data-c={0} /><text x={L + wa / 2} y={49} textAnchor="middle" className={styles.sdText}>{show(0, a)}</text>
      <rect x={L} y={92} width={wb} height={52} className={styles.sdPart} data-c={1} /><text x={L + wb / 2} y={125} textAnchor="middle" className={styles.sdText}>{show(1, b)}</text>
      {hi - lo > 1 && <><rect x={L + lo} y={a >= b ? 92 : 16} width={hi - lo} height={52} className={styles.sdGap} /><text x={L + lo + (hi - lo) / 2} y={(a >= b ? 92 : 16) + 33} textAnchor="middle" className={styles.sdText}>{hide === 2 ? '?' : total.toLocaleString('en-US')}</text></>}
    </>
  } else if (look === 'groups') {
    const g = clamp(parts[0] ?? 1, 1, SD_MAX.groups), w = W / g
    height = 150
    body = <>
      {bracket(L, L + W, 22, hide === -1 ? '?' : total.toLocaleString('en-US'))}
      {/* When the number of groups is the unknown, the strip does not give it away: a first group, a gap, and a last group. */}
      {hide === 0
        ? <>{[0, 2].map(i => <g key={i}><rect x={L + i * (W / 3)} y={40} width={W / 3} height={56} className={styles.sdPart} data-c={0} /><text x={L + i * (W / 3) + W / 6} y={75} textAnchor="middle" className={styles.sdText}>{parts[1] ?? 0}</text></g>)}
          <rect x={L + W / 3} y={40} width={W / 3} height={56} className={styles.sdGap} /><text x={L + W / 2} y={75} textAnchor="middle" className={styles.sdText}>…</text></>
        : Array.from({length: g}, (_, i) => <g key={i}><rect x={L + i * w} y={40} width={w} height={56} className={styles.sdPart} data-c={0} /><text x={L + i * w + w / 2} y={75} textAnchor="middle" className={styles.sdText}>{show(1, parts[1] ?? 0)}</text></g>)}
      <text x={L + W / 2} y={126} textAnchor="middle" className={styles.sdNote}>{hide === 0 ? '?' : g} equal {g === 1 && hide !== 0 ? 'group' : 'groups'}</text>
    </>
  } else {
    const sum = Math.max(1, total), raw = parts.map(p => Math.max(0.14, p / sum)), all = raw.reduce((x, y) => x + y, 0)
    const widths = raw.map(r => (r / all) * W), starts = widths.map((_, i) => L + widths.slice(0, i).reduce((x, y) => x + y, 0))
    body = <>
      {bracket(L, L + W, 22, hide === -1 ? '?' : total.toLocaleString('en-US'))}
      {parts.map((p, i) => { const w = widths[i], x = starts[i]; return <g key={i}><rect x={x} y={40} width={w} height={56} className={styles.sdPart} data-c={i % 5} /><text x={x + w / 2} y={75} textAnchor="middle" className={styles.sdText}>{show(i, p)}</text></g> })}
    </>
  }
  const names = look === 'groups' ? ['Groups', 'In each group'] : look === 'compare' ? ['First amount', 'Second amount'] : parts.map((_, i) => `Part ${i + 1}`)
  const unknowns: Array<[number, string]> = [[99, 'Nothing'], ...names.map((n, i): [number, string] => [i, n]), ...(look === 'compare' ? [[2, 'The difference'] as [number, string]] : [[-1, 'The total'] as [number, string]])]
  return (
    <div className={styles.fs}>
      <svg className={styles.sd} viewBox={`0 0 500 ${height}`} aria-hidden={onChange ? undefined : true} role={onChange ? 'img' : undefined} aria-label={onChange ? organizerReads(scene) : undefined}>{body}</svg>
      {onChange && (
        <div className={styles.fbControls}>
          <div className={styles.orgRow}>
            {parts.map((p, i) => <label key={i} className={styles.orgIn}>{names[i]}<input type="number" min={look === 'groups' && i === 0 ? 1 : 0} max={look === 'groups' && i === 0 ? SD_MAX.groups : SD_MAX.value} value={p} onChange={e => setPart(i, Number(e.target.value) || 0)} /></label>)}
            {look === 'parts' && <>
              <button type="button" className={cx(styles.btn, styles.soft)} disabled={parts.length >= SD_MAX.parts} onClick={() => put({parts: [...parts, 0]})}>+ Part</button>
              <button type="button" className={cx(styles.btn, styles.soft)} disabled={parts.length <= 2} onClick={() => put({parts: parts.slice(0, -1)})}>− Part</button>
            </>}
          </div>
          <Chips label="Diagram" value={look} options={SD_LOOKS.map(k => [k, SD_NAMES[k]])} on={toLook} />
          <Chips label="The unknown" value={hide ?? 99} options={unknowns} on={v => { const {hide: _h, ...flat} = scene; void _h; onChange(v === 99 ? flat : {...flat, hide: v}) }} />
        </div>
      )}
    </div>
  )
}

/** Part-part-whole chart: a whole and its two parts, as a number bond or a mat. */
function PartWhole({scene, onChange}: Props<'PPW'>) {
  const {whole, a, look} = scene, b = whole - a, dots = !!scene.dots && whole <= 20
  const put = (x: Partial<Of<'PPW'>>) => { const n = {...scene, ...x}; onChange?.({...n, a: clamp(n.a, 0, n.whole)}) }
  const box = (k: 'whole' | 'a' | 'b', n: number, label: string) => (
    <div className={styles.ppwBox} data-k={k} data-look={look}>
      <small>{label}</small>
      <b>{scene.hide === k ? '?' : n}</b>
      {dots && scene.hide !== k && n > 0 && <div className={styles.ppwDots} aria-hidden="true">{Array.from({length: n}, (_, i) => <i key={i} data-k={k === 'whole' ? (scene.hide ? 'whole' : i < a ? 'a' : 'b') : k} />)}</div>}
    </div>
  )
  const {hide: _h, ...flat} = scene; void _h
  return (
    <div className={styles.fs}>
      <div className={styles.ppw} data-look={look}>
        {look === 'bond' ? <>
          <div className={styles.ppwTop}>{box('whole', whole, 'Whole')}</div>
          <svg className={styles.ppwLines} viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true"><line x1={100} y1={0} x2={50} y2={40} /><line x1={100} y1={0} x2={150} y2={40} /></svg>
          <div className={styles.ppwParts}>{box('a', a, 'Part')}{box('b', b, 'Part')}</div>
        </> : <>
          <div className={styles.ppwParts}>{box('a', a, 'Part')}{box('b', b, 'Part')}</div>
          <div className={styles.ppwTop}>{box('whole', whole, 'Whole')}</div>
        </>}
      </div>
      {onChange && (
        <div className={styles.fbControls}>
          <div className={styles.orgRow}>
            <Stepper label="Whole" value={whole} lo={0} hi={PPW_MAX} on={v => put({whole: v})} />
            <Stepper label="First part" value={a} lo={0} hi={whole} on={v => put({a: v})} />
          </div>
          <Chips label="Show as" value={look} options={[['bond', 'Number bond'], ['mat', 'Mat']]} on={v => put({look: v})} />
          <Chips label="Hide" value={scene.hide ?? 'none'} options={[['none', 'Nothing'], ['whole', 'The whole'], ['a', 'First part'], ['b', 'Second part']]} on={v => onChange(v === 'none' ? flat : {...flat, hide: v})} />
          <Chips label="Counters" value={scene.dots ? 'on' : 'off'} options={[['off', 'Numbers only'], ['on', 'Show counters (to 20)']]} on={v => { const {dots: _d, ...rest} = scene; void _d; onChange(v === 'on' ? {...rest, dots: true} : rest) }} />
        </div>
      )}
    </div>
  )
}

/** Coordinate grid: the first quadrant. Tap where two lines cross to plot a point; tap the point again to take it off. */
function CoordGrid({scene, onChange}: Props<'CG'>) {
  const {size, points} = scene, S = 300, P = 34, T = 30, u = S / size, x = (i: number) => P + i * u, y = (j: number) => T + S - j * u
  const {join: _j, ...flat} = scene; void _j
  // With a keyboard: the arrow keys walk a ring along the grid lines, and Enter or the space bar plots (or takes off) the point under it.
  const [at, setAt] = useState<[number, number]>([0, 0]), ring: [number, number] = [Math.min(at[0], size), Math.min(at[1], size)]
  const keys = (e: KeyboardEvent<SVGSVGElement>) => {
    const step: Record<string, [number, number]> = {ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1]}, d = step[e.key]
    if (d) { e.preventDefault(); setAt([clamp(ring[0] + d[0], 0, size), clamp(ring[1] + d[1], 0, size)]) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onChange?.(organizerMove(scene, 'mark', ring[0] * 100 + ring[1])) }
  }
  return (
    <div className={styles.fs}>
      <svg className={styles.cg} viewBox={`0 0 ${P + S + 34} ${T + S + 30}`} role={onChange ? 'application' : undefined} tabIndex={onChange ? 0 : undefined} onKeyDown={onChange ? keys : undefined}
        aria-label={onChange ? `Coordinate grid. Arrow keys move along the lines; Enter plots a point. Now at (${ring[0]}, ${ring[1]}).` : undefined} aria-hidden={onChange ? undefined : true}>
        {Array.from({length: size + 1}, (_, k) => <g key={k}>
          <line x1={x(k)} y1={y(0)} x2={x(k)} y2={y(size)} className={k === 0 ? styles.cgAxis : styles.cgLine} /><line x1={x(0)} y1={y(k)} x2={x(size)} y2={y(k)} className={k === 0 ? styles.cgAxis : styles.cgLine} />
          <text x={x(k)} y={y(0) + 16} textAnchor="middle" className={styles.cgNum}>{k}</text>{k > 0 && <text x={x(0) - 8} y={y(k) + 4} textAnchor="end" className={styles.cgNum}>{k}</text>}
        </g>)}
        <text x={x(size) + 16} y={y(0) + 5} className={styles.cgName}>x</text><text x={x(0)} y={y(size) - 12} textAnchor="middle" className={styles.cgName}>y</text>
        {scene.join && points.length > 1 && <polyline points={points.map(([a, b]) => `${x(a)},${y(b)}`).join(' ')} className={styles.cgJoin} />}
        {onChange && Array.from({length: (size + 1) * (size + 1)}, (_, k) => { const i = k % (size + 1), j = Math.floor(k / (size + 1))
          return <circle key={k} cx={x(i)} cy={y(j)} r={Math.min(13, u * 0.45)} className={styles.cgSpot} role="button" tabIndex={-1} aria-label={`Point (${i}, ${j})`} onClick={() => onChange(organizerMove(scene, 'mark', i * 100 + j))} /> })}
        {onChange && <circle cx={x(ring[0])} cy={y(ring[1])} r={Math.min(13, u * 0.45)} className={styles.cgAt} />}
        {points.map(([a, b], i) => <g key={`${a}-${b}-${i}`} className={styles.cgPoint}><circle cx={x(a)} cy={y(b)} r={6.5} /><text x={x(a) + 9} y={y(b) - 8}>{String.fromCharCode(65 + (i % 26))}</text></g>)}
      </svg>
      {onChange && (
        <div className={styles.fbControls}>
          <Chips label="Grid" value={size} options={[[5, '0 to 5'], [10, '0 to 10']]} on={v => onChange({...scene, size: v, points: points.filter(([a, b]) => a <= v && b <= v)})} />
          <div className={styles.controls}>
            <button type="button" className={cx(styles.btn, styles.soft)} aria-pressed={!!scene.join} onClick={() => onChange(scene.join ? flat : {...flat, join: true})}>{scene.join ? 'Points are connected' : 'Connect the points'}</button>
            <button type="button" className={cx(styles.btn, styles.soft)} disabled={!points.length} onClick={() => onChange({...flat, points: []})}>Clear</button>
            <span className={styles.fbNote}>{points.length >= CG_MAX.points ? `The grid holds ${CG_MAX.points} points.` : 'Tap where two lines cross.'}</span>
          </div>
        </div>
      )}
    </div>
  )
}

/** Input-output table: each input goes through the rule. Outputs are typed in; the rule can be hidden so students find it. */
function InOut({scene, onChange}: Props<'IO'>) {
  const {ins, outs, rule} = scene
  const setOut = (i: number, text: string) => onChange?.({...scene, outs: outs.map((o, k) => (k === i ? (text.trim() === '' ? null : clamp(Number(text.replace(/\D/g, '')) || 0, 0, 99999)) : o))})
  return (
    <div className={styles.fs}>
      <p className={styles.ioRule}>Rule: <b>{rule ? ioRule(scene) : '?'}</b></p>
      <div className={styles.io} role="table" aria-label="Input-output table">
        <div role="row" className={styles.ioHead}><span role="columnheader">Input</span><span role="columnheader">Output</span></div>
        {ins.map((n, i) => (
          <div key={i} role="row" className={styles.ioRow}>
            <span role="cell">{n.toLocaleString('en-US')}</span>
            <span role="cell">{onChange
              ? <input className={styles.ioBox} inputMode="numeric" maxLength={5} value={outs[i] ?? ''} aria-label={`Output for ${n}`} onChange={e => setOut(i, e.target.value)} />
              : outs[i] === null ? <i className={styles.ioBlank} /> : outs[i]!.toLocaleString('en-US')}</span>
          </div>
        ))}
      </div>
      {onChange && (
        <div className={styles.controls}>
          {/* A new rule starts the table again: its inputs are ones the rule can take, and the outputs are empty. */}
          <Chips label="The rule" value={scene.op} options={[['+', 'Add'], ['-', 'Subtract'], ['x', 'Multiply by'], ['/', 'Divide by']]} on={op => onChange({...scene, op, ins: ioInputs(op, scene.by, ins.length), outs: ins.map(() => null)})} />
          <Stepper label="Number" value={scene.by} lo={1} hi={12} on={by => onChange({...scene, by, ins: ioInputs(scene.op, by, ins.length), outs: ins.map(() => null)})} />
          <button type="button" className={cx(styles.btn, styles.soft)} aria-pressed={rule} onClick={() => onChange({...scene, rule: !rule})}>{rule ? 'Hide the rule' : 'Show the rule'}</button>
          <button type="button" className={cx(styles.btn, styles.soft)} onClick={() => onChange({...scene, outs: ins.map(n => ioAnswer(scene, n))})}>Fill in the outputs</button>
          <button type="button" className={cx(styles.btn, styles.soft)} disabled={outs.every(o => o === null)} onClick={() => onChange({...scene, outs: ins.map(() => null)})}>Clear the outputs</button>
        </div>
      )}
    </div>
  )
}
