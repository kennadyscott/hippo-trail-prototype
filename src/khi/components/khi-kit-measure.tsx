'use client'
/**
 * Hippo Basecamp measurement tools (Kennady, December 1, 2026: "I want to finish building all of our tools first"): rulers,
 * nonstandard measuring tools, balance scales, liquid volume tools, clocks, and coins and bills. Each tool's state is a KitScene
 * from src/lib/khi-kit.ts; this file only draws it. Without onChange a tool is a picture; with onChange it is hands-on.
 * Everything is drawn as SVG, so the small card size is the same picture, smaller.
 */
import {useEffect, useState, type CSSProperties, type ReactNode} from 'react'
import {BAL_MAX, BAL_WEIGHTS, CLK_STEPS, CN_MAX, LV_UNITS, MONEY, MONEY_KINDS, NS_MAX, NS_UNITS, THINGS, balSides, clockElapsed, clockHands, clockText, moneyText, moneyTotal, tickWords, type KitScene, type LVUnit, type Money, type NSUnit, type RulUnit} from '@/lib/khi-kit'
import {Chips, Stepper, cx} from './khi-organizers'
import styles from './khi-tools.module.css'

type Of<T extends KitScene['tool']> = Extract<KitScene, {tool: T}>
type Props<T extends KitScene['tool']> = {scene: Of<T>; onChange?: (s: KitScene) => void}
export const INK = '#24124f'
/** The drawing's full width; the stylesheet shrinks it for the small card size. */
export const wide = (px: number) => ({'--kit-w': `${px}px`}) as CSSProperties
export const Soft = ({children, on, off, pressed, label}: {children: ReactNode; on: () => void; off?: boolean; pressed?: boolean; label?: string}) => (
  <button type="button" className={cx(styles.btn, styles.soft)} disabled={off} aria-pressed={pressed} aria-label={label} onClick={on}>{children}</button>
)

/** Rulers: a thing lies along a ruler. It slides, so it can start at zero or somewhere else. */
export function Ruler({scene, onChange}: Props<'RUL'>) {
  const {unit, len, per, obj, at, thing} = scene, L = 30, W = 500, u = W / len, x = (ticks: number) => L + (ticks / per) * u, total = len * per
  const put = (n: Partial<Of<'RUL'>>) => { const s = {...scene, ...n}, size = Math.max(1, Math.min(s.obj, s.len * s.per)); onChange?.({...s, obj: size, at: Math.max(0, Math.min(s.at, s.len * s.per - size))}) }
  // Changing the marks keeps the thing's length as near as the new marks allow.
  const toPer = (p: number) => put({per: p, obj: Math.max(1, Math.round((obj / per) * p)), at: Math.round((at / per) * p)})
  const toUnit = (k: RulUnit) => onChange?.({...scene, unit: k, len: k === 'in' ? 12 : 15, per: 1, obj: Math.max(1, Math.min(Math.round(obj / per), k === 'in' ? 12 : 15)), at: 0})
  const tick = (i: number) => (i % per === 0 ? 24 : per === 10 ? (i % 5 === 0 ? 16 : 9) : i % (per / 2) === 0 ? 17 : 11)
  return (
    <div className={styles.fs}>
      <svg className={styles.kit} style={wide(560)} viewBox="0 0 560 150" aria-hidden="true">
        <line x1={x(at)} y1={22} x2={x(at)} y2={78} stroke="#8b5cf6" strokeWidth={1.5} strokeDasharray="4 4" /><line x1={x(at + obj)} y1={22} x2={x(at + obj)} y2={78} stroke="#8b5cf6" strokeWidth={1.5} strokeDasharray="4 4" />
        <rect x={x(at)} y={30} width={x(at + obj) - x(at)} height={28} rx={8} fill={THINGS[thing]} stroke={INK} strokeWidth={2.5} />
        {x(at + obj) - x(at) > 70 && <text x={(x(at) + x(at + obj)) / 2} y={49} textAnchor="middle" fontSize={14} fontWeight={800} fill={INK}>{thing}</text>}
        <rect x={L - 12} y={78} width={W + 24} height={58} rx={6} fill="#fde68a" stroke={INK} strokeWidth={2.5} />
        {Array.from({length: total + 1}, (_, i) => <line key={i} x1={x(i)} y1={78} x2={x(i)} y2={78 + tick(i)} stroke={INK} strokeWidth={i % per === 0 ? 2 : 1.2} />)}
        {Array.from({length: len + 1}, (_, i) => <text key={i} x={x(i * per)} y={122} textAnchor="middle" fontSize={len > 20 ? 10 : 14} fontWeight={800} fill={INK}>{i}</text>)}
        <text x={L + W + 6} y={133} textAnchor="end" fontSize={10} fontWeight={800} fill="#6b5a2e">{unit === 'in' ? 'inches' : 'cm'}</text>
      </svg>
      {onChange && (
        <div className={styles.fbControls}>
          <div className={styles.orgRow}>
            <Stepper label={`Slide the ${thing}`} value={at} lo={0} hi={total - obj} on={v => put({at: v})} text={at === 0 ? 'at 0' : `at ${tickWords(at, per)}`} />
            <Stepper label={`Length of the ${thing}`} value={obj} lo={1} hi={total - at} on={v => put({obj: v})} text=" " />
          </div>
          <Chips label="Ruler" value={unit} options={[['in', 'Inches'], ['cm', 'Centimeters']]} on={toUnit} />
          <Chips label="Marks" value={per} options={unit === 'in' ? [[1, 'Whole inches'], [2, 'Halves'], [4, 'Fourths']] : [[1, 'Whole centimeters'], [10, 'Millimeters']]} on={toPer} />
          <Chips label="Thing" value={thing} options={(Object.keys(THINGS) as Array<keyof typeof THINGS>).map(k => [k, k[0].toUpperCase() + k.slice(1)])} on={k => put({thing: k})} />
        </div>
      )}
    </div>
  )
}

/** Nonstandard measuring: same-size units laid end to end under a thing, starting at its left end. */
export function UnitRows({scene, onChange}: Props<'NS'>) {
  const {thing, obj, rows} = scene, L = 30, cell = 500 / NS_MAX.obj, H = 78 + rows.length * 50
  const most = (unit: NSUnit) => Math.ceil(NS_MAX.obj / NS_UNITS[unit].size)
  const setRow = (i: number, n: Partial<{unit: NSUnit; count: number}>) => onChange?.({...scene, rows: rows.map((r, k) => { if (k !== i) return r; const next = {...r, ...n}; return {...next, count: Math.min(next.count, most(next.unit))} })})
  return (
    <div className={styles.fs}>
      <svg className={styles.kit} style={wide(560)} viewBox={`0 0 560 ${H}`} aria-hidden="true">
        <line x1={L} y1={10} x2={L} y2={H - 8} stroke="#8b5cf6" strokeWidth={1.5} strokeDasharray="4 4" /><line x1={L + obj * cell} y1={10} x2={L + obj * cell} y2={H - 8} stroke="#8b5cf6" strokeWidth={1.5} strokeDasharray="4 4" />
        <rect x={L} y={20} width={obj * cell} height={30} rx={9} fill={THINGS[thing]} stroke={INK} strokeWidth={2.5} />
        {obj * cell > 70 && <text x={L + (obj * cell) / 2} y={40} textAnchor="middle" fontSize={14} fontWeight={800} fill={INK}>{thing}</text>}
        {rows.map((r, i) => { const w = NS_UNITS[r.unit].size * cell, y = 70 + i * 50
          return <g key={i}>{Array.from({length: r.count}, (_, k) => <g key={k}>
            <rect x={L + k * w + 1} y={y} width={w - 2} height={r.unit === 'cube' ? Math.min(34, w - 2) : 26} rx={r.unit === 'cube' ? 3 : r.unit === 'strip' ? 2 : 12} fill={NS_UNITS[r.unit].color} stroke={INK} strokeWidth={2} />
            {r.unit === 'clip' && <rect x={L + k * w + 7} y={y + 6} width={w - 18} height={14} rx={7} fill="none" stroke={INK} strokeWidth={1.6} />}
          </g>)}</g> })}
      </svg>
      {onChange && (
        <div className={styles.fbControls}>
          {rows.map((r, i) => (
            <div key={i} className={styles.orgRow}>
              <Stepper label={NS_UNITS[r.unit].plural[0].toUpperCase() + NS_UNITS[r.unit].plural.slice(1)} value={r.count} lo={0} hi={most(r.unit)} on={v => setRow(i, {count: v})} />
              <Chips label="Measure with" value={r.unit} options={(Object.keys(NS_UNITS) as NSUnit[]).map(k => [k, NS_UNITS[k].plural])} on={k => setRow(i, {unit: k, count: 0})} />
            </div>
          ))}
          <div className={styles.controls}>
            {rows.length < NS_MAX.rows ? <Soft on={() => onChange({...scene, rows: [...rows, {unit: rows[0].unit === 'clip' ? 'stick' : 'clip', count: 0}]})}>+ A second unit</Soft> : <Soft on={() => onChange({...scene, rows: rows.slice(0, 1)})}>− Second unit</Soft>}
            <Stepper label={`Length of the ${thing}`} value={obj} lo={2} hi={NS_MAX.obj} on={v => onChange({...scene, obj: v})} text=" " />
          </div>
        </div>
      )}
    </div>
  )
}

/** Balance: two pans on a beam that leans to the heavier side. A mystery box hides its weight. */
export function Balance({scene, onChange}: Props<'BAL'>) {
  const {box} = scene, {lean} = balSides(scene), a = ((lean === 'left' ? 1 : lean === 'right' ? -1 : 0) * 9 * Math.PI) / 180, P = {x: 280, y: 70}, B = 175
  const end = (side: 'left' | 'right') => ({x: P.x + (side === 'left' ? -1 : 1) * B * Math.cos(a), y: P.y + (side === 'left' ? 1 : -1) * B * Math.sin(a)})
  const take = (side: 'left' | 'right', i: number) => onChange?.({...scene, [side]: scene[side].filter((_, k) => k !== i)})
  const add = (side: 'left' | 'right', w: number) => onChange?.({...scene, [side]: [...scene[side], w]})
  const pan = (side: 'left' | 'right') => {
    const e = end(side), y = e.y + 96, items = scene[side], has = box?.side === side, startX = e.x - 78 + (has ? 46 : 0)
    return <g key={side}>
      <line x1={e.x} y1={e.y} x2={e.x - 80} y2={y} stroke={INK} strokeWidth={2} /><line x1={e.x} y1={e.y} x2={e.x + 80} y2={y} stroke={INK} strokeWidth={2} />
      <path d={`M${e.x - 88} ${y} H${e.x + 88} Q${e.x + 60} ${y + 24} ${e.x} ${y + 24} Q${e.x - 60} ${y + 24} ${e.x - 88} ${y} Z`} fill="#c4b5fd" stroke={INK} strokeWidth={2.5} />
      {has && box && <g><rect x={e.x - 80} y={y - 44} width={42} height={42} rx={box.name === 'apple' ? 21 : 5} fill={box.name === 'apple' ? '#f87171' : box.name === 'book' ? '#60a5fa' : box.name === 'bag' ? '#a3e635' : box.name === 'toy' ? '#f9a8d4' : '#d6b98c'} stroke={INK} strokeWidth={2.5} />
        <text x={e.x - 59} y={y - 17} textAnchor="middle" fontSize={box.name === 'box' ? 22 : 11} fontWeight={900} fill={INK}>{box.name === 'box' ? '?' : box.name}</text></g>}
      {items.map((w, i) => { const col = i % 5, row = Math.floor(i / 5), s = w === 10 ? 30 : w === 5 ? 26 : 22, cxp = startX + col * 32 + 15, top = y - 2 - row * 32 - s
        return <g key={i} role={onChange ? 'button' : undefined} aria-label={onChange ? `Take the ${w} off the ${side} pan` : undefined} onClick={onChange ? () => take(side, i) : undefined} style={onChange ? {cursor: 'pointer'} : undefined}>
          <rect x={cxp - s / 2} y={top} width={s} height={s} rx={5} fill={w === 10 ? '#f7b733' : w === 5 ? '#5eead4' : '#fff'} stroke={INK} strokeWidth={2} />
          <text x={cxp} y={top + s / 2 + 5} textAnchor="middle" fontSize={13} fontWeight={900} fill={INK}>{w}</text></g> })}
    </g>
  }
  const L = end('left'), R = end('right')
  return (
    <div className={styles.fs}>
      <svg className={styles.kit} style={wide(560)} viewBox="0 0 560 260" aria-hidden={onChange ? undefined : true}>
        <path d={`M${P.x - 46} 250 L${P.x} ${P.y} L${P.x + 46} 250 Z`} fill="#ddd3fb" stroke={INK} strokeWidth={2.5} />
        <line x1={L.x} y1={L.y} x2={R.x} y2={R.y} stroke={INK} strokeWidth={7} strokeLinecap="round" />
        <circle cx={P.x} cy={P.y} r={8} fill="#fff" stroke={INK} strokeWidth={3} />
        {pan('left')}{pan('right')}
      </svg>
      {onChange && (
        <div className={styles.fbControls}>
          {(['left', 'right'] as const).map(side => (
            <div key={side} className={styles.fbCut} role="group" aria-label={`${side} pan`}>
              <span>{side === 'left' ? 'Left pan' : 'Right pan'}</span>
              {BAL_WEIGHTS.map(w => <Soft key={w} off={scene[side].length >= BAL_MAX.items} on={() => add(side, w)} label={`Put a ${w} on the ${side} pan`}>+ {w}</Soft>)}
              <Soft off={!scene[side].length} on={() => take(side, scene[side].length - 1)} label={`Take one off the ${side} pan`}>Take one off</Soft>
            </div>
          ))}
          <span className={styles.fbNote} aria-live="polite">{lean === 'level' ? 'The pans are level.' : `The ${lean} pan is lower.`}</span>
        </div>
      )}
    </div>
  )
}

/** Liquid volume: one or two containers with a scale. Each pour is half a mark. */
export function Liquid({scene, onChange}: Props<'LV'>) {
  const {unit, max, by, level, other} = scene, levels = other === undefined ? [level] : [level, other], top = 30, tall = 220, unitH = tall / max
  const toUnit = (k: LVUnit) => { const set = k === 'mL' ? {max: 10, by: 100} : k === 'L' ? {max: 5, by: 1} : k === 'cups' ? {max: 4, by: 1} : {max: 8, by: 2}
    onChange?.({...scene, unit: k, ...set, level: Math.min(level, set.max * 2), ...(other === undefined ? {} : {other: Math.min(other, set.max * 2)})}) }
  const pour = (i: number, d: number) => { const v = Math.max(0, Math.min(max * 2, levels[i] + d)); onChange?.(i === 0 ? {...scene, level: v} : {...scene, other: v}) }
  const {other: _o, ...single} = scene; void _o
  return (
    <div className={styles.fs}>
      <svg className={styles.kit} style={wide(levels.length * 230)} viewBox={`0 0 ${levels.length * 230} 290`} aria-hidden="true">
        {levels.map((lv, i) => { const x = i * 230 + 80, h = (lv / 2) * unitH
          return <g key={i}>
            <rect x={x} y={top + tall - h} width={110} height={h} fill="#7dd3fc" />
            <path d={`M${x} ${top - 8} V${top + tall} H${x + 110} V${top - 8}`} fill="none" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
            {Array.from({length: max * 2 + 1}, (_, k) => <line key={k} x1={x} y1={top + tall - (k / 2) * unitH} x2={x + (k % 2 === 0 ? 22 : 12)} y2={top + tall - (k / 2) * unitH} stroke={INK} strokeWidth={k % 2 === 0 ? 2 : 1.2} />)}
            {Array.from({length: max + 1}, (_, k) => <text key={k} x={x - 8} y={top + tall - k * unitH + 4} textAnchor="end" fontSize={12} fontWeight={800} fill={INK}>{(k * by).toLocaleString('en-US')}</text>)}
            <text x={x + 55} y={top + tall + 24} textAnchor="middle" fontSize={13} fontWeight={800} fill="#5b4f86">{levels.length > 1 ? `${i === 0 ? 'A' : 'B'} · ${unit}` : unit}</text>
          </g> })}
      </svg>
      {onChange && (
        <div className={styles.fbControls}>
          {levels.map((lv, i) => (
            <div key={i} className={styles.fbCut} role="group" aria-label={levels.length > 1 ? `Container ${i === 0 ? 'A' : 'B'}` : 'Container'}>
              {levels.length > 1 && <span>{i === 0 ? 'A' : 'B'}</span>}
              <Soft off={lv >= max * 2} on={() => pour(i, 1)}>Pour in</Soft><Soft off={lv <= 0} on={() => pour(i, -1)}>Pour out</Soft><Soft off={lv <= 0} on={() => pour(i, -lv)}>Empty it</Soft>
            </div>
          ))}
          <Chips label="Marked in" value={unit} options={(Object.keys(LV_UNITS) as LVUnit[]).map(k => [k, LV_UNITS[k]])} on={toUnit} />
          <div className={styles.controls}>{other === undefined ? <Soft on={() => onChange({...scene, other: 0})}>+ A second container</Soft> : <Soft on={() => onChange(single)}>− Second container</Soft>}</div>
        </div>
      )}
    </div>
  )
}

const STEP_WORDS: Record<number, string> = {1: '1 minute', 5: '5 minutes', 15: '15 minutes', 30: 'Half an hour', 60: '1 hour'}
/** Clocks: an analog face whose hour hand moves with the minutes, with the digital time beside it unless it is hidden. */
export function Clock({scene, onChange}: Props<'CLK'>) {
  const {t, step, face, from} = scene, C = 150, hands = clockHands(t), at = (deg: number, r: number) => ({x: C + r * Math.sin((deg * Math.PI) / 180), y: C - r * Math.cos((deg * Math.PI) / 180)})
  const move = (d: number) => onChange?.({...scene, t: (((t + d) % 720) + 720) % 720})
  const hour = at(hands.hour, 62), minute = at(hands.minute, 98), was = from === undefined ? null : at(clockHands(from).minute, 98)
  const {from: _f, ...plain} = scene; void _f
  return (
    <div className={styles.fs}>
      <svg className={styles.kit} style={wide(face === 'both' ? 470 : 300)} viewBox={`0 0 ${face === 'both' ? 470 : 300} 300`} aria-hidden="true">
        <circle cx={C} cy={C} r={134} fill="#fff" stroke={INK} strokeWidth={6} />
        {Array.from({length: 60}, (_, i) => { const a = at(i * 6, 126), b = at(i * 6, i % 5 === 0 ? 112 : 119); return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={INK} strokeWidth={i % 5 === 0 ? 3 : 1.2} /> })}
        {Array.from({length: 12}, (_, i) => { const p = at((i + 1) * 30, 94); return <text key={i} x={p.x} y={p.y + 8} textAnchor="middle" fontSize={23} fontWeight={900} fill={INK}>{i + 1}</text> })}
        {was && <line x1={C} y1={C} x2={was.x} y2={was.y} stroke="#8b5cf6" strokeWidth={3} strokeDasharray="6 5" strokeLinecap="round" />}
        <line x1={C} y1={C} x2={hour.x} y2={hour.y} stroke={INK} strokeWidth={9} strokeLinecap="round" />
        <line x1={C} y1={C} x2={minute.x} y2={minute.y} stroke="#e5484d" strokeWidth={5} strokeLinecap="round" />
        <circle cx={C} cy={C} r={8} fill={INK} />
        {face === 'both' && <g>
          <rect x={312} y={108} width={146} height={64} rx={12} fill="#24124f" /><text x={385} y={153} textAnchor="middle" fontSize={40} fontWeight={900} fill="#a7f3d0" style={{fontVariantNumeric: 'tabular-nums'}}>{clockText(t)}</text>
          {from !== undefined && <><text x={385} y={198} textAnchor="middle" fontSize={13} fontWeight={800} fill="#5b4f86">Started at {clockText(from)}</text><text x={385} y={216} textAnchor="middle" fontSize={13} fontWeight={800} fill="#5b4f86">{clockElapsed(from, t)} minutes later</text></>}
        </g>}
      </svg>
      {onChange && (
        <div className={styles.fbControls}>
          <div className={styles.controls}>
            <Soft on={() => move(-step)} label={`Back ${STEP_WORDS[step].toLowerCase()}`}>◀ Back</Soft><Soft on={() => move(step)} label={`Forward ${STEP_WORDS[step].toLowerCase()}`}>Forward ▶</Soft>
          </div>
          <Chips label="Each tap moves" value={step} options={CLK_STEPS.map(k => [k, STEP_WORDS[k]])} on={k => onChange({...scene, step: k})} />
          <div className={styles.controls}>
            <Soft pressed={face === 'analog'} on={() => onChange({...scene, face: face === 'both' ? 'analog' : 'both'})}>{face === 'both' ? 'Hide the digital time' : 'Show the digital time'}</Soft>
            {from === undefined ? <Soft on={() => onChange({...scene, from: t})}>Mark this as the start</Soft> : <Soft on={() => onChange(plain)}>Clear the start</Soft>}
          </div>
        </div>
      )}
    </div>
  )
}

const COIN_SIZE: Record<string, number> = {penny: 46, nickel: 50, dime: 42, quarter: 56, 'half-dollar': 64}
const COIN_FILL: Record<string, string> = {penny: '#c98a5b', nickel: '#cbd5e1', dime: '#d1d5db', quarter: '#cbd5e1', 'half-dollar': '#d1d5db'}
const isBill = (k: Money) => k.startsWith('bill')
/** The real coin and bill pictures (src/lib/money-art.ts) are loaded when a money mat is first drawn, so other tools do not carry them. */
function useMoneyArt(): Record<string, string> | null {
  const [art, setArt] = useState<Record<string, string> | null>(null)
  useEffect(() => { let on = true; import('@/lib/money-art').then(m => { if (on) setArt(m.MONEY_ART) }).catch(() => {}); return () => { on = false } }, [])
  return art
}
/** Where each coin and bill sits: left to right, wrapping at the mat's edge. */
function layMoney(items: Money[], W: number) {
  const spots: Array<{k: Money; x: number; y: number; w: number; h: number}> = []
  let x = 18, y = 14
  for (const k of items) { const w = isBill(k) ? 126 : COIN_SIZE[k], h = isBill(k) ? 54 : COIN_SIZE[k]; if (x + w > W - 18) { x = 18; y += 72 } spots.push({k, x, y: y + (64 - h) / 2, w, h}); x += w + 10 }
  return {spots, bottom: y}
}
/** Coins and bills on a mat. Until the pictures load a coin is a plain disc with no value on it. */
export function Coins({scene, onChange}: Props<'CN'>) {
  const {items, side, total} = scene, art = useMoneyArt(), W = 560
  const {spots, bottom} = layMoney(items, W), H = Math.max(96, bottom + 82), {total: _t, ...flat} = scene; void _t
  const pic = (k: Money) => art?.[isBill(k) ? k : `${k}-${side}`]
  return (
    <div className={styles.fs}>
      <svg className={styles.kit} style={wide(W)} viewBox={`0 0 ${W} ${H + (total ? 34 : 0)}`} aria-hidden={onChange ? undefined : true}>
        <rect x={3} y={3} width={W - 6} height={H - 6} rx={14} fill="#ecfdf5" stroke={INK} strokeWidth={2.5} />
        {!items.length && <text x={W / 2} y={H / 2 + 5} textAnchor="middle" fontSize={15} fontWeight={800} fill="#5b4f86">The mat is empty</text>}
        {spots.map((s, i) => <g key={i} role={onChange ? 'button' : undefined} aria-label={onChange ? `Take the ${MONEY[s.k].name} off the mat` : undefined} onClick={onChange ? () => onChange({...scene, items: items.filter((_, k) => k !== i)}) : undefined} style={onChange ? {cursor: 'pointer'} : undefined}>
          {pic(s.k) ? <image href={pic(s.k)} x={s.x} y={s.y} width={s.w} height={s.h} preserveAspectRatio="xMidYMid meet" />
            : isBill(s.k) ? <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={4} fill="#bbf7d0" stroke={INK} strokeWidth={2} />
            : <circle cx={s.x + s.w / 2} cy={s.y + s.h / 2} r={s.w / 2 - 1} fill={COIN_FILL[s.k]} stroke={INK} strokeWidth={2} />}
        </g>)}
        {total && <text x={W / 2} y={H + 24} textAnchor="middle" fontSize={22} fontWeight={900} fill={INK}>Total: {moneyText(moneyTotal(items))}</text>}
      </svg>
      {onChange && (
        <div className={styles.fbControls}>
          <div className={styles.fbCut} role="group" aria-label="Add a coin or bill">
            <span>Add</span>
            {MONEY_KINDS.map(k => <Soft key={k} off={items.length >= CN_MAX} on={() => onChange({...scene, items: [...items, k]})} label={`Add a ${MONEY[k].name}`}>{isBill(k) ? `$${MONEY[k].cents / 100} bill` : MONEY[k].name[0].toUpperCase() + MONEY[k].name.slice(1)}</Soft>)}
          </div>
          <div className={styles.controls}>
            <Soft on={() => onChange({...scene, side: side === 'front' ? 'back' : 'front'})}>{side === 'front' ? 'Turn the coins over' : 'Show the fronts'}</Soft>
            <Soft off={items.length < 2} on={() => onChange({...scene, items: [...items].sort((a, b) => MONEY[b].cents - MONEY[a].cents)})}>Sort, greatest first</Soft>
            <Soft pressed={!!total} on={() => onChange(total ? flat : {...flat, total: true})}>{total ? 'Hide the total' : 'Show the total'}</Soft>
            <Soft off={!items.length} on={() => onChange({...scene, items: []})}>Clear</Soft>
            {items.length >= CN_MAX && <span className={styles.fbNote}>The mat holds {CN_MAX}.</span>}
          </div>
        </div>
      )}
    </div>
  )
}
