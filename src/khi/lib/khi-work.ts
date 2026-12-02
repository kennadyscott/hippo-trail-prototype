/**
 * Work the tool (Hippo Know Hows, December 1, 2026): what it means for a student's picture to match the finished one, and how a tool is
 * handed to a student inside a problem. The problem itself (`Work`) is part of the lesson contract in khi-steps.ts.
 */
import { sceneNumber, type Scene } from './khi-steps.ts'
import { edSame } from './khi-draft.ts'
import { wdSame } from './khi-words.ts'
import { psSame } from './khi-passage.ts'

const same = (a: number[], b: number[]) => a.length === b.length && [...a].sort((x, y) => x - y).every((v, i) => v === [...b].sort((x, y) => x - y)[i])
/** Does the student's picture match the finished one? Only what the student can change on that tool is compared. */
export function workDone(scene: Scene, goal: Scene): boolean {
  if (scene.tool !== goal.tool) return false
  switch (scene.tool) {
    case 'GR': { const g = goal as typeof scene; return g.sel !== undefined || scene.sel !== undefined ? same(scene.sel ?? [], g.sel ?? []) && scene.vals.every((v, i) => v === g.vals[i]) : scene.kind === g.kind && scene.vals.length === g.vals.length && scene.vals.every((v, i) => v === g.vals[i]) }
    case 'AR': { const g = goal as typeof scene; return scene.rows === g.rows && scene.cols === g.cols && (scene.split ?? 0) === (g.split ?? 0) }
    case 'UT': { const g = goal as typeof scene, tinted = (s: typeof scene) => Object.keys(s.tint ?? {}).map(Number)
      // A shape being split: the colored part is what matters, whichever of the two parts was colored. Otherwise: the same squares covered.
      if (Object.keys(g.tint ?? {}).length) { const mine = tinted(scene), want = tinted(g), rest = g.tiles.filter(k => !want.includes(k)); return same(scene.tiles, g.tiles) && (same(mine, want) || same(mine, rest)) }
      return same(scene.tiles, g.tiles) }
    case 'NL': { const g = goal as typeof scene; return scene.at !== null && scene.at === g.at && (scene.den ?? 1) === (g.den ?? 1) && scene.min === g.min && scene.max === g.max }
    case 'SOL': return same(scene.picked, (goal as typeof scene).picked)
    case 'ED': return edSame(scene, goal as typeof scene)
    case 'WD': return wdSame(scene, goal as typeof scene)
    case 'PS': return psSame(scene, goal as typeof scene)
    case 'CG': { const g = goal as typeof scene, key = (p: [number, number]) => p[0] * 100 + p[1]; return same(scene.points.map(key), g.points.map(key)) }
    case 'PVT': return JSON.stringify(scene.rows) === JSON.stringify((goal as typeof scene).rows)
    case 'SD': return JSON.stringify(scene.parts) === JSON.stringify((goal as typeof scene).parts)
    case 'PPW': { const g = goal as typeof scene; return scene.whole === g.whole && scene.a === g.a }
    case 'IO': return JSON.stringify(scene.outs) === JSON.stringify((goal as typeof scene).outs)
    case 'FB': case 'FC': case 'FS': { const g = goal as typeof scene; return scene.den === g.den && scene.fill.length === g.fill.length }
    default: return sceneNumber(scene) !== null && sceneNumber(scene) === sceneNumber(goal)
  }
}
/**
 * The picture as a student works it inside a problem: the Toolkit's set-up choices are hidden, and each tool is worked by tapping.
 * These flags are never saved. A rectangle whose size is already the finished size is given, so its size steppers are hidden.
 */
export function workScene(scene: Scene, goal: Scene): Scene {
  switch (scene.tool) {
    case 'GR': return { ...scene, lesson: true, ...(goal.tool === 'GR' && goal.sel !== undefined ? { pick: true } : {}) }
    case 'AR': return { ...scene, lesson: true, ...(goal.tool === 'AR' && goal.rows === scene.rows && goal.cols === scene.cols && goal.split !== undefined ? { fixed: true } : {}) }
    case 'UT': return goal.tool === 'UT' && Object.keys(goal.tint ?? {}).length ? { ...scene, paint: true } : { ...scene, lesson: true }
    case 'FB': case 'FC': return { ...scene, tap: true }
    default: return scene
  }
}
/** The same picture without the flags a problem adds, as it would be saved or compared. */
export function plainScene(scene: Scene): Scene {
  const { lesson: _l, pick: _p, fixed: _f, paint: _a, tap: _t, ...rest } = scene as Scene & { lesson?: boolean; pick?: boolean; fixed?: boolean; paint?: boolean; tap?: boolean }
  void _l; void _p; void _f; void _a; void _t
  return rest as Scene
}
/** A number sentence cut at its blanks: the text before each blank, and the text after the last one. */
export const workParts = (eq: string): string[] => eq.split('__')
/** Are the typed numbers right? Two blanks with only a plus sign between them can be typed in either order (6 + 12 or 12 + 6). */
export function workAnswers(eq: string, typed: number[], want: number[]): boolean {
  if (typed.length !== want.length) return false
  const parts = workParts(eq), left = [...want]
  for (let i = 0; i < typed.length; i++) {
    if (typed[i] === left[i]) continue
    const j = i + 1
    if (j < left.length && parts[j]?.trim() === '+' && typed[i] === left[j] && typed[j] === left[i]) { [left[i], left[j]] = [left[j], left[i]]; continue }
    return false
  }
  return true
}
