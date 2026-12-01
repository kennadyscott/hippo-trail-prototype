/**
 * Geometric figures (tool SOL; Hippo Know Hows, December 1, 2026). Built for the two Classify Figures Know-Hows (TEKS 3.6A: classify and
 * sort two- and three-dimensional figures, including cones, cylinders, spheres, triangular and rectangular prisms, and cubes, by their
 * attributes, in formal geometric language). The team's notes on today's Know-Hows asked for the figures themselves: "Add visuals of
 * the figures in the answer choices" and "Add the shapes into the explanation".
 *
 * A scene is a tray of up to eight figures. picked: the figures chosen (a student taps a figure to choose it; a Show Me points to one).
 * names: each figure's name is written under it. This file is the pure part and stands alone (no imports), like khi-organizers.ts; the
 * drawing is src/components/khi-figures.tsx.
 */
export type Figure = { name: string; dim: 2 | 3; sides?: number; vertices: number; faces?: number; edges?: number; curved?: boolean; note: string }
export const FIGURES = {
  tri: { name: 'triangle', dim: 2, sides: 3, vertices: 3, note: '3 sides and 3 vertices' },
  rtri: { name: 'right triangle', dim: 2, sides: 3, vertices: 3, note: '3 sides, 3 vertices and one square corner' },
  sq: { name: 'square', dim: 2, sides: 4, vertices: 4, note: '4 equal sides and 4 square corners' },
  rect: { name: 'rectangle', dim: 2, sides: 4, vertices: 4, note: '4 sides and 4 square corners' },
  rhom: { name: 'rhombus', dim: 2, sides: 4, vertices: 4, note: '4 equal sides' },
  para: { name: 'parallelogram', dim: 2, sides: 4, vertices: 4, note: '4 sides, with opposite sides parallel' },
  trap: { name: 'trapezoid', dim: 2, sides: 4, vertices: 4, note: '4 sides, with exactly one pair of parallel sides' },
  pent: { name: 'pentagon', dim: 2, sides: 5, vertices: 5, note: '5 sides and 5 vertices' },
  hex: { name: 'hexagon', dim: 2, sides: 6, vertices: 6, note: '6 sides and 6 vertices' },
  oct: { name: 'octagon', dim: 2, sides: 8, vertices: 8, note: '8 sides and 8 vertices' },
  circ: { name: 'circle', dim: 2, sides: 0, vertices: 0, curved: true, note: 'a curved edge, with no sides and no vertices' },
  cube: { name: 'cube', dim: 3, faces: 6, edges: 12, vertices: 8, note: '6 square faces, 12 edges and 8 vertices' },
  rprism: { name: 'rectangular prism', dim: 3, faces: 6, edges: 12, vertices: 8, note: '6 rectangular faces, 12 edges and 8 vertices' },
  tprism: { name: 'triangular prism', dim: 3, faces: 5, edges: 9, vertices: 6, note: '5 faces (2 triangles and 3 rectangles), 9 edges and 6 vertices' },
  cone: { name: 'cone', dim: 3, faces: 1, edges: 1, vertices: 1, curved: true, note: '1 flat circular face, a curved surface and 1 vertex' },
  cyl: { name: 'cylinder', dim: 3, faces: 2, edges: 2, vertices: 0, curved: true, note: '2 flat circular faces and a curved surface' },
  sph: { name: 'sphere', dim: 3, faces: 0, edges: 0, vertices: 0, curved: true, note: 'a curved surface, with no flat faces, edges or vertices' },
} as const satisfies Record<string, Figure>
export type FigCode = keyof typeof FIGURES
export const FIG_CODES = Object.keys(FIGURES) as FigCode[]
export const isFigCode = (x: unknown): x is FigCode => typeof x === 'string' && x in FIGURES
export const SOL_MAX = 8
export type FigScene = { tool: 'SOL'; figs: FigCode[]; picked: number[]; names?: boolean }

/** A tray of figures with none chosen. */
export const figScene = (figs: FigCode[], more: { picked?: number[]; names?: boolean } = {}): FigScene => ({ tool: 'SOL', figs: figs.slice(0, SOL_MAX), picked: [...new Set(more.picked ?? [])].filter(i => i >= 0 && i < Math.min(figs.length, SOL_MAX)).sort((a, b) => a - b), ...(more.names ? { names: true } : {}) })
export const figBlank = (): FigScene => figScene(['tri', 'sq', 'rect', 'pent', 'hex', 'circ'])
/** The figures a Show Me can point to: mark chooses the figure in that place (1 is the first) or lets it go; 0 lets every figure go. */
export const FIG_MOVES: Array<[string, string]> = [['say', 'Just the caption'], ['jump', 'Point to only this figure: 2 is the second one'], ['mark', 'Point to one more figure (again lets it go; 0 lets them all go)']]
export function figMove(s: FigScene, act: string, value: number): FigScene {
  const i = Math.round(value) - 1
  if (act === 'jump') return i >= 0 && i < s.figs.length ? { ...s, picked: [i] } : s
  if (act !== 'mark') return s
  if (i < 0) return { ...s, picked: [] }
  if (i >= s.figs.length) return s
  return { ...s, picked: s.picked.includes(i) ? s.picked.filter(k => k !== i) : [...s.picked, i].sort((a, b) => a - b) }
}
/** What the tray says, for screen readers: the figures by what they look like in a problem, by name when names are shown. */
export function figReads(s: FigScene): string {
  const one = (c: FigCode, i: number) => `${s.names ? FIGURES[c].name : `figure ${i + 1}`}${s.picked.includes(i) ? ' (chosen)' : ''}`
  return `${s.figs.length} figures: ${s.figs.map(one).join(', ')}`
}
/** The limits a saved tray keeps. `bad` throws the caller's validation error. */
export function validateFigures(v: Record<string, unknown>, bad: (message: string) => never): FigScene {
  const figs = Array.isArray(v.figs) && v.figs.length >= 1 && v.figs.length <= SOL_MAX ? v.figs.map(f => (isFigCode(f) ? f : bad('That figure is not one the tray has.'))) : bad(`A tray holds 1 to ${SOL_MAX} figures.`)
  const picked = Array.isArray(v.picked) ? v.picked.map(i => (Number.isInteger(i) && (i as number) >= 0 && (i as number) < figs.length ? (i as number) : bad('A chosen figure must be one on the tray.'))) : bad('The chosen figures are missing.')
  return figScene(figs, { picked, names: v.names === true })
}
