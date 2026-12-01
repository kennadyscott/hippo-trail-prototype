// The ELA sample lesson player: the same five steps as a math lesson (Warm-up, Show Me, Build it together, Build it yourself, Show what
// you know), with ELA tools: sound boxes and a blending slider, sentence strips and a joiner, word-part tiles, and a passage with a
// highlighter and cross-out. It draws straight into one element; Ela.tsx wraps it in the student page.
// Practice rules: a miss in the two practice steps adds one more problem like it; "Show what you know" counts first tries only.
import styles from '@/components/khi.module.css'
import {PARTS, type ElaLesson, type Frame, type Passage, type Problem} from './lessons'
import {canListen, hush, listenOnce, playSound, speak, stopSound} from './sound'
import mouthVideo from './a-mouth.mp4'

export const ELA_STEPS = ['Warm-up', 'Show Me', 'Build it together', 'Build it yourself', 'Show what you know']

type Kid = Node | string | number | null | undefined | false | Kid[]
type Attrs = Record<string, string | number | boolean | null | undefined | ((e: Event) => void)>
function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs?: Attrs | null, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v == null || v === false) continue
    if (typeof v === 'function') e.addEventListener(k.slice(2), v)
    else if (k === 'class') e.className = String(v)
    else e.setAttribute(k, v === true ? '' : String(v))
  }
  put(e, kids)
  return e
}
function put(e: HTMLElement, ...kids: Kid[]) {
  for (const c of (kids as unknown[]).flat(4) as Exclude<Kid, Kid[]>[]) { if (c == null || c === false) continue; e.append(typeof c === 'object' ? c : document.createTextNode(String(c))) }
  return e
}
const VOWELS = new Set(['a', 'e', 'i', 'o', 'u'])
const POOL = ['c', 'a', 't', 'm', 's', 'p', 'n', 'd', 'h', 'i', 'o']
const cls = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(' ')
// The live site's ".gw-world button{font:inherit}" outranks the lesson styles' sizes, so each button also carries a class that restores them.
const GO = styles.kGo + ' ela-go', SOFT = styles.kSoft + ' ela-soft', CHOICE = styles.kChoice + ' ela-ch'
const nodes = (list: (Node | null | false)[]) => list.filter((x): x is Node => !!x)

let mute = false   // Show Me captions read aloud; kept while the page is open

export type Engine = {goStep: (n: number) => void; destroy: () => void}
export function mountLesson(root: HTMLElement, lesson: ElaLesson, opts: {onStep: (n: number) => void; onPass: (pct: number) => void}): Engine {
  const st = lesson.steps
  type Run = {p: Problem; result: 'first' | 'help' | null}
  const S = {step: 0, idx: 0, runs: [] as Run[], frame: 0, spares: 0}
  let runId = 0, alive = true, stopMic: (() => void) | null = null

  const listenButton = (label: string, fn: () => void) => h('button', {type: 'button', class: cls(SOFT, 'ela-listen'), onclick: fn}, label)
  const feedback = (ok: boolean, text: string) => h('p', {class: styles.kFb, 'data-ok': String(ok)}, ok ? text : [h('b', null, 'Not quite. '), text])

  /* ---------- the blending tool ---------- */
  /** The dot you drag under a row of letters. `letters()` gives the letters in the row right now. */
  function blendTrack(letters: () => string[], light: (i: number | 'all') => void, onEnd?: () => void) {
    let last = -1, atEnd = false
    const range = h('input', {type: 'range', class: 'ela-blend', min: '0', max: '100', step: '1', value: '0', 'aria-label': 'Drag to blend the sounds'})
    const move = (v: number) => {
      range.value = String(v); range.style.setProperty('--p', v + '%')
      const ls = letters(), n = ls.length
      if (v <= 0 || !n) { last = -1; atEnd = false; light(-1); return }
      const idx = Math.min(n - 1, Math.floor(v / (100 / n)))
      if (idx > last) playSound(ls[idx])
      last = idx
      if (v < 97) { atEnd = false; light(idx); return }
      if (atEnd) return
      atEnd = true; light('all'); onEnd?.()
    }
    range.addEventListener('input', () => move(Number(range.value)))
    return {range, move}
  }
  const sayAfterBlend = (word: string) => { const id = runId; window.setTimeout(() => { if (id !== runId) return; stopSound(); speak(word) }, 500) }
  /** Letters you tap to hear, with a dot underneath that you drag to blend them. */
  function blendStrip(word: string, o: {noSlider?: boolean; lock?: boolean; sayWord?: boolean; onBlended?: () => void} = {}) {
    const ls = word.split(''), n = ls.length, tapped = ls.map(() => false), tip = h('p', {class: styles.kSub})
    let blended = false
    const light = (i: number | 'all') => boxes.forEach((b, k) => b.setAttribute('data-on', String(i === 'all' || k === i)))
    const boxes: HTMLButtonElement[] = ls.map((c, i) => h('button', {type: 'button', class: 'ela-box', 'data-filled': 'true', 'data-vowel': String(VOWELS.has(c)), 'aria-label': 'Hear the sound for ' + c, onclick: () => { playSound(c); tapped[i] = true; light(i); sync() }}, c))
    const track = o.noSlider ? null : blendTrack(() => ls, light, () => { if (o.sayWord !== false) sayAfterBlend(word); if (!blended) { blended = true; sync(); o.onBlended?.() } })
    const sync = () => {
      const ready = !o.lock || tapped.every(Boolean)
      boxes.forEach((b, k) => b.setAttribute('data-tapped', String(tapped[k])))
      if (track) track.range.disabled = !ready
      tip.textContent = !track ? 'Tap the letter to hear its sound.' : blended ? (o.sayWord === false ? 'You blended the sounds. Drag again any time.' : 'You blended it: ' + word + '. Drag again any time.') : tapped.every(Boolean) ? 'Now drag the dot under the letters to blend the sounds.' : 'Tap each letter to hear its sound. Then drag the dot to blend.'
    }
    const demoTaps = (then?: () => void) => { const id = runId; let i = 0; const next = () => { if (id !== runId) return; if (i < n) { light(i); playSound(ls[i]); tapped[i] = true; sync(); i++; window.setTimeout(next, 1150) } else { light(-1); then?.() } }; next() }
    const demoSlide = () => { if (!track) return; const id = runId; let v = 0; track.move(0); const t = window.setInterval(() => { if (id !== runId) { window.clearInterval(t); return } v += 2; track.move(Math.min(100, v)); if (v >= 100) window.clearInterval(t) }, 45) }
    sync()
    return {el: h('div', {class: 'ela-blendouter'}, h('div', {class: 'ela-blendwrap'}, h('div', {class: 'ela-boxes'}, boxes), track?.range), tip), light, demoTaps, demoSlide}
  }

  /* ---------- a passage with numbered paragraphs ---------- */
  function passageView(p: Passage, o: {lit?: number[]; onPick?: (i: number) => void} = {}) {
    const sents: HTMLElement[] = []
    let n = 0
    const paras = p.paras.map((para, k) => h('p', null, h('b', {class: 'ela-pnum', 'aria-label': 'Paragraph ' + (k + 1)}, k + 1), para.map(s => {
      const i = n++
      const el = o.onPick
        ? h('span', {class: 'ela-sent', role: 'button', tabindex: '0', 'data-tap': 'true', onclick: () => o.onPick!(i), onkeydown: e => { const key = (e as KeyboardEvent).key; if (key === 'Enter' || key === ' ') { e.preventDefault(); o.onPick!(i) } }}, s)
        : h('span', {class: 'ela-sent'}, s)
      sents.push(el)
      return [el, ' ']
    })))
    const setLit = (lit: number[], state = 'lit') => sents.forEach((el, i) => { if (lit.includes(i)) el.setAttribute('data-state', state); else el.removeAttribute('data-state') })
    if (o.lit) setLit(o.lit)
    const lock = () => sents.forEach(el => { el.removeAttribute('data-tap'); el.removeAttribute('tabindex'); el.removeAttribute('role') })
    return {el: h('div', {class: 'ela-passage'}, h('h3', null, p.title), paras), setLit, lock}
  }

  /* ---------- one problem ---------- */
  /** `done(first)` is called once it is solved; `guided` shows the coach line; `test` gives one try and no hints. */
  function problemView(run: Run, o: {guided: boolean; test: boolean; passage?: Passage; done: (first: boolean) => void}) {
    const p = run.p, q = h('div', {class: 'ela-q'}), fbBox = h('div', null)
    let misses = 0, solved = false
    const win = (text: string) => { if (solved) return; solved = true; fbBox.replaceChildren(feedback(true, text)); o.done(misses === 0) }
    /** Counts a miss. True when the problem is over (a test gives one try). */
    const miss = (text: string) => { misses++; if (o.test) { solved = true; fbBox.replaceChildren(h('p', {class: styles.kFb, 'data-ok': 'false'}, 'Not this time. That’s okay, keep going.')); o.done(false); return true } fbBox.replaceChildren(feedback(false, text)); return false }
    const coach = o.guided && p.coach ? h('p', {class: styles.kCoach}, p.coach) : null
    const passage = p.passage ?? o.passage
    let pv: ReturnType<typeof passageView> | null = null

    if (p.type === 'choice') {
      const play = p.sound ? () => playSound(p.sound!) : p.say ? () => speak(p.say!) : null
      const lock = () => btns.forEach(b => { b.disabled = true })
      const btns: HTMLButtonElement[] = p.choices.map((c, j) => h('button', {type: 'button', class: CHOICE, onclick: () => {
        if (solved) return
        btns.forEach(b => b.removeAttribute('data-state'))
        if (j === p.answer) { btns[j].setAttribute('data-state', 'right'); win('Yes!'); lock() }
        else { btns[j].setAttribute('data-state', 'wrong'); if (miss(p.traps?.[j] ?? p.hint ?? 'Look again, then try once more.')) lock() }
      }}, c))
      if (passage) pv = passageView(passage, {lit: p.mark})
      put(q, h('p', {class: styles.kPrompt}, p.prompt), coach, play && h('div', {class: 'ela-row'}, listenButton(p.sound ? 'Hear the sound' : 'Hear the word', play)), h('div', {class: styles.kChoices, 'data-long': p.small || undefined}, btns))
    }
    else if (p.type === 'pick') {
      const all: HTMLButtonElement[] = []
      const cols = p.options.map((opt, j) => { const b = h('button', {type: 'button', class: CHOICE, onclick: () => {
        if (solved) return
        all.forEach(x => x.removeAttribute('data-state'))
        if (j === p.answer) { b.setAttribute('data-state', 'right'); win('Yes!'); all.forEach(x => { x.disabled = true }) }
        else { b.setAttribute('data-state', 'wrong'); if (miss(p.hint ?? 'Listen to each one again.')) all.forEach(x => { x.disabled = true }) }
      }}, 'This one'); all.push(b); return h('div', {class: 'ela-col'}, listenButton('Sound ' + (j + 1), () => playSound(opt.sound)), b) })
      put(q, h('p', {class: styles.kPrompt}, p.prompt), h('div', {class: 'ela-mat'}, h('div', {class: 'ela-bigword'}, p.show)), h('div', {class: styles.kChoices}, cols))
    }
    else if (p.type === 'build' || p.type === 'chain') {
      const target = p.word.split(''), from = p.type === 'chain' ? p.from : '', slots = from ? from.split('') : target.map(() => '')
      const row = h('div', {class: 'ela-boxes'}), pool = h('div', {class: 'ela-pool'}), tip = h('p', {class: styles.kSub})
      const light = (i: number | 'all') => row.querySelectorAll('.ela-box').forEach((b, k) => b.setAttribute('data-on', String(i === 'all' || k === i)))
      const track = blendTrack(() => slots.slice(), light, () => { if (solved) sayAfterBlend(p.word) })
      const draw = () => {
        const full = !slots.includes('')
        row.replaceChildren(...slots.map((c, i) => h('span', {class: 'ela-slot'},
          h('button', {type: 'button', class: 'ela-box', 'data-filled': String(!!c), 'data-vowel': String(VOWELS.has(c)), 'aria-label': c ? 'Box ' + (i + 1) + ': ' + c + '. Tap to hear its sound.' : 'Box ' + (i + 1) + ', empty', onclick: () => { if (!c) return; playSound(c); light(i) }}, c),
          c && !solved ? h('button', {type: 'button', class: 'ela-take', 'aria-label': 'Take ' + c + ' out of box ' + (i + 1), onclick: () => { slots[i] = ''; draw() }}, '×') : null)))
        track.range.disabled = !full; track.move(0)
        tip.textContent = solved ? 'Tap each letter to hear its sound. Drag the dot to blend the word.' : full ? 'Tap each letter to hear its sound. Drag the dot to blend. Then press Check.' : 'Tap a letter below to put it in the next empty box.'
      }
      const letters = [...new Set(target.concat(from ? from.split('') : [], POOL))].sort()
      pool.replaceChildren(...letters.map(c => h('button', {type: 'button', class: 'ela-tile', 'data-vowel': String(VOWELS.has(c)), 'aria-label': 'Letter ' + c, onclick: () => { if (solved) return; playSound(c); const i = slots.indexOf(''); if (i < 0) return; slots[i] = c; draw() }}, c)))
      draw()
      const check: HTMLButtonElement = h('button', {type: 'button', class: GO, onclick: () => {
        if (solved) return
        if (slots.includes('')) { fbBox.replaceChildren(feedback(false, 'Fill every box first.')); return }
        if (slots.join('') === p.word) { check.disabled = true; speak(p.word); win('Yes! ' + target.join(' · ') + ' says ' + p.word + '.'); pool.remove(); draw() }
        else { const first = slots[0] !== target[0], mid = slots[1] !== target[1]; if (miss((mid ? 'Listen for the middle sound.' : first ? 'Listen for the first sound.' : 'Listen for the last sound.') + ' Say ' + p.word + ' slowly.')) check.disabled = true }
      }}, 'Check')
      put(q, h('p', {class: styles.kPrompt}, from ? 'Change ' + from + ' to ' + p.word + '.' : 'Build the word you hear.'), coach,
        h('div', {class: 'ela-mat'}, h('div', {class: 'ela-row'}, listenButton('Hear the word', () => speak(p.word)), from ? listenButton('Hear ' + from, () => speak(from)) : null), h('div', {class: 'ela-blendouter'}, h('div', {class: 'ela-blendwrap'}, row, track.range), tip), pool),
        h('div', {class: cls(styles.kRow, 'ela-end')}, check))
    }
    else if (p.type === 'read') {
      const heardLine = h('p', {class: 'ela-heard'}), area = h('div', {class: 'ela-say', hidden: true})
      const strip = blendStrip(p.word, {lock: true, sayWord: false, onBlended: () => { area.hidden = false }})
      let listens = 0
      const fallback = () => {
        const order = [p.foils[0], p.word, p.foils[1]], all: HTMLButtonElement[] = []
        area.replaceChildren(h('p', {class: styles.kSub}, 'Now listen to each word and tap the one that matches the word you read.'), h('div', {class: styles.kChoices}, order.map((w, j) => { const b = h('button', {type: 'button', class: CHOICE, onclick: () => {
          if (solved) return
          all.forEach(x => x.removeAttribute('data-state'))
          if (w === p.word) { b.setAttribute('data-state', 'right'); all.forEach(x => { x.disabled = true }); win('Yes! That word is ' + p.word + '.') }
          else { b.setAttribute('data-state', 'wrong'); if (miss('Tap each letter and drag the dot to blend again. Then listen once more.')) all.forEach(x => { x.disabled = true }) }
        }}, 'This one'); all.push(b); return h('div', {class: 'ela-col'}, listenButton('Word ' + (j + 1), () => speak(w)), b) })))
      }
      const btn: HTMLButtonElement = h('button', {type: 'button', class: GO, onclick: () => {
        if (solved) return
        if (!canListen()) { fallback(); return }
        listens++; btn.disabled = true; btn.textContent = 'Listening…'; heardLine.textContent = ''; hush()
        const id = runId
        stopMic = listenOnce(text => { if (id === runId && text) heardLine.textContent = 'Listening… ' + text }, said => {
          stopMic = null
          if (id !== runId || solved) return
          btn.disabled = false; btn.textContent = 'Say the word'
          if (said === null) { fallback(); return }
          if (said.includes(p.word)) { heardLine.textContent = 'I heard “' + said.join(' ') + '”.'; btn.disabled = true; win('Yes! You read ' + p.word + '.'); return }
          heardLine.textContent = said.length ? 'I heard “' + said.join(' ') + '”.' : 'I did not hear a word.'
          if (listens >= 2) { fbBox.replaceChildren(h('p', {class: styles.kFb, 'data-ok': 'soft'}, 'Let’s check it another way.')); fallback() }
          else fbBox.replaceChildren(h('p', {class: styles.kFb, 'data-ok': 'soft'}, 'Tap each letter, drag the dot to blend, and say the word once more.'))
        })
      }}, 'Say the word')
      if (canListen()) put(area, btn, heardLine, h('button', {type: 'button', class: SOFT, onclick: fallback}, 'Check without the microphone')); else fallback()
      put(q, h('p', {class: styles.kPrompt}, 'Read this word.'), coach, h('div', {class: 'ela-mat'}, strip.el, area))
    }
    else if (p.type === 'sentence') {
      const tight = /^[.,!?]/.test(p.after), blank = h('span', {class: 'ela-blank'}, ' '), line = h('p', {class: 'ela-sentence'}, p.before + ' ', blank, (tight ? '' : ' ') + p.after)
      const full = (w: string) => p.before + ' ' + w + (tight ? '' : ' ') + p.after
      const btns: HTMLButtonElement[] = p.choices.map((c, j) => h('button', {type: 'button', class: CHOICE, onclick: () => {
        if (solved) return
        btns.forEach(b => b.removeAttribute('data-state')); blank.textContent = c
        if (c === p.word) { btns[j].setAttribute('data-state', 'right'); btns.forEach(b => { b.disabled = true }); speak(full(c)); win('Yes! ' + full(c)) }
        else { btns[j].setAttribute('data-state', 'wrong'); if (miss(p.hint ?? 'Read your sentence. Does it make sense?')) btns.forEach(b => { b.disabled = true }) }
      }}, c))
      put(q, h('p', {class: styles.kPrompt}, 'Which word finishes the sentence?'), coach, h('div', {class: 'ela-mat'}, line), h('div', {class: styles.kChoices}, btns))
    }
    else if (p.type === 'join') {
      const aWords = p.a.replace(/[.]$/, '').split(' '), bRaw = p.b.split(' ')
      const keepCap = bRaw[0] === 'I' || /^(Dad|Mom)$/.test(bRaw[0]) || (/^[A-Z][a-z]+$/.test(bRaw[0]) && !/^(The|It|We|He|She|They|A|An|My)$/.test(bRaw[0]))
      const bWords = bRaw.slice(); if (!keepCap) bWords[0] = bWords[0].toLowerCase()
      let joiner = '', comma = -1   // comma: the gap it sits in (gap i comes after word i of the joined sentence)
      const line = h('div', {class: 'ela-joined'}), pickRow = h('div', {class: 'ela-row'})
      const draw = () => {
        const toks: {w: string; join?: boolean; lower?: boolean}[] = [...aWords.map(w => ({w})), {w: joiner, join: true}, ...bWords.map((w, i) => ({w, lower: i === 0 && !keepCap}))]
        line.replaceChildren(...toks.flatMap((t, i) => {
          const word = t.join ? h('span', {class: cls('ela-joinword', !t.w && 'empty')}, t.w || ' ') : h('span', {class: t.lower ? 'ela-lower' : undefined}, t.w)
          if (i === toks.length - 1) return [word]
          return [word, h('button', {type: 'button', class: 'ela-gap', 'data-on': String(comma === i), 'aria-label': comma === i ? 'Comma here. Tap to take it away.' : 'Put the comma after ' + (t.w || 'the joining word'), onclick: () => { if (solved) return; comma = comma === i ? -1 : i; draw() }}, comma === i ? ',' : '')]
        }))
        pickRow.replaceChildren(...['and', 'but', 'so'].map(wd => h('button', {type: 'button', class: cls(CHOICE, 'ela-choice', 'ela-joiner'), 'data-state': joiner === wd ? 'picked' : undefined, onclick: () => { if (solved) return; joiner = wd; draw() }}, wd)))
      }
      draw()
      const sentence = () => aWords.join(' ') + ', ' + joiner + ' ' + bWords.join(' ')
      const check: HTMLButtonElement = h('button', {type: 'button', class: GO, onclick: () => {
        if (solved) return
        if (!joiner) { fbBox.replaceChildren(feedback(false, 'Pick a joining word first.')); return }
        if (comma < 0) { fbBox.replaceChildren(feedback(false, 'Tap the spot where the comma goes.')); return }
        const wordOk = p.ok.includes(joiner), commaOk = comma === aWords.length - 1
        if (wordOk && commaOk) { check.disabled = true; speak(sentence()); win('Yes! ' + sentence() + (joiner === 'but' ? ' “But” shows the second idea goes against the first.' : joiner === 'so' ? ' “So” shows what happened because of the first idea.' : ' “And” adds one idea to the other.')) }
        else {
          const why = !wordOk ? (joiner === 'and' ? '“And” only adds an idea. Do these two ideas go against each other, or does one cause the other?' : joiner === 'but' ? '“But” is for ideas that go against each other. Do these?' : '“So” means the second idea happened because of the first. Did it?') : 'The comma goes at the end of the first sentence, just before the joining word.'
          if (miss(why)) check.disabled = true
        }
      }}, 'Check')
      put(q, h('p', {class: styles.kPrompt}, 'Join the two sentences.'), coach,
        h('div', {class: 'ela-mat'}, h('div', {class: 'ela-row'}, h('span', {class: 'ela-strip'}, p.a), h('span', {class: 'ela-strip'}, p.b)), h('p', {class: styles.kSub}, '1. Pick the joining word.'), pickRow, h('p', {class: styles.kSub}, '2. Tap the spot where the comma goes.'), line),
        h('div', {class: cls(styles.kRow, 'ela-end')}, check))
    }
    else if (p.type === 'parts') {
      const slots: string[] = p.answer.map(() => ''), word = p.answer.join('')
      const row = h('div', {class: 'ela-partrow'}), pool = h('div', {class: 'ela-pool ela-partpool'})
      const draw = () => {
        row.replaceChildren(...nodes(slots.flatMap((c, i) => [i > 0 ? h('span', {class: 'ela-plus', 'aria-hidden': 'true'}, '+') : null,
          h('button', {type: 'button', class: 'ela-part', 'data-kind': c ? PARTS[c].kind : 'empty', disabled: solved || !c, 'aria-label': c ? 'Take ' + c + ' out' : 'Empty spot ' + (i + 1), onclick: () => { if (solved || !c) return; slots[i] = ''; draw() }}, c || ' ')])))
        pool.replaceChildren(...p.pool.map(c => h('button', {type: 'button', class: 'ela-part', 'data-kind': PARTS[c].kind, disabled: solved || slots.includes(c), onclick: () => { if (solved) return; const i = slots.indexOf(''); if (i < 0) return; slots[i] = c; draw() }},
          c, o.guided ? h('small', null, PARTS[c].means) : null)))
      }
      draw()
      const rootPart = p.answer.find(c => PARTS[c].kind === 'root')!, other = p.answer.find(c => c !== rootPart)
      const check: HTMLButtonElement = h('button', {type: 'button', class: GO, onclick: () => {
        if (solved) return
        if (slots.includes('')) { fbBox.replaceChildren(feedback(false, 'Fill every spot first.')); return }
        if (slots.join('|') === p.answer.join('|')) { check.disabled = true; speak(word); win('Yes! ' + p.answer.join(' + ') + ' makes ' + word + ': ' + p.meaning + '.'); pool.remove(); draw() }
        else {
          const why = !slots.includes(rootPart) ? 'Start with the root. Which root means “' + PARTS[rootPart].means + '”?'
            : other && !slots.includes(other) ? 'Look at your other part. You need the part that means “' + PARTS[other].means + '”.'
            : 'Think about the order. Say the word out loud. Which part comes first?'
          if (miss(why)) check.disabled = true
        }
      }}, 'Check')
      put(q, h('p', {class: styles.kPrompt}, 'Build the word that means “' + p.meaning + '”.'), coach,
        h('div', {class: 'ela-mat'}, row, h('p', {class: styles.kSub}, 'Tap a word part to put it in the next empty spot. Tap a spot to take the part back out.'), pool),
        h('div', {class: cls(styles.kRow, 'ela-end')}, check))
    }
    else if (p.type === 'root') {
      const word = p.word.join('')
      const btns: HTMLButtonElement[] = p.word.map((c, j) => h('button', {type: 'button', class: 'ela-part ela-chunk', 'data-kind': 'plain', onclick: () => {
        if (solved) return
        btns.forEach(b => b.removeAttribute('data-state'))
        if (j === p.answer) { btns.forEach((b, k) => { b.disabled = true; b.setAttribute('data-kind', PARTS[p.word[k]]?.kind ?? 'plain') }); btns[j].setAttribute('data-state', 'right'); win('Yes! The root is ' + c + '. It means ' + (PARTS[c]?.means ?? '') + '.') }
        else { btns[j].setAttribute('data-state', 'wrong'); if (miss('That part is added on. The root is the main part, the one that carries the meaning.')) btns.forEach(b => { b.disabled = true }) }
      }}, c))
      put(q, h('p', {class: styles.kPrompt}, 'Tap the root in this word.'), coach, h('div', {class: 'ela-mat'}, h('div', {class: 'ela-row'}, listenButton('Hear the word', () => speak(word))), h('div', {class: 'ela-chunks', 'aria-label': word}, btns)))
    }
    else if (p.type === 'evidence') {
      let picked = -1
      if (passage) pv = passageView(passage, {onPick: i => { if (solved) return; picked = i; pv!.setLit([i], 'picked'); tip.textContent = 'Press Check when you are ready. Tap another sentence to change it.' }})
      const tip = h('p', {class: styles.kSub}, 'Tap a sentence in the passage to highlight it.')
      const check: HTMLButtonElement = h('button', {type: 'button', class: GO, onclick: () => {
        if (solved) return
        if (picked < 0) { fbBox.replaceChildren(feedback(false, 'Tap a sentence in the passage first.')); return }
        if (p.answer.includes(picked)) { check.disabled = true; pv?.setLit([picked], 'right'); pv?.lock(); win('Yes! That sentence is the evidence.') }
        else if (miss(p.hint ?? 'Read the question again. Look for the sentence that shows it.')) { check.disabled = true; pv?.lock() }
      }}, 'Check')
      put(q, h('p', {class: styles.kPrompt}, p.prompt), coach, tip, h('div', {class: cls(styles.kRow, 'ela-end')}, check))
    }
    else if (p.type === 'two') {
      const on = new Set<number>()
      if (passage) pv = passageView(passage, {lit: p.mark})
      const btns: HTMLButtonElement[] = p.choices.map((c, j) => h('button', {type: 'button', class: cls(CHOICE, 'ela-choice'), 'aria-pressed': 'false', onclick: () => {
        if (solved) return
        if (on.has(j)) on.delete(j); else if (on.size < 2) on.add(j); else return
        btns.forEach((b, k) => { if (on.has(k)) b.setAttribute('data-state', 'picked'); else b.removeAttribute('data-state'); b.setAttribute('aria-pressed', String(on.has(k))) })
      }}, c))
      const check: HTMLButtonElement = h('button', {type: 'button', class: GO, onclick: () => {
        if (solved) return
        if (on.size < 2) { fbBox.replaceChildren(feedback(false, 'Choose two answers first.')); return }
        if (p.answers.every(a => on.has(a))) { check.disabled = true; btns.forEach((b, k) => { b.disabled = true; if (on.has(k)) b.setAttribute('data-state', 'right') }); win('Yes! Both details support it.') }
        else if (miss(p.hint ?? 'One or both of your choices do not fit. Go back to the text.')) { check.disabled = true; btns.forEach(b => { b.disabled = true }) }
      }}, 'Check')
      put(q, h('p', {class: styles.kPrompt}, p.prompt), coach, h('div', {class: styles.kChoices, 'data-long': true}, btns), h('div', {class: cls(styles.kRow, 'ela-end')}, check))
    }
    put(q, fbBox)
    return pv ? h('div', {class: 'ela-read'}, pv.el, q) : q
  }

  /* ---------- Show Me ---------- */
  function showMeView(): Kid[] {
    const frames = st.showMe, f: Frame = frames[S.frame], v = f.view, mat = h('div', {class: 'ela-mat'})
    let strip: ReturnType<typeof blendStrip> | null = null
    if (v.letter) { strip = blendStrip(v.letter, {noSlider: true}); put(mat, strip.el, v.video ? [h('p', {class: styles.kSub}, 'Watch the mouth.'), h('video', {src: mouthVideo, controls: true, playsinline: true, preload: 'metadata', 'aria-label': 'A mouth saying the sounds of the letter a'})] : null) }
    if (v.word) { strip = blendStrip(v.word); put(mat, strip.el); if (v.mark != null) strip.light(v.mark) }
    if (v.heartWord) put(mat, h('div', {class: 'ela-bigword ela-hearted'}, v.heartWord.split('').map((c, i) => h('span', {class: i === v.heart ? 'ela-heart' : undefined}, c))))
    if (v.sentence) put(mat, h('p', {class: 'ela-sentence'}, v.sentence))
    if (v.strips) put(mat, h('div', {class: 'ela-row'}, v.strips.map(t => h('span', {class: 'ela-strip'}, t))))
    if (v.joined) { const [a, comma, word, b] = v.joined, bw = b.split(' '); put(mat, h('div', {class: 'ela-joined'}, a, h('span', {class: 'ela-gap', 'data-on': 'true'}, comma), ' ', h('span', {class: cls('ela-joinword', !word && 'empty')}, word || ' '), ' ', h('span', {class: v.lower ? 'ela-lower' : undefined}, bw[0]), ' ' + bw.slice(1).join(' '))) }
    if (v.tiles) put(mat, h('div', {class: 'ela-partrow'}, v.tiles.flatMap((c, i) => [i > 0 ? h('span', {class: 'ela-plus', 'aria-hidden': 'true'}, '+') : null, h('span', {class: 'ela-part', 'data-kind': PARTS[c].kind}, c, h('small', null, PARTS[c].means))]),
      v.equals ? [h('span', {class: 'ela-plus', 'aria-hidden': 'true'}, '='), h('span', {class: 'ela-made'}, h('b', null, v.equals), h('small', null, v.means ?? ''))] : null))
    if (v.passage) {
      const pv = passageView(v.passage, {lit: v.lit ?? []})
      const side = v.question ? h('div', {class: 'ela-q'}, h('p', {class: styles.kPrompt}, v.question), h('div', {class: styles.kChoices, 'data-long': true}, (v.choices ?? []).map((c, j) =>
        h('div', {class: cls(CHOICE, 'ela-shown'), 'data-state': v.right === j ? 'right' : undefined, 'data-cross': v.cross?.[j] ? 'true' : undefined}, h('span', null, c), v.cross?.[j] ? h('em', null, v.cross[j]) : null)))) : null
      mat.className = 'ela-read ela-read-show'; put(mat, pv.el, side)
    }
    const play = () => {
      const id = runId, after = () => { if (id !== runId || !alive) return; if (f.demo === 'taps') strip?.demoTaps(); else if (f.demo === 'slide') strip?.demoSlide(); else if (f.demo === 'both') strip?.demoTaps(() => strip?.demoSlide()); else if (f.sound) playSound(f.sound) }
      stopSound()
      if (mute) after(); else speak(f.caption, after)
    }
    demo.play = play
    const last = S.frame === frames.length - 1
    const sound: HTMLButtonElement = h('button', {type: 'button', class: SOFT, 'aria-pressed': String(!mute), onclick: () => { if (!mute) hush(); mute = !mute; sound.textContent = mute ? '🔇 Sound off' : '🔊 Sound on'; sound.setAttribute('aria-pressed', String(!mute)) }}, mute ? '🔇 Sound off' : '🔊 Sound on')
    return [h('h2', {class: styles.kTitle}, 'Show Me'), h('p', {class: styles.kCount}, 'Part ' + (S.frame + 1) + ' of ' + frames.length), h('p', {class: styles.kCap}, f.caption), mat,
      h('div', {class: styles.kRow}, h('span', {class: 'ela-row'}, h('button', {type: 'button', class: SOFT, onclick: play}, '↻ Play again'), sound, S.frame > 0 ? h('button', {type: 'button', class: SOFT, onclick: () => { S.frame--; render(true) }}, '← Back') : null),
        h('button', {type: 'button', class: GO, onclick: () => { if (last) goStep(2); else { S.frame++; render(true) } }}, last ? 'Build it with me →' : 'Next →'))]
  }
  const demo: {play: (() => void) | null} = {play: null}
  const queued = () => demo.play   // read through a function: the frame just drawn has set it

  /* ---------- a step of problems ---------- */
  function runView(): Kid[] {
    const n = S.step, guided = n === 2, test = n === 4, part = n === 2 ? st.together : n === 3 ? st.yourself : null
    if (S.idx >= S.runs.length) {
      const firsts = S.runs.filter(r => r.result === 'first').length, total = S.runs.length
      if (n === 0) return [h('h2', {class: styles.kTitle}, 'Warm-up done!'), h('p', {class: styles.kPrompt}, 'Now watch how it works.'), h('div', {class: cls(styles.kRow, 'ela-end')}, h('button', {type: 'button', class: GO, onclick: () => goStep(1, true)}, 'On to Show Me →'))]
      if (test) {
        const pct = Math.round(firsts / total * 100)
        if (pct >= st.mastery.passMark) { window.setTimeout(() => { if (alive) opts.onPass(pct) }, 0); return [h('h2', {class: styles.kTitle}, 'Skill passed!')] }
        return [h('h2', {class: styles.kTitle}, 'Almost there!'), h('p', {class: styles.kPrompt}, firsts + ' of ' + total + ' on the first try. You need ' + Math.ceil(total * st.mastery.passMark / 100) + '.'), h('p', {class: styles.kSub}, 'Watch Show Me again, then try once more.'),
          h('div', {class: cls(styles.kRow, 'ela-end')}, h('button', {type: 'button', class: GO, onclick: () => goStep(1, true)}, 'Watch Show Me again →'))]
      }
      return [h('h2', {class: styles.kTitle}, guided ? 'Nice building!' : 'You did it!'), h('p', {class: styles.kPrompt}, total + ' problems · ' + firsts + ' on your own' + (total > firsts ? ' · ' + (total - firsts) + ' with help' : '') + '.'),
        S.spares ? h('p', {class: styles.kSub}, S.spares + ' extra problem' + (S.spares > 1 ? 's' : '') + ' of practice after a miss.') : null,
        h('div', {class: cls(styles.kRow, 'ela-end')}, h('button', {type: 'button', class: GO, onclick: () => goStep(n + 1)}, guided ? 'Build it yourself →' : 'Show what you know →'))]
    }
    const run = S.runs[S.idx]
    const nextBtn: HTMLButtonElement = h('button', {type: 'button', class: GO, hidden: true, onclick: () => { S.idx++; render() }}, 'Next →')
    const dots = h('div', {class: styles.kDots, 'aria-label': 'Problem ' + (S.idx + 1) + ' of ' + S.runs.length})
    const drawDots = () => dots.replaceChildren(...S.runs.map((r, k) => h('i', {'data-state': r.result ?? (k === S.idx ? 'now' : '')})), h('span', null, (S.idx + 1) + ' of ' + S.runs.length + (test ? ' · first try counts' : '')))
    const done = (first: boolean) => {
      run.result = first ? 'first' : 'help'
      if (!first && part && S.spares < part.spares.length) { S.runs.splice(S.idx + (run.p.then ? 2 : 1), 0, {p: part.spares[S.spares], result: null}); S.spares++ }
      nextBtn.hidden = false; nextBtn.textContent = S.idx === S.runs.length - 1 ? 'Finish →' : 'Next →'; drawDots()
      try { nextBtn.focus({preventScroll: true}) } catch { /* focus is a nicety */ }
    }
    drawDots()
    const numbered = test && st.mastery.numbered ? h('p', {class: 'ela-numbered'}, st.mastery.numbered.flatMap((s, i) => [h('b', null, '(' + (i + 1) + ') '), s + ' '])) : null
    return [h('h2', {class: styles.kTitle}, ELA_STEPS[n]), dots, n === 0 && S.idx === 0 ? h('p', {class: styles.kSub}, st.warmup.note) : null, numbered,
      problemView(run, {guided, test, passage: test ? st.mastery.passage : undefined, done}), h('div', {class: cls(styles.kRow, 'ela-end')}, nextBtn)]
  }

  function render(speakNow = false) {
    if (!alive) return
    runId++; stopMic?.(); stopMic = null; hush(); stopSound(); demo.play = null
    root.replaceChildren()
    put(root, S.step === 1 ? showMeView() : runView())
    if (S.step === 1 && speakNow) queued()?.()
  }
  /** `spoken`: the move came from a tap inside the lesson, so Show Me may start reading straight away. */
  function goStep(n: number, spoken = true) {
    S.step = n; S.idx = 0; S.frame = 0; S.spares = 0
    S.runs = (n === 0 ? st.warmup.items : n === 2 ? st.together.problems : n === 3 ? st.yourself.problems : n === 4 ? st.mastery.items : []).map(p => ({p, result: null}))
    opts.onStep(n)
    render(spoken)
  }
  goStep(0, false)
  return {goStep: n => goStep(n), destroy: () => { alive = false; runId++; stopMic?.(); hush(); stopSound(); root.replaceChildren() }}
}
