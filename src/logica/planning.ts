import { createEmptyCard, fsrs, generatorParameters, Rating, State, type Card, type Grade } from 'ts-fsrs'
import { dag, eindeVanDag } from './datum'
import type { Beoordeling, Inhoud, Kaartstand, Oordeel, SessieSoort } from './types'
import { isExtra, VERDELING } from './tijd'

// Hele dagen als interval. Herhalen binnen een sessie regelt de wachtrij zelf.
const f = fsrs(generatorParameters({ request_retention: 0.9, enable_fuzz: true, enable_short_term: false, maximum_interval: 365 }))
const GRAAD: Record<Oordeel, Grade> = { niet: Rating.Again, moeilijk: Rating.Hard, goed: Rating.Good }

/** Vanaf deze stabiliteit (dagen) draait de kaart om naar Nederlands → Italiaans. */
export const OMDRAAI_DAGEN = 7
/** Vanaf deze stabiliteit, in de moeilijke richting, telt een woord als echt gekend. */
export const KEN_DAGEN = 21

/** Ook wie blijft doorgaan krijgt niet meer nieuwe kaarten op een dag, anders volgt later een berg herhalingen. */
export const MAX_NIEUW_PER_DAG = 12

export const SECONDEN_PER_HERHALING = 14
export const SECONDEN_PER_NIEUWE = 40

export function beoordeel(stand: Kaartstand | undefined, id: string, oordeel: Oordeel, nu: number): Kaartstand {
  const basis: Card = stand ? stand.fsrs : createEmptyCard(new Date(nu))
  const { card } = f.next(basis, new Date(nu), GRAAD[oordeel])
  const richting = stand?.richting ?? 'it-nl'
  if (richting === 'it-nl' && oordeel === 'goed' && stand && card.state === State.Review && card.stability >= OMDRAAI_DAGEN) {
    // Omgedraaid is het een nieuwe vaardigheid: vers schema, morgen de eerste keer.
    const vers = createEmptyCard(new Date(nu + 86400000))
    return { id, richting: 'nl-it', fsrs: vers, gestart: stand.gestart, gewijzigd: nu }
  }
  return { id, richting, fsrs: card, gestart: stand?.gestart ?? nu, gewijzigd: nu }
}

export const isAanDeBeurt = (s: Kaartstand, nu: number) => new Date(s.fsrs.due).getTime() <= eindeVanDag(nu)
export const isGekend = (s: Kaartstand) => s.richting === 'nl-it' && s.fsrs.state === State.Review && s.fsrs.stability >= KEN_DAGEN

/** Langst over tijd eerst. */
export function teHerhalen(standen: Kaartstand[], nu: number): Kaartstand[] {
  return standen.filter(s => isAanDeBeurt(s, nu)).sort((a, b) => +new Date(a.fsrs.due) - +new Date(b.fsrs.due))
}

export function nieuwVandaag(b: Beoordeling[], nu: number): number {
  const d = dag(nu)
  return b.filter(x => x.nieuw && dag(x.op) === d).length
}

/** Hoeveel nieuwe kaarten er vandaag nog bij mogen. Bij een achterstand: geen. */
export function aantalNieuw(soort: SessieSoort, herhalingen: number, alNieuw: number): number {
  const v = VERDELING[soort]
  const over = v.flashcards * 60 - herhalingen * SECONDEN_PER_HERHALING
  if (over < SECONDEN_PER_NIEUWE) return 0
  const ruimte = isExtra(soort) ? Math.min(v.maxNieuw, MAX_NIEUW_PER_DAG - alNieuw) : v.maxNieuw - alNieuw
  return Math.max(0, Math.min(ruimte, Math.floor(over / SECONDEN_PER_NIEUWE)))
}

export interface Beurt { id: string; soort: 'herhaling' | 'kennismaking' | 'eerste' | 'nogmaals' }

/**
 * Eerst alle herhalingen, dan de nieuwe kaarten. Een nieuwe kaart zie je eerst met
 * antwoord en haal je enkele beurten later zelf op.
 */
export function maakWachtrij(o: {
  soort: SessieSoort; standen: Kaartstand[]; inhoud: Inhoud[]; beoordelingen: Beoordeling[]; voorrang: string[]; nu: number
}): Beurt[] {
  const due = teHerhalen(o.standen, o.nu)
  let herhalingen = due.map(s => s.id)
  if (o.soort === 3 && herhalingen.length === 0) {
    // Niets aan de beurt: alvast de kaarten die het eerst zouden komen, maar niet twee keer op één dag.
    herhalingen = [...o.standen].filter(s => dag(s.gewijzigd) !== dag(o.nu))
      .sort((a, b) => +new Date(a.fsrs.due) - +new Date(b.fsrs.due)).slice(0, 12).map(s => s.id)
  }
  const rij: Beurt[] = herhalingen.map(id => ({ id, soort: 'herhaling' }))
  const n = aantalNieuw(o.soort, due.length, nieuwVandaag(o.beoordelingen, o.nu))
  const gezien = new Set(o.standen.map(s => s.id))
  const vers = kiesNieuw(o.inhoud, gezien, o.voorrang, n)
  for (let i = 0; i < vers.length; i += 3) {
    const groep = vers.slice(i, i + 3)
    groep.forEach(k => rij.push({ id: k.id, soort: 'kennismaking' }))
    groep.forEach(k => rij.push({ id: k.id, soort: 'eerste' }))
  }
  if (o.soort === 5) {
    // Vul aan met de lastigste kaarten van vandaag. Dat is vrij oefenen, zonder effect op het schema.
    const inRij = new Set(rij.map(b => b.id))
    moeilijkste(o.standen.filter(s => dag(s.gewijzigd) === dag(o.nu) && !inRij.has(s.id)), 12).forEach(s => rij.push({ id: s.id, soort: 'nogmaals' }))
  }
  return rij
}

/** Eigen fouten en opgeslagen woorden eerst, daarna de volgorde van het JSON-bestand. */
export function kiesNieuw(inhoud: Inhoud[], gezien: Set<string>, voorrang: string[], n: number): Inhoud[] {
  const pr = new Map(voorrang.map((id, i) => [id, i]))
  const rang = (k: Inhoud) => (k.bron ? 0 : pr.has(k.id) ? 1 : 2)
  return inhoud.map((k, i) => ({ k, i })).filter(x => !gezien.has(x.k.id))
    .sort((a, b) => rang(a.k) - rang(b.k) || a.i - b.i).slice(0, Math.max(0, n)).map(x => x.k)
}

/** Een gemiste kaart komt enkele beurten later terug, als oefening zonder effect op het schema. */
export function zetTerug(rest: Beurt[], id: string): Beurt[] {
  const p = Math.min(4, rest.length)
  return [...rest.slice(0, p), { id, soort: 'nogmaals' }, ...rest.slice(p)]
}

/** Moeilijkste kaarten: vaak vergeten, hoge moeilijkheid, lage stabiliteit. */
export function moeilijkste(standen: Kaartstand[], n: number): Kaartstand[] {
  const s = (k: Kaartstand) => k.fsrs.lapses * 3 + k.fsrs.difficulty - Math.min(k.fsrs.stability, 30) / 10
  return standen.filter(k => k.fsrs.reps > 0).sort((a, b) => s(b) - s(a) || a.id.localeCompare(b.id)).slice(0, n)
}
