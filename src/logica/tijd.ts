import type { SessieSoort } from './types'

export interface Verdeling { flashcards: number; hoofdblok: number; afronden: number; maxNieuw: number; maxFouten: number }

/** Minuten per onderdeel. Samen zijn ze precies de gekozen tijd. */
export const VERDELING: Record<SessieSoort, Verdeling> = {
  3: { flashcards: 3, hoofdblok: 0, afronden: 0, maxNieuw: 0, maxFouten: 0 },
  5: { flashcards: 5, hoofdblok: 0, afronden: 0, maxNieuw: 3, maxFouten: 3 },
  10: { flashcards: 3, hoofdblok: 6, afronden: 1, maxNieuw: 2, maxFouten: 3 },
  15: { flashcards: 6, hoofdblok: 8, afronden: 1, maxNieuw: 5, maxFouten: 3 },
  20: { flashcards: 7, hoofdblok: 11, afronden: 2, maxNieuw: 7, maxFouten: 5 },
  30: { flashcards: 9, hoofdblok: 19, afronden: 2, maxNieuw: 8, maxFouten: 5 },
}

export const alleenKaarten = (s: SessieSoort) => VERDELING[s].hoofdblok === 0
export const isExtra = (s: SessieSoort) => s === 5 || s === 10

export type Fase = 'flashcards' | 'hoofdblok' | 'afronden' | 'klaar'
export interface Grenzen { flashcards: number; hoofdblok: number; einde: number }

/** Absolute eindtijden. Ze staan vast vanaf de start, dus pauzeren rekt de sessie nooit op. */
export function grenzen(start: number, soort: SessieSoort): Grenzen {
  const v = VERDELING[soort]
  const flashcards = start + v.flashcards * 60000
  const hoofdblok = flashcards + v.hoofdblok * 60000
  return { flashcards, hoofdblok, einde: hoofdblok + v.afronden * 60000 }
}

/** De fase die op dit moment minstens bereikt moet zijn. */
export function verplichteFase(nu: number, g: Grenzen): Fase {
  if (nu >= g.einde) return 'klaar'
  if (nu >= g.hoofdblok) return 'afronden'
  if (nu >= g.flashcards) return 'hoofdblok'
  return 'flashcards'
}

const VOLGORDE: Fase[] = ['flashcards', 'hoofdblok', 'afronden', 'klaar']
/** Eerder klaar mag, terug of te laat niet. */
export function volgendeFase(huidig: Fase, nu: number, g: Grenzen): Fase {
  const v = verplichteFase(nu, g)
  return VOLGORDE.indexOf(v) > VOLGORDE.indexOf(huidig) ? v : huidig
}

export function voortgang(nu: number, start: number, g: Grenzen): number {
  return Math.min(1, Math.max(0, (nu - start) / (g.einde - start)))
}

/** Bij 30 minuten: 9 minuten luisteren, dan 10 minuten praten. Schuift mee als het hoofdblok eerder begint. */
export function luisterEinde(hoofdStart: number, g: Grenzen): number {
  return hoofdStart + (g.hoofdblok - hoofdStart) * (9 / 19)
}

/** Grammatica-uitleg en oefeningen krijgen de eerste helft, de toets de rest. */
export function grammaticaEinde(hoofdStart: number, g: Grenzen): number {
  return hoofdStart + (g.hoofdblok - hoofdStart) / 2
}

/** Minuten die in de prompt komen: ruim één minuut korter dan er echt is. */
export function promptMinuten(nu: number, einde: number): number {
  return Math.max(2, Math.floor((einde - nu) / 60000 - 1))
}

export function geoefendeSeconden(start: number, laatstActief: number, einde: number): number {
  return Math.max(0, Math.round((Math.min(laatstActief, einde) - start) / 1000))
}
