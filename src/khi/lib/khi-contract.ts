/**
 * KnowHippo intervention ("Hippo Basecamp"): the skill map and review shapes the pages read, and the save body.
 * docs/knowhippo-intervention.md. Storage: scripts/knowhippo-intervention.sql. The lesson itself: src/lib/khi-steps.ts.
 */
import { KhiValidation, fitLabel, lessonFit, skillRecipe, validateLesson, type LessonSteps } from './khi-steps.ts'
export { KhiValidation }

/** The team's review of a lesson, kept in the publisher review storage (kind khi-lesson, record = skill Id), like the Know-How review. */
export const KHI_REVIEW_KIND = 'khi-lesson' as const
/** none = no lesson saved yet (the builder starts from a draft); then To review, Approved, Feedback or Stuck. */
export type KhiStatus = 'none' | 'to-review' | 'approved' | 'feedback' | 'stuck'
/** The saved-lesson statuses the Paths page can filter by (a plain module, so the server page can read it). */
export const KHI_PATH_STATUSES = ['to-review', 'feedback', 'stuck', 'approved'] as const
export type KhiPathStatus = typeof KHI_PATH_STATUSES[number]
export const khiStatusLabel: Record<KhiStatus, string> = { none: 'Not started', 'to-review': 'To review', approved: 'Approved', feedback: 'Feedback', stuck: 'Stuck' }

export type KhiCategory = { code: string; zone: string; name: string; order: number; levels: { levelNo: number; grade: string | null }[] }
export type KhiTool = { code: string; name: string; group: string; onList: boolean; order: number }
export type KhiStandard = { code: string; description: string; main: boolean }
export type KhiSkill = {
  id: number; code: string; category: string; level: number; name: string; order: number
  tools: string[]; prereqs: string[]; standards: KhiStandard[]
  lesson: { version: number; updatedOn: string } | null
  status: KhiStatus
  /** Which of the five steps are approved, in lesson order. */
  stepsApproved: boolean[]
}
export type KhiMap = { zones: string[]; categories: KhiCategory[]; tools: KhiTool[]; skills: KhiSkill[]; stateName: string }

/** One of a state's standards, for the coverage check on Rules & tools. */
export type KhiStateStandard = { code: string; grade: string; description: string }
export type KhiNote = { id: number; kind: 'feedback' | 'stuck'; note: string; by: string; on: string }
/**
 * Step-by-step approval (Kennady, November 27, 2026: "approve each component here rather than the whole thing at once. Then once each
 * section is approved, the whole thing is approved"). Each of the five steps is a tick in the lesson's review checklist (keys step-1 to
 * step-5, kept with who and when by the publisher review storage). The lesson's own sign-off is written when the fifth step is approved
 * and withdrawn when any step is un-approved. `steps` is in lesson order.
 */
export const KHI_STEP_KEYS = ['step-1', 'step-2', 'step-3', 'step-4', 'step-5'] as const
export type KhiStepMark = { by: string; on: string } | null
export type KhiReview = { status: Exclude<KhiStatus, 'none'>; approved: { by: string; on: string } | null; notes: KhiNote[]; steps: KhiStepMark[] }
export const NO_STEPS: KhiStepMark[] = [null, null, null, null, null]
/** One audited write to the publisher review storage (kind khi-lesson, record = skill Id). */
export type KhiReviewWrite = { action: 'tick'; checklist: string[] } | { action: 'sign-off'; revision: string } | { action: 'withdraw' } | { action: 'resolve'; flagId: number; resolutionNote: string }
/** The writes for approving or un-approving one step (1-5), in order. Approving the last open step also approves the lesson. */
export function khiStepPlan(review: Pick<KhiReview, 'approved' | 'notes' | 'steps'>, step: number, approve: boolean, revision: string): KhiReviewWrite[] {
  if (!Number.isInteger(step) || step < 1 || step > 5) throw new KhiValidation('Choose one of the five steps.')
  const on = KHI_STEP_KEYS.map((_, i) => i === step - 1 ? approve : !!review.steps[i]), checklist = KHI_STEP_KEYS.filter((_, i) => on[i])
  if (!approve) return [...(review.approved ? [{ action: 'withdraw' } as const] : []), { action: 'tick', checklist }]
  const out: KhiReviewWrite[] = [{ action: 'tick', checklist }]
  if (on.every(Boolean)) {
    for (const n of review.notes) out.push({ action: 'resolve', flagId: n.id, resolutionNote: 'Approved' })
    if (!review.approved) out.push({ action: 'sign-off', revision })
  }
  return out
}
/** One skill's lesson for the builder: the saved lesson (or null: the page drafts one), its version and review. */
export type KhiLessonDetail = { skill: KhiSkill; prereq: KhiSkill | null; steps: LessonSteps | null; version: number; revision: string | null; review: KhiReview | null }

export const ZONES = ['Whole Numbers', 'Operations', 'Fractions & Decimals', 'Algebraic Thinking', 'Geometry', 'Measurement', 'Data'] as const

/** The save body the API accepts: one lesson at the version it was opened at. */
export type KhiSaveBody = { action: 'save'; kind: 'lesson'; skillId: number; version: number; steps: LessonSteps }
export function validateKhiSave(v: unknown): KhiSaveBody {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new KhiValidation('Invalid save request.')
  const o = v as Record<string, unknown>
  if (Object.keys(o).sort().join(',') !== 'action,kind,skillId,steps,version' || o.action !== 'save' || o.kind !== 'lesson') throw new KhiValidation('Invalid save request.')
  if (!Number.isInteger(o.skillId) || (o.skillId as number) < 1) throw new KhiValidation('Choose a skill.')
  if (!Number.isInteger(o.version) || (o.version as number) < 0) throw new KhiValidation('Reload before saving.')
  return { action: 'save', kind: 'lesson', skillId: o.skillId as number, version: o.version as number, steps: validateLesson(o.steps) }
}

/** Toolkit page: one manipulative with where it is used, so it can be found by type, skill category or grade. */
export type KhiToolSkill = { code: string; name: string; category: string; grade: string; main: boolean }
export type KhiToolInfo = KhiTool & { built: boolean; skills: KhiToolSkill[]; grades: string[]; categories: string[]; mainFor: number }
export const KHI_TOOL_BROWSE = ['type', 'category', 'grade'] as const
export type KhiToolBrowse = typeof KHI_TOOL_BROWSE[number]
export const khiToolBrowseLabel: Record<KhiToolBrowse, string> = { type: 'Type of tool', category: 'Skill category', grade: 'Grade' }
const gradeNo = (g: string) => (g === 'K' ? 0 : Number(g))
/** "K–2" when the grades run together, "K, 1, 5" when they do not. */
export function khiGradeSpan(grades: string[]): string {
  const g = [...grades].sort((a, b) => gradeNo(a) - gradeNo(b))
  if (!g.length) return ''
  const together = g.every((x, i) => i === 0 || gradeNo(x) === gradeNo(g[i - 1]) + 1)
  return g.length > 2 && together ? `${g[0]}–${g[g.length - 1]}` : g.join(', ')
}
/** Every tool with the skills, grades and categories that use it. Built tools first, then the most used. */
export function khiToolIndex(map: Pick<KhiMap, 'categories' | 'tools' | 'skills'>, built: readonly string[]): KhiToolInfo[] {
  const cat = new Map(map.categories.map(c => [c.code, c]))
  return map.tools.map((t): KhiToolInfo => {
    const skills = map.skills.filter(s => s.tools.includes(t.code)).map((s): KhiToolSkill => ({ code: s.code, name: s.name, category: s.category, grade: cat.get(s.category)?.levels.find(l => l.levelNo === s.level)?.grade ?? '', main: s.tools[0] === t.code }))
    const grades = [...new Set(skills.map(s => s.grade).filter(Boolean))].sort((a, b) => gradeNo(a) - gradeNo(b))
    const categories = map.categories.filter(c => skills.some(s => s.category === c.code)).sort((a, b) => a.order - b.order).map(c => c.code)
    return { ...t, built: built.includes(t.code), skills, grades, categories, mainFor: skills.filter(s => s.main).length }
  }).sort((x, y) => Number(y.built) - Number(x.built) || y.skills.length - x.skills.length || x.order - y.order)
}
export type KhiToolGroup = { key: string; label: string; note?: string; tools: KhiToolInfo[] }
/** The toolkit in groups. By type each tool is in one group; by category or grade it is in every group that uses it. Empty groups are left out. */
export function khiToolGroups(tools: KhiToolInfo[], by: KhiToolBrowse, map: Pick<KhiMap, 'categories'>): KhiToolGroup[] {
  const groups: KhiToolGroup[] = by === 'type'
    ? [...new Set([...tools].sort((a, b) => a.order - b.order).map(t => t.group))].map(g => ({ key: g, label: g, tools: tools.filter(t => t.group === g) }))
    : by === 'category'
      ? [...map.categories].sort((a, b) => a.order - b.order).map(c => ({ key: c.code, label: c.name, note: c.zone, tools: tools.filter(t => t.categories.includes(c.code)) }))
      : ['K', '1', '2', '3', '4', '5'].map(g => ({ key: g, label: g === 'K' ? 'Kindergarten' : `Grade ${g}`, tools: tools.filter(t => t.grades.includes(g)) }))
  return groups.filter(g => g.tools.length > 0)
}
/** Does a tool match what was typed: its name, type, code, a category that uses it, or a skill that uses it. */
export function khiToolMatches(t: KhiToolInfo, text: string, map: Pick<KhiMap, 'categories'>): boolean {
  const q = text.trim().toLowerCase()
  if (!q) return true
  const cats = map.categories.filter(c => t.categories.includes(c.code)).map(c => `${c.name} ${c.zone}`)
  return [t.name, t.group, t.code, ...cats, ...t.skills.map(s => `${s.code} ${s.name}`)].some(x => x.toLowerCase().includes(q))
}

/**
 * Where a skill's lesson stands, in the words of what to do next (Kennady, November 28, 2026: skills said "Ready to build" although
 * their draft was already there to open). A draft is made from the plan the moment a skill is opened, so a ready skill with nothing
 * saved reads "Draft ready to review"; a saved lesson reads its review status; anything else says what it waits on. A ready skill whose
 * family has not been planned with her yet (no recipe) is a rough draft made from general rules, and says so.
 */
export type KhiStage = 'waiting' | 'rough' | 'draft' | 'review' | 'fix' | 'approved'
export const khiStageLabel: Record<KhiStage, string> = { waiting: 'Waiting on a tool or a plan', rough: 'Rough draft, family not planned', draft: 'Draft ready to review', review: 'Saved, in review', fix: 'Needs a fix', approved: 'Approved' }
export function khiSkillStage(s: Pick<KhiSkill, 'code' | 'name' | 'level' | 'category' | 'tools' | 'status' | 'stepsApproved'>, toolName: (code: string) => string = c => c): { stage: KhiStage; label: string } {
  if (s.status === 'approved') return { stage: 'approved', label: 'Approved' }
  if (s.status === 'feedback' || s.status === 'stuck') return { stage: 'fix', label: khiStatusLabel[s.status] }
  if (s.status === 'to-review') { const ok = s.stepsApproved.filter(Boolean).length; return { stage: 'review', label: ok ? `${ok} of 5 steps approved` : 'Saved, to review' } }
  const fit = lessonFit({ code: s.code, name: s.name, levelNo: s.level, categoryCode: s.category, tools: s.tools })
  if (!fit.ready) return { stage: 'waiting', label: fitLabel(fit, toolName) }
  return skillRecipe({ name: s.name, categoryCode: s.category }) ? { stage: 'draft', label: 'Draft ready to review' } : { stage: 'rough', label: 'Rough draft. Its family is not planned yet' }
}
/**
 * The standards map (Kennady, November 28, 2026: "every standard and how it maps to what we have built for intervention"). One row for
 * each of the state's standards: the skills tagged to it and how far the standard's lessons are. A standard is as far along as the
 * least finished of its main skills (the skills that teach it; "also" skills only touch it); with no skill it is not on the map.
 */
export type KhiStandardState = 'off' | KhiStage
export const khiStandardStateLabel: Record<KhiStandardState, string> = { off: 'Not on the map', ...khiStageLabel }
export const KHI_STANDARD_STATES: KhiStandardState[] = ['off', 'waiting', 'rough', 'draft', 'review', 'fix', 'approved']
export type KhiStandardSkill = { code: string; name: string; category: string; level: number; main: boolean; stage: KhiStage; label: string }
export type KhiStandardRow = { code: string; grade: string; description: string; skills: KhiStandardSkill[]; state: KhiStandardState }
const STAGE_RANK: KhiStage[] = ['waiting', 'rough', 'draft', 'fix', 'review', 'approved']
/** `standards` is the state's whole list. Without it (local preview) the rows are the standards tagged to skills, so nothing is off the map. */
export function khiStandardsMap(map: Pick<KhiMap, 'skills'>, standards: KhiStateStandard[] | null, toolName: (code: string) => string = c => c): KhiStandardRow[] {
  const bySkill = new Map<string, KhiStandardSkill[]>(), text = new Map<string, string>()
  for (const s of map.skills) { const st = khiSkillStage(s, toolName); for (const t of s.standards) { if (!bySkill.has(t.code)) bySkill.set(t.code, []); bySkill.get(t.code)!.push({ code: s.code, name: s.name, category: s.category, level: s.level, main: t.main, ...st }); if (t.description) text.set(t.code, t.description) } }
  const list = standards ?? [...bySkill.keys()].map(code => ({ code, grade: /^K/i.test(code) ? 'K' : (/^\d/.exec(code)?.[0] ?? ''), description: text.get(code) ?? '' }))
  const gradeNo = (g: string) => (g === 'K' ? 0 : Number(g) || 9)
  return list.map((t): KhiStandardRow => {
    const skills = (bySkill.get(t.code) ?? []).sort((a, b) => Number(b.main) - Number(a.main) || a.code.localeCompare(b.code, undefined, { numeric: true }))
    const teach = skills.some(k => k.main) ? skills.filter(k => k.main) : skills
    const state: KhiStandardState = teach.length ? STAGE_RANK[Math.min(...teach.map(k => STAGE_RANK.indexOf(k.stage)))] : 'off'
    return { code: t.code, grade: t.grade, description: t.description || text.get(t.code) || '', skills, state }
  }).sort((a, b) => gradeNo(a.grade) - gradeNo(b.grade) || a.code.localeCompare(b.code, undefined, { numeric: true }))
}
