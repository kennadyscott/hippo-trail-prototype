'use client'
import Link from 'next/link'
import {useCallback,useMemo,useState} from 'react'
import {useRouter} from 'next/navigation'
import {ToolView} from './khi-tools'
import {LessonPreview,Rich,StepView,khiFont,type StepNo} from './khi-player'
/** What a number box holds: 0 to the biggest number a lesson can use, whole or with up to three decimal places (Grades 4 and 5). */
const boxNum=(v:string)=>Math.max(0,Math.min(NUM_MAX,Math.round((Number(v)||0)*1000)/1000))
import {blankScene,workBlanks,type Scene,type Work} from '@/lib/khi-steps'
import {orderAnswer,multAnswer,multForm,multParts,factDen,FB_DENS,FB_MAX,FC_MAX,fbScene,fcScene,fcPieces,fsScene,fsWays,FS_WAYS,FS_WAY_NAMES,type FSWay,fracText,fractionPrompt,isFraction,partsOpen,NUM_MAX,pvcScene,GROUP_WORDS,lookParts,pileEach,BUILT_TOOLS,DEFAULT_HINTS,HINT_KEYS,HINT_LABELS,MOVE_OPTIONS,STEP_NAMES,TRAIL_NAME,countsSets,draftItem,draftLesson,draftShowMe,fitLabel,isBuiltTool,lessonFit,likeProblem,problemPrompt,shownNumber,shownScene,fillSeq,hearChoices,numberName,type LookShown,pileScene,PILE_LOOKS,type PileLayout,type PileLook,type PileWay,PROBLEM_KINDS,type Item,type LessonSteps,type Move,type Problem,type ProblemKind,type ToolCode} from '@/lib/khi-steps'
import {KHI_REVIEW_KIND,NO_STEPS,khiStatusLabel,khiStepPlan,type KhiLessonDetail,type KhiMap,type KhiSkill} from '@/lib/khi-contract'
import {knowHowSteps} from '@/lib/know-how-review'
import {FIGURES,FIG_CODES,SOL_MAX,figBlank,figScene} from '@/lib/khi-figures'
import {edCarry,edParse,edText,type EDScene} from '@/lib/khi-draft'
import {wdParse,wdStart,wdText,type WDScene} from '@/lib/khi-words'
import {psParse,psStart,psText,type PSScene} from '@/lib/khi-passage'
import styles from './khi.module.css'
import {GameEditor} from './khi-game-editor'
import {GameStopView} from './khi-games'
import {GAMES,gameFor} from '@/lib/khi-games'
/**
 * KnowHippo intervention lesson builder (docs/knowhippo-intervention.md). Kennady, November 26, 2026, on how a publisher builds a lesson:
 * the draft comes from the skill map, the publisher plays it the way students will see it, fixes what is off, then approves.
 * Left: the five steps. Middle: the step's editor. Right: a quick preview of the step. "Preview lesson" opens the full student look with
 * Approve / Feedback / Stuck / Edit this step on top.
 */
type Data=KhiLessonDetail&{map:KhiMap}
const draftOf=(s:KhiSkill)=>({code:s.code,name:s.name,levelNo:s.level,categoryCode:s.category,tools:s.tools})
const nid=(p:string)=>`${p}${Math.random().toString(36).slice(2,9)}`
const toolName=(map:KhiMap,code:string)=>map.tools.find(t=>t.code===code)?.name??code
async function post(url:string,body:unknown){const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({requestId:crypto.randomUUID(),body})});const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'Could not save. Try again in a moment.');return j}

export function KhiLessonBuilder({data,initial,canEdit,preview,startStep,openPreview}:{data:Data;initial:LessonSteps;canEdit:boolean;preview:boolean;startStep:StepNo;openPreview:boolean}){
 const router=useRouter(),{skill,map}=data
 const fresh=useCallback(()=>draftLesson(draftOf(skill),data.prereq?draftOf(data.prereq):null),[skill,data.prereq])
 const [steps,setSteps]=useState<LessonSteps>(initial),[step,setStep]=useState<StepNo>(startStep),[dirty,setDirty]=useState(!data.steps),[gameTab,setGameTab]=useState(false)
 const [busy,setBusy]=useState(false),[msg,setMsg]=useState<{text:string;error?:boolean}|null>(null),[full,setFull]=useState(openPreview),[note,setNote]=useState<null|'feedback'|'stuck'>(null),[noteText,setNoteText]=useState('')
 // The quick preview starts over whenever the lesson changes at all (a number changed for another of the same length included).
 const sig=useMemo(()=>{let h=5381;const t=JSON.stringify(steps);for(let k=0;k<t.length;k++)h=((h*33)^t.charCodeAt(k))>>>0;return h.toString(36)},[steps])
 const cat=map.categories.find(c=>c.code===skill.category),grade=cat?.levels.find(l=>l.levelNo===skill.level)?.grade
 const fit=lessonFit({code:skill.code,name:skill.name,levelNo:skill.level,categoryCode:skill.category,tools:skill.tools})
 const built=skill.tools.filter(isBuiltTool) as ToolCode[],toolChoices=(built.length?built:[...BUILT_TOOLS]) as ToolCode[]
 const edit=(f:(s:LessonSteps)=>LessonSteps)=>{setSteps(s=>f(structuredClone(s)));setDirty(true);setMsg(null)}
 const status=data.review?.status??'none'
 async function save(){
  setBusy(true);setMsg(null)
  try{await post('/api/knowhippo/intervention',{action:'save',kind:'lesson',skillId:skill.id,version:data.version,steps});setDirty(false);setMsg({text:'Saved. It is now To review.'});router.refresh()}
  catch(e){setMsg({text:e instanceof Error?e.message:'Could not save.',error:true})}finally{setBusy(false)}
 }
 async function decide(decision:'approved'|'feedback'|'stuck',text=''){
  if(!data.review||!data.revision)return
  setBusy(true);setMsg(null)
  try{
   const plan=decision==='approved'?knowHowSteps(data.review,{to:'approved',revision:data.revision}):knowHowSteps(data.review,{to:decision,note:text})
   for(const s of plan)await post('/api/publisher-review',{kind:KHI_REVIEW_KIND,recordId:skill.id,...s})
   setNote(null);setNoteText('');setMsg({text:decision==='approved'?'Approved.':`Marked ${decision==='stuck'?'Stuck':'Feedback'}.`});router.refresh()
  }catch(e){setMsg({text:e instanceof Error?e.message:'Could not save the review.',error:true})}finally{setBusy(false)}
 }
 // Step-by-step approval (Kennady, November 27, 2026): each step is approved on its own; the fifth approval approves the lesson.
 const marks=data.review?.steps??NO_STEPS,okCount=marks.filter(Boolean).length
 async function approveStep(k:StepNo,approve:boolean){
  if(!data.review||!data.revision)return
  setBusy(true);setMsg(null)
  try{
   const plan=khiStepPlan(data.review,k,approve,data.revision)
   for(const w of plan)await post('/api/publisher-review',{kind:KHI_REVIEW_KIND,recordId:skill.id,...w})
   const n=okCount+(approve?(marks[k-1]?0:1):(marks[k-1]?-1:0))
   setMsg({text:!approve?`${STEP_NAMES[k-1]} is back to review.`:n===5?'All five steps are approved. The lesson is approved.':`${STEP_NAMES[k-1]} approved. ${n} of 5 steps.`});router.refresh()
  }catch(e){setMsg({text:e instanceof Error?e.message:'Could not save the review.',error:true})}finally{setBusy(false)}
 }
 const reviewBlocked=!canEdit?'Only V2 editors can review lessons.':dirty?'Save your changes before reviewing.':!data.review?'Save the lesson before reviewing it.':null
 const reviewButtons=(dark:boolean)=><div className={styles.revActions}>
  <span className={styles.statusPill} data-status={status}>{khiStatusLabel[status]}</span>
  <span className={styles.stepCount} data-all={okCount===5}>{okCount} of 5 steps approved</span>
  {marks[step-1]?<button type="button" className={styles.btn} disabled={busy||!!reviewBlocked} title={reviewBlocked??undefined} onClick={()=>approveStep(step,false)}>Un-approve {STEP_NAMES[step-1]}</button>
   :<button type="button" className={styles.btnGood} disabled={busy||!!reviewBlocked} title={reviewBlocked??undefined} onClick={()=>approveStep(step,true)}>Approve step {step} · {STEP_NAMES[step-1]}</button>}
  {okCount===5&&status!=='approved'&&<button type="button" className={styles.btnGood} disabled={busy||!!reviewBlocked} title={reviewBlocked??undefined} onClick={()=>decide('approved')}>Approve lesson</button>}
  <button type="button" className={styles.btnWarn} disabled={busy||!!reviewBlocked} title={reviewBlocked??undefined} onClick={()=>setNote('feedback')}>Feedback</button>
  <button type="button" className={styles.btnBad} disabled={busy||!!reviewBlocked} title={reviewBlocked??undefined} onClick={()=>setNote('stuck')}>Stuck</button>
  {reviewBlocked&&<span className={dark?styles.revWhyDark:styles.revWhy}>{reviewBlocked}</span>}
  {note&&<form className={styles.noteBox} onSubmit={e=>{e.preventDefault();if(noteText.trim())void decide(note,noteText.trim())}}><input autoFocus value={noteText} onChange={e=>setNoteText(e.target.value)} placeholder={note==='stuck'?'What is it stuck on, and who needs to help?':`What should change in ${STEP_NAMES[step-1]}?`} aria-label="Note" maxLength={2000}/><button className={styles.btnPrimary} disabled={busy||!noteText.trim()}>Save {note==='stuck'?'Stuck':'Feedback'}</button><button type="button" className={styles.btn} onClick={()=>setNote(null)}>Cancel</button></form>}
 </div>
 return <div className={styles.page}>
  <p className={styles.eyebrow}><Link href={`/knowhippo/intervention/paths?cat=${skill.category}`}>← {cat?.name??skill.category} path</Link></p>
  <div className={styles.titleRow}><h1>{skill.code} · {skill.name}</h1><span className={styles.gradeTag}>Level {skill.level}{grade?` · Texas grade ${grade==='K'?'K':grade} (hidden)`:''}</span>{skill.standards.filter(s=>s.main).map(s=><b key={s.code} className={styles.teks} title={s.description}>{s.code}</b>)}{!skill.standards.some(s=>s.main)&&<span className={styles.sup}>Supporting skill</span>}</div>
  {!fit.ready&&<p className={styles.notice} data-kind="feedback"><b>{fitLabel(fit,c=>toolName(map,c).split(' (')[0].split(':')[0].toLowerCase())}.</b> This skill needs something lessons cannot do yet, so this draft is a stand-in. You can still open and preview it; build the ready skills first.</p>}
  {data.review?.notes.map(n=><p key={n.id} className={styles.notice} data-kind={n.kind}><b>{n.kind==='stuck'?'Stuck':'Feedback'}</b> · {n.by}: {n.note}</p>)}
  <section className={styles.wf} aria-label="How a publisher builds this lesson">
   <div><b>How a publisher builds this lesson</b><ol><li><b>Start from the draft.</b> {data.steps?'This lesson is saved; edit it here.':'This draft comes from the skill map. Nothing is saved until you press Save.'}</li><li><b>Preview the lesson</b> the way students see it.</li><li><b>Fix what’s off</b> in the middle: numbers, words, choices, moves.</li><li><b>Save</b>, then <b>approve each step</b>. When all five are approved, the lesson is approved. Or mark Feedback or Stuck with a note.</li></ol></div>
   <div className={styles.wfActions}>
    <div className={styles.revActions}><button type="button" className={styles.btnPrimary} onClick={()=>setFull(true)}>▶ Preview lesson</button>{canEdit&&<button type="button" className={styles.btnPrimary} disabled={busy||!dirty} onClick={save}>{busy?'Saving…':dirty?'Save lesson':'Saved'}</button>}{canEdit&&<button type="button" className={styles.btn} disabled={busy} title="Start this page over from the skill map’s draft" onClick={()=>{if(window.confirm(data.steps?'Replace everything on this page with a fresh draft from the skill map? The saved lesson stays as it is until you press Save. Step approvals stay too: un-approve any step you want reviewed again.':'Start over from the draft? Your unsaved changes go away.')){setSteps(fresh());setDirty(true);setMsg({text:data.steps?'Fresh draft loaded. Nothing is saved until you press Save.':'Fresh draft loaded.'})}}}>Redraft</button>}</div>
    {reviewButtons(false)}
    {!canEdit&&<p className={styles.hint}>{preview?'Local preview: changes stay on this page and are not saved.':'You can preview this lesson. Editing is for V2 editors.'}</p>}
    <div aria-live="polite">{msg&&<p className={msg.error?styles.err:styles.ok}>{msg.text}</p>}</div>
   </div>
  </section>
  <div className={styles.builder}>
   <nav className={styles.card+' '+styles.steps} aria-label="Lesson steps"><p className={styles.eyebrow}>Five-step lesson</p>{STEP_NAMES.map((n,k)=><span key={n} style={{display:'contents'}}><button type="button" className={styles.stepBtn} aria-current={!gameTab&&step===k+1} onClick={()=>{setGameTab(false);setStep((k+1) as StepNo)}}><span className={styles.stepDot} data-ok={!!marks[k]}>{marks[k]?'✓':k+1}</span><span><b>{n}</b><small>{marks[k]?`Approved · ${marks[k]!.by}`:['Questions on the skill it builds on','Worked example on the tool','Guided, with prompts','Same tool, no prompts','Mastery check'][k]}</small></span></button>
    {/* The game stop sits between Build it yourself and the mastery check (December 2, 2026). It is not a step and has no approval of its own. */}
    {k===3&&<button type="button" className={styles.stepBtn} aria-current={gameTab} onClick={()=>setGameTab(true)}><span className={styles.stepDot} data-ok={!!steps.game}>★</span><span><b>Game stop</b><small>{steps.game?GAMES[steps.game.game].name:'No game in this lesson'}</small></span></button>}</span>)}<p className={styles.stepSum} data-all={okCount===5}>{okCount===5?(status==='approved'?'All five approved. The lesson is approved.':'All five steps approved.'):`${okCount} of 5 approved. Approve each step; the lesson is approved when all five are.`}</p></nav>
   <section className={styles.card+' '+styles.editor} aria-label="Step editor">
    {gameTab?<GameEditor game={steps.game} suggest={gameFor(skill)} canEdit={canEdit||preview} onChange={g=>edit(s=>{if(g)s.game=g;else delete s.game;return s})}/>:<>
    <div className={styles.stepHead}><p className={styles.eyebrow}>Step {step} · {STEP_NAMES[step-1]}</p>
     {marks[step-1]?<span className={styles.stepOk}><b>✓ Approved</b> {marks[step-1]!.by}{marks[step-1]!.on?` · ${new Date(marks[step-1]!.on).toLocaleDateString('en-US',{month:'short',day:'numeric'})}`:''}<button type="button" className={styles.linkBtn} disabled={busy||!!reviewBlocked} onClick={()=>approveStep(step,false)}>Un-approve</button></span>
      :<button type="button" className={styles.btnGood} disabled={busy||!!reviewBlocked} title={reviewBlocked??undefined} onClick={()=>approveStep(step,true)}>Approve this step</button>}</div>
    {(step===1||step===5)&&<ItemsEditor items={step===1?steps.warmup.items:steps.mastery.items} tools={toolChoices} map={map} base={step===1?data.prereq??skill:skill} warm={step===1}
      passMark={steps.mastery.passMark} setPass={n=>edit(s=>{s.mastery.passMark=n;return s})}
      onChange={items=>edit(s=>{if(step===1)s.warmup.items=items;else s.mastery.items=items;return s})}/>}
    {step===2&&<ShowMeEditor steps={steps} tools={toolChoices} map={map} sets={countsSets(skill)} edit={edit}/>}
    {(step===3||step===4)&&<PracticeEditor steps={steps} together={step===3} tools={toolChoices} map={map} edit={edit}/>}
    </>}
   </section>
   <section className={styles.card+' '+styles.quick} aria-label="Quick preview"><div className={styles.quickHead}><b>Quick preview</b> · {gameTab?'the game stop':'this step'}<button type="button" className={styles.linkBtn} onClick={()=>setFull(true)}>Full student preview ↗</button></div><div className={styles.kCard+' '+styles.kCompact+' '+khiFont}>{gameTab?(steps.game?<GameStopView key={JSON.stringify(steps.game)} stop={steps.game} compact/>:<p className={styles.kSub}>This lesson has no game stop. Students go from Build it yourself straight to Show what you know.</p>):<StepView key={step+':'+sig} steps={steps} step={step} compact/>}</div></section>
  </div>
  {full&&<LessonPreview steps={steps} skillLabel={skill.name} whereLabel={`${TRAIL_NAME} · ${cat?.name??skill.category} · Camp ${skill.level}`} step={step} setStep={setStep} onClose={()=>setFull(false)}
   bar={<><div className={styles.spWho}><b>Student preview</b><span>{TRAIL_NAME} · {cat?.name} · Level {skill.level} · {skill.code} {skill.name}{dirty?' · unsaved changes':''}</span></div>
    <div className={styles.spActions}><button type="button" className={styles.btn} onClick={()=>setFull(false)}>✎ Edit this step</button>{reviewButtons(true)}<button type="button" className={styles.btn} onClick={()=>setFull(false)} aria-label="Close preview">✕ Close</button></div></>}/>}
 </div>
}

/**
 * Words to take apart, written as text (the Reading Know-Hows, batch 2; src/lib/khi-words.ts). One word per line, written the way it
 * should end up: divided with bars and with its label.
 */
function WordsText({scene,label,onChange}:{scene:WDScene;label:string;onChange:(s:WDScene)=>void}){
 const [text,setText]=useState(()=>wdText(scene))
 return <div className={styles.field} style={{flexBasis:'100%'}}><label>{label}<textarea rows={Math.max(3,scene.words.length+2)} value={text} spellCheck={false} onChange={e=>{setText(e.target.value);onChange(wdParse(e.target.value))}}/></label>
  <small className={styles.hint}>One word per line (up to 4), written the way it ends up. A bar divides it: ro|bot. A star marks the syllable a label is about: ro|*bot. Braces mark letters to look at: w{'{'}eigh{'}'}. After the word, = gives its label and ? gives its own choices: pre|heat = heat before ? heat again / heat before / not heat. Two more lines are for the whole picture: “labels: open / closed” gives every word the same choices, and “divide” has the student divide the words.</small></div>
}
/** A passage to mark, written as text (the Reading Know-Hows, batch 3; src/lib/khi-passage.ts), the way it should end up. */
function PassageText({scene,label,onChange}:{scene:PSScene;label:string;onChange:(s:PSScene)=>void}){
 const [text,setText]=useState(()=>psText(scene))
 return <div className={styles.field} style={{flexBasis:'100%'}}><label>{label}<textarea rows={Math.max(6,scene.lines.length+4)} value={text} spellCheck={false} onChange={e=>{setText(e.target.value);onChange(psParse(e.target.value))}}/></label>
  <small className={styles.hint}>“title: The Ant” names the passage. Each line of text is a line of the passage; start a line with # for a heading, &gt; for a caption or - for a bullet. Put square brackets around each piece a student can tap, and a star inside the ones that should be tapped: [The ant kept working.] [*Hard work pays off.] Two stars on each side make words bold. For a label question add three lines: “ask: What is the theme?”, “labels: a / b / c” and “label: b” (the right one).</small></div>
}
function ToolSelect({value,tools,map,onChange,id}:{value:string;tools:ToolCode[];map:KhiMap;onChange:(t:ToolCode)=>void;id:string}){
 return <select id={id} value={value} onChange={e=>onChange(e.target.value as ToolCode)}>{tools.map(t=><option key={t} value={t}>{t==='ED'?'A draft to edit':t==='WD'?'Words to take apart':t==='PS'?'A passage to mark':toolName(map,t)}</option>)}</select>
}
/**
 * A draft to edit, written as text (the Reading Know-Hows; src/lib/khi-draft.ts). One line per line of the draft; a piece the student can
 * change is in square brackets with its choices, what the draft shows first.
 */
function DraftText({scene,label,onChange}:{scene:EDScene;label:string;onChange:(s:EDScene)=>void}){
 const [text,setText]=useState(()=>edText(scene))
 return <div className={styles.field} style={{flexBasis:'100%'}}><label>{label}<textarea rows={Math.max(3,scene.lines.length+1)} value={text} spellCheck={false} onChange={e=>{setText(e.target.value);onChange(edParse(e.target.value,!!scene.caps))}}/></label>
  <small className={styles.hint}>One line per line of the draft (up to 6). A piece the student can change goes in square brackets with its choices, what the draft shows first: [walk|walked|will walk]. A place for a missing mark goes right after a word, with _ for nothing: hat[_|,|.]</small>
  <label className={styles.pcheck}><input type="checkbox" checked={!!scene.caps} onChange={e=>onChange(edParse(text,e.target.checked))}/>Capital letters: every word can be tapped to change its first letter</label></div>
}
function ItemsEditor({items,tools,map,base,warm,passMark,setPass,onChange}:{items:Item[];tools:ToolCode[];map:KhiMap;base:KhiSkill;warm:boolean;passMark:number;setPass:(n:number)=>void;onChange:(items:Item[])=>void}){
 const set=(i:number,f:(it:Item)=>Item)=>onChange(items.map((it,k)=>k===i?f(structuredClone(it)):it))
 // A question's picture can be on any built tool: a warm-up comes from the skill before, which may use a different tool than this lesson.
 const pictureTools=[...new Set<ToolCode>([...tools,...BUILT_TOOLS])]
 return <>
  <p className={styles.srcNote}>{warm?<>Warm-up questions practice the skill this lesson builds on: <b>{base.code} {base.name}</b>. For now they are drafted from the skill map; later they come from the question bank tagged to it.</>:<>Mastery questions check <b>{base.code}</b> itself. The student app adds 2 hands-on tasks like Build it yourself.</>}</p>
  {!warm&&<label className={styles.field}>Pass mark (first try, %)<input type="number" min={50} max={100} value={passMark} onChange={e=>setPass(Math.max(50,Math.min(100,Number(e.target.value)||80)))}/></label>}
  {items.map((it,i)=><div key={it.id} className={styles.itemCard}>
   <div className={styles.itemHead}><b>Question {i+1}</b><span className={styles.srcPill} data-src={it.source}>{it.source==='bank'?`Question bank · ${base.code}`:'Draft · needs review'}</span>{items.length>1&&<button type="button" className={styles.linkBtn} onClick={()=>onChange(items.filter((_,k)=>k!==i))}>Remove</button>}</div>
   <label className={styles.field}>Question<input value={it.prompt} maxLength={200} onChange={e=>set(i,x=>({...x,prompt:e.target.value}))}/></label>
   <div className={styles.row2}>
    <label className={styles.field}>Picture<select value={it.scene?.tool??''} onChange={e=>set(i,x=>({...x,scene:e.target.value?shownScene(e.target.value as ToolCode,Number(x.choices[x.answer])||5):null}))}><option value="">No picture</option>{pictureTools.map(t=><option key={t} value={t}>{toolName(map,t)}</option>)}</select></label>
    {it.scene?.tool==='FB'&&(()=>{const sc=it.scene,redo=(n:number,d:number)=>set(i,x=>({...x,scene:{...fbScene(Math.max(0,Math.min(FB_MAX.wholes*d,n)),d),...(sc.size?{size:sc.size}:{}),...(sc.ref?{ref:sc.ref}:{})}}))
     return <div className={styles.field}>Pieces shaded, and pieces in one whole<span className={styles.inline}><input type="number" min={0} max={FB_MAX.wholes*sc.den} value={sc.fill.length} aria-label={`Question ${i+1} pieces shaded`} onChange={e=>redo(Math.round(Number(e.target.value)||0),sc.den)}/>
      <select value={sc.den} aria-label={`Question ${i+1} pieces in one whole`} onChange={e=>redo(sc.fill.length,Number(e.target.value))}>{FB_DENS.map(d=><option key={d} value={d}>{d===1?'not cut':d}</option>)}</select><b className={styles.pequals}>= <Rich t={fracText(sc.fill.length,sc.den,true)}/></b></span></div>})()}
    {it.scene?.tool==='FC'&&(()=>{const sc=it.scene,redo=(n:number,d:number)=>set(i,x=>({...x,scene:fcScene(Math.max(0,Math.min(FC_MAX.wholes*d,n)),d,{wholes:sc.wholes,ref:sc.ref})}))
     return <div className={styles.field}>Pieces shaded, and pieces in one circle<span className={styles.inline}><input type="number" min={0} max={FC_MAX.wholes*sc.den} value={fcPieces(sc)} aria-label={`Question ${i+1} pieces shaded`} onChange={e=>redo(Math.round(Number(e.target.value)||0),sc.den)}/>
      <select value={sc.den} aria-label={`Question ${i+1} pieces in one circle`} onChange={e=>redo(fcPieces(sc),Number(e.target.value))}>{FB_DENS.map(d=><option key={d} value={d}>{d===1?'not cut':d}</option>)}</select><b className={styles.pequals}>= <Rich t={fracText(fcPieces(sc),sc.den,true)}/></b></span>
      {sc.ref&&<span className={styles.hint}>This picture also shows a first circle set by the lesson plan. Redraft brings the planned picture back.</span>}</div>})()}
    {it.scene?.tool==='FS'&&(()=>{const sc=it.scene,redo=(n:number,d:number,w:FSWay)=>set(i,x=>({...x,scene:fsScene(n,d,w,{ref:sc.ref,dots:sc.dots})}))
     return <div className={styles.field}>Parts shaded, equal parts, and how the square is split<span className={styles.inline}><input type="number" min={0} max={sc.den} value={sc.fill.length} aria-label={`Question ${i+1} parts shaded`} onChange={e=>redo(Math.round(Number(e.target.value)||0),sc.den,sc.way)}/>
      <select value={sc.den} aria-label={`Question ${i+1} equal parts`} onChange={e=>redo(sc.fill.length,Number(e.target.value),sc.way)}>{[2,3,4,6,8].map(d=><option key={d} value={d}>{d}</option>)}</select>
      <select value={sc.way} aria-label={`Question ${i+1} how the square is split`} onChange={e=>redo(sc.fill.length,sc.den,e.target.value as FSWay)}>{fsWays(sc.den).map(w=><option key={w} value={w}>{FS_WAY_NAMES[w]}</option>)}</select><b className={styles.pequals}>= <Rich t={fracText(sc.fill.length,sc.den,true)}/></b></span>
      {sc.ref&&<span className={styles.hint}>This picture also shows a first square set by the lesson plan. Redraft brings the planned picture back.</span>}</div>})()}
    {it.scene&&it.scene.tool!=='FB'&&it.scene.tool!=='FS'&&it.scene.tool!=='FC'&&<label className={styles.field}>Shows the number<input type="number" min={0} max={NUM_MAX} step="any" value={shownNumber(it.scene)??(it.scene.tool==='HB'?it.scene.hidden[0]??0:0)} onChange={e=>set(i,x=>{const n=boxNum(e.target.value),sc=x.scene!;return {...x,scene:sc.tool==='CTR'&&sc.pile?pileScene(Math.max(1,Math.round(n)),{look:sc.look,layout:sc.layout}):sc.tool==='PVC'&&sc.disks?{...pvcScene(n),disks:true}:shownScene(sc.tool as ToolCode,sc.tool==='PVC'||sc.tool==='US'?n:Math.round(n))}})}/></label>}
   </div>
   {it.scene&&<div className={styles.thumb}><ToolView scene={it.scene} size="sm"/></div>}
   <div className={styles.row2}>
    {it.scene&&<label className={styles.pcheck}><input type="checkbox" checked={!!it.flash} onChange={e=>set(i,x=>{const {flash:_f,...rest}=x;void _f;return e.target.checked?{...rest,flash:true}:rest})}/>Quick look: show the picture for a moment, then hide it</label>}
    <label className={styles.pcheck}><input type="checkbox" checked={it.say!==undefined} onChange={e=>set(i,x=>{const {say:_s,...rest}=x;void _s;return e.target.checked?{...rest,say:Number(String(x.choices[x.answer]).replace(/,/g,''))||0}:rest})}/>Say the right number aloud{it.say!==undefined&&<> (“{numberName(it.say)}”)</>}</label>
   </div>
   <div className={styles.field}>Choices <small>· select the right one</small>{it.choices.map((c,j)=><label key={j} className={styles.crow}><input type="radio" name={`ans-${it.id}`} checked={it.answer===j} onChange={()=>set(i,x=>({...x,answer:j as 0|1|2}))} aria-label={`Choice ${j+1} is right`}/><input value={c} maxLength={40} onChange={e=>set(i,x=>{const ch=[...x.choices] as Item['choices'];ch[j]=e.target.value;return {...x,choices:ch}})} aria-label={`Choice ${j+1}`}/></label>)}</div>
   <label className={styles.field}>If a student picks a wrong choice, show<input value={it.whyWrong} maxLength={200} onChange={e=>set(i,x=>({...x,whyWrong:e.target.value}))}/></label>
  </div>)}
  {items.length<(warm?8:10)&&<button type="button" className={styles.btn} onClick={()=>{const n=Number(items[items.length-1]?.choices[items[items.length-1]?.answer??0])||5;onChange([...items,draftItem(items[0]?.scene?.tool as ToolCode??tools[0],n+1,items.length,'draft')])}}>+ Add question</button>}
 </>
}
export function ShowMeEditor({steps,tools,map,sets,edit}:{steps:LessonSteps;tools:ToolCode[];map:KhiMap;sets:boolean;edit:(f:(s:LessonSteps)=>LessonSteps)=>void}){
 const s=steps.showMe,target=useMemo(()=>{const last=[...s.moves].reverse().find(m=>m.act!=='say');return last?.act==='jump'||last?.act==='mark'||last?.act==='flip'?last.value:s.moves.filter(m=>m.act==='add').reduce((a,m)=>a+m.value,0)},[s.moves])
 const [n,setN]=useState(target||5)
 // Redraw the example the way the draft would: a count-a-set skill counts a set that is already there.
 const redraw=(tool:ToolCode,k:number)=>edit(x=>{const d=draftShowMe(tool,k,sets);x.showMe.tool=tool;x.showMe.start=d.start;x.showMe.moves=d.moves;return x})
 const setMove=(i:number,f:(m:Move)=>Move)=>edit(x=>{x.showMe.moves[i]=f(x.showMe.moves[i]);return x})
 return <>
  {s.start.tool==='ED'&&<><DraftText scene={s.start} label="The draft Hugo edits" onChange={sc=>edit(x=>{x.showMe.start=sc;return x})}/>
   <p className={styles.hint}>A move’s value is a place in the draft, counting every piece from 1. Point to: the place. Change: the place and then the choice (42 changes the fourth piece to its second choice). Check the values after changing the draft.</p></>}
  {s.start.tool==='WD'&&<><WordsText scene={s.start} label="The words Hugo starts with" onChange={sc=>edit(x=>{x.showMe.start=sc;return x})}/>
   <p className={styles.hint}>A move’s value names a word, counting from 1. Point to: the word. Divide: the word and then how many letters come before the divide (203 divides the second word after its third letter). Label: the word and then the choice (21 gives the second word its first choice).</p></>}
  {s.start.tool==='PS'&&<><PassageText scene={s.start} label="The passage Hugo starts with" onChange={sc=>edit(x=>{x.showMe.start=sc;return x})}/>
   <p className={styles.hint}>A move’s value is a place among the pieces that can be tapped, counting from 1. Mark: the piece. Point: the piece. Choose a label: the choice (2 is the second).</p></>}
  {s.start.tool!=='ED'&&s.start.tool!=='WD'&&s.start.tool!=='PS'&&<><div className={styles.row2}><label className={styles.field}>Tool<ToolSelect id="sm-tool" value={s.tool} tools={tools} map={map} onChange={t=>redraw(t,n)}/></label>
   <label className={styles.field}>Example number<span className={styles.inline}><input type="number" min={0} max={NUM_MAX} step="any" value={n} onChange={e=>setN(boxNum(e.target.value))}/><button type="button" className={styles.btn} onClick={()=>redraw(s.tool,n)}>Redraw moves</button></span></label></div>
  <p className={styles.hint}>The moves are drafted from the skill. Change the number and redraw, or edit any move or caption.{s.tool==='FB'&&' On fraction bars the example number counts fourths, and Redraw makes a plain example in fourths. Redraft (top of the page) brings back the example planned for this skill.'}</p></>}
  <div className={styles.field}>Moves · one thing happens on screen per move
   <table className={styles.probs}><thead><tr><th>#</th><th>On screen</th><th>Value</th><th>Caption the student reads</th><th/></tr></thead><tbody>
    {s.moves.map((m,i)=><tr key={m.id}><td>{i+1}</td><td><select value={m.act} onChange={e=>setMove(i,x=>({...x,act:e.target.value as Move['act']}))} aria-label={`Move ${i+1}`}>{MOVE_OPTIONS[s.tool].map(([a,l])=><option key={a} value={a}>{l}</option>)}</select></td>
     <td>{m.act==='say'?'':<input type="number" min={0} max={NUM_MAX} value={m.value} onChange={e=>setMove(i,x=>({...x,value:Math.round(boxNum(e.target.value))}))} aria-label={`Move ${i+1} value`}/>}</td>
     <td><input value={m.caption} maxLength={160} onChange={e=>setMove(i,x=>({...x,caption:e.target.value}))} aria-label={`Move ${i+1} caption`}/></td>
     <td>{s.moves.length>1&&<button type="button" className={styles.linkBtn} onClick={()=>edit(x=>{x.showMe.moves.splice(i,1);return x})}>Remove</button>}</td></tr>)}
   </tbody></table>
   {s.moves.length<60&&<button type="button" className={styles.btn} onClick={()=>edit(x=>{x.showMe.moves.push({id:nid('m'),act:'say',value:0,caption:'New caption'});return x})}>+ Add move</button>}
  </div>
  <label className={styles.crow}><input type="checkbox" checked={s.readAloud} onChange={e=>edit(x=>{x.showMe.readAloud=e.target.checked;return x})}/> Read each caption aloud (students can turn the sound off)</label>
  <label className={styles.crow}><input type="checkbox" checked={!!steps.hear} onChange={e=>edit(x=>{if(e.target.checked)x.hear=true;else delete x.hear;return x})}/> Give every question in this lesson a Hear it button (for students who are still learning to read)</label>
 </>
}
/** A subtraction fact never goes below zero; the answer follows the two numbers. */
const fact=(p:Problem):Problem=>{const a=p.start??0,op=p.op??'+',b=op==='-'?Math.min(p.other??0,a):p.other??0;return {...p,start:a,other:b,op,target:op==='-'?a-b:a+b}}
/** Switch a problem's type, keeping its number and filling what the new type needs. */
const LOOK_LABEL:Record<PileLook,string>={counter:'Counters',bear:'Bears',star:'Stars',button:'Buttons',cube:'Cubes',stick:'Sticks',shoes:'Pairs of shoes (count by 2s)',hand:'Hands (count by 5s)',tally:'Tally marks (count by 5s)',nickel:'Nickels (count by 5s)',dime:'Dimes (count by 10s)',bundle:'Bundles of ten (count by 10s)'}
/** A quick look that the tools can draw: the number fits the picture, a domino has its two halves, and "How did you see it?" keeps parts the picture really shows. */
function lookFix(p:Problem):Problem{
 const shown=p.shown??'dice',t=Math.max(shown==='domino'?2:1,Math.min(shown==='scatter'?10:shown==='dice'||shown==='domino'?12:20,p.target)),{parts:_parts,...rest}=p;void _parts
 if(shown==='domino'){const a=p.parts&&p.parts[0]+p.parts[1]===t&&p.parts.every(x=>x>=1&&x<=6)?p.parts:lookParts(t,'domino')!;return {...rest,target:t,shown,parts:a}}
 const parts=p.parts?lookParts(t,shown):null
 return {...rest,target:t,shown,...(parts?{parts}:{})}
}
/** A collection problem after its objects change: groups are counted by 2s, 5s or 10s, never onto ten frames, and are not asked again. */
function withLook(p:Problem,look:PileLook):Problem{
 const each=pileEach(look),was=pileEach(p.set?.look),st=p.set!
 if(each>1){const groups=Math.max(2,Math.min(12,Math.round(p.target/(was>1?was:each))||2));return {...p,kind:'read',target:groups*each,set:{way:st.way==='frames'||st.way==='bundle'?'tag':st.way,look,layout:st.layout==='dice'||st.layout==='circle'||st.layout==='domino'?'rows':st.layout}}}
 return {...p,target:Math.max(1,Math.min(30,was>1?p.target/was:p.target)),set:{...st,look}}
}
/** A fraction problem of another type, keeping its fraction. On fraction bars, Build it, Read it, Fact and Compare are fraction problems. */
function asFraction(p:Problem,kind:ProblemKind):Problem{
 const id=p.id,den=p.den??4,t=Math.max(1,Math.min(FB_MAX.wholes*den,p.kind==='fact'?p.start??1:p.target||1))
 if(kind==='mult')return {id,kind,op:'x',start:3,den:1,other:2,den2:5,target:6}
 if(kind==='why')return {id,kind,target:0,stem:'Finish the sentence. I need same-sized pieces to add fractions because…',choices:['I can only count pieces together when they are the same size','the bottom numbers have to be added too','small pieces do not count'],answer:0}
 if(kind==='parts'){const k=Math.max(2,t);return {id,kind,target:k,den,nums:[1,k-1],gaps:[1]}}
 if(kind==='fact')return {id,kind,start:t,other:1,op:'+',den,target:t+1}
 if(kind==='compare'){const a=Math.min(den,t);return {id,kind,target:a,den,other:a,den2:den,ask:'more'}}
 return {id,kind,target:t,den}
}
/** A new Work the tool problem on this tool: a starting picture, a finished one, and words for a publisher to rewrite. */
function newWork(id:string,tool:ToolCode,n:number):Problem{
 const k=Math.max(1,Math.min(12,Math.round(n)||6))
 const [start,goal]:[Scene,Scene]=tool==='AR'?[{tool:'AR',rows:1,cols:1,look:'dots'},{tool:'AR',rows:3,cols:k,look:'dots'}]:tool==='SOL'?[figBlank(),{...figBlank(),picked:[1,2]}]:[blankScene(tool,k),shownScene(tool,k)]
 return {id,kind:'work',target:0,work:{say:'Tell the student what to make on the tool.',start,goal,why:'Say the answer the way Hugo would explain it.'}}
}
/**
 * The editor for a Work the tool problem (Hippo Know Hows): its words, its number sentence, and its two pictures. The pictures are set
 * on the tool itself: the starting picture is what the student is given, the finished picture is what Check looks for.
 */
function WorkFields({p,i,set}:{p:Problem;i:number;set:(f:(x:Problem)=>Problem)=>void}){
 const w=p.work!,blanks=workBlanks(w.eq),put=(x:Partial<Work>)=>set(q=>({...q,work:{...q.work!,...x}}))
 const line=(label:string,value:string,max:number,on:(v:string)=>void,help?:string)=><label className={styles.field} style={{flexBasis:'100%'}}>{label}{help&&<small> {help}</small>}<input value={value} maxLength={max} onChange={e=>on(e.target.value)} aria-label={`Problem ${i+1}: ${label}`}/></label>
 const eqSet=(eq:string)=>set(q=>{const {eq:_e,answers:_a,...rest}=q.work!;void _e;void _a;const n=workBlanks(eq);return {...q,work:n>0?{...rest,eq,answers:Array.from({length:n},(_,k)=>q.work!.answers?.[k]??0)}:eq?{...rest,eq}:rest}})
 // Both pictures stay on one tool: a change to what the tray or the graph holds is made to the two together.
 const figs=w.start.tool==='SOL'?w.start.figs:null,gr=w.start.tool==='GR'?w.start:null,gsel=w.goal.tool==='GR'?w.goal.sel??[]:[]
 const both=(f:(sc:Scene)=>Scene)=>put({start:f(w.start),goal:f(w.goal)})
 return <>
  {line('Directions',w.say,200,v=>put({say:v}),'what the student is asked to do')}
  {line('Hint after a miss',w.tip??'',200,v=>set(q=>{const {tip:_t,...rest}=q.work!;void _t;return {...q,work:v?{...rest,tip:v}:rest}}))}
  {line('Hugo’s explanation',w.why,240,v=>put({why:v}),'said for a right answer, and when Hugo shows the answer')}
  {line('Number sentence',w.eq??'',90,eqSet,'optional; write each blank as two underscores: 4 × 6 = __')}
  {blanks>0&&<div className={styles.pfields}>{Array.from({length:blanks},(_,k)=><label key={k} className={styles.pnum}>Blank {k+1}<input type="number" min={0} value={w.answers?.[k]??0} onChange={e=>put({answers:Array.from({length:blanks},(_,j)=>(j===k?Math.max(0,Math.round(Number(e.target.value)||0)):w.answers?.[j]??0))})} aria-label={`Problem ${i+1} blank ${k+1}`}/></label>)}</div>}
  {figs&&<div className={styles.field} style={{flexBasis:'100%'}}>Figures on the tray <small>(up to {SOL_MAX}; changing them clears the chosen ones)</small><div className={styles.pfields}>{FIG_CODES.map(c=><label key={c} className={styles.pcheck}><input type="checkbox" checked={figs.includes(c)} disabled={!figs.includes(c)&&figs.length>=SOL_MAX} onChange={e=>{const next=e.target.checked?[...figs,c]:figs.filter(x=>x!==c);if(next.length)put({start:figScene(next,{names:w.start.tool==='SOL'&&w.start.names}),goal:figScene(next,{names:w.start.tool==='SOL'&&w.start.names})})}}/>{FIGURES[c].name}</label>)}</div></div>}
  {gr&&<>{line('Graph categories',gr.cats.join(', '),80,v=>{const cats=v.split(',').map(x=>x.trim().slice(0,12)).filter(Boolean).slice(0,6);if(cats.length<2)return;both(sc=>sc.tool==='GR'?{...sc,cats,vals:cats.map((_,k)=>sc.vals[k]??0),sel:undefined}:sc);if(p.pic?.tool==='GR')set(q=>({...q,pic:q.pic?.tool==='GR'?{...q.pic,cats,vals:cats.map((_,k)=>(q.pic as typeof gr).vals[k]??0)}:q.pic}))},'2 to 6, with commas between')}
   <div className={styles.pfields}><span className={styles.pnote}>Bars the student must tap (for a question about the graph; leave all off when the student builds the graph):</span>{gr.cats.map((c,k)=><label key={k} className={styles.pcheck}><input type="checkbox" checked={gsel.includes(k)} onChange={e=>{const sel=e.target.checked?[...gsel,k].sort((a,b)=>a-b):gsel.filter(x=>x!==k);put({goal:w.goal.tool==='GR'?(sel.length?{...w.goal,sel}:(({sel:_s,...g})=>{void _s;return g})(w.goal)):w.goal})}}/>{c}</label>)}</div></>}
  {w.start.tool==='PS'&&w.goal.tool==='PS'?<PassageText key={p.id} scene={w.goal} label="The passage, marked the way it should end up" onChange={sc=>put({goal:sc,start:psStart(sc)})}/>
  :w.start.tool==='WD'&&w.goal.tool==='WD'?<WordsText key={p.id} scene={w.goal} label="The words, the way they should end up" onChange={sc=>put({goal:sc,start:wdStart(sc)})}/>
  :w.start.tool==='ED'?<DraftText key={p.id} scene={w.start} label="The draft the student is given" onChange={sc=>put({start:sc,goal:w.goal.tool==='ED'?edCarry(sc,w.goal):sc})}/>
  :<details className={styles.field} style={{flexBasis:'100%'}}><summary>Starting picture <small>(what the student is given)</small></summary><div className={styles.kMat}><ToolView scene={w.start} onChange={sc=>put({start:sc})} size="lg" label={`Problem ${i+1} starting picture`}/></div></details>}
  {w.start.tool!=='WD'&&w.start.tool!=='PS'&&<details className={styles.field} style={{flexBasis:'100%'}}><summary>{w.start.tool==='ED'?'The edited draft':'Finished picture'} <small>({w.start.tool==='ED'?'tap each piece to set what it should say when the student is done; ':''}what Check looks for)</small></summary><div className={styles.kMat}><ToolView scene={w.goal} onChange={sc=>put({goal:sc})} size="lg" label={`Problem ${i+1} finished picture`}/></div></details>}
  {p.pic&&<details className={styles.field} style={{flexBasis:'100%'}}><summary>Picture beside the tool <small>(what the work starts from)</small></summary><div className={styles.kMat}><ToolView scene={p.pic} onChange={sc=>set(q=>({...q,pic:sc}))} size="lg" label={`Problem ${i+1} picture beside the tool`}/></div></details>}
  {w.alt&&<small className={styles.pnote}>This problem has a second finished picture that is also right. It is kept as it is; ask for it to be changed with the starter.</small>}
 </>
}
function asKind(p:Problem,kind:ProblemKind,tool:ToolCode):Problem{
 if(kind==='work')return newWork(p.id,tool,p.target)
 if(kind==='parts'||kind==='why'||kind==='mult'||((tool==='FB'||tool==='FS'||tool==='FC'||p.den!==undefined)&&['build','read','fact','compare'].includes(kind)))return asFraction(p,kind)
 const n=p.kind==='why'?5:p.den!==undefined?Math.max(1,p.kind==='fact'?p.start??1:p.target):p.kind==='fact'||p.kind==='change'?p.start??p.target:p.target,id=p.id   // leaving fractions: the top number becomes the number
 if(kind==='order'){const a=Math.max(100,Math.round(n));return {id,kind,nums:[a+20,a,a+200],ask:'less',target:a}}
 if(kind==='change')return {id,kind,start:n,target:n+1}
 if(kind==='count')return {id,kind,start:n,target:n+3}
 if(kind==='fill'){const a=Math.max(0,n-4);return {id,kind,start:a,other:1,gaps:[2,3],target:a+4}}   // the five numbers end on the problem's number
 if(kind==='look')return lookFix({id,kind,target:Math.max(1,Math.min(20,n)),shown:n>12?'frame':'dice'})
 if(kind==='match'){const a=Math.min(118,n);return {id,kind,target:a,nums:[a,a+1,a+2]}}
 if(kind==='hear')return {id,kind,target:Math.min(120,n)}
 if(kind==='compare')return {id,kind,target:n,other:n+2,ask:'more'}
 if(kind==='fact')return fact({id,kind,start:n,other:2,op:'+',target:0})
 return {id,kind,target:n}
}
/** Two cuts that share a piece size the bars can show (up to twelfths): halves and thirds do (sixths), thirds and fifths do not. */
const shares=(a:number,b:number)=>FB_DENS.some(d=>d===factDen({kind:'fact',den:a,den2:b}))
/** A fraction fact whose numbers fit the bars: nothing below zero, nothing past four wholes, and the answer follows the two fractions. */
function fixFact(x:Problem):Problem{
 const da=x.den??4,db=x.den2!==undefined&&shares(da,x.den2)?x.den2:da,c=factDen({kind:'fact',den:da,den2:db}),op=x.op??'+',a=Math.max(1,Math.min(FB_MAX.wholes*da,x.start??1)),A=a*c/da
 let b=Math.max(1,Math.min(FB_MAX.wholes*db,x.other??1));while(b>1&&(op==='-'?b*c/db>A:A+b*c/db>FB_MAX.wholes*c))b--
 const {den2:_d,rename:_r,...rest}=x;void _d;void _r
 return {...rest,den:da,start:a,other:b,op,target:op==='-'?A-b*c/db:A+b*c/db,...(db!==da?{den2:db,...(x.rename?{rename:true}:{})}:{})}
}
/** The numbers of one fraction problem. Every number counts pieces: a top number of 5 with 4 pieces in a whole is 5/4, shown beside it as 1 1/4. */
function FractionFields({p,i,set}:{p:Problem;i:number;set:(f:(p:Problem)=>Problem)=>void}){
 const den=p.den??4,most=FB_MAX.wholes*den,fit=(v:string,lo=1,hi=most)=>Math.max(lo,Math.min(hi,Math.round(Number(v)||lo)))
 const top=(label:string,value:number,on:(n:number)=>Problem,hi=most)=><label className={styles.pnum}>{label}<input type="number" min={1} max={hi} value={value} onChange={e=>set(()=>on(fit(e.target.value,1,hi)))} aria-label={`Problem ${i+1} ${label||'top number'}`}/></label>
 const cut=(label:string,value:number,on:(d:number)=>Problem)=><label className={styles.pnum}>{label}<select value={value} onChange={e=>set(()=>on(Number(e.target.value)))} aria-label={`Problem ${i+1} ${label}`}>{FB_DENS.filter(d=>d>1).map(d=><option key={d} value={d}>{d}</option>)}</select></label>
 const flag=(key:'mixed'|'pick'|'rename'|'sign'|'noModel'|'improper'|'words'|'double'|'wall'|'unit'|'count',label:string)=><label className={styles.pcheck}><input type="checkbox" checked={!!p[key]} onChange={e=>set(x=>{const {[key]:_k,...rest}=x;void _k;return e.target.checked?{...rest,[key]:true}:rest})}/>{label}</label>
 const is=(text:string)=><span className={styles.pequals}>= <Rich t={text}/></span>
 // Changing how the whole is cut keeps every number inside the bars.
 const recut=(d:number):Problem=>{const cap=(n:number|undefined)=>Math.max(1,Math.min(FB_MAX.wholes*d,n??1)),{other:_o,den2:_d,...rest}=p;void _o;void _d
  if(p.kind==='fact')return fixFact({...p,den:d,start:cap(p.start),...(p.den2!==undefined&&!shares(d,p.den2)?{den2:d}:{})})
  if(p.kind==='parts'){const nums=(p.nums??[1,1]).map(n=>Math.min(n,d));return {...p,den:d,nums,target:nums.reduce((a,b)=>a+b,0),...(p.way?{way:[1,nums.reduce((a,b)=>a+b,0)-1]}:{})}}
  if(p.kind==='compare')return {...p,den:d,target:Math.min(p.target,d)}
  return {...rest,den:d,target:cap(p.target)}}
 if(p.kind==='mult'){
  // Multiplying and dividing: two numbers, each a whole number (bottom number 1) or a fraction. Saving checks that the pair is one the tools can show.
  const fix=(x:Problem):Problem=>({...x,target:multAnswer(x).n}),form=multForm(p),parts=multParts(p),ans=multAnswer(p)
  const num=(label:string,value:number,on:(n:number)=>Problem)=><label className={styles.pnum}>{label}<input type="number" min={1} max={30} value={value} onChange={e=>set(()=>fix(on(Math.max(1,Math.min(30,Math.round(Number(e.target.value)||1))))))} aria-label={`Problem ${i+1} ${label}`}/></label>
  const bottom=(label:string,value:number,on:(d:number)=>Problem)=><label className={styles.pnum}>{label}<select value={value} onChange={e=>set(()=>fix(on(Number(e.target.value))))} aria-label={`Problem ${i+1} ${label}`}>{FB_DENS.map(d=><option key={d} value={d}>{d===1?'1 (whole number)':d}</option>)}</select></label>
  return <>{num('First: top',p.start??1,n=>({...p,start:n}))}{bottom('over',p.den??1,d=>({...p,den:d}))}
   <label className={styles.pnum}><select value={p.op==='/'?'/':'x'} onChange={e=>set(x=>fix({...x,op:e.target.value==='/'?'/':'x'}))} aria-label={`Problem ${i+1} multiply or divide`}><option value="x">×</option><option value="/">÷</option></select></label>
   {num('Second: top',p.other??1,n=>({...p,other:n}))}{bottom('over',p.den2??1,d=>({...p,den2:d}))}{is(`${parts.left} ${parts.sign} ${parts.right} = ${fracText(ans.n,ans.d,ans.n%ans.d===0)}`)}
   {flag('mixed','Ask for a mixed number when the answer is past one whole')}{form==='WF'&&!p.count&&flag('unit','First ask for the number of unit pieces (3 × 2/5 = __ × 1/5)')}{form==='WF'&&p.other===1&&flag('count','Give the fraction and ask only how many unit pieces (3/4 = __ × 1/4)')}{flag('noModel','Without models: numbers only, and the model shows after a miss')}
   <span className={styles.pnote}>{form==='WF'?'A whole number of groups of a fraction, on bars or circles.':form==='FW'?'A fraction of a group, on counters in equal groups. The group must share equally.':form==='FF'?'A fraction times a fraction, on a square cut both ways. Answers stay within twelfths.':form==='WU'?'How many unit fractions are in a whole number, on bars.':'A unit fraction shared by a whole number, on a square cut both ways.'}</span></>}
 if(p.kind==='why')return <div className={styles.field}>
  <label className={styles.field}>Sentence to finish, or question<input value={p.stem??''} maxLength={200} onChange={e=>set(x=>({...x,stem:e.target.value}))} aria-label={`Problem ${i+1} sentence`}/></label>
  Choices <small>· select the right one. End the sentence with … and each choice finishes it.</small>
  {(p.choices??['','','']).map((c,j)=><label key={j} className={styles.crow}><input type="radio" name={`why-${p.id}`} checked={p.answer===j} onChange={()=>set(x=>({...x,answer:j as 0|1|2}))} aria-label={`Choice ${j+1} is right`}/><input value={c} maxLength={120} onChange={e=>set(x=>{const ch=[...(x.choices??['','',''])] as [string,string,string];ch[j]=e.target.value;return {...x,choices:ch}})} aria-label={`Problem ${i+1} choice ${j+1}`}/></label>)}
  {p.pic&&<span className={styles.hint}>This problem shows a picture set by the lesson plan. Redraft brings the planned picture back.</span>}</div>
 if(p.kind==='fact'){const d2=p.den2??den,c=factDen({kind:'fact',den,den2:d2})
  return <>{top('Top number',p.start??1,n=>fixFact({...p,start:n}))}{cut('of',den,recut)}<label className={styles.pnum}><select value={p.op??'+'} onChange={e=>set(x=>fixFact({...x,op:e.target.value==='-'?'-':'+'}))} aria-label={`Problem ${i+1} add or subtract`}><option value="+">+</option><option value="-">−</option></select></label>
   {top('Top number',p.other??1,n=>fixFact({...p,other:n}),FB_MAX.wholes*d2)}<label className={styles.pnum}>of<select value={d2} onChange={e=>set(x=>fixFact({...x,den2:Number(e.target.value)}))} aria-label={`Problem ${i+1} pieces in one whole, second fraction`}>{FB_DENS.filter(d=>d>1&&shares(den,d)).map(d=><option key={d} value={d}>{d}</option>)}</select></label>
   {is(`${fracText(p.start??1,den,!!p.mixed)} ${p.op==='-'?'−':'+'} ${fracText(p.other??1,d2,!!p.mixed)} = ${fracText(p.target,c,!!p.mixed)}`)}{flag('mixed','Show and answer as mixed numbers')}
   {d2!==den&&flag('rename','Ask for the renaming step first (both fractions written with the same bottom number)')}
   {flag('noModel','Without models: numbers only, and the bars show after a miss')}
   {d2!==den&&<span className={styles.pnote}>Different-sized pieces: each fraction is on its own bar, and students cut until the pieces match. The second “of” only offers cuts that share a piece size up to twelfths.</span>}</>}
 if(p.kind==='compare'){const d2=p.den2??den,size=(k:0|1)=><label className={styles.pnum}>{k?'Right whole':'Left whole'}<select value={(p.sizes??[100,100])[k]} onChange={e=>set(x=>{const z=[...(x.sizes??[100,100])] as [number,number];z[k]=Number(e.target.value);const {sizes:_s,...rest}=x;void _s;return z[0]===100&&z[1]===100?rest:{...rest,sizes:z}})} aria-label={`Problem ${i+1} ${k?'right':'left'} whole size`}><option value={100}>full size</option><option value={75}>shorter</option><option value={55}>much shorter</option></select></label>
  return <>{top('Left: top',p.target,n=>({...p,target:n}),den)}{cut('of',den,d=>({...p,den:d,target:Math.min(p.target,d)}))}{top('Right: top',p.other??1,n=>({...p,other:n}),d2)}{cut('of',d2,d=>({...p,den2:d,other:Math.min(p.other??1,d)}))}
   <label className={styles.pnum}>Which is<select value={p.ask??'more'} onChange={e=>set(x=>({...x,ask:e.target.value==='less'?'less':'more'}))} aria-label={`Problem ${i+1} asks which is`}><option value="more">more</option><option value="less">less</option></select></label>{size(0)}{size(1)}{is(`${fracText(p.target,den)} and ${fracText(p.other??1,d2)}`)}
   {flag('sign','Answer with >, < or =, on two bars one above the other')}{p.sign&&flag('pick','Students can cut the bars into smaller pieces')}{!p.sign&&flag('words','Write the fractions in words (Grade 2: one half, one fourth)')}</>}
 if(p.kind==='parts'){const nums=p.nums??[1,1],sum=(l:number[])=>l.reduce((a,b)=>a+b,0),open=partsOpen(p)
  const setNums=(l:number[]):Problem=>{const t=sum(l);return {...p,nums:l,target:t,gaps:(p.gaps??[]).filter(g=>g<l.length).length?(p.gaps??[]).filter(g=>g<l.length):[l.length-1],...(p.way?{way:[1,Math.max(1,t-1)]}:{})}}
  return <>{nums.map((n,k)=><span key={k}>{top(k===0?'Parts (top numbers)':'',n,v=>{const l=[...nums];l[k]=v;return setNums(l)},den*2)}</span>)}
   {!p.way&&nums.length<6&&<button type="button" className={styles.linkBtn} onClick={()=>set(()=>setNums([...nums,1]))}>+ part</button>}{!p.way&&nums.length>2&&<button type="button" className={styles.linkBtn} onClick={()=>set(()=>setNums(nums.slice(0,-1)))}>− part</button>}
   {cut('Pieces in one whole',den,recut)}{is(`${fracText(p.target,den)} = ${nums.map(n=>fracText(n,den)).join(' + ')}`)}
   {!p.way&&<span className={styles.pgaps} role="group" aria-label={`Problem ${i+1} blanks`}>Blanks{nums.map((n,k)=><label key={k}><input type="checkbox" checked={(p.gaps??[]).includes(k)} onChange={e=>set(x=>{const g=new Set(x.gaps??[]);if(e.target.checked)g.add(k);else g.delete(k);if(g.size<1)return x;return {...x,gaps:[...g].sort((a,b)=>a-b)}})}/><Rich t={fracText(n,den)}/></label>)}</span>}
   {!p.way&&p.target>=den&&flag('mixed','Then ask for the mixed number')}
   {nums.length===2&&p.target>=3&&<label className={styles.pcheck}><input type="checkbox" checked={!!p.way} onChange={e=>set(x=>{const {way:_w,mixed:_m,...rest}=x;void _w;void _m;return e.target.checked?{...rest,gaps:[0,1],way:[1,x.target-1]}:rest})}/>Show one way and ask for another{p.way&&<> (shown: <Rich t={p.way.map(n=>fracText(n,den)).join(' + ')}/>)</>}</label>}
   {open&&!p.way&&<span className={styles.pnote}>Both parts are blank, so any two parts that make the fraction are right. Students can tap the bar to split it.</span>}</>}
 // Build it and Read it. A Build it can ask for the same amount as another fraction (an equivalent fraction).
 const twins=FB_DENS.filter(d=>d>1&&d!==den&&(p.target*d)%den===0&&p.target*d/den<=d).map(d=>[p.target*d/den,d] as [number,number])
 return <>{top('Top number',p.target,n=>{const {other:_o,den2:_d,...rest}=p;void _o;void _d;return {...rest,target:n}})}{cut('Pieces in one whole',den,recut)}{is(fracText(p.target,den,true))}
  {p.kind==='read'&&p.target>=den&&!p.improper&&flag('mixed','Answer as a mixed number')}
  {p.kind==='read'&&p.target>den&&!p.mixed&&flag('improper','Show a mixed number and answer as a fraction (students cut the wholes)')}
  {p.kind==='build'&&p.other===undefined&&flag('words','Write the fraction in words (Grade 2: one fourth)')}
  {p.kind==='build'&&p.other!==undefined&&flag('double','On a number line, show a second line with a dot on the fraction to match (a double number line)')}
  {p.kind==='build'&&p.other!==undefined&&flag('wall','On fraction bars, use the fraction wall (a strip for every cut) and not two stacked bars')}
  <label className={styles.pnum}>On fraction squares, the given square is split<select value={p.shape??''} onChange={e=>set(x=>{const {shape:_s,...rest}=x;void _s;const w=FS_WAYS.find(k=>k===e.target.value);return w?{...rest,shape:w}:rest})} aria-label={`Problem ${i+1} how the given square is split`}><option value="">side by side (no first square to match)</option>{fsWays(den).map(w=><option key={w} value={w}>{FS_WAY_NAMES[w]}</option>)}</select></label>
  {p.kind==='build'&&p.other===undefined&&flag('pick','The student cuts the bar first')}
  {p.kind==='build'&&!p.pick&&<label className={styles.pnum}>Same amount as<select value={p.other===undefined?'':`${p.other}/${p.den2}`} onChange={e=>set(x=>{const {other:_o,den2:_d,...rest}=x;void _o;void _d;if(!e.target.value)return rest;const [o,d]=e.target.value.split('/').map(Number);return {...rest,other:o,den2:d}})} aria-label={`Problem ${i+1} matches the fraction`}><option value="">no other fraction</option>{twins.map(([o,d])=><option key={d} value={`${o}/${d}`}>{o}/{d}</option>)}</select></label>}</>
}
export function PracticeEditor({steps,together,tools,map,edit}:{steps:LessonSteps;together:boolean;tools:ToolCode[];map:KhiMap;edit:(f:(s:LessonSteps)=>LessonSteps)=>void}){
 const part=together?steps.together:steps.yourself
 const setPart=(f:(p:typeof part)=>void)=>edit(x=>{f(together?x.together:x.yourself);return x})
 const setP=(i:number,f:(p:Problem)=>Problem)=>setPart(p=>{p.problems[i]=f(p.problems[i])})
 const r=steps.rules
 return <>
  <div className={styles.row2}><label className={styles.field}>Tool<ToolSelect id="pr-tool" value={part.tool} tools={tools} map={map} onChange={t=>setPart(p=>{p.tool=t})}/></label>
   {together&&<label className={styles.field}>Prompts<select value={steps.together.prompts} onChange={e=>edit(x=>{x.together.prompts=e.target.value==='none'?'none':'guided';return x})}><option value="guided">Guide step by step</option><option value="none">No prompts</option></select></label>}</div>
  <div className={styles.field}>Problems
   <p className={styles.hint}>{PROBLEM_KINDS.map(([k,l,d],i)=><span key={k}>{i>0&&' · '}<b>{l}:</b> {d}</span>)}</p>
   <table className={styles.probs}><thead><tr><th>#</th><th>Type</th><th>Numbers</th><th/></tr></thead><tbody>
    {part.problems.map((p,i)=>{const group=p.set&&(p.kind==='read'||p.kind==='build')?pileEach(p.set.look):1,num=(label:string,value:number,on:(n:number)=>Problem)=><label className={styles.pnum}>{label}<input type="number" min={0} max={NUM_MAX} step="any" value={value} data-long={String(value).length>4||undefined} onChange={e=>setP(i,()=>on(['build','read','match','hear'].includes(p.kind)&&!p.set?boxNum(e.target.value):Math.round(boxNum(e.target.value))))} aria-label={`Problem ${i+1} ${label||'number'}`}/></label>
     return <tr key={p.id}><td>{i+1}</td><td><select value={p.kind} onChange={e=>setP(i,x=>asKind(x,e.target.value as ProblemKind,part.tool))} aria-label={`Problem ${i+1} type`}>{PROBLEM_KINDS.map(([k,l])=><option key={k} value={k}>{l}</option>)}</select></td>
     <td><div className={styles.pfields} data-kind={p.kind}>
      {p.kind==='work'&&p.work?<WorkFields p={p} i={i} set={f=>setP(i,f)}/>:isFraction(p)?<><FractionFields p={p} i={i} set={f=>setP(i,f)}/>{p.kind==='compare'&&(p.den2??p.den)===p.den&&!p.sizes&&<label className={styles.pcheck}><input type="checkbox" checked={!!p.make} onChange={e=>setP(i,x=>{const {make:_m,...rest}=x;void _m;return e.target.checked?{...rest,make:true}:rest})}/>Build step: the student shades both fractions first, then places the symbol</label>}</>:<>
      {(p.kind==='build'||p.kind==='read')&&(group>1?num(GROUP_WORDS[p.set!.look]!.many[0].toUpperCase()+GROUP_WORDS[p.set!.look]!.many.slice(1),p.target/group,n=>({...p,target:Math.max(1,Math.min(24,n))*group})):num('',p.target,n=>({...p,target:n})))}
      {group>1&&<span className={styles.pequals}>= {p.target} {GROUP_WORDS[p.set!.look]!.unit}</span>}
      {(p.kind==='build'||p.kind==='read')&&part.tool==='B10'&&!p.set&&<label className={styles.pcheck}><input type="checkbox" checked={!!p.sticks} onChange={e=>setP(i,x=>{const {sticks:_k,...rest}=x;void _k;return e.target.checked?{...rest,sticks:true}:rest})}/>Use sticks and bundles of ten instead of blocks</label>}
      {(p.kind==='build'||p.kind==='read')&&part.tool==='PVC'&&!p.set&&<label className={styles.pcheck}><input type="checkbox" checked={!!p.disks} onChange={e=>setP(i,x=>{const {disks:_d,...rest}=x;void _d;return e.target.checked?{...rest,disks:true}:rest})}/>Use place value disks instead of digits</label>}
      {(p.kind==='build'||p.kind==='read')&&(part.tool==='CTR'||p.set)&&<>
       <label className={styles.pnum}>Counted by<select value={p.set?.way??''} onChange={e=>setP(i,x=>{const w=e.target.value as PileWay|'';if(!w){const {set:_s,...rest}=x;void _s;return rest}const grouped=pileEach(x.set?.look)>1,single=w==='frames'||w==='bundle';if(grouped&&!single)return {...x,set:{way:w,look:x.set!.look,layout:x.set!.layout}};return {...x,target:Math.max(1,Math.min(single?20:30,grouped?x.target/pileEach(x.set!.look):x.target)),set:{...(x.set?.again&&!grouped?{again:true}:{}),way:w,look:w==='bundle'?'stick':x.set?.look==='stick'||!x.set||grouped?'bear':x.set.look,layout:x.set?.layout??'scatter'}}})} aria-label={`Problem ${i+1} is counted by`}><option value="">Plain counters</option><option value="cup">Moving into a cup</option><option value="tag">Touching each one</option><option value="line">Lining them up</option><option value="frames">Onto ten frames</option><option value="bundle">Bundling tens (sticks)</option></select></label>
       {p.set&&<><label className={styles.pnum}>Objects<select value={p.set.look} onChange={e=>setP(i,x=>withLook(x,e.target.value as PileLook))} aria-label={`Problem ${i+1} objects`}>{PILE_LOOKS.filter(k=>pileEach(k)===1).map(k=><option key={k} value={k}>{LOOK_LABEL[k]}</option>)}<optgroup label="Come in groups">{PILE_LOOKS.filter(k=>pileEach(k)>1).map(k=><option key={k} value={k}>{LOOK_LABEL[k]}</option>)}</optgroup></select></label>
        <label className={styles.pnum}>Pile sits<select value={p.set.layout} onChange={e=>setP(i,x=>({...x,set:{...x.set!,layout:e.target.value as PileLayout}}))} aria-label={`Problem ${i+1} pile layout`}><option value="scatter">Scattered</option><option value="line">In a line</option><option value="rows">In rows of 5</option><option value="circle">In a circle</option><option value="dice">Like dice dots</option></select></label>
        {p.kind==='read'&&group===1&&<label className={styles.pcheck}><input type="checkbox" checked={!!p.set.again} onChange={e=>setP(i,x=>{const {again:_a,...st}=x.set!;void _a;return {...x,set:e.target.checked?{...st,again:true}:st}})}/>Then move them around and ask again</label>}</>}</>}
      {p.kind==='change'&&<>{num('Start at',p.start??0,n=>({...p,start:n}))}{num('Make',p.target,n=>({...p,target:n}))}</>}
      {p.kind==='count'&&<>{num('Start at',p.start??0,n=>({...p,start:n}))}{num('Count to',p.target,n=>({...p,target:n}))}<label className={styles.pnum}>By<select value={[2,5,10,100,1000,10000].includes(p.other??1)?p.other:1} onChange={e=>setP(i,x=>{const by=Number(e.target.value),a=Math.round(x.start??0),up=x.target>=a;if(by>1){const any=by>=100||(by===10&&a>120),jumps=by>=10?4:5,cap=by>=1000||a>1200?(a>100000?1000000000:100000):any?1200:120,from=Math.max(up?0:jumps*by,Math.min(cap-(up?jumps*by:0),any?a:Math.round(a/by)*by));return {...x,start:from,target:from+(up?1:-1)*jumps*by,other:by}}const {other:_o,...rest}=x;void _o;return {...rest,target:Math.max(0,a+(up?3:-3))}})} aria-label={`Problem ${i+1} counts by`}><option value={1}>ones</option><option value={2}>twos</option><option value={5}>fives</option><option value={10}>tens</option><option value={100}>hundreds</option><option value={1000}>thousands</option><option value={10000}>ten thousands</option></select></label>{(p.other===10||p.other===100)&&Math.max(p.start??0,p.target)>120&&<span className={styles.pnote}>Past 120 a count by tens or hundreds can start on any number (347, 357, 367).</span>}</>}
      {p.kind==='fill'&&<>{num('First number',p.start??0,n=>({...p,start:n,target:n+4*(p.other??1)}))}<label className={styles.pnum}>Counting<select value={p.other??1} onChange={e=>setP(i,x=>{const st=Number(e.target.value),by=Math.abs(st),s0=Math.round(x.start??0),any=by>=100||s0>120,from=by>1&&!any?Math.round(s0/by)*by:s0,cap=by>=1000||s0>1200?(s0>100000?1000000000:100000):any?1200:120,a=st<0?Math.max(from,4*by):Math.min(from,cap-4*by);return {...x,start:a,other:st,target:a+4*st}})} aria-label={`Problem ${i+1} counts`}><option value={1}>forward by ones</option><option value={-1}>back by ones</option><option value={2}>forward by twos</option><option value={-2}>back by twos</option><option value={5}>forward by fives</option><option value={-5}>back by fives</option><option value={10}>forward by tens</option><option value={-10}>back by tens</option><option value={100}>forward by hundreds</option><option value={-100}>back by hundreds</option><option value={1000}>forward by thousands</option><option value={-1000}>back by thousands</option><option value={10000}>forward by ten thousands</option><option value={-10000}>back by ten thousands</option></select></label>
       <span className={styles.pgaps} role="group" aria-label={`Problem ${i+1} blanks`}>{fillSeq(p).map((v,k)=><label key={k}><input type="checkbox" checked={(p.gaps??[]).includes(k)} onChange={e=>setP(i,x=>{const g=new Set(x.gaps??[]);if(e.target.checked)g.add(k);else g.delete(k);if(g.size<1||g.size>4)return x;return {...x,gaps:[...g].sort((a,b)=>a-b)}})}/>{v}</label>)}</span></>}
      {p.kind==='look'&&<>{num('',p.target,n=>lookFix({...p,target:Math.max(1,Math.min(20,n))}))}<label className={styles.pnum}>Shown as<select value={p.shown??'dice'} onChange={e=>setP(i,x=>lookFix({...x,shown:e.target.value as LookShown}))} aria-label={`Problem ${i+1} is shown as`}><option value="dice">Dice dots (to 12)</option><option value="scatter">Scattered dots (to 10)</option><option value="frame">Ten frames (to 20)</option><option value="domino">A domino (2 to 12)</option></select></label>
       {p.shown==='domino'&&p.parts&&num('Dots on the left',p.parts[0],n=>{const a=Math.max(Math.max(1,p.target-6),Math.min(Math.min(6,p.target-1),n));return {...p,parts:[a,p.target-a]}})}
       {p.shown!=='domino'&&<label className={styles.pcheck}><input type="checkbox" checked={!!p.parts} disabled={!lookParts(p.target,p.shown)} onChange={e=>setP(i,x=>{const {parts:_p,...rest}=x;void _p;const parts=e.target.checked?lookParts(x.target,x.shown):null;return parts?{...rest,parts}:rest})}/>Then ask “How did you see it?”{lookParts(p.target,p.shown)?` (${lookParts(p.target,p.shown)!.join(' and ')})`:' (this picture has no two parts)'}</label>}
       {p.shown==='domino'&&p.parts&&<span className={styles.pnote}>Then asks “How did you see it?” ({p.parts[0]} and {p.parts[1]})</span>}</>}
      {p.kind==='match'&&<>{(p.nums??[p.target]).map((v,k)=><span key={k}>{num(k===0?'Numbers':'',v,n=>{const nums=[...(p.nums??[p.target])];nums[k]=n;return {...p,nums,target:nums[0]}})}</span>)}{!p.set&&<label className={styles.pcheck}><input type="checkbox" checked={!!p.words} onChange={e=>setP(i,x=>{const {words:_w,...rest}=x;void _w;return e.target.checked?{...rest,words:true}:rest})}/>Match each number to its words (“three hundred five”, “seven hundredths”) instead of a picture</label>}</>}
      {p.kind==='hear'&&<>{num('',p.target,n=>({...p,target:Math.min(1200,n)}))}<span className={styles.pnote}>Says “{numberName(p.target)}”. Choices: {hearChoices(p.target).join(', ')}</span></>}
      {p.kind==='compare'&&<>{num('Left',p.target,n=>({...p,target:n}))}{num('Right',p.other??0,n=>({...p,other:n}))}<label className={styles.pnum}>Which is<select value={p.ask??'more'} onChange={e=>setP(i,x=>({...x,ask:e.target.value==='less'?'less':'more'}))} aria-label={`Problem ${i+1} asks which is`}><option value="more">more</option><option value="less">less</option></select></label>{part.tool==='PVC'&&<label className={styles.pcheck}><input type="checkbox" checked={!!p.sign} onChange={e=>setP(i,x=>{const {sign:_s,...rest}=x;void _s;return e.target.checked?{...rest,sign:true}:rest})}/>Answer with a symbol (&gt;, &lt; or =), with both numbers on the place value chart</label>}{part.tool==='PVC'&&<label className={styles.pcheck}><input type="checkbox" checked={!!p.make} onChange={e=>setP(i,x=>{const {make:_m,...rest}=x;void _m;return e.target.checked?{...rest,make:true}:rest})}/>Build step: the student taps the place that decides first, then places the symbol</label>}</>}
      {p.kind==='order'&&<>{(p.nums??[]).map((v,k)=><span key={k}>{num(k===0?'Numbers':'',v,n=>{const nums=[...(p.nums??[])];nums[k]=n;return {...p,nums,target:orderAnswer({nums,ask:p.ask})[0]}})}</span>)}<label className={styles.pnum}>From<select value={p.ask??'less'} onChange={e=>setP(i,x=>{const ask=e.target.value==='more'?'more' as const:'less' as const;return {...x,ask,target:orderAnswer({nums:x.nums,ask})[0]}})} aria-label={`Problem ${i+1} order`}><option value="less">least to greatest</option><option value="more">greatest to least</option></select></label></>}
      {p.kind==='fact'&&<>{num('',p.start??0,n=>fact({...p,start:n}))}<label className={styles.pnum}><select value={p.op??'+'} onChange={e=>setP(i,x=>fact({...x,op:e.target.value==='-'?'-':'+'}))} aria-label={`Problem ${i+1} add or subtract`}><option value="+">+</option><option value="-">−</option></select></label>{num('',p.other??0,n=>fact({...p,other:n}))}<span className={styles.pequals}>= {p.target}</span></>}
      </>}
     </div>{isFraction(p)?(p.kind!=='why'&&<small className={styles.hint}>Students read: “<Rich t={fractionPrompt(p,part.tool)}/>”</small>):((p.kind==='change'||p.kind==='count'||p.kind==='fill'||p.kind==='look'||p.kind==='match'||p.kind==='hear'||p.set)&&<small className={styles.hint}>Students read: “{problemPrompt(p)}”{p.kind==='fill'&&<> {fillSeq(p).map((v,k)=>(p.gaps??[]).includes(k)?'__':v).join(', ')}</>}</small>)}</td>
     <td>{part.problems.length>1&&<button type="button" className={styles.linkBtn} onClick={()=>setPart(x=>{x.problems.splice(i,1)})}>Remove</button>}</td></tr>})}
   </tbody></table>
   {part.problems.length<12&&<button type="button" className={styles.btn} onClick={()=>setPart(x=>{const last=x.problems[x.problems.length-1];x.problems.push(last?likeProblem(last,x.problems.length+1):{id:nid('p'),kind:'build',target:5})})}>+ Add problem</button>}
  </div>
  {together?<>
   <div className={styles.field}>More practice and moving down <small>(the whole lesson)</small><div className={styles.rules}>
    {([['addPerMiss','Each missed problem adds','more like it',0,5],['finishStreak','Finish with','right in a row',1,5],['missRow','Move down a level after','missed in a row',2,9],['missTotal','…or after','missed in one step',2,12],['maxExtra','…or after','extra problems without finishing',2,20]] as const).map(([k,a,b,lo,hi])=><label key={k}>{a}<span><input type="number" min={lo} max={hi} value={r[k]} onChange={e=>edit(x=>{x.rules[k]=Math.max(lo,Math.min(hi,Number(e.target.value)||lo));return x})}/> {b}</span></label>)}
   </div><span className={styles.hint}>“Missed” = not right on the first try. Each extra problem keeps the same tricky part (a teen stays a teen; a make-10 stays a make-10).</span></div>
   <div className={styles.field}>Hint wording, by mistake <small>(the tool spots the mistake; this is what students read)</small>{HINT_KEYS.map(k=><label key={k} className={styles.hintRow}><span>{HINT_LABELS[k]}</span><input value={steps.hints[k]??DEFAULT_HINTS[k]} maxLength={200} onChange={e=>edit(x=>{x.hints[k]=e.target.value;return x})} placeholder={DEFAULT_HINTS[k]}/></label>)}<span className={styles.hint}>{'{n}'} is the number; {'{have}'} is what the student made. In “Change it: wrong number”, {'{n}'} is the number the problem starts at, so the hint does not give the answer away.</span></div>
  </>:<p className={styles.hint}>The practice rules and hint wording are on Build it together and apply to both practice steps.</p>}
  <p className={styles.srcNote}><b>When a student misses:</b> 1st miss, the hint for that mistake · 2nd, look closer · 3rd, a Building blocks stop on the skill this builds on · still stuck, a review stop one level down that the teacher sees.</p>
 </>
}
