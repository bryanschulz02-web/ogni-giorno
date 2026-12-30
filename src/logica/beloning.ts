import { dag, maandag, plusDagen, verschil } from './datum'
import type { Beoordeling, Oordeel, Sessie } from './types'

// ---------- streak ----------
export type Dagstatus = 'geoefend' | 'opgevangen' | 'leeg'

/** Elke sessie telt, ook de noodversie. Eén gemiste dag per week (ma t/m zo) wordt opgevangen. */
export function streak(datums: string[], vandaag: string): { lengte: number; opgevangen: string[] } {
  const actief = new Set(datums)
  const eerste = [...actief].filter(d => d <= vandaag).sort()[0]
  if (!eerste) return { lengte: 0, opgevangen: [] }
  let lengte = 0
  let opgevangen: string[] = []
  const n = verschil(eerste, vandaag)
  for (let i = 0; i <= n; i++) {
    const d = plusDagen(eerste, i)
    if (actief.has(d)) lengte++
    else if (d === vandaag) break // vandaag kan nog
    else if (lengte > 0 && !opgevangen.some(o => maandag(o) === maandag(d))) opgevangen.push(d)
    else { lengte = 0; opgevangen = [] }
  }
  return { lengte, opgevangen: lengte ? opgevangen : [] }
}

// ---------- weekdoel ----------
export function minutenInWeek(sessies: Sessie[], vandaag: string): number {
  const m = maandag(vandaag)
  return Math.round(sessies.filter(s => maandag(s.datum) === m).reduce((t, s) => t + s.seconden, 0) / 60)
}
export const weekdoelDeel = (minuten: number, doel: number) => (doel > 0 ? Math.min(1, minuten / doel) : 1)

export function minutenPerWeek(sessies: Sessie[], vandaag: string, weken: number): { week: string; minuten: number }[] {
  return Array.from({ length: weken }, (_, i) => {
    const week = plusDagen(maandag(vandaag), -7 * (weken - 1 - i))
    return { week, minuten: minutenInWeek(sessies, week) }
  })
}

// ---------- XP ----------
export const XP = { goed: 5, moeilijk: 3, niet: 0, stap: 20, eindbaas: 30, missie: 50 } as const
export const xpVoorKaart = (o: Oordeel) => XP[o]
/** Alleen onthouden en afgeronde stappen tellen. Minuten staan er bewust niet in. */
export function xpVoorSessie(o: { oordelen: Oordeel[]; stappen: number; eindbaas: number | null }): number {
  const kaarten = o.oordelen.reduce((t, x) => t + xpVoorKaart(x), 0)
  return kaarten + o.stappen * XP.stap + (o.eindbaas !== null && o.eindbaas >= 7 ? XP.eindbaas : 0)
}

// ---------- levels ----------
export const STEDEN = [
  { stad: 'Venezia', nl: 'Venetië', woorden: 0, tekst: 'Je reis begint tussen de kanalen.' },
  { stad: 'Bologna', nl: 'Bologna', woorden: 50, tekst: 'De stad van de tagliatelle al ragù.' },
  { stad: 'Firenze', nl: 'Florence', woorden: 150, tekst: 'Kunst op elke hoek, en goed ijs.' },
  { stad: 'Roma', nl: 'Rome', woorden: 300, tekst: 'Alle wegen leiden hierheen. Ook de jouwe.' },
  { stad: 'Napoli', nl: 'Napels', woorden: 600, tekst: 'Hier komt de pizza vandaan.' },
  { stad: 'Palermo', nl: 'Palermo', woorden: 1000, tekst: 'Van noord naar zuid. Je hebt het gehaald.' },
] as const
export const levelVoor = (woorden: number) => STEDEN.filter(s => woorden >= s.woorden).length - 1

// ---------- weekmissie ----------
export interface Missie { id: string; tekst: string; doel: number; stand: number; klaar: boolean }
const MISSIES: { id: string; tekst: string; doel: number; tel: (s: Sessie[], b: Beoordeling[]) => number }[] = [
  { id: 'dagen', tekst: '4 dagen geoefend', doel: 4, tel: s => new Set(s.map(x => x.datum)).size },
  { id: 'gesprekken', tekst: '3 gesprekken gevoerd', doel: 3, tel: s => s.reduce((t, x) => t + x.praten, 0) },
  { id: 'onthouden', tekst: '60 kaarten goed onthouden', doel: 60, tel: (_, b) => b.filter(x => x.oordeel === 'goed').length },
  { id: 'luisteren', tekst: '3 keer geluisterd', doel: 3, tel: s => s.filter(x => x.luisteren).length },
  { id: 'nieuw', tekst: '20 nieuwe woorden geleerd', doel: 20, tel: (_, b) => b.filter(x => x.nieuw).length },
]
export function weekmissie(sessies: Sessie[], beoordelingen: Beoordeling[], vandaag: string): Missie {
  const m = maandag(vandaag)
  const eerste = sessies.length ? maandag(sessies.reduce((a, s) => (s.datum < a ? s.datum : a), sessies[0].datum)) : m
  const i = Math.abs(verschil(sessies.length ? eerste : m, m) / 7) % MISSIES.length
  const x = MISSIES[i]
  const stand = x.tel(sessies.filter(s => maandag(s.datum) === m), beoordelingen.filter(b => maandag(dag(b.op)) === m))
  return { id: x.id, tekst: x.tekst, doel: x.doel, stand: Math.min(stand, x.doel), klaar: stand >= x.doel }
}

// ---------- voortgang ----------
/** Deel van de herhalingen dat je nog wist, over de laatste 30 dagen. Eerste kennismakingen tellen niet. */
export function onthoudpercentage(b: Beoordeling[], nu: number, dagen = 30): number | null {
  const r = b.filter(x => !x.nieuw && x.op > nu - dagen * 86400000)
  return r.length ? Math.round((100 * r.filter(x => x.oordeel !== 'niet').length) / r.length) : null
}
