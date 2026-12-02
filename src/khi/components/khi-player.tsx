'use client'
import {useEffect,useMemo,useRef,useState} from 'react'
import {Nunito} from 'next/font/google'
import {Stacked,ToolView} from './khi-tools'
import {workBlanks,bigLine,firstDifferent,compareChart,orderAnswer,signAnswer,isUnlike,renameBlanks,checkRename,isFraction,fractionScene,fractionPrompt,fractionCoach,fractionSides,fractionWin,checkFractionBuild,checkFraction,checkParts,checkMult,multParts,multAnswer,fracTyped,fracText,fracWords,partsOpen,sayFractions,type FracCheck,type FracTyped,voiceScore,numberRun,numberWords,decimalsOf,COUNT_BYS,PLACE_NAMES,BY_WORD,DEFAULT_HINTS,GROUP_WORDS,STEP_NAMES,applyMove,b10Of,blankScene,checkBuild,compareAnswer,fillHint,fillSeq,hearChoices,lookScene,matchScene,numberName,pileEach,pileScene,likeProblem,lookWord,problemPile,problemPrompt,sceneNumber,shownScene,startScene,type Item,type LessonSteps,type Problem,type Scene} from '@/lib/khi-steps'
import {workAnswers,workDone,workParts,workScene,plainScene} from '@/lib/khi-work'
import {edMarked} from '@/lib/khi-draft'
import styles from './khi.module.css'
import {GameStopView,type GameResult} from './khi-games'
// The student site's own typeface, served with the CMS (no request goes to Google from the browser).
const nunito=Nunito({subsets:['latin'],display:'swap'})
/** Put this class on anything that shows lesson content outside the full preview (the builder's small preview). */
export const khiFont=nunito.className
/** The student site's art, copied from the KnowHippo look the prototype uses (public/student-ux/knowhippo). */
const ART='/student-ux/knowhippo'
/**
 * KnowHippo intervention lesson player (docs/knowhippo-intervention.md): plays a lesson the way students will see it. Used for the full
 * student preview (Kennady, November 26, 2026: "show a preview like how it would look in the live site … then we could approve or edit")
 * and for the builder's quick preview of one step. It plays the lesson data only; nothing is scored or saved.
 */
export type StepNo=1|2|3|4|5
/**
 * What a student app (or the public prototype) plugs in so the same steps run a real lesson. The CMS preview passes none, and then every
 * step explains in words what the student app does. With them: passing the mastery check, trying again and moving down a level call back,
 * and `help` decides what a miss shows (the help ladder: a hint, a closer look, then a Building blocks stop on the skill it builds on).
 */
export type StudentHooks={
 onPass?:(pct:number)=>void;onRetry?:()=>void;onStepBack?:(reason:string)=>void
 help?:(info:{misses:number;text:string;p:Problem;tool:LessonSteps['together']['tool'];scene:Scene|null})=>{show?:React.ReactNode;stop?:(back:()=>void)=>React.ReactNode}|void
 /** Headings and button words where a step is used outside its usual place (a Building blocks stop). */
 showTitle?:string;showNext?:string;itemsTitle?:string;itemsNext?:string
 /** Hippo Know Hows: the words on the button that ends Build it yourself when no mastery check follows. */
 doneNext?:string
 /** Hippo Know Hows: a narrator outside the card (Hugo) says the Show Me captions and the feedback, so the card does not show them. */
 narrate?:(text:string,mood?:'talk'|'ok'|'miss'|'soft'|'quiet',onEnd?:(spoke:boolean)=>void)=>void
 /** Hippo Know Hows: the one idea to remember, which Hugo says when a whole practice step needed his help. */
 idea?:string
 /** Hippo Know Hows: praise at the end of a practice step where "building" is not what the student did (editing a draft): [after working with Hugo, after working alone]. */
 praise?:[string,string]
 /** Hippo Know Hows: the words on the button from Build it together to Build it yourself, where "build" is not what the student does. */
 selfNext?:string
 /** Hippo Know Hows: the narrator's own voice for the Show Me captions (Hugo's recorded voice), in place of the browser's. */
 say?:(text:string,onEnd?:(spoke:boolean)=>void)=>boolean
 muted?:boolean
 /** A game stop was finished or skipped: the coins to add to the student's total (0 when it was skipped or paid nothing). */
 onGame?:(r:GameResult)=>void
}
export function StepView({steps,step,compact=false,onNext,student}:{steps:LessonSteps;step:StepNo;compact?:boolean;onNext?:()=>void;student?:StudentHooks}){
 if(step===1||step===5)return <ItemsStep key={step} hear={!!steps.hear} items={step===1?steps.warmup.items:steps.mastery.items} title={STEP_NAMES[step-1]} mastery={step===5} passMark={steps.mastery.passMark} compact={compact} onNext={onNext} student={student}/>
 if(step===2)return <ShowMeStep key="show" steps={steps} compact={compact} onNext={onNext} student={student}/>
 if(step===4&&steps.game&&onNext)return <YourselfThenGame steps={steps} compact={compact} onNext={onNext} student={student}/>
 return <PracticeStep key={step} steps={steps} together={step===3} compact={compact} onNext={onNext} student={student}/>
}
/** A lesson with a game stop (December 2, 2026): Build it yourself, then the game, then on to Show what you know. The game never blocks the lesson. */
function YourselfThenGame({steps,compact,onNext,student}:{steps:LessonSteps;compact:boolean;onNext:()=>void;student?:StudentHooks}){
 const [play,setPlay]=useState(false)
 if(play&&steps.game)return <GameStopView stop={steps.game} compact={compact} onDone={r=>{student?.onGame?.(r);onNext()}}/>
 return <PracticeStep key={4} steps={steps} together={false} compact={compact} onNext={()=>setPlay(true)} student={{...student,doneNext:student?.doneNext??'Game stop'}}/>
}
/** Text with its fractions written one number over the other: 3/4, and the mixed number 1 1/4 (Kennady: fractions are always stacked). */
export function Rich({t}:{t:string}){
 if(!/\d\/\d/.test(t))return <>{t}</>
 const out:React.ReactNode[]=[];let last=0,k=0
 for(const m of t.matchAll(/(?:(\d+) )?(\d+)\/(\d+)/g)){const i=m.index??0;if(i>last)out.push(t.slice(last,i));out.push(<Stacked key={k++} p={{whole:m[1]??'',num:m[2],den:m[3]}}/>);last=i+m[0].length}
 if(last<t.length)out.push(t.slice(last))
 return <>{out}</>
}
function Next({label,onClick}:{label:string;onClick?:()=>void}){return onClick?<div className={styles.kRow}><span/><button type="button" className={styles.kGo} onClick={onClick}>{label} →</button></div>:null}

/**
 * Hear it (Kennady, December 1, 2026: students in Levels 1 and 2 of Fractions may not read well yet). Reads the question, and its
 * choices, with the same browser voice as Show Me. No service is called. It says so when the device has no voice.
 */
function HearIt({text}:{text:string}){
 const [silent,setSilent]=useState(false)
 return <p className={styles.kHear}><button type="button" className={styles.kSoft} onClick={()=>setSilent(!speak(spokenCaption(text.replace(/…/g,' ').replace(/\?\./g,'?'))))}>🔊 Hear it</button>{silent&&<span>This device cannot play the sound.</span>}</p>
}
function ItemsStep({items,title,mastery,passMark,compact,onNext,student,hear}:{items:Item[];title:string;mastery:boolean;passMark:number;compact:boolean;onNext?:()=>void;student?:StudentHooks;hear?:boolean}){
 const [i,setI]=useState(0),[picked,setPicked]=useState<number|null>(null),[tries,setTries]=useState(0),[right,setRight]=useState(0),[seen,setSeen]=useState<string|null>(null)
 if(!items.length)return <p className={styles.kSub}>Add a question to preview it.</p>
 if(i>=items.length){
  if(!mastery)return <><h2 className={styles.kTitle}>Warm-up done!</h2><p className={styles.kPrompt}>Now watch how it works.</p><Next label="On to Show Me" onClick={onNext}/></>
  const pct=Math.round(right/items.length*100),pass=pct>=passMark
  if(student?.onPass||student?.onRetry)return <><h2 className={styles.kTitle}>{pass?'Skill done!':'Almost there!'}</h2><p className={styles.kPrompt}>{right} of {items.length} on the first try.</p><p className={styles.kSub}>{pass?'This skill will come back in quick reviews so it stays strong.':'Watch Show Me again, then try one more time.'}</p>{pass?<Next label="Back to my trail" onClick={()=>student.onPass?.(pct)}/>:<Next label="Watch Show Me again" onClick={()=>student.onRetry?.()}/>}</>
  return <><h2 className={styles.kTitle}>{pass?'Skill done!':'Almost there!'}</h2><p className={styles.kPrompt}>{right} of {items.length} on the first try ({pct}%). Pass mark {passMark}%.</p><p className={styles.kSub}>{pass?'The student moves on to the next skill.':'The student watches Show Me again, then tries once more. Two misses move them down a level.'}</p></>
 }
 const it=items[i],done=picked!==null&&(picked===it.answer||mastery),wait=!!it.scene&&!!it.flash&&seen!==it.id   // a quick look is answered after looking
 const choose=(j:number)=>{if(done)return;setPicked(j);if(tries===0&&j===it.answer)setRight(r=>r+1);setTries(t=>t+1)}
 const last=i>=items.length-1,straight=!!student&&!mastery&&last&&!!onNext                   // a student goes straight on after the last warm-up question
 const next=()=>{if(straight){onNext?.();return}setI(i+1);setPicked(null);setTries(0)}
 return <>
  <h2 className={styles.kTitle}>{student?.itemsTitle??title}</h2><p className={styles.kCount}>{i+1} of {items.length}</p>
  <p className={styles.kPrompt}><Rich t={it.prompt}/></p>
  {hear&&<HearIt text={[it.prompt,...it.choices].join('. ')}/>}
  {it.scene&&(it.flash?<FlashPicture key={it.id} scene={it.scene} size={compact?'sm':'lg'} shown={done} onSeen={()=>setSeen(it.id)}/>:<div className={styles.kVis}><ToolView scene={it.scene} size={compact?'sm':'lg'}/></div>)}
  {it.say!==undefined&&<SayIt key={it.id} n={it.say} auto={!compact}/>}
  <div className={styles.kChoices} data-long={it.choices.some(c=>c.length>14)||undefined}>{it.choices.map((c,j)=><button key={j} type="button" className={styles.kChoice} data-state={picked===j?(j===it.answer?'right':'wrong'):undefined} disabled={done||wait} onClick={()=>choose(j)}><Rich t={c}/></button>)}</div>
  <div aria-live="polite">{picked!==null&&<div className={styles.kFb} data-ok={picked===it.answer}>{picked===it.answer?'Yes!':mastery?'Not this time. That’s okay, keep going.':<Rich t={it.whyWrong||'Not quite. Try again.'}/>}</div>}</div>
  {done&&<div className={styles.kRow}><span/><button type="button" className={styles.kGo} onClick={next}>{!last?'Next question':mastery?'Finish':straight?(student?.itemsNext??'On to Show Me'):'Next'} →</button></div>}
 </>
}

/** A question's quick-look picture: it shows for a moment when the student is ready, then hides. Shown again once the question is answered. */
function FlashPicture({scene,size,shown,onSeen}:{scene:Scene;size:'sm'|'lg';shown:boolean;onSeen:()=>void}){
 const [phase,setPhase]=useState<'ready'|'show'|'hide'>('ready')
 useEffect(()=>{if(phase!=='show')return;const t=setTimeout(()=>setPhase('hide'),1500);return()=>clearTimeout(t)},[phase])
 return <div className={styles.kVis}>{shown||phase==='show'?<ToolView scene={scene} size={size}/>:<div className={styles.kCover}>{phase==='ready'?<button type="button" className={styles.kGo} onClick={()=>{setPhase('show');onSeen()}}>I’m ready. Show me!</button>:<button type="button" className={styles.kSoft} onClick={()=>setPhase('show')}>Look again</button>}</div>}</div>
}
/** A question the lesson says aloud. */
function SayIt({n,auto}:{n:number;auto:boolean}){
 const [silent,setSilent]=useState(false)
 useEffect(()=>{if(auto)speak(numberName(n))},[n,auto])                     // said once when the question opens; the builder's small preview stays quiet until the button is pressed
 return <div className={styles.kVis}><div className={styles.kCover}><button type="button" className={styles.kGo} onClick={()=>setSilent(!speak(numberName(n)))}>▶ Hear the number</button>{silent&&<span>This device cannot play the sound. The number is “{numberName(n)}”.</span>}</div></div>
}
function ShowMeStep({steps,compact,onNext,student}:{steps:LessonSteps;compact:boolean;onNext?:()=>void;student?:StudentHooks}){
 const s=steps.showMe,[at,setAt]=useState(0),[playing,setPlaying]=useState(true)
 // Hippo Know Hows (Kennady, December 1, 2026): the way on opens only once the whole example has played.
 const [watched,setWatched]=useState(false),gated=!!student?.narrate&&!watched
 // Every caption is read aloud as its move plays (Kennady, November 30, 2026: "All of our Show Me's need to have audio"), with the
 // browser's own voice. The next move waits for the voice to finish. The builder's small preview stays quiet until Play again is pressed.
 const [sound,setSound]=useState(!compact),[mute,setMute]=useState(false),voice=s.readAloud&&sound&&!(student?.narrate?!!student.muted:mute)
 const scene=useMemo(()=>s.moves.slice(0,at+1).reduce<Scene>((sc,m)=>applyMove(sc,m),s.start),[s,at])
 // Hippo Know Hows (Kennady, December 1, 2026: "he says 5/8 is greater than 3/8 - it should show that nice and big on the screen"): the
 // number sentence Hugo has just said pops in large under the tool and stays until he says the next one.
 const kh=!!student?.narrate,big=useMemo(()=>kh?s.moves.slice(0,at+1).reduce<string|null>((b,m)=>bigLine(m.caption??'')??b,null):null,[kh,s.moves,at])
 const reduce=useRef(false)
 useEffect(()=>{reduce.current=typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches},[])
 useEffect(()=>hush,[])                                                      // leaving the step stops the voice
 useEffect(()=>{
  if(!playing)return
  const end=s.moves.length-1,caption=s.moves[at]?.caption??''
  // With reduced motion the example does not animate: it shows the finished picture and says the last caption.
  if(reduce.current&&at<end){const t=setTimeout(()=>setAt(end),0);return()=>clearTimeout(t)}
  let over=false,t2:ReturnType<typeof setTimeout>|undefined
  const step=()=>{if(over)return;over=true;if(at>=end){setPlaying(false);setWatched(true)}else setAt(a=>a+1)}
  const talking=voice&&!!caption&&(student?.say??speak)(spokenCaption(caption),spoke=>{if(!over)student?.narrate?.(caption,'quiet');t2=setTimeout(step,spoke?350:750)})
  student?.narrate?.(caption,talking?'talk':'quiet')
  // Without a voice each move shows for a moment. With one, the timer is only a backstop for a browser that never reports the end.
  const t=setTimeout(step,talking?2500+caption.length*110:at>=end?0:750)
  return()=>{over=true;clearTimeout(t);if(t2)clearTimeout(t2)}
 },[playing,at,s.moves,voice])   // eslint-disable-line react-hooks/exhaustive-deps -- the narrator is a new function on every render of its frame; a move must not start over for that
 return <>
  {!student?.narrate&&<><h2 className={styles.kTitle}>{student?.showTitle??'Show Me'}</h2>
  <div className={styles.kCap} aria-live={voice?'off':'polite'}><Rich t={s.moves[at]?.caption??''}/></div></>}
  <div className={styles.kMat+(kh?' kxShow':'')}>{s.pic?<div className={styles.kShowPair}><ToolView scene={s.pic.tool==='GR'&&scene.tool==='GR'&&scene.sel?{...s.pic,sel:scene.sel}:s.pic} size={compact?'sm':'lg'}/><ToolView scene={scene} size={compact?'sm':'lg'}/></div>:<ToolView scene={scene} size={compact?'sm':'lg'}/>}{big&&<b key={big} className="kxBig"><Rich t={big}/></b>}</div>
  <div className={styles.kRow}><span className={styles.kRowGroup}><button type="button" className={styles.kSoft} onClick={()=>{setSound(true);setAt(0);setPlaying(true)}}>▶ Play again</button>
   {s.readAloud&&!student?.narrate&&<button type="button" className={styles.kSoft} aria-pressed={!mute} onClick={()=>{if(!mute)hush();setMute(!mute)}}>{mute?'🔇 Sound off':'🔊 Sound on'}</button>}</span>
   {onNext&&<button type="button" className={styles.kGo} disabled={gated} title={gated?'Watch the whole example first':undefined} onClick={()=>{hush();onNext()}}>{student?.showNext??'Build it with me'} →</button>}</div>
 </>
}

type Run={p:Problem;result?:'first'|'help'}
/** Hippo Know Hows (Kennady, December 1, 2026: "The directions here are too small - can the number be big on the side or something? Kids are
 *  going to miss that"): the number to build sits big beside the tool, and the direction's first sentence is the large line. */
function Target({verb,children}:{verb:string;children:React.ReactNode}){return <div className="kxTarget"><small>{verb}</small><b>{children}</b></div>}
function BigPrompt({t}:{t:string}){const m=t.match(/^([\s\S]*?[.?!])\s+(\S[\s\S]*)$/),lead=m?m[1]:t,rest=m?m[2]:'';return <p className={`${styles.kPrompt} kxPrompt`}><Rich t={lead}/>{rest&&<span className="kxMore"><Rich t={rest}/></span>}</p>}
function PracticeStep({steps,together,compact,onNext,student}:{steps:LessonSteps;together:boolean;compact:boolean;onNext?:()=>void;student?:StudentHooks}){
 const part=together?steps.together:steps.yourself,rules=steps.rules,guided=together&&steps.together.prompts==='guided'
 // Hippo Know Hows (Kennady, December 1, 2026: "I just did 7 questions in a row? I thought it was if you got 2 correct, you moved forward";
 // then "Let's go max 3 questions in the hippo know hows. So if they get one wrong, they get another question to go to 3. If they get all
 // three wrong, give them an explanation, but let them move forward still"): the step ends at two right in a row on the first try, or
 // with its third problem. When every problem needed Hugo's help he says the idea to remember, and then the way on opens.
 const quick=!!student?.narrate
 const [runs,setRuns]=useState<Run[]>(()=>part.problems.slice(0,quick?KH_MAX:undefined).map(p=>({p}))),[i,setI]=useState(0),[extras,setExtras]=useState(0),[stop,setStopText]=useState<string|null>(null)
 const last=useKnowHowHold(quick,!student?.muted)
 const setStop=(why:string)=>{if(student?.onStepBack)student.onStepBack(why);else setStopText(why)}   // a student app moves the student down a level; the preview says so
 if(!part.problems.length)return <p className={styles.kSub}>Add a problem to preview it.</p>
 if(stop)return <><h2 className={styles.kTitle}>Let’s go back a step</h2><p className={styles.kFb} data-ok="false">Why: {stop}.</p><p className={styles.kSub}>In the student app this opens a review stop one level down, saves this level’s progress, and tells the teacher.</p></>
 if(i>=runs.length){const firsts=runs.filter(r=>r.result==='first').length
  return <><h2 className={styles.kTitle}>{together?student?.praise?.[0]??'Nice building!':'You did it!'}</h2><p className={styles.kPrompt}>{runs.length} problems · {firsts} on your own{runs.length>firsts?` · ${runs.length-firsts} with help`:''}.</p>{extras>0&&<p className={styles.kSub}>{extras} extra problem{extras>1?'s':''} of practice, finished with {rules.finishStreak} right in a row.</p>}{last.hold?<div className={styles.kRow}><span/><button type="button" className={styles.kGo} disabled title="Hugo is explaining">{together?student?.selfNext??'Build it yourself':student?.doneNext??'Show what you know'} →</button></div>:<Next label={together?student?.selfNext??'Build it yourself':student?.doneNext??'Show what you know'} onClick={onNext}/>}</>}
 const finish=(first:boolean)=>{
  const list=runs.slice();list[i]={...list[i],result:first?'first':'help'}
  if(!first){
   const missed=list.slice(0,i+1).filter(r=>r.result==='help').length
   let row=0;for(let k=i;k>=0&&list[k].result==='help';k--)row++
   // In a Know-How nobody is sent back or stopped: Hugo has explained the answer, and the step goes on.
   if(!quick&&row>=rules.missRow){setStop(`${rules.missRow} problems in a row needed help`);return}
   if(!quick&&missed>=rules.missTotal){setStop(`${rules.missTotal} problems in this step needed help`);return}
   const add=quick?0:Math.min(list[i].p.kind==='why'?1:rules.addPerMiss,rules.maxExtra-extras)/* a sentence to finish comes back once, not twice */;list.splice(i+1,0,...Array.from({length:Math.max(0,add)},(_,k)=>({p:likeProblem(list[i].p,extras+k+1)})));setExtras(extras+Math.max(0,add))
  }
  setRuns(list)
 }
 const advance=()=>{
  student?.narrate?.('','quiet')   // Hippo Know Hows: a new problem clears what Hugo said about the last one
  if(quick){const done=runs.slice(0,i+1);if(done.length>=rules.finishStreak&&done.slice(-rules.finishStreak).every(r=>r.result==='first')){student?.narrate?.(together?`${student?.praise?.[0]??'Nice building!'} Now try it on your own.`:student?.praise?.[1]??'You did it! You built it all by yourself.','ok');setRuns(done);setI(done.length);return}}
  if(i<runs.length-1){setI(i+1);return}
  // A Know-How step always ends with its last problem, two in a row or not: no student is kept in it.
  if(quick){
   if(runs.some(r=>r.result==='first')||!student?.idea)student?.narrate?.(together?'Good work. Now try it on your own.':'Good work. You finished it.','ok')
   else{const text=`Here is the big idea. ${student.idea} ${together?'Now try it on your own.':'Let’s keep going.'}`;last.pause(khExplainMs(text));student.narrate?.(text,'soft',last.spoken)}
   setI(runs.length);return}
  const tail=runs.slice(-rules.finishStreak)
  if(runs.length>=rules.finishStreak&&tail.every(r=>r.result==='first')){student?.narrate?.(together?`${student?.praise?.[0]??'Nice building!'} Now try it on your own.`:student?.praise?.[1]??'You did it! You built it all by yourself.','ok');setI(i+1);return}
  if(extras>=rules.maxExtra){setStop(`${rules.maxExtra} extra problems without ${rules.finishStreak} right in a row`);return}
  setRuns([...runs,{p:likeProblem(runs[i].p,extras+1)}]);setExtras(extras+1);setI(i+1)
 }
 const One=isFraction(runs[i].p)?FractionProblem:Problem1
 return <One key={runs[i].p.id+':'+i} run={runs[i]} index={i} total={quick?i+1:runs.length} runs={quick?runs.slice(0,i+1):runs} steps={steps} tool={part.tool} guided={guided} title={together?STEP_NAMES[2]:STEP_NAMES[3]} compact={compact} onDone={finish} onNext={advance} student={student}/>
}
/** Says a number aloud with the browser's own voice (no service is called). False when the device cannot speak. */
/**
 * The most natural English voice this browser has (Kennady, November 30, 2026: "that awful robot voice - can we not use a more natural
 * voice?"). Left to itself a browser may read with an old or novelty voice. Order: a neural voice (Edge's "Natural" voices), Google's US
 * English voice (Chrome), Apple's enhanced or premium voices, then Apple's and Microsoft's standard voices. Novelty and old voices are never
 * picked while anything else is there. It is still the device's own voice: no service is called and nothing is stored.
 */
function bestVoice():SpeechSynthesisVoice|null{try{let best:SpeechSynthesisVoice|null=null,top=0;for(const v of window.speechSynthesis.getVoices()){const sc=voiceScore(v);if(sc>top){top=sc;best=v}}return best}catch{return null}}
if(typeof window!=='undefined'&&'speechSynthesis' in window){try{window.speechSynthesis.getVoices()}catch{/* no voice on this device */}}   // asks the browser to load its voices before the first lesson speaks
/** `onEnd` hears when the voice finishes (true) or could not speak (false). The last utterance is held so the browser keeps it until it ends. */
const held:{voice:SpeechSynthesisUtterance|null}={voice:null}
export function speak(text:string,onEnd?:(spoke:boolean)=>void,onStart?:()=>void){try{if(!('speechSynthesis' in window))return false;const u=new SpeechSynthesisUtterance(text),v=bestVoice();u.lang=v?.lang??'en-US';if(v)u.voice=v;u.rate=.9;if(onStart)u.onstart=onStart;if(onEnd){u.onend=()=>onEnd(true);u.onerror=()=>onEnd(false)}held.voice=u;window.speechSynthesis.cancel();window.speechSynthesis.speak(u);return true}catch{return false}}
export function hush(){try{held.voice=null;if('speechSynthesis' in window)window.speechSynthesis.cancel()}catch{/* no voice on this device */}}
/** A Show Me caption the way a teacher would say it: an arrow between numbers is a pause, a minus sign is said, and > and < are said as
 *  words (Kennady, December 1, 2026: "he doesn't actually say 'greater than' he says 5/8 is 3/8 and that is confusing"). */
export const spokenCaption=(t:string)=>sayFractions(t).replace(/\s*>\s*/g,' is greater than ').replace(/\s*<\s*/g,' is less than ').replace(/\s*→\s*/g,', ').replace(/\s*−\s*/g,' minus ').replace(/\s*×\s*/g,' times ').replace(/\s*÷\s*/g,' divided by ').replace(/_{2,}/g,'blank').trim()
type BodyProps={p:Problem;solved:boolean;onWin:(text:string)=>void;onMiss:(key:keyof LessonSteps['hints'])=>void}
/** Fill the blanks: a counting sequence with some numbers missing (1, 2, __, __, 5), forward or back, by ones or tens. */
/** A number the way students read it (1,050), and what a student typed back as a number (commas and spaces allowed). */
const fmt=(n:number)=>n.toLocaleString('en-US'),typedNumber=(t:string)=>Number(t.replace(/[,\s]/g,''))
function FillBody({p,solved,onWin,onMiss}:BodyProps){
 const seq=fillSeq(p),gaps=new Set(p.gaps??[]),[vals,setVals]=useState<string[]>(()=>seq.map(()=>''))
 const check=()=>{if(seq.every((n,i)=>!gaps.has(i)||(vals[i].trim()!==''&&typedNumber(vals[i])===n)))onWin(`Yes! ${numberRun(seq)}.`);else onMiss('fillAgain')}
 return <form className={styles.kSeq} data-wide={seq.some(n=>n>99)||undefined} data-long={seq.some(n=>n>9999)||undefined} onSubmit={e=>{e.preventDefault();if(!solved)check()}}>
  {seq.map((n,i)=>gaps.has(i)?<input key={i} className={styles.kSeqBlank} value={solved?fmt(n):vals[i]} inputMode="numeric" maxLength={13} aria-label={`Missing number, place ${i+1} of 5`} disabled={solved} onChange={e=>setVals(v=>v.map((x,k)=>k===i?e.target.value:x))}/>:<b key={i}>{fmt(n)}</b>)}
  <button className={styles.kGo} disabled={solved}>Check</button></form>
}
/** Quick look: the picture shows for a moment and hides, so there is no time to count one by one. Looking again is allowed but is not a first try. */
function LookBody({p,solved,onWin,onMiss,guided,size,onPeek}:BodyProps&{guided:boolean;size:'sm'|'lg';onPeek:()=>void}){
 const ms=guided?2500:1500,[phase,setPhase]=useState<'ready'|'show'|'hide'|'parts'>('ready'),[picked,setPicked]=useState<number|null>(null),[part,setPart]=useState<number|null>(null)
 useEffect(()=>{if(phase!=='show')return;const t=setTimeout(()=>setPhase('hide'),ms);return()=>clearTimeout(t)},[phase,ms])
 // Four numbers in a row with the right one among them; where it sits changes with the number.
 const t=p.target,lo=Math.max(1,t-(t%4)),choices=[lo,lo+1,lo+2,lo+3]
 // With parts, a right count is followed by "How did you see it?": the picture stays up and the student picks its two parts.
 const pr=p.parts,opts:[number,number][]=pr?[[pr[0],pr[1]],[pr[0],pr[1]+1],[Math.max(1,pr[0]-1),pr[1]]]:[],order=pr?[0,1,2].map(k=>opts[(k+t)%3]):[]
 const pick=(n:number)=>{if(solved)return;setPicked(n);if(n!==t){onMiss('lookAgain');return}if(pr)setPhase('parts');else onWin(`Yes! ${t}.`)}
 const how=(k:number)=>{if(solved||!pr)return;setPart(k);const o=order[k];if(o[0]===pr[0]&&o[1]===pr[1])onWin(`Yes! ${pr[0]} and ${pr[1]} make ${t}.`);else onMiss('partsAgain')}
 const picture=<ToolView scene={lookScene(t,p.shown,undefined,p.parts)} size={size}/>
 return <>
  <div className={styles.kMat}>{solved||phase==='show'||phase==='parts'?picture:<div className={styles.kCover}>{phase==='ready'?<button type="button" className={styles.kGo} onClick={()=>setPhase('show')}>I’m ready. Show me!</button>:<span>How many did you see?</span>}</div>}</div>
  {(phase==='hide'||phase==='parts')&&<div className={styles.kChoices} data-n={4}>{choices.map(n=><button key={n} type="button" className={styles.kChoice} data-state={picked===n?(n===t?'right':'wrong'):undefined} disabled={solved||phase==='parts'} onClick={()=>pick(n)}>{n}</button>)}</div>}
  {phase==='hide'&&!solved&&<div className={styles.kRow}><button type="button" className={styles.kSoft} onClick={()=>{onPeek();setPicked(null);setPhase('show')}}>Look again</button><span/></div>}
  {phase==='parts'&&pr&&<><p className={styles.kPrompt}>Yes, {t}! How did you see it?</p><div className={styles.kChoices}>{order.map((o,k)=><button key={k} type="button" className={styles.kChoice} data-state={part===k?(o[0]===pr[0]&&o[1]===pr[1]?'right':'wrong'):undefined} disabled={solved} onClick={()=>how(k)}>{o[0]} and {o[1]}</button>)}</div></>}
 </>
}
/** Match: tap a picture, then tap its number. A right pair locks; a wrong one is a miss. */
function MatchBody({p,solved,onWin,onMiss}:BodyProps){
 const nums=p.nums??[p.target],cards=[...nums].sort((a,b)=>a-b),[done,setDone]=useState<number[]>([]),[sel,setSel]=useState<number|null>(null),[bad,setBad]=useState<number|null>(null)
 const card=(n:number)=>{
  if(solved||done.includes(n)||sel===null)return
  if(n===sel){const d=[...done,n];setDone(d);setSel(null);setBad(null);if(d.length===nums.length)onWin(`Yes! You matched ${cards.slice(0,-1).map(fmt).join(', ')} and ${fmt(cards[cards.length-1])}.`)}
  else{setBad(n);onMiss('matchAgain')}
 }
 return <div className={styles.kMatch} data-long={nums.some(n=>n>999999)||undefined}>
  <div>{nums.map((n,k)=><button key={n} type="button" className={styles.kMatchPic} data-state={done.includes(n)?'right':sel===n?'picked':undefined} disabled={solved||done.includes(n)} aria-pressed={sel===n} aria-label={p.words?undefined:done.includes(n)?`Picture matched to ${fmt(n)}`:'A picture to match'} data-words={p.words||undefined} onClick={()=>{setSel(n);setBad(null)}}>{p.words?<span className={styles.kMatchWords}>{numberWords(n)}</span>:<ToolView scene={matchScene(n,k,p.set)} size="sm"/>}</button>)}</div>
  <div>{cards.map(n=><button key={n} type="button" className={styles.kMatchNum} data-state={done.includes(n)?'right':bad===n?'wrong':undefined} disabled={solved||done.includes(n)||sel===null} onClick={()=>card(n)}>{fmt(n)}</button>)}</div>
  {sel===null&&!solved&&<p className={styles.kCoach}>{p.words?'Tap the words first. Then tap the number they say.':'Tap a picture first. Then tap its number.'}</p>}
 </div>
}
/** Hear it, tap it: the lesson says the number; the student taps it among the numbers it is mixed up with. */
function HearBody({p,solved,onWin,onMiss,auto}:BodyProps&{auto:boolean}){
 const t=p.target,choices=hearChoices(t),[picked,setPicked]=useState<number|null>(null),[silent,setSilent]=useState(false)
 useEffect(()=>{if(auto)speak(numberName(t))},[t,auto])                     // says it once when the problem opens (not in the builder's small preview)
 const pick=(n:number)=>{if(solved)return;setPicked(n);if(n===t)onWin(`Yes! That is ${fmt(t)}. We say ${numberName(t)}.`);else onMiss('hearAgain')}
 return <>
  <div className={styles.kMat}><div className={styles.kCover}><button type="button" className={styles.kGo} onClick={()=>setSilent(!speak(numberName(t)))}>▶ Hear the number</button>{silent&&<span>This device cannot play the sound. The number is “{numberName(t)}”.</span>}</div></div>
  <div className={styles.kChoices}>{choices.map(n=><button key={n} type="button" className={styles.kChoice} data-state={picked===n?(n===t?'right':'wrong'):undefined} disabled={solved} onClick={()=>pick(n)}>{fmt(n)}</button>)}</div>
 </>
}
/**
 * Hippo Know Hows, from JV (December 1, 2026): "we can't have any place where a student can get stuck by not answering correctly. After X
 * number of attempts, Hugo explains the correct answer and they move on. Probably should have some guess detectors ... to avoid fast
 * clicking to get the answer to move on ... Should be faster and more enjoyable to get it correct vs waiting to answer and listening to
 * Hugo's explanation."
 * - A right answer moves on at once.
 * - A miss pauses the problem while Hugo gives the hint. A miss that came very fast is a guess: the pause is longer and Hugo says to slow down.
 * - After KH_TRIES misses Hugo explains the answer, the answer is shown where the tool can show it, and Next opens once he has said it.
 * These are on only inside the Know-How frame (a narrator is passed in).
 */
export const KH_TRIES=2,KH_FAST_MS=2500,KH_MAX=3,KH_GUESS_MS=2500,KH_VOICE_WAIT_MS=25000
export const khPauseMs=(text:string,guess:boolean)=>Math.min(8000,Math.max(3000,1500+text.length*50))+(guess?KH_GUESS_MS:0)
export const khExplainMs=(text:string)=>Math.min(12000,Math.max(6000,2500+text.length*55))
/**
 * The pause after a miss or an explanation: `hold` is true while the problem cannot be touched. `fast()` says whether this answer came too
 * quickly to be a real try. Kennady, December 1, 2026: "If they get it wrong, they should have to wait for the explanation." So with
 * Hugo's voice on, the pause ends when he has finished saying it (`spoken`, plus the extra for a guess), not on a guess at how long he
 * takes. `ms` is the time the words take to read: it is the whole pause when his voice is off or could not play.
 */
function useKnowHowHold(on:boolean,voice:boolean){
 const [hold,setHold]=useState(false),timer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),since=useRef(0),wait=useRef({open:false,until:0,extra:0})
 useEffect(()=>{since.current=Date.now();const w=wait.current;return()=>{w.open=false;clearTimeout(timer.current)}},[])
 const after=(ms:number)=>{clearTimeout(timer.current);timer.current=setTimeout(()=>{wait.current.open=false;since.current=Date.now();setHold(false)},Math.max(0,ms))}
 const pause=(ms:number,extra=0)=>{if(!on)return;setHold(true);wait.current={open:true,until:Date.now()+ms,extra};after(voice?Math.max(KH_VOICE_WAIT_MS,ms):ms)}
 const spoken=(spoke:boolean)=>{const w=wait.current;if(w.open)after(spoke?w.extra+400:w.until-Date.now())}
 const fast=()=>on&&Date.now()-since.current<KH_FAST_MS
 return {hold,pause,fast,spoken}
}
/** Wraps a problem in the Know-How frame so a pause really stops every tap; outside the frame the problem is drawn as it always was. */
function KnowHowWork({on,hold,children}:{on:boolean;hold:boolean;children:React.ReactNode}){return on?<div className={hold?'kxWork kxHold':'kxWork'} inert={hold||undefined}>{children}</div>:<>{children}</>}
type ProblemProps={run:Run;index:number;total:number;runs:Run[];steps:LessonSteps;tool:LessonSteps['together']['tool'];guided:boolean;title:string;compact:boolean;onDone:(first:boolean)=>void;onNext:()=>void;student?:StudentHooks}
/** The answer boxes for a fraction: a top number over a bottom number and, for a mixed number, a whole number in front. */
function FracBox({id,vals,set,whole,disabled,label}:{id:string;vals:Record<string,string>;set:(k:string,v:string)=>void;whole?:boolean;disabled:boolean;label:string}){
 const box=(k:string,what:string)=><input className={styles.kFracIn} value={vals[id+k]??''} inputMode="numeric" maxLength={3} autoComplete="off" aria-label={`${label}: ${what}`} disabled={disabled} onChange={e=>set(id+k,e.target.value.replace(/\D/g,''))}/>
 return <span className={styles.kFrac}>{whole&&<span className={styles.kFracWhole}>{box('w','whole number')}</span>}<span className={styles.kFracStack}>{box('n','top number')}<i/>{box('d','bottom number')}</span></span>
}
const typedAt=(vals:Record<string,string>,id:string)=>fracTyped(vals[id+'w']??'',vals[id+'n']??'',vals[id+'d']??'')
/**
 * One fraction problem (plan agreed with Kennady, November 30, 2026): show a fraction on the bars or a number line, name one, add or
 * subtract with the bars beside the answer boxes, break a fraction into parts, compare two, or finish a "say why" sentence. Fractions are
 * typed as a top and a bottom number. An answer that is the right amount but not yet a mixed number is asked for again without a miss.
 */
function FractionProblem({run,index,total,runs,steps,tool,guided,title,compact,onDone,onNext,student}:ProblemProps){
 const p=run.p,size=compact?'sm':'lg',den=p.den??4
 const kh=!!student?.narrate,{hold,pause,fast,spoken}=useKnowHowHold(kh,!student?.muted)
 const [scene,setScene]=useState<Scene|null>(()=>tapScene(fractionScene(p,tool,guided||!!p.noModel),kh)),[vals,setVals]=useState<Record<string,string>>({}),[misses,setMisses]=useState(0),[msg,setMsgRaw]=useState<{ok:boolean|'soft';text:string}|null>(null),[solved,setSolved]=useState(false),[picked,setPicked]=useState<number|null>(null)
 const setMsg=(m:{ok:boolean|'soft';text:string}|null,onSaid?:(spoke:boolean)=>void)=>{(setMsgRaw as (v:unknown)=>void)(m);student?.narrate?.(m?m.text:'',m?(m.ok===true?'ok':m.ok===false?'miss':'soft'):'quiet',onSaid)}   // Hippo Know Hows: Hugo says the feedback
 const [helpNode,setHelpNode]=useState<React.ReactNode>(null),[detour,setDetour]=useState<((back:()=>void)=>React.ReactNode)|null>(null)
 const hint=(k:keyof LessonSteps['hints'])=>(steps.hints[k]??DEFAULT_HINTS[k]).replace(/\{n\}/g,fracText(p.target,den,!!p.mixed)).replace(/\{have\}/g,'what you made'),setVal=(k:string,v:string)=>setVals(x=>({...x,[k]:v}))
 const win=(text:string)=>{setSolved(true);setHelpNode(null);setMsg({ok:true,text});onDone(misses===0)}
 // Without models (Kennady, December 1, 2026: "models show back up if they miss the problem"): the bars stay away until the first miss.
 const showModel=!p.noModel||misses>0
 // Hugo explains the answer: the right side or sentence is marked, and the problem is over. Next opens when he has finished.
 const explain=()=>{const a=p.target,b=p.other??a,why=p.kind==='compare'&&p.make?`${a} ${a===1?'piece':'pieces'} is ${a>b?'more than':a<b?'less than':'the same as'} ${b} ${b===1?'piece':'pieces'}, so ${fracText(a,den)} ${SIGNS[signAnswer(a,b)]} ${fracText(b,den)}.`:fractionWin(p,tool).replace(/^Yes!\s*/,''),text=`Let me show you. ${why}`;setSolved(true);setHelpNode(null);if(p.kind==='why'&&p.answer!==undefined)setPicked(p.answer);else if(sides)setPicked(sides.answer);pause(khExplainMs(text));setMsg({ok:'soft',text},spoken);onDone(false)}   // a build-both problem shows its own answer once it is solved
 const miss=(said:string)=>{const m=misses+1,guess=fast(),text=(guess?'Slow down and take your time. ':'')+(p.noModel&&misses===0?`${said} The bars are here now. Use them to check.`:said);setMisses(m);if(kh&&m>=KH_TRIES){explain();return}pause(khPauseMs(text,guess),guess?KH_GUESS_MS:0);setMsg({ok:false,text},spoken);const h=student?.help?.({misses:m,text,p,tool,scene:p.kind==='build'?scene:null});setHelpNode(h?.show??null);if(h?.stop){const stop=h.stop;setDetour(()=>stop)}}
 const nudge=(text:string)=>{setHelpNode(null);setMsg({ok:'soft',text})}
 const answer=(c:FracCheck,parts?:number[])=>{if(c.ok==='right')win(fractionWin(p,tool,parts));else if(c.ok==='nudge')nudge(c.note);else miss(hint(c.hint==='fracName'&&tool==='CTR'?'fracGroup':c.hint))}
 const open=p.kind==='parts'&&partsOpen(p),gaps=open?[0,1]:p.gaps??[],asksMixed=p.kind==='parts'&&!!p.mixed&&!p.way
 const check=()=>{
  if(solved)return
  if(p.kind==='build'){if(!scene)return;const r=checkFractionBuild(scene,p);if(r.right)win(fractionWin(p,tool));else miss(hint(r.hint));return}
  if(p.kind==='mult'){
   // Multiplying and dividing: the number of unit pieces first when the problem asks for it, then the answer. The model is there to work on.
   const k=/^\d{1,3}$/.test((vals.k??'').trim())?Number(vals.k):null,t=p.count?null:typedAt(vals,'a')
   if((p.count||p.unit)&&k===null){nudge('Fill in every box.');return}
   if(!p.count&&(t===null||t==='half')){nudge('Type your answer. A fraction needs a top number and a bottom number.');return}
   answer(checkMult(p,t as FracTyped|null,k));return}
  if(p.kind==='parts'){
   const typed=gaps.map((_,i)=>typedAt(vals,`g${i}`)),mixed=asksMixed?typedAt(vals,'m'):null
   if(typed.some(t=>t===null||t==='half')||(asksMixed&&(mixed===null||mixed==='half'))){nudge('Fill in every box. A fraction needs a top number and a bottom number.');return}
   const r=checkParts(p,typed as FracTyped[],mixed as FracTyped|null);answer(r,r.ok==='right'?r.parts:undefined);return}
  const t=typedAt(vals,'a')
  if(renaming){
   // The renaming step comes first: both fractions written with the same bottom number, each still the same amount.
   const r=blanks.map((b,k)=>b?typedAt(vals,`r${k}`):null)
   if(blanks.some((b,k)=>b&&(r[k]===null||r[k]==='half'))){nudge('First write both fractions with same-sized pieces. A fraction needs a top number and a bottom number.');return}
   if(!checkRename(p,r as [FracTyped|null,FracTyped|null])){miss(hint('fracRename'));return}
  }
  if(t===null||t==='half'){nudge('Type your answer. A fraction needs a top number and a bottom number.');return}
  answer(checkFraction(p,t))
 }
 const renaming=p.kind==='fact'&&!!p.rename&&isUnlike(p),blanks=renaming?renameBlanks(p):[false,false],sgn=p.op==='-'?'−':'+',d2=p.den2??den
 const symbols=p.kind==='compare'&&(!!p.sign||!!p.pick)   // answered with >, < or =, on two bars the student may cut
 const sides=p.kind==='compare'?fractionSides(symbols?{...p,ask:'more'}:p,tool):null,sentence=p.kind==='why'&&/…\s*$/.test(p.stem??'')
 const pick=(side:number)=>{if(solved||!sides)return;setPicked(side);if(side===sides.answer)win(fractionWin(p,tool));else miss(hint('fracSame'))}
 const choose=(j:number)=>{if(solved)return;setPicked(j);if(j!==p.answer){miss(hint('whyAgain'));return}const text=fractionWin(p,tool);win(text);if(sentence&&!compact)speak(spokenCaption(text.replace(/^Yes!\s*/,'')))}   // the finished sentence is said aloud
 // On the full card the two bars to compare are drawn at student size, a little over half as long, so the pieces can carry their labels.
 const side=(sc:Scene)=>!compact&&sc.tool==='FC'?<span style={{'--fc-d':'150px'} as React.CSSProperties}><ToolView scene={sc} size="lg"/></span>:compact||sc.tool!=='FB'?<ToolView scene={sc} size="sm"/>:<ToolView scene={{...sc,size:Math.round((sc.size??100)*.52)}} size="lg"/>
 if(detour)return <>{detour(()=>{setDetour(null);setHelpNode(null);setMsg(null)})}</>
 const coach=guided?(p.kind==='compare'&&p.make?'Tap the pieces to shade each fraction. Choose the symbol. Then tap Check.':fractionCoach(p,tool)):null,nums=open?[0,0]:p.nums??[p.target]
 const bigTarget=!!student?.narrate&&p.kind==='build'&&fractionPrompt(p,tool).includes(fracText(p.target,den,!!p.mixed))
 return <KnowHowWork on={kh} hold={hold}>
  {!student?.narrate&&<h2 className={styles.kTitle}>{title}</h2>}
  <div className={styles.kDots} aria-label={`Problem ${index+1} of ${total}`}>{runs.map((r,k)=><i key={k} data-state={r.result??(k===index?'now':'')}/>)}<span>Finish with {steps.rules.finishStreak} right in a row</span></div>
  {student?.narrate?<BigPrompt t={fractionPrompt(p,tool)}/>:<p className={styles.kPrompt}><Rich t={fractionPrompt(p,tool)}/></p>}
  {steps.hear&&<HearIt text={[fractionPrompt(p,tool),...(p.kind==='why'?p.choices??[]:[])].join('. ')}/>}
  {coach&&<p className={styles.kCoach}><Rich t={coach}/></p>}
  {p.kind==='why'?<>
    {scene&&<div className={styles.kVis}><ToolView scene={scene} size={size}/></div>}
    <div className={styles.kChoices} data-long="true">{(p.choices??[]).map((c,j)=><button key={j} type="button" className={styles.kChoice} data-state={picked===j?(j===p.answer?'right':'wrong'):undefined} disabled={solved} onClick={()=>choose(j)}><Rich t={c}/></button>)}</div></>
   :p.kind==='compare'&&p.make?<CompareBuild p={p} tool={tool} size={size} guided={guided} solved={solved} tap={kh} onWin={win} onMiss={k=>miss(hint(k))} onNudge={nudge}/>
   :sides&&symbols?<>
     {scene&&<div className={styles.kMat}><ToolView scene={scene} onChange={p.pick&&!solved?s=>setScene(s):undefined} size={size} label="Cut the bars into same-sized pieces"/></div>}
     <div className={styles.kEq}><b><Rich t={sides.texts[0]}/></b>
      <span className={styles.kSigns}>{(['>','<','='] as const).map((sym,k)=><button key={sym} type="button" className={styles.kChoice} data-state={picked===k?(k===sides.answer?'right':'wrong'):undefined} disabled={solved} aria-label={k===0?'is greater than':k===1?'is less than':'is equal to'} onClick={()=>pick(k)}>{sym}</button>)}</span>
      <b><Rich t={sides.texts[1]}/></b></div></>
   :sides?<div className={styles.kCmp}>
     {[sides.left,sides.right].map((sc,k)=><button key={k} type="button" className={styles.kCmpSide} data-state={picked===k?(k===sides.answer?'right':'wrong'):undefined} disabled={solved} onClick={()=>pick(k)} aria-label={`${k===0?'Left':'Right'}: ${sides.texts[k]}`}>{side(sc)}<b><Rich t={sides.texts[k]}/></b></button>)}
     <button type="button" className={styles.kCmpSame} data-state={picked===2?(sides.answer===2?'right':'wrong'):undefined} disabled={solved} onClick={()=>pick(2)}>They are equal</button></div>
   :p.kind==='mult'?(()=>{const x=multParts(p),ans=multAnswer(p),unitF=fracText(1,p.den2??1),kBox=<input className={styles.kFracIn} value={vals.k??''} inputMode="numeric" maxLength={3} autoComplete="off" aria-label="How many unit pieces" disabled={solved} onChange={e=>setVal('k',e.target.value.replace(/\D/g,''))}/>
     return <>
      {scene&&showModel&&<div className={styles.kMat}><ToolView scene={scene} onChange={s=>{if(!solved)setScene(s)}} size={size} label="Work it out here"/></div>}
      <form className={styles.kEq} onSubmit={e=>{e.preventDefault();check()}}>
       {p.count?<><b><Rich t={fracText(ans.n,p.den2??1)}/></b><span>=</span>{kBox}<span>×</span><b><Rich t={unitF}/></b></>
        :<><b><Rich t={x.left}/></b><span>{x.sign}</span><b><Rich t={x.right}/></b><span>=</span>{p.unit&&<>{kBox}<span>×</span><b><Rich t={unitF}/></b><span>=</span></>}<FracBox id="a" vals={vals} set={setVal} whole disabled={solved} label="Your answer"/></>}
       <button className={styles.kGo} disabled={solved}>Check</button></form></>})()
   :p.kind==='parts'?<>
     {scene&&<div className={styles.kMat}><ToolView scene={scene} onChange={open&&!solved?s=>setScene(s):undefined} size={size} label="Split the bar into two parts"/></div>}
     <form className={styles.kEq} onSubmit={e=>{e.preventDefault();check()}}>
      <b><Rich t={fracText(p.target,den)}/></b><span>=</span>
      {nums.map((n,k)=><span key={k} className={styles.kEqTerm}>{k>0&&<span>+</span>}{gaps.includes(k)?<FracBox id={`g${gaps.indexOf(k)}`} vals={vals} set={setVal} disabled={solved} label={`Part ${k+1}`}/>:<b><Rich t={fracText(n,den)}/></b>}</span>)}
      {asksMixed&&<><span>=</span><FracBox id="m" vals={vals} set={setVal} whole disabled={solved} label="The mixed number"/></>}
      <button className={styles.kGo} disabled={solved}>Check</button></form></>
   :<>
     {scene&&showModel&&<div className={styles.kMat+(bigTarget?' kxSide':'')}>{bigTarget&&<Target verb={fractionPrompt(p,tool).split(' ')[0]}><Rich t={fracText(p.target,den,!!p.mixed)}/></Target>}{p.kind==='read'&&!p.improper?<ToolView scene={scene} size={size}/>:<ToolView scene={scene} onChange={s=>{if(solved)return;setScene(s);if(p.kind==='build')setMsg(null)}} size={size} label={p.kind==='fact'?'Work it out here':p.kind==='read'?'Cut the wholes into pieces':`Show ${p.words?fracWords(p.target,den):fracText(p.target,den,!!p.mixed)}`}/>}</div>}
     {renaming?<form className={styles.kEq} onSubmit={e=>{e.preventDefault();check()}}>
       <b><Rich t={fracText(p.start??0,den,!!p.mixed)}/></b><span>{sgn}</span><b><Rich t={fracText(p.other??0,d2,!!p.mixed)}/></b><span>=</span>
       {blanks[0]?<FracBox id="r0" vals={vals} set={setVal} whole={!!p.mixed&&(p.start??0)>=den} disabled={solved} label="The first fraction in same-sized pieces"/>:<b><Rich t={fracText(p.start??0,den,!!p.mixed)}/></b>}<span>{sgn}</span>
       {blanks[1]?<FracBox id="r1" vals={vals} set={setVal} whole={!!p.mixed&&(p.other??0)>=d2} disabled={solved} label="The second fraction in same-sized pieces"/>:<b><Rich t={fracText(p.other??0,d2,!!p.mixed)}/></b>}<span>=</span>
       <FracBox id="a" vals={vals} set={setVal} whole={!!p.mixed} disabled={solved} label="Your answer"/><button className={styles.kGo} disabled={solved}>Check</button></form>
      :(p.kind==='read'||p.kind==='fact')&&<form className={styles.kTray} onSubmit={e=>{e.preventDefault();check()}}><FracBox id="a" vals={vals} set={setVal} whole={!!p.mixed} disabled={solved} label="Your answer"/><button className={styles.kGo} disabled={solved}>Check</button></form>}</>}
  <div aria-live="polite">{msg&&!student?.narrate&&(msg.ok===false&&helpNode?helpNode:<div className={styles.kFb} data-ok={String(msg.ok)}>{msg.ok===false&&<b>Not quite. </b>}<Rich t={msg.text}/></div>)}</div>
  <div className={styles.kRow}>{p.kind==='build'&&!solved?<><span/><button type="button" className={styles.kGo} onClick={check}>Check</button></>:<span/>}{solved&&<span className={styles.kRowGroup}>{sentence&&<button type="button" className={styles.kSoft} onClick={()=>speak(spokenCaption((msg?.text??'').replace(/^Yes!\s*/,'')))}>🔊 Hear it</button>}<button type="button" className={styles.kGo} onClick={onNext}>Next →</button></span>}</div>
 </KnowHowWork>
}
const SIGNS=['>','<','='] as const,SIGN_SAYS=['is greater than','is less than','is equal to'] as const
/** In the Know-How frame a fraction bar or circle is shaded by tapping it: no plus and minus buttons. */
const tapScene=<T extends Scene|null>(sc:T,on:boolean):T=>(on&&sc&&(sc.tool==='FB'||sc.tool==='FC')?{...sc,tap:true}:sc)
/** The three symbols to choose from. One is chosen (it can be changed) and Check decides: nothing says right or wrong before then. */
function Signs({answer,picked,wrong,solved,col,onPick}:{answer:number;picked:number|null;wrong:boolean;solved:boolean;col?:boolean;onPick:(k:number)=>void}){
 return <span className={styles.kSigns} data-col={col||undefined} role="group" aria-label="Choose the symbol">{SIGNS.map((sym,k)=><button key={sym} type="button" className={styles.kChoice} aria-pressed={!solved&&picked===k} data-state={solved?(k===answer?'right':undefined):wrong&&picked===k?'wrong':undefined} disabled={solved} aria-label={SIGN_SAYS[k]} onClick={()=>onPick(k)}>{sym}</button>)}</span>
}
/**
 * Build steps are for doing, not answering (Kennady, December 1, 2026, on a compare problem that only asked "Which is more?": "This isn't
 * building to me. This is just answering assessment questions. I always want them DOING something in build it"). So a compare problem in a
 * build step has the student work the tool and place the symbol. It is one piece of work with one Check (Kennady, December 1, 2026:
 * "just put the comparison symbol in the middle so they do the whole thing at once").
 *
 * Fractions: the student shades each fraction on its own bar and chooses the symbol that sits between the two bars.
 */
function CompareBuild({p,tool,size,guided,solved,tap,onWin,onMiss,onNudge}:{p:Problem;tool:LessonSteps['together']['tool'];size:'sm'|'lg';guided:boolean;solved:boolean;tap:boolean;onWin:(text:string)=>void;onMiss:(key:keyof LessonSteps['hints'])=>void;onNudge:(text:string)=>void}){
 const den=p.den??4,a=p.target,b=p.other??a,on=tool==='FC'?'FC' as const:'FB' as const,answer=signAnswer(a,b)
 const part=(n:number,kind:'build'|'read'):Problem=>({id:p.id,kind,target:n,den}),blank=(n:number)=>tapScene(fractionScene(part(n,'build'),on,guided),tap),made=(n:number)=>fractionScene(part(n,'read'),on,guided)
 const [bars,setBars]=useState<[Scene|null,Scene|null]>(()=>[blank(a),blank(b)]),[picked,setPicked]=useState<number|null>(null),[wrong,setWrong]=useState(false)
 const shown:[Scene|null,Scene|null]=solved?[made(a),made(b)]:bars,texts=[fracText(a,den),fracText(b,den)]
 const check=()=>{
  if(solved)return
  const ra=bars[0]?checkFractionBuild(bars[0],part(a,'build')):null,rb=bars[1]?checkFractionBuild(bars[1],part(b,'build')):null
  if(!(ra?.right&&rb?.right)){onMiss((ra&&!ra.right?ra:rb)?.hint??'fracCount');return}
  if(picked===null){onNudge('Your bars are right. Now choose the symbol that goes between them.');return}
  if(picked===answer)onWin(`Yes! ${texts[0]} ${SIGNS[picked]} ${texts[1]}.`);else{setWrong(true);onMiss('fracCompare')}
 }
 const bar=(k:0|1)=><div className={styles.kMat}><b className={styles.kPairName}><Rich t={texts[k]}/></b>{shown[k]&&<ToolView scene={shown[k]!} size={size} onChange={solved?undefined:next=>setBars(x=>(k===0?[next,x[1]]:[x[0],next]))} label={`Shade ${texts[k]}`}/>}</div>
 return <>
  <div className={styles.kPair} data-signs="true">{bar(0)}<Signs col answer={answer} picked={picked} wrong={wrong} solved={solved} onPick={k=>{setPicked(k);setWrong(false)}}/>{bar(1)}</div>
  {!solved&&<div className={styles.kRow}><span/><button type="button" className={styles.kGo} onClick={check}>Check</button></div>}
 </>
}
/** Whole numbers: the student taps the first place where the digits are different (no place when the numbers are the same) and chooses the symbol between the two numbers. One Check. */
function ComparePlace({p,size,solved,onWin,onMiss,onNudge,line}:{p:Problem;size:'sm'|'lg';solved:boolean;onWin:(text:string)=>void;onMiss:(key:keyof LessonSteps['hints'])=>void;onNudge:(text:string)=>void;line:(a:number,b:number)=>string}){
 const a=p.target,b=p.other??a,want=firstDifferent(a,b),answer=signAnswer(a,b)
 const [mark,setMark]=useState<number|undefined>(undefined),[picked,setPicked]=useState<number|null>(null),[wrong,setWrong]=useState(false)
 const chart=compareChart([a,b],solved?(want>=0?want:undefined):mark)
 const check=()=>{
  if(solved)return
  if(mark===undefined&&want>=0){onNudge('Tap the first place on the chart where the digits are different.');return}
  if(picked===null){onNudge('Now choose the symbol that goes between the numbers.');return}
  if((want>=0?mark===want:mark===undefined)&&picked===answer)onWin(`Yes! ${line(a,b)}`);else{if(picked!==answer)setWrong(true);onMiss('placeCompare')}
 }
 return <>
  <div className={styles.kMat}><ToolView scene={chart} size={size} onChange={solved?undefined:sc=>setMark(sc.tool==='PVC'?sc.mark:undefined)} label="Tap the first place where the digits are different"/></div>
  <div className={styles.kEq} data-mid="true"><b>{fmt(a)}</b><Signs answer={answer} picked={picked} wrong={wrong} solved={solved} onPick={k=>{setPicked(k);setWrong(false)}}/><b>{fmt(b)}</b></div>
  {!solved&&<div className={styles.kRow}><span/><button type="button" className={styles.kGo} onClick={check}>Check</button></div>}
 </>
}
/**
 * Order three (Kennady, December 1, 2026, for "Order Whole Numbers up to 100,000"): the three numbers sit on one place value chart and the
 * student taps them in order. The order is checked when the third is tapped; a wrong order clears the boxes. Solved without a win (Hugo
 * explained it), the boxes show the right order.
 */
function OrderBody({p,tool,size,solved,onWin,onMiss}:{p:Problem;tool:LessonSteps['together']['tool'];size:'sm'|'lg';solved:boolean;onWin:(text:string)=>void;onMiss:(key:keyof LessonSteps['hints'])=>void}){
 const nums=p.nums??[],want=orderAnswer(p),down=p.ask==='more',[placed,setPlaced]=useState<number[]>([]),shown=solved?want:placed,[mark,setMark]=useState<number|undefined>(undefined)
 const tap=(n:number)=>{
  if(solved||placed.includes(n))return
  const next=[...placed,n]
  if(next.length<nums.length){setPlaced(next);return}
  if(next.every((x,i)=>x===want[i])){setPlaced(next);onWin(`Yes! ${down?'From greatest to least':'From least to greatest'}: ${want.map(fmt).join(', ')}.`)}else{setPlaced([]);onMiss('placeCompare')}
 }
 return <>
  {tool==='PVC'&&<div className={styles.kMat}><ToolView scene={compareChart(nums,mark)} size={size} onChange={solved?undefined:sc=>setMark(sc.tool==='PVC'?sc.mark:undefined)} label="Tap a place to look at it"/></div>}
  <div className={styles.kOrder} role="group" aria-label={down?'Greatest to least':'Least to greatest'}>{want.map((_,i)=><span key={i} className={styles.kOrderSlot} data-full={shown[i]!==undefined||undefined}>{shown[i]!==undefined?fmt(shown[i]):i===0?(down?'greatest':'least'):i===want.length-1?(down?'least':'greatest'):''}</span>)}</div>
  <div className={styles.kChoices}>{nums.map(n=><button key={n} type="button" className={styles.kChoice} disabled={solved||placed.includes(n)} onClick={()=>tap(n)}>{fmt(n)}</button>)}</div>
  {placed.length>0&&!solved&&<div className={styles.kRow}><button type="button" className={styles.kSoft} onClick={()=>setPlaced([])}>Start over</button><span/></div>}
 </>
}
/**
 * Work the tool (Hippo Know Hows, December 1, 2026; the `Work` problem in khi-steps.ts): the student changes the picture on the tool until
 * it is the finished one, fills in the number sentence when there is one, and taps Check once. Check looks at the picture first, then the
 * numbers. A picture beside the tool (`pic`) is what the work starts from, like the table a graph is made from. When Hugo has explained
 * the answer, the finished picture and the numbers are shown.
 */
function WorkBody({p,size,solved,onWin,onMiss,onNudge}:{p:Problem;size:'sm'|'lg';solved:boolean;onWin:(text:string)=>void;onMiss:(text:string)=>void;onNudge:(text:string)=>void}){
 const w=p.work!,blanks=workBlanks(w.eq),parts=w.eq?workParts(w.eq):[]
 const [scene,setScene]=useState<Scene>(()=>w.start),[vals,setVals]=useState<string[]>(()=>Array.from({length:blanks},()=>'')),[won,setWon]=useState(false)
 // A number line that draws its jumps keeps every stop the student makes, so the jumps can be counted.
 const change=(next:Scene)=>{if(solved)return;const n=plainScene(next);setScene(n.tool==='NL'&&scene.tool==='NL'&&scene.trail&&n.at!==null&&n.at!==scene.at?{...n,trail:[...scene.trail,n.at].slice(-13)}:n)}
 const check=()=>{
  if(solved)return
  const main=workDone(scene,w.goal),other=!main&&!!w.alt&&workDone(scene,w.alt.goal)
  if(!main&&!other){onMiss(w.tip??'Read the directions again. Then fix the picture.');return}
  const want=(other?w.alt!.answers:w.answers)??[]
  if(want.length){
   if(vals.some(v=>!v.trim())){onNudge('Your picture is right. Now fill in every box.');return}
   if(!workAnswers(w.eq??'',vals.map(typedNumber),want)){onMiss('Your picture is right. Now check the numbers you typed.');return}}
  setWon(true);onWin(`Yes! ${other?w.alt!.why??w.why:w.why}`)
 }
 // When Hugo has explained it, a draft is shown with its edits marked, the way he made them.
 const shown=solved&&!won?(w.goal.tool==='ED'&&w.start.tool==='ED'?edMarked(w.start,w.goal):w.goal):scene,typed=solved&&!won?(w.answers??[]).map(fmt):vals,moved=JSON.stringify(scene)!==JSON.stringify(w.start)
 return <>
  <div className={styles.kMat} data-work={p.pic?'pair':undefined}>{p.pic&&<ToolView scene={p.pic} size={size}/>}<ToolView scene={solved?shown:workScene(scene,w.goal)} onChange={solved?undefined:change} size={size} label={w.say}/></div>
  {w.eq&&<form className={styles.kEq} data-mid="true" onSubmit={e=>{e.preventDefault();check()}}>{parts.map((t,i)=><span key={i} className={styles.kEqTerm}>{t.trim()&&<b><Rich t={t.trim()}/></b>}{i<parts.length-1&&<input className={styles.kNum} data-eq="true" value={typed[i]??''} inputMode="numeric" autoComplete="off" aria-label={`Number ${i+1} of the number sentence`} disabled={solved} onChange={e=>setVals(v=>v.map((x,k)=>(k===i?e.target.value.replace(/[^\d,]/g,'').slice(0,7):x)))}/>}</span>)}</form>}
  {!solved&&<div className={styles.kRow}>{moved?<button type="button" className={styles.kSoft} onClick={()=>setScene(w.start)}>Start over</button>:<span/>}<button type="button" className={styles.kGo} onClick={check}>Check</button></div>}
 </>
}
function Problem1({run,index,total,runs,steps,tool,guided,title,compact,onDone,onNext,student}:ProblemProps){
 const p=run.p,size=compact?'sm':'lg'
 const stick=(sc:Scene):Scene=>sc.tool==='B10'&&p.sticks?{...sc,sticks:true}:sc.tool==='PVC'&&p.disks?{...sc,disks:true}:sc   // the look a problem asks for: sticks and bundles, or place value disks
 const [scene,setScene]=useState<Scene>(()=>p.set&&(p.kind==='read'||p.kind==='build')?problemPile(p,guided):p.kind==='count'&&tool==='NL'&&(p.other===2||p.other===5)?skipLine(p.start??0,p.target,p.other):p.kind==='count'&&tool==='HB'?{...startScene(tool,p.start??0,p.target),tool:'HB',marked:[p.start??1]} as Scene:p.kind==='count'&&tool==='NL'&&(p.other??1)>=100?jumpLine(p.start??0,p.target,p.other!):p.kind==='count'&&tool==='NL'&&p.other===10&&((p.start??0)%10!==0||Math.max(p.start??0,p.target)>100)?jumpLine(p.start??0,p.target,10):p.kind==='count'&&tool==='NL'&&Math.abs(p.other??1)===10?{tool:'NL',min:0,max:Math.max(100,Math.ceil(Math.max(p.start??0,p.target)/100)*100),step:10,at:p.start??0,orient:'h'} as Scene:p.kind==='change'||p.kind==='count'?startScene(tool,p.start??0,p.target):p.kind==='fact'?(guided?startScene(tool,p.start??0,Math.max(p.start??0,p.target)):blankScene(tool,Math.max(p.start??0,p.target))):stick(blankScene(tool,p.target))),[typed,setTyped]=useState(''),[misses,setMisses]=useState(0),[msg,setMsgRaw]=useState<{ok:boolean;text:string}|null>(null),[solved,setSolved]=useState(false),[picked,setPicked]=useState<number|null>(null)
 const setMsg=(m:{ok:boolean|'soft';text:string}|null,onSaid?:(spoke:boolean)=>void)=>{(setMsgRaw as (v:unknown)=>void)(m);student?.narrate?.(m?m.text:'',m?(m.ok===true?'ok':m.ok===false?'miss':'soft'):'quiet',onSaid)}   // Hippo Know Hows: Hugo says the feedback
 const hint=(k:keyof LessonSteps['hints'],have:number|null)=>fillHint(steps.hints[k]??DEFAULT_HINTS[k],p.target,have)
 // Count along: the student says each number in turn. A move that skips a number or goes the wrong way is not taken, and the hint names where they are.
 const [said,setSaid]=useState<number[]>(()=>p.kind==='count'?[p.start??0]:[])
 const countOn=(next:Scene)=>{
  if(solved)return
  // On a hundreds board the number said is the square just marked; the marked squares stay as the trail.
  const n=next.tool==='HB'&&scene.tool==='HB'?(next.marked.find(x=>!scene.marked.includes(x))??null):sceneNumber(next),last=said[said.length-1],dir=p.target>(p.start??0)?1:-1,by=COUNT_BYS.some(x=>x===p.other)?p.other!:1
  if(n===null||n===last)return
  if(n!==last+dir*by){miss(by>1?fillHint(steps.hints.skipBy??DEFAULT_HINTS.skipBy,by,last):hint('countSkip',last));return}
  setScene(next.tool==='NL'&&scene.tool==='NL'&&scene.trail?{...next,trail:[...said,n]}:next);setMsg(null);setSaid([...said,n])
  if(n===p.target){setSolved(true);setMsg({ok:true,text:`Yes! You counted ${dir>0?'forward':'back'}: ${numberRun([...said,n])}.`});onDone(misses===0)}
 }
 const [peeked,setPeeked]=useState(false),[round,setRound]=useState(1)
 // With a student app's help ladder, a miss can show its own help, or stop the problem for a Building blocks detour and come back to it.
 const [helpNode,setHelpNode]=useState<React.ReactNode>(null),[detour,setDetour]=useState<((back:()=>void)=>React.ReactNode)|null>(null)
 const win=(text:string)=>{setSolved(true);setHelpNode(null);setMsg({ok:true,text});onDone(misses===0&&!peeked)}
 const kh=!!student?.narrate,{hold,pause,fast,spoken}=useKnowHowHold(kh,!student?.muted)
 // Hugo explains the answer: it is shown on the tool, typed into the box or marked, and the problem is over. Next opens when he has finished.
 const explain=()=>{
  const a=p.target,b=p.other??a,place=tool==='B10'||tool==='PVC'||tool==='US'
  const line=p.kind==='work'?p.work?.why??''
   :p.kind==='order'?`${p.ask==='more'?'From greatest to least':'From least to greatest'}: ${orderAnswer(p).map(fmt).join(', ')}.`
   :p.kind==='compare'&&p.make?placeWhy(a,b)
   :p.kind==='compare'&&p.sign?signLine(a,b)
   :p.kind==='compare'?(a===b?`${fmt(a)} and ${fmt(b)} are the same.`:`${fmt(Math.max(a,b))} is more than ${fmt(Math.min(a,b))}.`)
   :p.kind==='fact'?`${p.start} ${p.op==='-'?'−':'+'} ${p.other} = ${fmt(a)}.`
   :p.kind==='fill'?`The numbers are ${numberRun(fillSeq(p))}.`
   :p.kind==='count'?`The count ends at ${fmt(a)}.`
   :p.kind==='match'?'Each number goes with its own picture.'
   :p.set?`There are ${fmt(a)} ${lookWord(p.set.look,a)}.`
   :place&&(p.kind==='build'||p.kind==='read')?placeWin(a,!!p.sticks).replace(/^Yes!\s*/,'')
   :`The answer is ${fmt(a)}.`
  const text=`Let me show you. ${line}`
  setSolved(true);setHelpNode(null)
  if((p.kind==='build'||p.kind==='change')&&!p.set)setScene(stick(shownScene(tool,a)));else if(p.kind==='read'||p.kind==='fact')setTyped(fmt(a));else if(p.kind==='compare'&&!p.make)setPicked(p.sign?signAnswer(a,b):compareAnswer(p))
  pause(khExplainMs(text));setMsg({ok:'soft',text},spoken);onDone(false)
 }
 const miss=(said:string)=>{const m=misses+1,guess=fast(),text=(guess?'Slow down and take your time. ':'')+said;setMisses(m);if(kh&&m>=KH_TRIES){explain();return}pause(khPauseMs(text,guess),guess?KH_GUESS_MS:0);setMsg({ok:false,text},spoken);const h=student?.help?.({misses:m,text,p,tool,scene:p.kind==='build'||p.kind==='change'?scene:null});setHelpNode(h?.show??null);if(h?.stop){const stop=h.stop;setDetour(()=>stop)}}
 const prompt=round===2&&p.set?`The ${lookWord(p.set.look)} moved around. How many now?`:p.set&&(p.kind==='read'||p.kind==='build')?problemPrompt(p):p.kind==='read'?(tool==='NL'?'What number is the marker on?':tool==='HB'?'Which number is hidden?':tool==='LC'?'How many cubes?':tool==='B10'?(p.sticks?'What number do the sticks show? Count the bundles of ten first.':p.target>99?'What number do the blocks show? Start with the biggest pieces.':'What number do the blocks show? Count the tens first.'):tool==='PVC'?(p.disks?'What number do the disks show? Count the disks in each place.':decimalsOf(p.target)>0?'What decimal does the chart show?':'What number does the chart show?'):tool==='US'?'What decimal is shaded?':tool==='UT'?'How many tiles?':'How many counters?')
  :p.kind==='build'?(guided?guidePrompt(tool,scene,p.target,!!p.sticks,!!p.disks):buildPrompt(tool,p.target,!!p.sticks,!!p.disks)):problemPrompt(p)
 const jump=COUNT_BYS.some(x=>x===p.other)?p.other!:1,jumpWord=({2:'two',5:'five',10:'ten',100:'one hundred',1000:'one thousand',10000:'ten thousand'} as Record<number,string>)[jump]??''
 const coach0=p.kind==='count'&&guided?(jump>1?(p.target>(p.start??0)?`Tap the number that is ${jumpWord} more. Count by ${BY_WORD[jump]}.`:`Tap the number that is ${jumpWord} less. Count back by ${BY_WORD[jump]}.`):p.target>(p.start??0)?'Tap the number that comes next. One number at a time.':'Tap the number that comes just before. One number at a time.'):p.kind==='fact'&&guided?(p.op==='-'?`${p.start} are here. Take away ${p.other}. How many are left?`:`${p.start} are here. Add ${p.other} more. How many now?`):null
 // Comparing and ordering big numbers: the guided step says where to start looking.
 const coach=coach0??((p.kind==='order'||(p.kind==='compare'&&p.sign&&!p.make))&&guided?'Start at the left. Find the first place where the digits are different.':null)
 const check=()=>{
  if(solved)return
  if(p.kind==='read'||p.kind==='fact'){const a=typedNumber(typed)
   if(typed.trim()&&a===p.target&&p.kind==='read'&&p.set?.again&&round===1){
    // The same collection, moved around: how many now? Nothing is counted for the student this time.
    const layouts=['line','scatter','circle','rows'] as const,next=layouts[(layouts.indexOf(p.set.layout as typeof layouts[number])+1)%layouts.length]
    setRound(2);setTyped('');setScene(pileScene(p.target,{way:'tag',look:p.set.look,layout:next}));setMsg({ok:true,text:`Yes! ${p.target}. Now they have moved around.`});return}
   if(typed.trim()&&a===p.target&&round===2){win(`Yes! Still ${p.target}. Moving them does not change how many.`);return}
   if(round===2){miss(hint('stillSame',null));return}
   const g=p.set?GROUP_WORDS[p.set.look]:undefined,each=pileEach(p.set?.look),groups=p.target/each
   if(typed.trim()&&a===p.target)win(p.kind==='fact'?`Yes! ${p.start} ${p.op==='-'?'−':'+'} ${p.other} = ${p.target}.`:g?`Yes! ${groups} ${groups===1?g.one:g.many} ${groups===1?'is':'are'} ${p.target} ${g.unit}.`:p.set?`Yes! There are ${p.target} ${lookWord(p.set.look,p.target)}.`:tool==='B10'||tool==='PVC'||tool==='US'?placeWin(p.target,!!p.sticks):`Yes! That’s ${fmt(p.target)}.`)
   else if(g)miss(a===groups?`You counted ${groups} ${g.many}. ${g.fact} Count by ${g.by}.`:`Count by ${g.by}. ${g.fact}`)
   else if(tool==='US'&&p.kind==='read')miss(GRID_HINT)
   else if((tool==='B10'||tool==='PVC')&&p.kind==='read')miss(hint(p.target>99||decimalsOf(p.target)>0?'readPlaces':'tensOnes',null))   // a Read it hint never says the number
   else miss(p.kind==='fact'&&Math.abs(a-p.target)!==1?hint('factModel',null):hint(Math.abs(a-p.target)===1?'offByOne':'recount',Number.isFinite(a)&&typed.trim()?a:null))
   return}
  const r=checkBuild(scene,p.target)
  const a=p.start??0,d=p.target-a
  if(r.right)win(p.set?`Yes! You counted out ${p.target} ${lookWord(p.set.look,p.target)}.`:p.kind!=='change'&&(scene.tool==='B10'||scene.tool==='PVC'||scene.tool==='US')?placeWin(p.target,!!p.sticks):p.kind!=='change'?`Yes! That’s ${fmt(p.target)}.`:d===1?`Yes! One more than ${a} is ${p.target}.`:d===-1?`Yes! One less than ${a} is ${p.target}.`:d>0?`Yes! ${a} and ${d} more make ${p.target}.`:`Yes! ${a} take away ${-d} is ${p.target}.`)
  else if(p.kind==='change'&&!(p.target===10&&d>0))miss(fillHint(steps.hints.changeAgain??DEFAULT_HINTS.changeAgain,a,r.have))   // only “make 10” names its target, so only it may say “you need 10”
  else if(scene.tool==='US')miss(GRID_HINT)
  else miss(hint((scene.tool==='B10'||scene.tool==='PVC')&&(p.target>99||decimalsOf(p.target)>0)&&r.hint!=='offByOne'?'placeAgain':r.hint,r.have))
 }
 const pick=(side:number)=>{if(solved)return;setPicked(side);const a=p.target,b=p.other??a
  if(side===compareAnswer(p))win(a===b?`Yes! ${a} and ${b} are the same.`:`Yes! ${Math.max(a,b)} is more than ${Math.min(a,b)}.`);else miss(hint('compareAgain',null))}
 const sets=tool==='TF'||tool==='CTR'||tool==='LC'
 // Comparing with a symbol (Grade 3, numbers to 100,000): both numbers sit on one place value chart and the student picks >, < or =.
 const signLine=(a:number,b:number)=>`${fmt(a)} is ${a>b?'greater than':a<b?'less than':'equal to'} ${fmt(b)}. We write ${fmt(a)} ${a>b?'>':a<b?'<':'='} ${fmt(b)}.`
 const pickSign=(k:number)=>{if(solved)return;setPicked(k);const a=p.target,b=p.other??a;if(k===signAnswer(a,b))win(`Yes! ${signLine(a,b)}`);else miss(hint('placeCompare',null))}
 // In a Know-How the symbol is said as words, so the sentence is written once: "36,472 < 36,742."
 const shortLine=(a:number,b:number)=>`${fmt(a)} ${SIGNS[signAnswer(a,b)]} ${fmt(b)}.`
 // Hugo's explanation of a comparison: the place that decides, its two digits, and the sentence.
 const placeWhy=(a:number,b:number)=>{const at=firstDifferent(a,b),ch=compareChart([a,b]);if(at<0||ch.tool!=='PVC')return `Every place is the same, so ${shortLine(a,b)}`;const pow=ch.top-at,da=Math.floor(a/10**pow)%10,db=Math.floor(b/10**pow)%10;return `Look at the ${PLACE_NAMES[pow][1]}. ${da} is ${da>db?'greater':'less'} than ${db}, so ${shortLine(a,b)}`}
 const bigTarget=!!student?.narrate&&p.kind==='build'&&prompt.includes(fmt(p.target))
 if(detour)return <>{detour(()=>{setDetour(null);setHelpNode(null);setMsg(null)})}</>
 return <KnowHowWork on={kh} hold={hold}>
  {!student?.narrate&&<h2 className={styles.kTitle}>{title}</h2>}
  <div className={styles.kDots} aria-label={`Problem ${index+1} of ${total}`}>{runs.map((r,k)=><i key={k} data-state={r.result??(k===index?'now':'')}/>)}<span>Finish with {steps.rules.finishStreak} right in a row</span></div>
  {student?.narrate?<BigPrompt t={prompt}/>:<p className={styles.kPrompt}>{prompt}</p>}
  {coach&&<p className={styles.kCoach}>{coach}</p>}
  {p.kind==='fill'?<FillBody p={p} solved={solved} onWin={win} onMiss={k=>miss(hint(k,null))}/>
   :p.kind==='look'?<LookBody p={p} solved={solved} onWin={win} onMiss={k=>miss(hint(k,null))} guided={guided} size={size} onPeek={()=>setPeeked(true)}/>
   :p.kind==='match'?<MatchBody p={p} solved={solved} onWin={win} onMiss={k=>miss(hint(k,null))}/>
   :p.kind==='hear'?<HearBody p={p} solved={solved} onWin={win} onMiss={k=>miss(hint(k,null))} auto={!compact}/>
   :p.kind==='work'&&p.work?<WorkBody p={p} size={size} solved={solved} onWin={win} onMiss={miss} onNudge={text=>setMsg({ok:'soft',text})}/>
   :p.kind==='order'?<OrderBody p={p} tool={tool} size={size} solved={solved} onWin={win} onMiss={k=>miss(hint(k,null))}/>
   :p.kind==='compare'&&p.make?<ComparePlace p={p} size={size} solved={solved} onWin={win} onMiss={k=>miss(hint(k,null))} onNudge={text=>setMsg({ok:'soft',text})} line={kh?shortLine:signLine}/>
   :p.kind==='compare'&&p.sign?<>
    {tool==='PVC'&&<div className={styles.kMat}><ToolView scene={compareChart([p.target,p.other??p.target])} size={size}/></div>}
    <div className={styles.kEq}><b>{fmt(p.target)}</b>
     <span className={styles.kSigns}>{(['>','<','='] as const).map((sym,k)=><button key={sym} type="button" className={styles.kChoice} data-state={picked===k?(k===signAnswer(p.target,p.other??p.target)?'right':'wrong'):undefined} disabled={solved} aria-label={k===0?'is greater than':k===1?'is less than':'is equal to'} onClick={()=>pickSign(k)}>{sym}</button>)}</span>
     <b>{fmt(p.other??p.target)}</b></div></>
   :p.kind==='compare'?<div className={styles.kCmp}>
    {[p.target,p.other??p.target].map((n,side)=><button key={side} type="button" className={styles.kCmpSide} data-state={picked===side?(side===compareAnswer(p)?'right':'wrong'):undefined} disabled={solved} onClick={()=>pick(side)} aria-label={sets&&!guided&&!solved?(side===0?'Left set':'Right set'):`${n}`}>
     {sets?<ToolView scene={shownScene(tool,n)} size="sm"/>:null}{(!sets||guided||solved)&&<b>{n}</b>}</button>)}
    <button type="button" className={styles.kCmpSame} data-state={picked===2?(compareAnswer(p)===2?'right':'wrong'):undefined} disabled={solved} onClick={()=>pick(2)}>They are the same</button>
   </div>
   :<div className={styles.kMat+(bigTarget?' kxSide':'')}>{bigTarget&&<Target verb={prompt.split(' ')[0]}>{fmt(p.target)}</Target>}{p.kind==='read'&&p.set?<ToolView scene={scene} onChange={s=>setScene(s)} size={size} label={`Count the ${lookWord(p.set.look)}`}/>:p.kind==='read'?<ToolView scene={stick(shownScene(tool,p.target))} size={size}/>:p.kind==='count'?<ToolView scene={scene} onChange={countOn} size={size} label={`Count to ${fmt(p.target)}`}/>:<ToolView scene={scene} onChange={s=>{setScene(s);setMsg(null)}} size={size} label={p.kind==='fact'?'Work it out here':`Make ${fmt(p.target)}`}/>}</div>}
  {p.kind==='count'&&<p className={styles.kSaid} aria-live="polite"><span>You said</span>{said.map((n,i)=><b key={i}>{fmt(n)}</b>)}</p>}
  {(p.kind==='read'||p.kind==='fact')&&<form className={styles.kTray} onSubmit={e=>{e.preventDefault();check()}}><input className={styles.kNum} value={typed} onChange={e=>setTyped(e.target.value)} inputMode={decimalsOf(p.target)>0?"decimal":"numeric"} aria-label="Your answer" disabled={solved}/><button className={styles.kGo} disabled={solved}>Check</button></form>}
  <div aria-live="polite">{msg&&!student?.narrate&&(!msg.ok&&helpNode?helpNode:<div className={styles.kFb} data-ok={msg.ok}>{msg.ok?msg.text:<><b>Not quite.</b> {msg.text}</>}</div>)}</div>
  <div className={styles.kRow}>{(p.kind==='build'||p.kind==='change')&&!solved?<><span/><button type="button" className={styles.kGo} onClick={check}>Check</button></>:<span/>}{solved&&<button type="button" className={styles.kGo} onClick={onNext}>Next →</button>}</div>
 </KnowHowWork>
}
/** "4 tens and 7 ones" (or bundles of ten and sticks), with the hundred when there is one. */
function tensOnes(n:number,sticks:boolean){const d=b10Of(n),ten=sticks?['bundle of ten','bundles of ten']:['ten','tens'],one=sticks?['stick','sticks']:['one','ones'],big=[d.thousands?`${d.thousands} thousand${d.thousands===1?'':'s'}`:'',d.hundreds||d.thousands?`${d.hundreds} hundred${d.hundreds===1?'':'s'}`:''].filter(Boolean).join(', ');return `${big?big+', ':''}${d.tens} ${ten[d.tens===1?0:1]} and ${d.ones} ${one[d.ones===1?0:1]}`}
/** What a right answer on blocks, a chart or grids says back: the pieces to 9,999, and the number in words for bigger numbers and decimals. */
function placeWin(n:number,sticks:boolean){return Number.isInteger(n)&&n<=9999?`Yes! ${tensOnes(n,sticks)} make ${fmt(n)}.`:`Yes! ${fmt(n)} is ${numberWords(n)}.`}
const GRID_HINT='Count what is shaded. One whole grid is 1. One strip is one tenth. One small square is one hundredth.'
/** The number line a count by tens or hundreds from any number is tapped along: a mark at every jump, with one to spare at each end. The trail draws the jumps made. */
function jumpLine(start:number,target:number,by:number):Scene{const lo=Math.min(start,target),hi=Math.max(start,target),min=lo-by>=0?lo-by:lo;return {tool:'NL',min,max:hi+by,step:by,at:start,orient:'h',trail:[start]}}
/** The number line a skip count is tapped along: every number when the count is short, otherwise only the jumps. */
function skipLine(start:number,target:number,by:number):Scene{const lo=Math.floor(Math.min(start,target)/10)*10,hi=Math.max(lo+10,Math.ceil(Math.max(start,target)/10)*10);return {tool:'NL',min:lo,max:hi,step:hi-lo<=40?1:by,at:start,orient:'h'}}
function buildPrompt(tool:string,n:number,sticks=false,disks=false){return tool==='PVC'?(disks?`Show ${fmt(n)} with place value disks.`:`Write ${fmt(n)} in the place value chart.`):tool==='US'?`Shade ${fmt(n)} on the decimal ${n>1?'grids':'grid'}.`:tool==='UT'?`Put ${n} tiles on the grid.`:tool==='B10'?(sticks?`Show ${n} with bundles of ten and sticks.`:n>99?`Show ${fmt(n)} with base-ten blocks.`:`Show ${n} with tens and ones.`):tool==='NL'?`Put the marker on ${n}.`:tool==='HB'?`Find ${n} on the hundreds board.`:tool==='LC'?`Make a train of ${n} cubes.`:tool==='TF'?`Show ${n} on the ten frames.`:`Show ${n} counters.`}
/** Guided prompts coach how to build the number. They never say whether what is on the tool is right, how many are left or that there
 * are too many (Kennady, November 27, 2026: "once the student is on the right answer, it switches to Ready? Press Check"). Only Check tells. */
function guidePrompt(tool:string,scene:Scene,n:number,sticks=false,disks=false){
 if(tool==='PVC'){const top=PLACE_NAMES[Math.max(1,String(Math.floor(n)).length-1)][1];return decimalsOf(n)>0?`${buildPrompt(tool,n,false,disks)} Say it slowly. Start with the ones. Then give every place after the point its digit.`:n>999999?`${buildPrompt(tool,n,false,disks)} Say it one group at a time: millions, thousands, ones. Give every place its digit.`:`${buildPrompt(tool,n,false,disks)} Say it slowly. Start with the ${top} and give every place its ${disks?'disks':'digit'}.`}
 if(tool==='US')return `${buildPrompt(tool,n)} One strip is one tenth. One small square is one hundredth.`
 if(tool==='B10')return n>999?`${buildPrompt(tool,n,sticks)} Start with the thousand. Then the hundreds, the tens and the ones.`:n>99?`${buildPrompt(tool,n,sticks)} Start with the hundreds. Then the tens. Then the ones.`:`${buildPrompt(tool,n,sticks)} Start with the ${sticks?'bundles of ten':'tens'}. Count as you add: 10, 20, 30…`
 if(tool==='TF'&&scene.tool==='TF'){const first=scene.cells.filter(c=>c<10).length;return n>10&&first<10&&scene.cells.some(c=>c>=10)?`Show ${n}. Fill the first ten frame first.`:n>10?`Show ${n}. Fill the first ten frame, then count on.`:`Show ${n}. Count each one as you add it.`}
 if(tool==='NL')return `Count the jumps from ${scene.tool==='NL'?scene.min:0} to ${n}, then tap it.`
 if(tool==='HB')return n>10?`Find the row that starts at ${Math.floor((n-1)/10)*10+1}, then count along it to ${n}.`:`Count along the first row to ${n}.`
 return `${buildPrompt(tool,n)} Count each one as you add it.`
}

/** Full-screen student-look preview with the review bar on top. */
/**
 * The lesson as students will see it (Kennady, November 30, 2026: "show it exactly as they are going to see it in the live site. Mimic the
 * prototype"): the KnowHippo top bar, the mountain world behind, one slim bar (Back, where this is, the skill, the five steps) and the
 * activity card. The top bar's menu is a picture of the student site's menu, not controls. Back closes the preview. A step dot jumps to
 * that step, which students cannot do; reviewers need it.
 */
export function LessonPreview({steps,skillLabel,whereLabel,step,setStep,bar,onClose}:{steps:LessonSteps;skillLabel:string;whereLabel:string;step:StepNo;setStep:(s:StepNo)=>void;bar:React.ReactNode;onClose:()=>void}){
 const ref=useRef<HTMLDivElement>(null)
 useEffect(()=>{const prev=document.body.style.overflow;document.body.style.overflow='hidden';ref.current?.focus();const key=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose()};window.addEventListener('keydown',key);return()=>{document.body.style.overflow=prev;window.removeEventListener('keydown',key)}},[onClose])
 /* eslint-disable @next/next/no-img-element -- small fixed art from public/, drawn at its own size like the student site */
 return <div className={`${styles.sp} ${nunito.className}`} role="dialog" aria-modal="true" aria-label="Student preview" ref={ref} tabIndex={-1}>
  <div className={styles.spBar}>{bar}</div>
  <div className={styles.spWorld}>
   <div className={styles.spTop} role="img" aria-label="The KnowHippo student menu: My Learning, My Progress, Rewards">
    <img className={styles.spBrand} src={`${ART}/know-hippo-logo-transparent.png`} alt=""/>
    <div className={styles.spNav} aria-hidden="true"><span data-on="true"><img src={`${ART}/nav-learning.png`} alt=""/>My Learning</span><span><img src={`${ART}/nav-progress.png`} alt=""/>My Progress</span><span><img src={`${ART}/nav-rewards.png`} alt=""/>Rewards</span></div>
    <span className={styles.spCc} aria-hidden="true"><img src={`${ART}/classcade-logo-transparent.png`} alt=""/></span>
    <svg className={styles.spMe} viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><rect x="7" y="11" width="26" height="18" rx="6" fill="none" stroke="#251653" strokeWidth="2.5"/><circle cx="15" cy="20" r="3.2" fill="#251653"/><circle cx="25" cy="20" r="3.2" fill="#251653"/></svg>
   </div>
   <div className={styles.spStage}>
    <header className={styles.spLbar}>
     <button type="button" className={styles.spBack} onClick={onClose} title="Close the preview">‹ Back</button>
     <div className={styles.spTitle}><span>{whereLabel}</span><h1><Rich t={skillLabel}/></h1></div>
     <div className={styles.spSteps} role="group" aria-label={`Step ${step} of 5: ${STEP_NAMES[step-1]}`}>{STEP_NAMES.map((n,k)=><button key={n} type="button" className={styles.spStep} data-state={k+1<step?'done':k+1===step?'now':undefined} aria-current={k+1===step?'step':undefined} title={n} aria-label={`Step ${k+1}: ${n}`} onClick={()=>setStep((k+1) as StepNo)}><i>{k+1<step?'✓':k+1}</i><b>{n}</b></button>)}</div>
    </header>
    <section className={styles.kCard} aria-label={skillLabel}><StepView steps={steps} step={step} onNext={step<5?()=>setStep((step+1) as StepNo):undefined}/></section>
   </div>
  </div>
 </div>
 /* eslint-enable @next/next/no-img-element */
}
