import type { Sessie } from '../src/logica/types'
import { dag } from '../src/logica/datum'
export const t = (s: string) => new Date(s).getTime()
let n = 0
export function sessie(d: string, o: Partial<Sessie> = {}): Sessie {
  const start = t(d.length > 10 ? d : d + 'T09:00:00')
  return { id: 's' + n++, datum: dag(start), start, soort: 15, seconden: 900, blok: 'luisteren', luisteren: false, uitspraak: null, praten: 0, grammatica: false,
    onderwerpLuisteren: null, onderwerpPraten: null, herhaald: 0, goed: 0, nieuw: 0, stappen: 0, xp: 0, eindbaas: null, foutenLater: false, ingekort: false, ...o }
}
