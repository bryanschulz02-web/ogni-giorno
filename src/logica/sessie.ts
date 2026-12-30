import { dag } from './datum'
import { xpVoorSessie } from './beloning'
import { alleenKaarten, geoefendeSeconden, grenzen, grammaticaEinde, luisterEinde, volgendeFase, VERDELING, type Fase, type Grenzen } from './tijd'
import type { Blok, Oordeel, Sessie, SessieSoort } from './types'

export type Deel = 'luisteren' | 'praten' | 'uitleg' | 'toets'

/** Alles wat nodig is om een onderbroken sessie af te maken of netjes te bewaren. */
export interface Actief {
  id: string
  start: number
  soort: SessieSoort
  grenzen: Grenzen
  fase: Fase
  hoofdStart: number | null
  blok: Blok | null
  deel: Deel | null
  uitspraak: string | null
  onderwerpLuisteren: string | null
  onderwerpPraten: string | null
  oordelen: Oordeel[]
  nieuw: number
  /** Nagezegde en vrij geoefende kaarten, buiten het herhaalschema. */
  geoefend?: number
  stappen: number
  luisteren: boolean
  praten: number
  gesprekBezig: boolean
  grammatica: boolean
  eindbaas: number | null
  concept: string
  suggesties: string[]
  foutenBewaard: number
  ingekort: boolean
  laatstActief: number
  tijdOm: boolean
}

export function begin(o: {
  id: string; nu: number; soort: SessieSoort; blok: Blok | null; uitspraak: string | null; onderwerpLuisteren: string | null; onderwerpPraten: string | null
}): Actief {
  return {
    id: o.id, start: o.nu, soort: o.soort, grenzen: grenzen(o.nu, o.soort), fase: 'flashcards', hoofdStart: null, blok: o.blok,
    deel: null, uitspraak: o.uitspraak, onderwerpLuisteren: o.onderwerpLuisteren, onderwerpPraten: o.onderwerpPraten,
    oordelen: [], nieuw: 0, stappen: 0, luisteren: false, praten: 0, gesprekBezig: false, grammatica: false, eindbaas: null,
    concept: '', suggesties: [], foutenBewaard: 0, ingekort: false, laatstActief: o.nu, tijdOm: false,
  }
}

function sluitDeel(a: Actief): Actief {
  if (a.deel === 'luisteren') return { ...a, luisteren: true, stappen: a.stappen + 1 }
  if (a.deel === 'praten') {
    const extra = a.gesprekBezig ? 1 : 0
    return { ...a, praten: a.praten + extra, gesprekBezig: false, stappen: a.stappen + (a.praten + extra > 0 ? 1 : 0) }
  }
  if (a.deel === 'uitleg') return { ...a, grammatica: true, stappen: a.stappen + 1 }
  if (a.deel === 'toets') return { ...a, stappen: a.stappen + 1 }
  return a
}

function naar(a: Actief, fase: Fase, nu: number): Actief {
  if (a.fase === fase || a.fase === 'klaar') return a
  let b = a
  if (a.fase === 'flashcards') b = { ...b, stappen: b.stappen + 1 }
  if (a.fase === 'hoofdblok') b = sluitDeel(b)
  if (a.fase === 'afronden') b = { ...b, stappen: b.stappen + 1 }
  if (fase === 'hoofdblok') {
    const deel: Deel = b.blok === 'grammatica' ? 'uitleg' : b.blok === 'praten' ? 'praten' : 'luisteren'
    return { ...b, fase, hoofdStart: nu, deel }
  }
  return { ...b, fase, deel: null }
}

/** De gebruiker is klaar met dit onderdeel: ga door naar het volgende. */
export function verder(a: Actief, nu: number): Actief {
  if (a.fase === 'flashcards') return naar(a, alleenKaarten(a.soort) ? 'klaar' : 'hoofdblok', nu)
  if (a.fase === 'hoofdblok') {
    if (a.deel === 'luisteren' && a.blok === 'beide') return { ...sluitDeel(a), deel: 'praten' }
    if (a.deel === 'uitleg') return { ...sluitDeel(a), deel: 'toets' }
    return naar(a, 'afronden', nu)
  }
  return naar(a, 'klaar', nu)
}

/** De klok. Dwingt elke grens af, ook als de app op de achtergrond stond. */
export function tik(a: Actief, nu: number): Actief {
  if (a.fase === 'klaar') return a
  const doel = volgendeFase(a.fase, nu, a.grenzen)
  if (doel === 'klaar') return { ...naar(a, 'klaar', nu), tijdOm: true }
  if (doel !== a.fase) return naar(a, doel, nu)
  if (a.fase === 'hoofdblok' && a.hoofdStart !== null) {
    if (a.blok === 'beide' && a.deel === 'luisteren' && nu >= luisterEinde(a.hoofdStart, a.grenzen)) return verder(a, nu)
    if (a.deel === 'uitleg' && nu >= grammaticaEinde(a.hoofdStart, a.grenzen)) return verder(a, nu)
  }
  return a
}

/** Netjes eerder stoppen: naar afronden als er iets te bewaren valt, de rest vervalt zonder gevolgen. */
export function kortIn(a: Actief, nu: number): Actief {
  if (a.fase === 'klaar') return a
  const eindigt = { ...a, ingekort: true }
  if (alleenKaarten(a.soort) || a.fase === 'afronden') return { ...eindigt, fase: 'klaar', deel: null }
  const einde = Math.min(a.grenzen.einde, nu + VERDELING[a.soort].afronden * 60000)
  return {
    ...eindigt, fase: 'afronden', deel: null, praten: a.praten + (a.gesprekBezig ? 1 : 0), gesprekBezig: false,
    grenzen: { flashcards: Math.min(a.grenzen.flashcards, nu), hoofdblok: Math.min(a.grenzen.hoofdblok, nu), einde },
  }
}

export const isLeeg = (a: Actief) => a.oordelen.length === 0 && a.nieuw === 0 && !a.geoefend && a.praten === 0 && !a.luisteren && !a.grammatica && a.foutenBewaard === 0

export function naarSessie(a: Actief): Sessie {
  return {
    id: a.id, datum: dag(a.start), start: a.start, soort: a.soort,
    seconden: geoefendeSeconden(a.start, a.laatstActief, a.grenzen.einde),
    blok: a.blok, luisteren: a.luisteren, uitspraak: a.luisteren ? a.uitspraak : null, praten: a.praten, grammatica: a.grammatica,
    onderwerpLuisteren: a.luisteren && !a.uitspraak ? a.onderwerpLuisteren : null, onderwerpPraten: a.praten ? a.onderwerpPraten : null,
    herhaald: a.oordelen.length, goed: a.oordelen.filter(o => o !== 'niet').length, nieuw: a.nieuw, stappen: a.stappen,
    xp: xpVoorSessie({ oordelen: a.oordelen, stappen: a.stappen, eindbaas: a.eindbaas }),
    eindbaas: a.eindbaas, foutenLater: a.praten > 0 && a.foutenBewaard === 0 && a.tijdOm, ingekort: a.ingekort,
  }
}
