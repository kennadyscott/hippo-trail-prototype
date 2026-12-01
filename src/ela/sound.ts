// Sound for the ELA sample lessons. Letter sounds are recordings (trimmed and levelled copies in ./sounds). Words, sentences and Show Me
// captions are read with the browser's own voice, the same way the math lessons read theirs: no service is called. "Say the word" uses
// the browser's speech recognition where it has one, as a stand-in for the student app's; where it has none the lesson checks by ear.
import {voiceScore} from '@/lib/khi-steps'

const files = import.meta.glob('./sounds/*.wav', {eager: true, query: '?url', import: 'default'}) as Record<string, string>
const SOUNDS: Record<string, string> = Object.fromEntries(Object.entries(files).map(([path, url]) => [path.replace(/^.*\/([a-z]+)\.wav$/, '$1'), url]))
SOUNDS.k = SOUNDS.c   // one recording covers both letters

let player: HTMLAudioElement | null = null
/** Plays the recorded sound for one letter, cutting off the one before it. */
export function playSound(letter: string) {
  const src = SOUNDS[letter]
  if (!src) return
  try { player?.pause(); player = new Audio(src); void player.play().catch(() => { /* blocked until the first tap */ }) } catch { /* no audio on this device */ }
}
export function stopSound() { try { player?.pause() } catch { /* nothing playing */ } }

function bestVoice(): SpeechSynthesisVoice | null {
  try { let best: SpeechSynthesisVoice | null = null, top = 0; for (const v of window.speechSynthesis.getVoices()) { const sc = voiceScore(v); if (sc > top) { top = sc; best = v } } return best } catch { return null }
}
const held: {voice: SpeechSynthesisUtterance | null} = {voice: null}
/** Reads text aloud with the browser's most natural English voice. `onEnd` hears when it finishes (true) or could not speak (false). */
export function speak(text: string, onEnd?: (spoke: boolean) => void) {
  try {
    if (!('speechSynthesis' in window)) { onEnd?.(false); return }
    const u = new SpeechSynthesisUtterance(text), v = bestVoice()
    u.lang = v?.lang ?? 'en-US'; if (v) u.voice = v; u.rate = .9
    if (onEnd) {
      let told = false; const tell = (ok: boolean) => { if (!told) { told = true; onEnd(ok) } }
      u.onend = () => tell(true); u.onerror = () => tell(false)
      window.setTimeout(() => tell(false), 2500 + text.length * 110)   // some browsers never report the end; go on anyway
    }
    held.voice = u; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u)
  } catch { onEnd?.(false) }
}
export function hush() { try { held.voice = null; if ('speechSynthesis' in window) window.speechSynthesis.cancel() } catch { /* no voice on this device */ } }

type Recognition = {lang: string; interimResults: boolean; maxAlternatives: number; start: () => void; stop: () => void; abort: () => void
  onresult: ((e: {results: ArrayLike<ArrayLike<{transcript: string}>>}) => void) | null; onerror: ((e: {error: string}) => void) | null; onend: (() => void) | null}
const Rec = (): (new () => Recognition) | null => {
  const w = window as unknown as {SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition}
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}
let micBlocked = false
export const canListen = () => !micBlocked && Rec() !== null
/**
 * Listens for one spoken word or phrase. `onHeard` gets every word heard (lower case), or null when the microphone cannot be used here.
 * Returns a function that stops listening early.
 */
export function listenOnce(onPartial: (text: string) => void, onHeard: (words: string[] | null) => void): () => void {
  const R = Rec()
  if (!R || micBlocked) { onHeard(null); return () => {} }
  let heard = '', over = false, r: Recognition
  const finish = (blocked = false) => { if (over) return; over = true; clearTimeout(timer); try { r.abort() } catch { /* already stopped */ } onHeard(blocked ? null : heard.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean)) }
  const timer = window.setTimeout(() => finish(), 8000)
  try {
    r = new R(); r.lang = 'en-US'; r.interimResults = true; r.maxAlternatives = 3
    r.onresult = e => { heard = Array.from(e.results).map(res => Array.from(res).map(a => a.transcript).join(' ')).join(' '); onPartial(Array.from(e.results).map(res => res[0].transcript).join(' ')) }
    r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture') { micBlocked = true; finish(true) } else finish() }
    r.onend = () => finish()
    r.start()
  } catch { micBlocked = true; finish(true) }
  return () => finish()
}
