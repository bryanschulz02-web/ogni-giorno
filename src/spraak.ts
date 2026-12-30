import { useSyncExternalStore } from 'react'
import { huidig } from './opslag'

export type Stemstatus = 'zoeken' | 'gevonden' | 'ontbreekt' | 'niet-ondersteund'
interface S { status: Stemstatus; stemmen: SpeechSynthesisVoice[] }
const kan = typeof window !== 'undefined' && 'speechSynthesis' in window
let s: S = { status: kan ? 'zoeken' : 'niet-ondersteund', stemmen: [] }
const l = new Set<() => void>()
export const useStem = () => useSyncExternalStore(f => { l.add(f); return () => l.delete(f) }, () => s)

// Grappige Apple-stemmen klinken onnatuurlijk; die alleen als er niets anders is.
const GEK = /eddy|flo\b|grandma|grandpa|nonna|nonno|reed|rocko|sandy|shelley/i
const rang = (v: SpeechSynthesisVoice) => (GEK.test(v.name) ? 10 : 0) + (v.localService ? 0 : 2) - (/premium|enhanced|natural|migliorat|ottimizzat/i.test(v.name) ? 1 : 0)

function zoek(laatste = false) {
  const stemmen = speechSynthesis.getVoices().filter(v => /^it([-_]|$)/i.test(v.lang)).sort((a, b) => rang(a) - rang(b))
  if (stemmen.length) s = { status: 'gevonden', stemmen }
  else if (laatste || s.status === 'gevonden') s = { status: 'ontbreekt', stemmen: [] }
  else return
  l.forEach(f => f())
}
export function startStemcontrole() {
  if (!kan) return
  zoek()
  speechSynthesis.addEventListener?.('voiceschanged', () => zoek())
  // Safari meldt stemmen soms laat en zonder event.
  ;[300, 1000, 2000].forEach(t => setTimeout(() => s.status !== 'gevonden' && zoek(), t))
  setTimeout(() => s.status === 'zoeken' && zoek(true), 3500)
}
export const opnieuwZoeken = () => { if (kan) zoek(true) }
export const gekozenStem = () => s.stemmen.find(v => v.voiceURI === huidig().instellingen.stem) ?? s.stemmen[0]

/** iOS staat geluid pas toe na een tik. Roep dit aan in de tik op Start. */
export function ontgrendel() {
  if (!kan) return
  const u = new SpeechSynthesisUtterance(' ')
  u.volume = 0
  speechSynthesis.speak(u)
}
let beurt = 0
export function stop() { beurt++; if (kan) speechSynthesis.cancel() }

/** Leest één of meer zinnen voor. Zonder Italiaanse stem blijft het stil: een verkeerde uitspraak is erger. */
export function zeg(tekst: string | string[], langzaam = false, opZin?: (i: number) => void) {
  const stem = gekozenStem()
  if (!kan || !stem) { opZin?.(-1); return }
  stop()
  const mijn = beurt
  const zinnen = Array.isArray(tekst) ? tekst : [tekst]
  const volgende = (i: number) => {
    if (mijn !== beurt) return
    if (i >= zinnen.length) { opZin?.(-1); return }
    opZin?.(i)
    const u = new SpeechSynthesisUtterance(zinnen[i])
    u.voice = stem; u.lang = stem.lang.replace('_', '-')
    u.rate = huidig().instellingen.tempo * (langzaam ? 0.6 : 1)
    u.onend = () => setTimeout(() => volgende(i + 1), langzaam ? 500 : 250)
    u.onerror = () => { if (mijn === beurt) opZin?.(-1) }
    speechSynthesis.speak(u)
  }
  setTimeout(() => volgende(0), 60) // direct na cancel() slikken sommige browsers de zin in
}
