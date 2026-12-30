import kaartenJson from './data/kaarten.json'
import tekstenJson from './data/teksten.json'
import uitspraakJson from './data/uitspraak.json'
import grammaticaJson from './data/grammatica.json'
import woordenboekJson from './data/woordenboek.json'
import type { Inhoud } from './logica/types'

export interface Tekst {
  id: string; titel: string; zinnen: [string, string][]
  vraag: { vraag: string; goed: string; fout: string[] }
  praten: { situatie: string; rol: string; zinnen: [string, string][] }
}
export interface Uitspraakles { id: string; titel: string; uitleg: string[]; woorden: [string, string][]; paren: [string, string][]; zinnen: [string, string][] }
export interface Oefening { zin: string; goed: string; fout: string[]; nl: string }
export interface Grammatica { id: string; titel: string; uitleg: string[]; tabel: string[][]; voorbeelden: [string, string][]; oefeningen: [Oefening[], Oefening[]] }
export interface Uitleg { betekenis: string; kaart?: string; nieuw?: [string, string] }

export const KAARTEN = kaartenJson as unknown as Inhoud[]
export const TEKSTEN = tekstenJson as unknown as Tekst[]
export const UITSPRAAK = uitspraakJson as unknown as Uitspraakles[]
export const GRAMMATICA = grammaticaJson as unknown as Grammatica[]
export const WOORDENBOEK = woordenboekJson as unknown as Record<string, Uitleg>

/** "piacere (werkwoord)" → "piacere": de toevoeging is alleen om woorden uit elkaar te houden. */
export const kaal = (woord: string) => woord.replace(/ \(.*\)$/, '')
export const vulIn = (o: Oefening) => o.zin.replace('___', o.goed).replace(/ \([^)]*\)/g, '')
export function schud<T>(a: T[]): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}
