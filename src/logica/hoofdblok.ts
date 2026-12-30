import { dag, plusDagen, vanDag, verschil } from './datum'
import { alleenKaarten } from './tijd'
import type { Blok, Sessie, SessieSoort } from './types'

export const UITSPRAAK_DAGEN = 14
const EERSTE_TOETS_NA = 5

/** De laatste keer dat het toetsdag was (vandaag telt mee). */
export function laatsteToetsdag(vandaag: string, toetsdag: number): string {
  return plusDagen(vandaag, -((vanDag(vandaag).getDay() - toetsdag + 7) % 7))
}

/** Eén keer per week. Gemist? Dan blijft hij staan tot de eerstvolgende gewone sessie. */
export function toetsNodig(sessies: Sessie[], vandaag: string, toetsdag: number): boolean {
  if (!sessies.length) return false
  const eerste = sessies.reduce((a, s) => (s.datum < a ? s.datum : a), sessies[0].datum)
  const moment = laatsteToetsdag(vandaag, toetsdag)
  if (verschil(eerste, moment) < EERSTE_TOETS_NA) return false
  return !sessies.some(s => s.grammatica && s.datum >= moment)
}

/** Kiest wat je het langst niet hebt gedaan, los van de weekdag. */
export function kiesHoofdblok(o: { soort: SessieSoort; sessies: Sessie[]; nu: number; toetsdag: number; online: boolean }): Blok | null {
  if (alleenKaarten(o.soort)) return null
  if (toetsNodig(o.sessies, dag(o.nu), o.toetsdag)) return 'grammatica'
  if (!o.online) return 'luisteren'
  if (o.soort === 30) return 'beide'
  const laatst = (f: (s: Sessie) => boolean) => o.sessies.filter(f).reduce((m, s) => Math.max(m, s.start), 0)
  return laatst(s => s.praten > 0) < laatst(s => s.luisteren) ? 'praten' : 'luisteren'
}

/** De eerste 2 weken, en zolang nog niet elke uitspraakles een keer is gedaan. */
export function isUitspraakfase(sessies: Sessie[], lessen: string[], vandaag: string): boolean {
  if (!sessies.length) return true
  const eerste = sessies.reduce((a, s) => (s.datum < a ? s.datum : a), sessies[0].datum)
  const gedaan = new Set(sessies.map(s => s.uitspraak))
  return verschil(eerste, vandaag) < UITSPRAAK_DAGEN || lessen.some(l => !gedaan.has(l))
}

/** Het minst gedane onderdeel, bij gelijke stand het eerste in de lijst. */
export function minstGedaan(ids: string[], gedaan: (string | null)[]): string {
  const n = (id: string) => gedaan.filter(g => g === id).length
  return ids.reduce((b, id) => (n(id) < n(b) ? id : b), ids[0])
}

/** Hoe lang een luistertekst mag zijn. */
export const maxZinnen = (soort: SessieSoort) => (soort === 10 ? 5 : soort === 15 ? 6 : soort === 20 ? 8 : 7)

/** Eén punt per 2 weken: de eerste week uitleg, de tweede week andere oefeningen. */
export function grammaticaPunt(sessies: Sessie[], punten: number): { punt: number; reeks: 0 | 1; herhaling: boolean } {
  const n = sessies.filter(s => s.grammatica).length
  return { punt: Math.floor(n / 2) % punten, reeks: (n % 2) as 0 | 1, herhaling: n % 2 === 1 || n >= punten * 2 }
}
