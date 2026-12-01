'use client'
/**
 * Hippo Basecamp shape tools (Kennady, December 1, 2026: "I want to finish building all of our tools first"): geoboards, pattern
 * blocks, tangrams, geometric solids, unit cubes, protractors, fraction towers and Cuisenaire rods. Each tool's state is a KitScene
 * from src/lib/khi-kit.ts; this file only draws it. Without onChange a tool is a picture; with onChange it is hands-on.
 */
import {useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent} from 'react'
import {CR_MAX, FT_COLORS, FT_DENS, FT_MAX, GB_MAX, GB_SIZES, MAT, PB_KINDS, PB_MAX, PB_OUTLINES, PB_SHAPES, RODS, SOLIDS, SOLID_KINDS, SOL_MARKS, SOL_MAX, TAN_SHAPES, UC_MAX, angleKind, kitMove, movePiece, partWords, piecePoints, solidFacts, tanScattered, tanSolved, type KitScene, type Piece, type Solid} from '@/lib/khi-kit'
import {Chips, Stepper, cx} from './khi-organizers'
import {INK, Soft, wide} from './khi-kit-measure'
import styles from './khi-tools.module.css'

type Of<T extends KitScene['tool']> = Extract<KitScene, {tool: T}>
type Props<T extends KitScene['tool']> = {scene: Of<T>; onChange?: (s: KitScene) => void}
type Pt = [number, number]
const path = (pts: Pt[]) => pts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')
const BAND_COLORS = ['#e5484d', '#2563eb', '#16a34a']

/** Geoboard: tap pegs in order to stretch a band; tap the first peg again to close the shape. */
export function Geoboard({scene, onChange}: Props<'GB'>) {
  const {size, bands} = scene, M = 30, gap = 280 / (size - 1), at = (p: Pt): Pt => [M + p[0] * gap, M + p[1] * gap]
  const last = bands[bands.length - 1], open = last && !last.closed ? last : null
  const [ring, setRing] = useState<Pt>([0, 0]), spot: Pt = [Math.min(ring[0], size - 1), Math.min(ring[1], size - 1)]
  const tap = (p: Pt) => {
    if (!onChange) return
    if (open && open.pts.length >= 3 && open.pts[0][0] === p[0] && open.pts[0][1] === p[1]) return onChange(kitMove(scene, 'join', 0))
    if (open && open.pts[open.pts.length - 1][0] === p[0] && open.pts[open.pts.length - 1][1] === p[1]) return
    onChange(kitMove(scene, 'mark', p[0] * 100 + p[1]))
  }
  const undo = () => { if (!onChange || !last) return; const rest = bands.slice(0, -1); onChange({...scene, bands: last.closed ? [...rest, {pts: last.pts}] : last.pts.length > 1 ? [...rest, {pts: last.pts.slice(0, -1)}] : rest}) }
  const keys = (e: KeyboardEvent<SVGSVGElement>) => {
    const step: Record<string, Pt> = {ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}, d = step[e.key]
    if (d) { e.preventDefault(); setRing([Math.max(0, Math.min(size - 1, spot[0] + d[0])), Math.max(0, Math.min(size - 1, spot[1] + d[1]))]) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(spot) }
  }
  const full = !open && bands.length >= GB_MAX.bands
  return (
    <div className={styles.fs}>
      <svg className={cx(styles.kit, styles.kitKeys)} style={wide(340)} viewBox="0 0 340 340" role={onChange ? 'application' : undefined} tabIndex={onChange ? 0 : undefined} onKeyDown={onChange ? keys : undefined}
        aria-label={onChange ? `Geoboard. Arrow keys move from peg to peg; Enter stretches the band to a peg. Now at peg (${spot[0]}, ${spot[1]}).` : undefined} aria-hidden={onChange ? undefined : true}>
        <rect x={6} y={6} width={328} height={328} rx={16} fill="#fef3c7" stroke={INK} strokeWidth={3} />
        {bands.map((b, i) => b.closed
          ? <polygon key={i} points={path(b.pts.map(at))} fill={BAND_COLORS[i % 3]} fillOpacity={0.18} stroke={BAND_COLORS[i % 3]} strokeWidth={4.5} strokeLinejoin="round" />
          : <polyline key={i} points={path(b.pts.map(at))} fill="none" stroke={BAND_COLORS[i % 3]} strokeWidth={4.5} strokeLinejoin="round" strokeLinecap="round" />)}
        {Array.from({length: size * size}, (_, k) => { const p: Pt = [k % size, Math.floor(k / size)], [x, y] = at(p), first = open && open.pts[0][0] === p[0] && open.pts[0][1] === p[1]
          return <g key={k}>
            <circle cx={x} cy={y} r={size > 7 ? 3.6 : 5.5} fill={first ? BAND_COLORS[(bands.length - 1) % 3] : INK} />
            {onChange && <circle cx={x} cy={y} r={Math.min(16, gap * 0.48)} className={styles.kitSpot} role="button" tabIndex={-1} aria-label={`Peg (${p[0]}, ${p[1]})`} onClick={() => tap(p)} />}
          </g> })}
        {onChange && <circle cx={at(spot)[0]} cy={at(spot)[1]} r={Math.min(15, gap * 0.46)} className={styles.kitRing} />}
      </svg>
      {onChange && (
        <div className={styles.fbControls}>
          <div className={styles.controls}>
            <Soft off={!last} on={undo}>Undo</Soft><Soft off={!bands.length} on={() => onChange({...scene, bands: []})}>Clear</Soft>
            <span className={styles.fbNote} aria-live="polite">{open ? (open.pts.length >= 3 ? 'Tap the first peg again to close the shape.' : 'Tap the next peg.') : full ? `The board holds ${GB_MAX.bands} bands.` : 'Tap a peg to start a band.'}</span>
          </div>
          <Chips label="Board" value={size} options={GB_SIZES.map(k => [k, `${k} × ${k} pegs`])} on={k => onChange({...scene, size: k, bands: bands.filter(b => b.pts.every(p => p[0] < k && p[1] < k))})} />
        </div>
      )}
    </div>
  )
}

/** The mat pattern blocks and tangram pieces share: pieces are dragged, pull together corner to corner, and turn in place. */
function PieceMat({tool, pieces, outline, onPieces, picked, onPick}: {tool: 'PB' | 'TAN'; pieces: Piece[]; outline: Pt[] | null; onPieces?: (p: Piece[]) => void; picked: number | null; onPick: (i: number | null) => void}) {
  const svg = useRef<SVGSVGElement>(null), shapes = tool === 'PB' ? PB_SHAPES : TAN_SHAPES
  const [drag, setDrag] = useState<{i: number; dx: number; dy: number; x: number; y: number} | null>(null)
  const where = (e: ReactPointerEvent): Pt => { const r = svg.current?.getBoundingClientRect(); return r ? [((e.clientX - r.left) / r.width) * MAT.w, ((e.clientY - r.top) / r.height) * MAT.h] : [0, 0] }
  const down = (e: ReactPointerEvent<SVGPolygonElement>, i: number) => { if (!onPieces) return; const [x, y] = where(e); e.currentTarget.setPointerCapture(e.pointerId); onPick(i); setDrag({i, dx: pieces[i].x - x, dy: pieces[i].y - y, x: pieces[i].x, y: pieces[i].y}) }
  const move = (e: ReactPointerEvent) => { if (!drag) return; const [x, y] = where(e); setDrag({...drag, x: x + drag.dx, y: y + drag.dy}) }
  const up = () => { if (!drag || !onPieces) return; if (drag.x !== pieces[drag.i].x || drag.y !== pieces[drag.i].y) onPieces(movePiece(tool, pieces, drag.i, drag.x, drag.y, outline)); setDrag(null) }
  const keys = (e: KeyboardEvent, i: number) => {
    const step: Record<string, Pt> = {ArrowRight: [8, 0], ArrowLeft: [-8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8]}, d = step[e.key]
    if (!onPieces) return
    if (d) { e.preventDefault(); onPick(i); onPieces(movePiece(tool, pieces, i, pieces[i].x + d[0], pieces[i].y + d[1], null)) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(picked === i ? null : i) }
  }
  // The chosen piece is drawn last, so it sits on top while it is moved.
  const order = pieces.map((_, i) => i).sort((a, b) => Number(a === picked) - Number(b === picked))
  return (
    <svg ref={svg} className={styles.kit} style={wide(600)} viewBox={`0 0 ${MAT.w} ${MAT.h}`} aria-hidden={onPieces ? undefined : true} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <rect x={3} y={3} width={MAT.w - 6} height={MAT.h - 6} rx={16} fill="#f8fafc" stroke={INK} strokeWidth={2.5} onPointerDown={() => onPick(null)} />
      {outline && <polygon points={path(outline)} fill="#fff" stroke="#6d28d9" strokeWidth={2.5} strokeDasharray="8 6" pointerEvents="none" />}
      {order.map(i => { const p = drag?.i === i ? {...pieces[i], x: drag.x, y: drag.y} : pieces[i], sh = shapes[p.k]
        return <polygon key={i} points={path(piecePoints(tool, p))} fill={sh?.color} stroke={picked === i ? '#6d28d9' : INK} strokeWidth={picked === i ? 4 : 2} strokeLinejoin="round"
          className={onPieces ? styles.kitPiece : undefined} role={onPieces ? 'button' : undefined} tabIndex={onPieces ? 0 : undefined} aria-label={onPieces ? `${sh?.name}${picked === i ? ', chosen' : ''}. Arrow keys move it.` : undefined}
          onPointerDown={e => down(e, i)} onKeyDown={e => keys(e, i)} /> })}
    </svg>
  )
}
const centerOn = (pts: Pt[], scale: number): Pt[] => pts.map(p => [MAT.w / 2 + p[0] * scale, MAT.h / 2 + p[1] * scale])

/** Pattern blocks: six shapes whose sides match, for making and filling bigger shapes. */
export function PatternBlocks({scene, onChange}: Props<'PB'>) {
  const {pieces, outline} = scene, [picked, setPicked] = useState<number | null>(null), pick = picked !== null && picked < pieces.length ? picked : null
  const set = (p: Piece[]) => onChange?.({...scene, pieces: p}), turn = (d: number) => pick !== null && set(pieces.map((p, i) => (i === pick ? {...p, r: (p.r + d + 12) % 12} : p)))
  const {outline: _o, ...bare} = scene; void _o
  return (
    <div className={styles.fs}>
      <PieceMat tool="PB" pieces={pieces} outline={outline && PB_OUTLINES[outline] ? centerOn(PB_OUTLINES[outline].pts, MAT.block) : null} onPieces={onChange ? set : undefined} picked={pick} onPick={setPicked} />
      {onChange && (
        <div className={styles.fbControls}>
          <div className={styles.fbCut} role="group" aria-label="Add a block">
            <span>Add</span>
            {PB_KINDS.map((k, i) => <button key={k} type="button" className={cx(styles.btn, styles.soft, styles.kitSwatch)} disabled={pieces.length >= PB_MAX} onClick={() => { onChange(kitMove(scene, 'add', i + 1)); setPicked(pieces.length) }}>
              <i style={{background: PB_SHAPES[k].color}} />{PB_SHAPES[k].name[0].toUpperCase() + PB_SHAPES[k].name.slice(1)}</button>)}
          </div>
          <div className={styles.controls}>
            <Soft off={pick === null} on={() => turn(-1)} label="Turn the chosen block to the left">↺ Turn</Soft><Soft off={pick === null} on={() => turn(1)} label="Turn the chosen block to the right">Turn ↻</Soft>
            <Soft off={pick === null} on={() => { set(pieces.filter((_, i) => i !== pick)); setPicked(null) }}>Remove</Soft><Soft off={!pieces.length} on={() => { set([]); setPicked(null) }}>Clear</Soft>
            <span className={styles.fbNote}>{pieces.length >= PB_MAX ? `The mat holds ${PB_MAX} blocks.` : pick === null ? 'Drag a block. Tap one to choose it.' : 'Turn the chosen block, or drag it.'}</span>
          </div>
          <Chips label="Shape to fill" value={outline ?? 'none'} options={[['none', 'None'], ...Object.entries(PB_OUTLINES).map(([k, o]): [string, string] => [k, o.name[0].toUpperCase() + o.name.slice(1)])]} on={k => onChange(k === 'none' ? bare : {...bare, outline: k})} />
        </div>
      )}
    </div>
  )
}

/** Tangram: the same seven pieces every time. They turn in eighths of a turn; the parallelogram also flips. */
export function Tangram({scene, onChange}: Props<'TAN'>) {
  const {pieces, outline} = scene, [picked, setPicked] = useState<number | null>(null)
  const set = (p: Piece[]) => onChange?.({...scene, pieces: p}), turn = (d: number) => picked !== null && set(pieces.map((p, i) => (i === picked ? {...p, r: (p.r + d + 8) % 8} : p)))
  const flip = () => picked !== null && set(pieces.map((p, i) => { if (i !== picked) return p; const {f, ...rest} = p; return f ? rest : {...rest, f: true} }))
  const square: Pt[] = [[-2, -2], [2, -2], [2, 2], [-2, 2]]
  return (
    <div className={styles.fs}>
      <PieceMat tool="TAN" pieces={pieces} outline={outline ? centerOn(square, MAT.tangram) : null} onPieces={onChange ? set : undefined} picked={picked} onPick={setPicked} />
      {onChange && (
        <div className={styles.fbControls}>
          <div className={styles.controls}>
            <Soft off={picked === null} on={() => turn(-1)} label="Turn the chosen piece to the left">↺ Turn</Soft><Soft off={picked === null} on={() => turn(1)} label="Turn the chosen piece to the right">Turn ↻</Soft>
            <Soft off={picked === null || pieces[picked]?.k !== 'pa'} on={flip}>Flip the parallelogram</Soft>
            <span className={styles.fbNote}>{picked === null ? 'Drag a piece. Tap one to choose it.' : `Chosen: the ${TAN_SHAPES[pieces[picked].k].name}.`}</span>
          </div>
          <div className={styles.controls}>
            <Soft on={() => { set(tanScattered()); setPicked(null) }}>Spread the pieces out</Soft><Soft on={() => { set(tanSolved()); setPicked(null) }}>Put the square together</Soft>
            <Soft pressed={!!outline} on={() => onChange(outline ? {tool: 'TAN', pieces} : {tool: 'TAN', pieces, outline: true})}>{outline ? 'Hide the square to fill' : 'Show the square to fill'}</Soft>
          </div>
        </div>
      )}
    </div>
  )
}

/* Each straight-edged solid: its corners in a 150 × 150 box, the faces that can be seen, and its edges (true = hidden behind). */
const POLY: Record<string, {v: Pt[]; faces: number[][]; edges: Array<[number, number, boolean?]>}> = {
  cube: {v: [[35, 55], [105, 55], [105, 125], [35, 125], [60, 30], [130, 30], [130, 100], [60, 100]], faces: [[0, 1, 2, 3], [0, 4, 5, 1], [1, 5, 6, 2]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [4, 5], [5, 1], [5, 6], [6, 2], [7, 4, true], [7, 6, true], [7, 3, true]]},
  'rect-prism': {v: [[18, 68], [108, 68], [108, 124], [18, 124], [42, 46], [132, 46], [132, 102], [42, 102]], faces: [[0, 1, 2, 3], [0, 4, 5, 1], [1, 5, 6, 2]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [4, 5], [5, 1], [5, 6], [6, 2], [7, 4, true], [7, 6, true], [7, 3, true]]},
  'tri-prism': {v: [[26, 122], [88, 122], [57, 66], [68, 98], [130, 98], [99, 42]], faces: [[0, 1, 2], [1, 4, 5, 2]],
    edges: [[0, 1], [1, 2], [2, 0], [1, 4], [4, 5], [5, 2], [3, 0, true], [3, 4, true], [3, 5, true]]},
  pyramid: {v: [[24, 120], [96, 120], [126, 94], [54, 94], [75, 32]], faces: [[0, 1, 4], [1, 2, 4]], edges: [[0, 1], [1, 2], [0, 4], [1, 4], [2, 4], [3, 0, true], [3, 2, true], [3, 4, true]]},
}
const FACE_TINTS = ['#fde68a', '#a7f3d0', '#fbcfe8']
function SolidPicture({kind, mark}: {kind: Solid; mark?: 'faces' | 'edges' | 'vertices'}) {
  const line = mark === 'edges' ? '#e5484d' : INK, wide = mark === 'edges' ? 4 : 2.5, dot = (p: Pt, i: number) => <circle key={i} cx={p[0]} cy={p[1]} r={6} fill="#6d28d9" stroke="#fff" strokeWidth={1.5} />
  const poly = POLY[kind]
  if (poly) return <g>
    {poly.faces.map((f, i) => <polygon key={i} points={path(f.map(k => poly.v[k]))} fill={mark === 'faces' ? FACE_TINTS[i % 3] : '#e9e4fb'} stroke="none" />)}
    {poly.edges.map(([a, b, hidden], i) => <line key={i} x1={poly.v[a][0]} y1={poly.v[a][1]} x2={poly.v[b][0]} y2={poly.v[b][1]} stroke={line} strokeWidth={hidden ? wide * 0.6 : wide} strokeDasharray={hidden ? '5 5' : undefined} strokeLinecap="round" />)}
    {mark === 'vertices' && poly.v.map(dot)}
  </g>
  if (kind === 'cylinder') return <g>
    <path d="M33 45 V115 A42 14 0 0 0 117 115 V45" fill="#e9e4fb" stroke={INK} strokeWidth={2.5} />
    <path d="M33 115 A42 14 0 0 1 117 115" fill="none" stroke={INK} strokeWidth={1.5} strokeDasharray="5 5" />
    <ellipse cx={75} cy={45} rx={42} ry={14} fill={mark === 'faces' ? FACE_TINTS[0] : '#f5f3ff'} stroke={INK} strokeWidth={2.5} />
    {mark === 'faces' && <path d="M33 115 A42 14 0 0 0 117 115 A42 14 0 0 0 33 115" fill={FACE_TINTS[1]} fillOpacity={0.7} stroke="none" />}
  </g>
  if (kind === 'cone') return <g>
    <path d="M30 115 L75 30 L120 115 A45 14 0 0 1 30 115" fill="#e9e4fb" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
    <path d="M30 115 A45 14 0 0 1 120 115" fill="none" stroke={INK} strokeWidth={1.5} strokeDasharray="5 5" />
    {mark === 'faces' && <ellipse cx={75} cy={115} rx={45} ry={14} fill={FACE_TINTS[0]} fillOpacity={0.7} />}
    {mark === 'vertices' && dot([75, 30], 0)}
  </g>
  return <g>
    <circle cx={75} cy={80} r={48} fill="#e9e4fb" stroke={INK} strokeWidth={2.5} />
    <path d="M27 80 A48 15 0 0 0 123 80" fill="none" stroke={INK} strokeWidth={1.5} /><path d="M27 80 A48 15 0 0 1 123 80" fill="none" stroke={INK} strokeWidth={1.2} strokeDasharray="5 5" />
  </g>
}
/** Geometric solids: pictures of the solids, one of them chosen, with its faces, edges or vertices marked. */
export function Solids({scene, onChange}: Props<'SOL'>) {
  const {solids, pick, mark, names} = scene, perRow = solids.length > 4 ? 3 : solids.length, rows = Math.ceil(solids.length / perRow), cellH = names ? 172 : 150
  const {pick: _p, mark: _m, ...bare} = scene; void _p; void _m
  const choose = (i: number) => onChange?.(pick === i ? bare : {...scene, pick: i})
  return (
    <div className={styles.fs}>
      <svg className={styles.kit} style={wide(perRow * 150)} viewBox={`0 0 ${perRow * 150} ${rows * cellH}`} aria-hidden={onChange ? undefined : true}>
        {solids.map((k, i) => <g key={i} transform={`translate(${(i % perRow) * 150} ${Math.floor(i / perRow) * cellH})`}>
          <rect x={5} y={5} width={140} height={cellH - 10} rx={12} fill={pick === i ? '#f5f3ff' : 'transparent'} stroke={pick === i ? '#6d28d9' : 'transparent'} strokeWidth={2.5}
            role={onChange ? 'button' : undefined} tabIndex={onChange ? 0 : undefined} aria-label={onChange ? `Solid ${i + 1}${names ? `, ${SOLIDS[k].name}` : ''}${pick === i ? ', chosen' : ''}` : undefined} className={onChange ? styles.kitPick : undefined}
            onClick={() => choose(i)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(i) } }} />
          <g pointerEvents="none"><SolidPicture kind={k} mark={pick === i ? mark : undefined} />
            {names && <text x={75} y={160} textAnchor="middle" fontSize={13} fontWeight={800} fill={INK}>{SOLIDS[k].name}</text>}</g>
        </g>)}
      </svg>
      {onChange && (
        <div className={styles.fbControls}>
          <Chips label="Mark" value={mark ?? 'none'} options={[['none', 'Nothing'], ...SOL_MARKS.map((m): [string, string] => [m, m === 'faces' ? 'Flat faces' : m[0].toUpperCase() + m.slice(1)])]}
            on={m => { const base = {...bare, pick: pick ?? 0}; onChange(m === 'none' ? base : {...base, mark: m as typeof SOL_MARKS[number]}) }} />
          <div className={styles.fbCut} role="group" aria-label="Add a solid">
            <span>Add</span>
            {SOLID_KINDS.map(k => <Soft key={k} off={solids.length >= SOL_MAX} on={() => onChange({...scene, solids: [...solids, k]})} label={`Add a ${SOLIDS[k].name}`}>{SOLIDS[k].name[0].toUpperCase() + SOLIDS[k].name.slice(1)}</Soft>)}
          </div>
          <div className={styles.controls}>
            <Soft off={pick === undefined || solids.length < 2} on={() => onChange({...bare, solids: solids.filter((_, i) => i !== pick)})}>Remove the chosen solid</Soft>
            <Soft pressed={!!names} on={() => { const {names: _n, ...rest} = scene; void _n; onChange(names ? rest : {...rest, names: true}) }}>{names ? 'Hide the names' : 'Show the names'}</Soft>
          </div>
          <span className={styles.fbNote} aria-live="polite">{pick === undefined ? 'Tap a solid to choose it.' : names ? `${SOLIDS[solids[pick]].name[0].toUpperCase() + SOLIDS[solids[pick]].name.slice(1)}: ${solidFacts(solids[pick])}.` : 'One solid is chosen.'}</span>
        </div>
      )}
    </div>
  )
}

/** Unit cubes: a prism built in layers, drawn so every cube on the outside can be seen. Layers pull apart. */
export function UnitCubes({scene, onChange}: Props<'UC'>) {
  const {l, w, h, apart} = scene, e = 26, a = e * 0.866, b = e * 0.5, gap = apart ? e * 1.6 : 0, pad = 12
  const ox = pad + w * a, oy = pad + h * e + (h - 1) * gap, W = (l + w) * a + pad * 2, H = oy + (l + w) * b + pad
  const P = (i: number, j: number, z: number, lift: number): Pt => [ox + (i - j) * a, oy + (i + j) * b - z * e - lift]
  const faces: Array<{pts: Pt[]; fill: string}> = []
  for (let k = 0; k < h; k++) {
    const lift = k * gap
    for (let i = 0; i < l; i++) faces.push({pts: [P(i, w, k, lift), P(i + 1, w, k, lift), P(i + 1, w, k + 1, lift), P(i, w, k + 1, lift)], fill: '#5eead4'})
    for (let j = 0; j < w; j++) faces.push({pts: [P(l, j, k, lift), P(l, j + 1, k, lift), P(l, j + 1, k + 1, lift), P(l, j, k + 1, lift)], fill: '#2dd4bf'})
    if (apart || k === h - 1) for (let i = 0; i < l; i++) for (let j = 0; j < w; j++) faces.push({pts: [P(i, j, k + 1, lift), P(i + 1, j, k + 1, lift), P(i + 1, j + 1, k + 1, lift), P(i, j + 1, k + 1, lift)], fill: '#ccfbf1'})
  }
  return (
    <div className={styles.fs}>
      <svg className={styles.kit} style={wide(Math.max(160, W))} viewBox={`0 0 ${Math.max(160, W)} ${H}`} aria-hidden="true">
        <g transform={`translate(${Math.max(0, (160 - W) / 2)} 0)`}>{faces.map((f, i) => <polygon key={i} points={path(f.pts)} fill={f.fill} stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />)}</g>
      </svg>
      {onChange && (
        <div className={styles.fbControls}>
          <div className={styles.orgRow}>
            <Stepper label="Length" value={l} lo={1} hi={UC_MAX} on={v => onChange({...scene, l: v})} />
            <Stepper label="Width" value={w} lo={1} hi={UC_MAX} on={v => onChange({...scene, w: v})} />
            <Stepper label="Layers" value={h} lo={1} hi={UC_MAX} on={v => onChange({...scene, h: v})} />
          </div>
          <div className={styles.controls}><Soft pressed={!!apart} off={h < 2} on={() => { const {apart: _a, ...rest} = scene; void _a; onChange(apart ? rest : {...rest, apart: true}) }}>{apart ? 'Push the layers together' : 'Pull the layers apart'}</Soft></div>
        </div>
      )}
    </div>
  )
}

/** Protractor: an angle that opens by dragging its ray, with a protractor that can be laid on it. */
export function Protractor({scene, onChange}: Props<'PRO'>) {
  const {deg, mid, guide, read} = scene, V: Pt = [260, 250], R = 200, svg = useRef<SVGSVGElement>(null), [held, setHeld] = useState(false)
  const at = (d: number, r: number): Pt => [V[0] + r * Math.cos((d * Math.PI) / 180), V[1] - r * Math.sin((d * Math.PI) / 180)]
  const open = (d: number) => { const to = Math.max(0, Math.min(180, Math.round(d))), {mid: m, ...rest} = scene; onChange?.(m !== undefined && m < to ? {...rest, deg: to, mid: m} : {...rest, deg: to}) }
  const drag = (e: ReactPointerEvent) => { const r = svg.current?.getBoundingClientRect(); if (!r || !onChange) return; const x = ((e.clientX - r.left) / r.width) * 520, y = ((e.clientY - r.top) / r.height) * 290; open((Math.atan2(V[1] - y, x - V[0]) * 180) / Math.PI < -90 ? 180 : (Math.atan2(V[1] - y, x - V[0]) * 180) / Math.PI) }
  const arc = (from: number, to: number, r: number) => { const a = at(from, r), b = at(to, r); return `M${a[0].toFixed(1)} ${a[1].toFixed(1)} A${r} ${r} 0 0 0 ${b[0].toFixed(1)} ${b[1].toFixed(1)}` }
  const end = at(deg, 215), toggle = (key: 'guide' | 'read') => { const {[key]: was, ...rest} = scene; onChange?.(was ? rest : {...rest, [key]: true}) }
  const {mid: _m, ...whole} = scene; void _m
  return (
    <div className={styles.fs}>
      <svg ref={svg} className={styles.kit} style={{...wide(520), touchAction: onChange ? 'none' : undefined}} viewBox="0 0 520 290" aria-hidden="true"
        onPointerDown={onChange ? e => { setHeld(true); e.currentTarget.setPointerCapture(e.pointerId); drag(e) } : undefined} onPointerMove={held ? drag : undefined} onPointerUp={() => setHeld(false)} onPointerCancel={() => setHeld(false)}>
        {guide && <g>
          <path d={`M${V[0] - R} ${V[1]} A${R} ${R} 0 0 1 ${V[0] + R} ${V[1]} Z`} fill="#dbeafe" fillOpacity={0.75} stroke={INK} strokeWidth={2} />
          {Array.from({length: 181}, (_, d) => { const a = at(d, R), b = at(d, R - (d % 10 === 0 ? 18 : d % 5 === 0 ? 12 : 7)); return <line key={d} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={INK} strokeWidth={d % 10 === 0 ? 1.6 : 0.7} /> })}
          {Array.from({length: 19}, (_, i) => { const p = at(i * 10, R - 32); return <text key={i} x={p[0]} y={p[1] + (i === 0 || i === 18 ? -4 : 4)} textAnchor="middle" fontSize={11} fontWeight={800} fill={INK}>{i * 10}</text> })}
        </g>}
        {deg > 0 && <path d={arc(0, deg, 44)} fill="none" stroke="#6d28d9" strokeWidth={3} />}
        {mid !== undefined && <><path d={arc(0, mid, 62)} fill="none" stroke="#e5484d" strokeWidth={3} /><line x1={V[0]} y1={V[1]} x2={at(mid, 205)[0]} y2={at(mid, 205)[1]} stroke="#e5484d" strokeWidth={4} strokeLinecap="round" /></>}
        <line x1={V[0]} y1={V[1]} x2={V[0] + 215} y2={V[1]} stroke={INK} strokeWidth={5} strokeLinecap="round" />
        <line x1={V[0]} y1={V[1]} x2={end[0]} y2={end[1]} stroke={INK} strokeWidth={5} strokeLinecap="round" />
        <circle cx={V[0]} cy={V[1]} r={7} fill={INK} />
        {onChange && <circle cx={end[0]} cy={end[1]} r={13} fill="#f7b733" stroke={INK} strokeWidth={2.5} style={{cursor: 'grab'}} />}
        {read && <text x={V[0] + 62 * Math.cos((deg * Math.PI) / 360)} y={V[1] - 62 * Math.sin((deg * Math.PI) / 360) - (deg < 20 ? 14 : 0)} textAnchor="middle" fontSize={20} fontWeight={900} fill="#6d28d9">{deg}°</text>}
      </svg>
      {onChange && (
        <div className={styles.fbControls}>
          <div className={styles.controls}>
            <Soft off={deg <= 0} on={() => open(deg - 10)} label="Close the angle 10 degrees">− 10°</Soft><Soft off={deg <= 0} on={() => open(deg - 1)} label="Close the angle 1 degree">− 1°</Soft>
            <Soft off={deg >= 180} on={() => open(deg + 1)} label="Open the angle 1 degree">+ 1°</Soft><Soft off={deg >= 180} on={() => open(deg + 10)} label="Open the angle 10 degrees">+ 10°</Soft>
          </div>
          <div className={styles.controls}>
            <Soft pressed={!!guide} on={() => toggle('guide')}>{guide ? 'Take the protractor off' : 'Put the protractor on'}</Soft>
            <Soft pressed={!!read} on={() => toggle('read')}>{read ? 'Hide the degrees' : 'Show the degrees'}</Soft>
            {mid === undefined ? <Soft off={deg < 2} on={() => onChange({...scene, mid: Math.max(1, Math.round(deg / 2))})}>+ A ray inside</Soft> : <Soft on={() => onChange(whole)}>− Ray inside</Soft>}
          </div>
          {mid !== undefined && <Stepper label="Ray inside" value={mid} lo={1} hi={deg - 1} by={5} on={v => onChange({...scene, mid: Math.max(1, Math.min(deg - 1, v))})} text={read ? `${mid}°` : ' '} />}
          {read && <span className={styles.fbNote} aria-live="polite">{deg}° is {angleKind(deg) === 'no opening' ? 'closed' : `${/^[ao]/.test(angleKind(deg)) ? 'an' : 'a'} ${angleKind(deg)} angle`}.</span>}
        </div>
      )}
    </div>
  )
}

const DEN_WORDS = (den: number) => partWords(2, den).slice(2)
/** Fraction towers: every tower's whole is the same height, cut into a different number of pieces that stack. */
export function FractionTowers({scene, onChange}: Props<'FT'>) {
  // The drawing is as tall as the tallest tower needs: one whole, or two when a tower goes past one whole.
  const {towers, labels} = scene, U = 150, colW = 96, base = (towers.some(t => t.n > t.den) ? 2 : 1) * U + 16, H = base + (labels ? 30 : 10)
  const setTower = (i: number, n: Partial<{den: number; n: number}>) => onChange?.({...scene, towers: towers.map((t, k) => { if (k !== i) return t; const next = {...t, ...n}; return {...next, n: Math.min(next.n, next.den * 2)} })})
  return (
    <div className={styles.fs}>
      <svg className={styles.kit} style={wide(Math.max(200, towers.length * colW + 40))} viewBox={`0 0 ${Math.max(200, towers.length * colW + 40)} ${H}`} aria-hidden="true">
        <line x1={8} y1={base} x2={Math.max(200, towers.length * colW + 40) - 8} y2={base} stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <line x1={8} y1={base - U} x2={Math.max(200, towers.length * colW + 40) - 8} y2={base - U} stroke="#8b5cf6" strokeWidth={1.5} strokeDasharray="5 5" />
        {towers.map((t, i) => { const x = 20 + i * colW + (Math.max(200, towers.length * colW + 40) - towers.length * colW - 40) / 2, hp = U / t.den
          return <g key={i}>
            <rect x={x + 14} y={base - U} width={56} height={U} fill="none" stroke="#c4b5fd" strokeWidth={1.5} strokeDasharray="4 4" />
            {Array.from({length: t.n}, (_, k) => <g key={k}>
              <rect x={x + 14} y={base - (k + 1) * hp} width={56} height={hp} rx={Math.min(5, hp / 4)} fill={FT_COLORS[t.den]} stroke={INK} strokeWidth={2} />
              {labels && hp >= 18 && (t.den === 1
                ? <text x={x + 42} y={base - (k + 0.5) * hp + 7} textAnchor="middle" fontSize={20} fontWeight={900} fill={INK}>1</text>
                : <g fontSize={hp >= 30 ? 13 : 10} fontWeight={900} fill={INK} textAnchor="middle"><text x={x + 42} y={base - (k + 0.5) * hp - 2}>1</text><line x1={x + 34} x2={x + 50} y1={base - (k + 0.5) * hp + 1} y2={base - (k + 0.5) * hp + 1} stroke={INK} strokeWidth={1.5} /><text x={x + 42} y={base - (k + 0.5) * hp + (hp >= 30 ? 14 : 11)}>{t.den}</text></g>)}
            </g>)}
            {labels && <text x={x + 42} y={base + 20} textAnchor="middle" fontSize={13} fontWeight={800} fill="#5b4f86">{DEN_WORDS(t.den)}</text>}
          </g> })}
      </svg>
      {onChange && (
        <div className={styles.fbControls}>
          {towers.map((t, i) => (
            <div key={i} className={styles.orgRow}>
              <Stepper label={`Tower ${i + 1}: pieces`} value={t.n} lo={0} hi={t.den * 2} on={v => setTower(i, {n: v})} />
              <Stepper label="Cut into" value={FT_DENS.indexOf(t.den as typeof FT_DENS[number])} lo={0} hi={FT_DENS.length - 1} on={v => setTower(i, {den: FT_DENS[v]})} text={DEN_WORDS(t.den)} />
            </div>
          ))}
          <div className={styles.controls}>
            <Soft off={towers.length >= FT_MAX.towers} on={() => onChange({...scene, towers: [...towers, {den: towers[towers.length - 1].den, n: 0}]})}>+ Tower</Soft>
            <Soft off={towers.length < 2} on={() => onChange({...scene, towers: towers.slice(0, -1)})}>− Tower</Soft>
            <Soft pressed={!!labels} on={() => onChange(labels ? {tool: 'FT', towers} : {tool: 'FT', towers, labels: true})}>{labels ? 'Hide the labels' : 'Show the labels'}</Soft>
          </div>
        </div>
      )}
    </div>
  )
}

const DARK_RODS = new Set([4, 6, 7, 8, 9])
/** Cuisenaire rods: ten lengths, each its own color, laid in rows that start at the same line. */
export function Rods({scene, onChange}: Props<'CR'>) {
  const {rows, values} = scene, u = 25, [picked, setPicked] = useState(rows.length - 1), row = Math.min(picked, rows.length - 1)
  const total = (r: number[]) => r.reduce((x, y) => x + y, 0), setRow = (i: number, r: number[]) => onChange?.({...scene, rows: rows.map((x, k) => (k === i ? r : x))})
  const fits = (n: number) => rows[row].length < CR_MAX.rods && total(rows[row]) + n <= CR_MAX.length
  return (
    <div className={styles.fs}>
      <svg className={styles.kit} style={wide(540)} viewBox={`0 0 540 ${rows.length * 42 + 18}`} aria-hidden={onChange ? undefined : true}>
        <line x1={20} y1={4} x2={20} y2={rows.length * 42 + 14} stroke={INK} strokeWidth={3} strokeLinecap="round" />
        {rows.map((r, i) => { let x = 20
          return <g key={i}>
            <rect x={14} y={9 + i * 42} width={516} height={36} rx={8} fill={onChange && i === row ? '#f5f3ff' : 'transparent'} stroke={onChange && i === row ? '#c4b5fd' : 'transparent'} strokeWidth={2}
              role={onChange ? 'button' : undefined} tabIndex={onChange ? 0 : undefined} aria-label={onChange ? `Row ${i + 1}${i === row ? ', chosen' : ''}` : undefined} className={onChange ? styles.kitPick : undefined}
              onClick={() => setPicked(i)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setPicked(i) } }} />
            {r.map((n, k) => { const at = x; x += n * u
              return <g key={k} role={onChange ? 'button' : undefined} aria-label={onChange ? `Take the ${RODS[n].name} rod off row ${i + 1}` : undefined} style={onChange ? {cursor: 'pointer'} : undefined} onClick={onChange ? () => { setPicked(i); setRow(i, r.filter((_, j) => j !== k)) } : undefined}>
                <rect x={at} y={13 + i * 42} width={n * u} height={28} rx={4} fill={RODS[n].color} stroke={INK} strokeWidth={2} />
                {values && <text x={at + (n * u) / 2} y={32 + i * 42} textAnchor="middle" fontSize={14} fontWeight={900} fill={DARK_RODS.has(n) ? '#fff' : INK}>{n}</text>}
              </g> })}
          </g> })}
      </svg>
      {onChange && (
        <div className={styles.fbControls}>
          <div className={styles.fbCut} role="group" aria-label={`Add a rod to row ${row + 1}`}>
            <span>Add to row {row + 1}</span>
            {Object.keys(RODS).map(Number).map(n => <button key={n} type="button" className={cx(styles.btn, styles.soft, styles.kitRod)} disabled={!fits(n)} aria-label={`Add a ${RODS[n].name} rod`} onClick={() => setRow(row, [...rows[row], n])}>
              <i style={{background: RODS[n].color, width: 8 + n * 5}} />{values ? n : ''}</button>)}
          </div>
          <div className={styles.controls}>
            <Soft off={rows.length >= CR_MAX.rows} on={() => { onChange({...scene, rows: [...rows, []]}); setPicked(rows.length) }}>+ Row</Soft>
            <Soft off={rows.length < 2} on={() => { onChange({...scene, rows: rows.filter((_, i) => i !== row)}); setPicked(Math.max(0, row - 1)) }}>− Row {row + 1}</Soft>
            <Soft off={!rows[row].length} on={() => setRow(row, [])}>Clear row {row + 1}</Soft>
            <Soft pressed={!!values} on={() => onChange(values ? {tool: 'CR', rows} : {tool: 'CR', rows, values: true})}>{values ? 'Hide the numbers' : 'Show the numbers'}</Soft>
          </div>
          <span className={styles.fbNote}>Tap a row to choose it. Tap a rod on the mat to take it off.</span>
        </div>
      )}
    </div>
  )
}
